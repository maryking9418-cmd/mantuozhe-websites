// 文件列表 API - 查询已上传的文件
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200);
  const category = searchParams.get('category');
  const includeDeleted = searchParams.get('includeDeleted') === 'true';

  const where: any = {};
  if (!includeDeleted) where.isDeleted = false;
  if (category) where.category = category;

  const list = await prisma.uploadedFile.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      originalName: true,
      savedName: true,
      publicUrl: true,
      fileSize: true,
      mimeType: true,
      extension: true,
      category: true,
      uploadedBy: true,
      downloadCount: true,
      isDeleted: true,
      createdAt: true
    }
  });

  // 统计
  const totalSize = list.reduce((sum, f) => sum + f.fileSize, 0);

  return NextResponse.json({
    list,
    stats: {
      total: list.length,
      totalSize,
      totalSizeMB: (totalSize / 1024 / 1024).toFixed(2)
    }
  });
}
