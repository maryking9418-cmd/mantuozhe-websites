// 上传历史查询 API
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get('limit') || '50');
  const status = searchParams.get('status');

  const where: any = {};
  if (status) where.status = status;

  const list = await prisma.uploadHistory.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: Math.min(limit, 200)
  });
  return NextResponse.json({ list });
}
