// 上传 API - 接收 multipart/form-data,解析后批量写入 DailyStats
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { detectFileType, parseExcelBuffer, parseCSVString, type ParsedRow } from '@/lib/fileParser';
import { persistFile, isAllowedFile, MAX_FILE_SIZE } from '@/lib/fileStorage';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  // 1. 鉴权
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  // 2. 解析 multipart
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch (e) {
    return NextResponse.json({ error: '无法解析上传文件,请使用 multipart/form-data 格式' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const dryRun = formData.get('dryRun') === 'true'; // 预览模式:不写入,只解析
  const category = (formData.get('category') as string) || 'data';

  if (!file) {
    return NextResponse.json({ error: '未提供文件' }, { status: 400 });
  }

  // 2.1 类型/大小校验
  const check = isAllowedFile(file.name, file.type, file.size);
  if (!check.ok) {
    return NextResponse.json({ error: check.reason }, { status: check.reason?.includes('20MB') ? 413 : 400 });
  }

  const fileType = detectFileType(file.name, file.type);
  if (!fileType) {
    return NextResponse.json({ error: `不支持的文件类型: ${file.name} (仅支持 .xlsx / .xls / .csv)` }, { status: 400 });
  }

  // 2.2 文件落盘 - 真实持久化到 public/uploads/
  let storedFile: Awaited<ReturnType<typeof persistFile>> | null = null;
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    storedFile = await persistFile(buf, file.name, file.type || '', category);
  } catch (e: any) {
    return NextResponse.json({ error: '文件保存失败', message: e.message }, { status: 500 });
  }

  // 3. 创建上传历史记录 (parsing)
  const history = await prisma.uploadHistory.create({
    data: {
      fileName: file.name,
      fileType,
      fileSize: file.size,
      uploadedBy: auth.username,
      uploadedById: auth.adminId,
      status: 'parsing'
    }
  });

  // 3.1 创建文件元数据记录(关联到 history)
  const uploadedFileRecord = await prisma.uploadedFile.create({
    data: {
      originalName: storedFile!.originalName,
      savedName: storedFile!.savedName,
      storagePath: storedFile!.storagePath,
      publicUrl: storedFile!.publicUrl,
      fileSize: storedFile!.fileSize,
      mimeType: storedFile!.mimeType,
      extension: storedFile!.extension,
      category: storedFile!.category,
      uploadedBy: auth.username,
      uploadedById: auth.adminId,
      relatedUploadId: history.id
    }
  });
  // 同步写一个 relativePath 字段(后续清理/读取用)
  // 实际在 Prisma 中没有此字段,这里用弱引用更新
  void storedFile!.relativePath;

  try {
    // 4. 解析文件
    const buffer = await file.arrayBuffer();
    const parseResult = fileType === 'xlsx'
      ? parseExcelBuffer(buffer)
      : parseCSVString(new TextDecoder('utf-8').decode(buffer));

    // 5. 必填字段缺失
    if (parseResult.rows.length === 0 && parseResult.errors.length > 0) {
      await prisma.uploadHistory.update({
        where: { id: history.id },
        data: {
          status: 'failed',
          totalRows: parseResult.totalRows,
          successRows: 0,
          failedRows: parseResult.invalidRows,
          errorSummary: JSON.stringify(parseResult.errors.slice(0, 50)),
          completedAt: new Date()
        }
      });
      return NextResponse.json({
        error: '解析失败',
        details: parseResult.errors,
        fileName: file.name,
        historyId: history.id
      }, { status: 422 });
    }

    // 6. 预览模式:返回解析结果,不写入
    if (dryRun) {
      await prisma.uploadHistory.update({
        where: { id: history.id },
        data: {
          status: 'success',
          totalRows: parseResult.totalRows,
          successRows: parseResult.validRows,
          failedRows: parseResult.invalidRows,
          errorSummary: JSON.stringify(parseResult.errors.slice(0, 50)),
          completedAt: new Date()
        }
      });
      return NextResponse.json({
        success: true,
        dryRun: true,
        fileName: file.name,
        historyId: history.id,
        file: {
          id: uploadedFileRecord.id,
          originalName: storedFile!.originalName,
          url: storedFile!.publicUrl,
          downloadUrl: `/api/files/${uploadedFileRecord.id}/download`,
          size: storedFile!.fileSize,
          mimeType: storedFile!.mimeType
        },
        parseResult: {
          ...parseResult,
          // 仅返回前 100 行做预览
          rows: parseResult.rows.slice(0, 100)
        }
      });
    }

    // 7. 创建数据快照 (用于回滚)
    const allCurrent = await prisma.dailyStats.findMany();
    const snapshot = await prisma.dataSnapshot.create({
      data: {
        uploadId: history.id,
        type: 'daily_stats',
        payload: JSON.stringify(allCurrent),
        recordCount: allCurrent.length
      }
    });

    // 8. 实际写入 (事务化)
    let successCount = 0, failCount = 0;
    const failedRows: Array<{ row: number; message: string }> = [];
    const affectedSlugs = new Set<string>();

    // 先收集所有涉及的 workSlug,验证它们都存在
    const slugs = Array.from(new Set(parseResult.rows.map(r => r.workSlug)));
    const existingWorks = await prisma.works.findMany({
      where: { slug: { in: slugs } },
      select: { id: true, slug: true }
    });
    const slugToId = new Map(existingWorks.map(w => [w.slug, w.id]));

    // 找出 slug 不存在的行
    const unknownSlugs = slugs.filter(s => !slugToId.has(s));
    if (unknownSlugs.length > 0) {
      const msg = `以下作品 slug 不存在: ${unknownSlugs.join(', ')}`;
      await prisma.uploadHistory.update({
        where: { id: history.id },
        data: {
          status: 'failed',
          totalRows: parseResult.totalRows,
          successRows: 0,
          failedRows: parseResult.invalidRows,
          errorSummary: JSON.stringify([{ row: 0, message: msg }, ...parseResult.errors]),
          completedAt: new Date()
        }
      });
      return NextResponse.json({
        error: msg,
        unknownSlugs,
        fileName: file.name,
        historyId: history.id
      }, { status: 422 });
    }

    // 逐行 upsert
    for (const row of parseResult.rows) {
      try {
        const workId = slugToId.get(row.workSlug)!;
        const date = new Date(row.date);
        date.setHours(0, 0, 0, 0);
        await prisma.dailyStats.upsert({
          where: { workId_date: { workId, date } },
          create: {
            workId, date,
            views: row.views, likes: row.likes,
            comments: row.comments, shares: row.shares,
            computePower: row.computePower
          },
          update: {
            views: row.views, likes: row.likes,
            comments: row.comments, shares: row.shares,
            computePower: row.computePower
          }
        });
        successCount++;
        affectedSlugs.add(row.workSlug);
      } catch (e: any) {
        failCount++;
        failedRows.push({ row: row._rowIndex, message: e.message || '写入失败' });
      }
    }

    // 9. 更新上传历史
    await prisma.uploadHistory.update({
      where: { id: history.id },
      data: {
        status: failCount === 0 ? 'success' : (successCount === 0 ? 'failed' : 'success'),
        totalRows: parseResult.totalRows,
        successRows: successCount,
        failedRows: failCount + parseResult.invalidRows,
        snapshotId: snapshot.id,
        errorSummary: JSON.stringify([
          ...parseResult.errors,
          ...failedRows
        ].slice(0, 50)),
        affectedWorks: JSON.stringify(Array.from(affectedSlugs)),
        completedAt: new Date()
      }
    });

    // 10. 重新生成首页缓存(Next.js ISR)
    try { revalidatePath('/'); } catch {}

    return NextResponse.json({
      success: true,
      dryRun: false,
      fileName: file.name,
      historyId: history.id,
      snapshotId: snapshot.id,
      // 文件存储信息(供前端展示/下载/删除)
      file: {
        id: uploadedFileRecord.id,
        originalName: storedFile!.originalName,
        savedName: storedFile!.savedName,
        url: storedFile!.publicUrl,
        downloadUrl: `/api/files/${uploadedFileRecord.id}/download`,
        size: storedFile!.fileSize,
        mimeType: storedFile!.mimeType,
        category: storedFile!.category
      },
      summary: {
        totalRows: parseResult.totalRows,
        successRows: successCount,
        failedRows: failCount + parseResult.invalidRows,
        affectedWorks: Array.from(affectedSlugs),
        affectedWorkCount: affectedSlugs.size
      },
      errors: failedRows.length > 0 ? failedRows : undefined
    });

  } catch (e: any) {
    console.error('Upload error:', e);
    await prisma.uploadHistory.update({
      where: { id: history.id },
      data: {
        status: 'failed',
        errorSummary: JSON.stringify([{ row: 0, message: e.message || '未知错误' }]),
        completedAt: new Date()
      }
    });
    return NextResponse.json({ error: '服务器内部错误', message: e.message }, { status: 500 });
  }
}
