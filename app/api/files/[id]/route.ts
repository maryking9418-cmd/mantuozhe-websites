// 文件删除 API - 软删除 + 物理删除
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { removeStoredFile } from '@/lib/fileStorage';

export const runtime = 'nodejs';

// 从 storagePath 推出相对 public/ 的路径
function deriveRelPath(storagePath: string, publicUrl: string): string {
  const publicPrefix = path.join(process.cwd(), 'public') + path.sep;
  if (storagePath.startsWith(publicPrefix)) {
    return storagePath.slice(publicPrefix.length).split(path.sep).join('/');
  }
  return publicUrl.replace(/^\//, '');
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const id = params.id;
  const { searchParams } = new URL(req.url);
  const hard = searchParams.get('hard') === 'true'; // 是否物理删除

  const file = await prisma.uploadedFile.findUnique({ where: { id } });
  if (!file) {
    return NextResponse.json({ error: '文件不存在' }, { status: 404 });
  }
  if (file.isDeleted && !hard) {
    return NextResponse.json({ error: '文件已删除' }, { status: 410 });
  }

  if (hard) {
    // 仅 super_admin 可硬删
    if (auth.role !== 'super_admin') {
      return NextResponse.json({ error: '仅超级管理员可物理删除' }, { status: 403 });
    }
    const rel = deriveRelPath(file.storagePath, file.publicUrl);
    const removed = await removeStoredFile(rel);
    await prisma.uploadedFile.delete({ where: { id } });
    return NextResponse.json({ success: true, mode: 'hard', id, physicalRemoved: removed });
  }

  // 软删除
  await prisma.uploadedFile.update({
    where: { id },
    data: { isDeleted: true, deletedAt: new Date() }
  });
  return NextResponse.json({ success: true, mode: 'soft', id });
}
