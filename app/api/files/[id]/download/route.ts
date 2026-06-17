// 文件下载 API - 真实流式下载
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { readStoredFile, guessMimeByExt } from '@/lib/fileStorage';

export const runtime = 'nodejs';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const id = params.id;
  const file = await prisma.uploadedFile.findUnique({ where: { id } });
  if (!file || file.isDeleted) {
    return NextResponse.json({ error: '文件不存在或已删除' }, { status: 404 });
  }

  try {
    // 从 storagePath 推出相对路径(public/xxx)
    const publicPrefix = path.join(process.cwd(), 'public') + path.sep;
    const rel = file.storagePath.startsWith(publicPrefix)
      ? file.storagePath.slice(publicPrefix.length).split(path.sep).join('/')
      : file.relativePath || file.publicUrl.replace(/^\//, '');
    const buf = await readStoredFile(rel);
    const mime = file.mimeType && file.mimeType !== 'application/octet-stream'
      ? file.mimeType
      : guessMimeByExt(file.extension);

    // 累加下载次数(异步,不阻塞响应)
    prisma.uploadedFile.update({
      where: { id },
      data: { downloadCount: { increment: 1 } }
    }).catch(() => {});

    // 中文文件名需要 RFC 5987 编码
    const encodedName = encodeURIComponent(file.originalName);
    // 转为 ArrayBuffer 避免 NextResponse 对 Buffer/Uint8Array 的奇怪处理
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return new NextResponse(ab, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Content-Length': String(buf.length),
        'Content-Disposition': `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`,
        'Cache-Control': 'private, max-age=0, must-revalidate'
      }
    });
  } catch (e: any) {
    return NextResponse.json({ error: '文件读取失败', message: e.message }, { status: 500 });
  }
}
