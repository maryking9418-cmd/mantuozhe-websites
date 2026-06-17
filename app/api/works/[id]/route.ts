// 作品编辑/删除 API
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const work = await prisma.works.findUnique({
      where: { id: params.id },
      include: { dailyStats: { orderBy: { date: 'asc' } } }
    });
    if (!work) return NextResponse.json({ error: '未找到' }, { status: 404 });
    return NextResponse.json({ work });
  } catch (e) {
    return NextResponse.json({ error: '获取失败' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const data = await req.json();
    const work = await prisma.works.update({
      where: { id: params.id },
      data: {
        ...data,
        releaseDate: data.releaseDate ? new Date(data.releaseDate) : undefined
      }
    });
    return NextResponse.json({ success: true, work });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: '作品不存在' }, { status: 404 });
    }
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'slug 已存在' }, { status: 409 });
    }
    console.error('[works PUT]', e);
    return NextResponse.json({ error: '更新失败' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    // 先级联删除关联数据
    await prisma.$transaction(async (tx) => {
      await tx.dailyStats.deleteMany({ where: { workId: params.id } });
      await tx.teamConsumption.deleteMany({ where: { workId: params.id } });
      await tx.works.delete({ where: { id: params.id } });
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: '作品不存在' }, { status: 404 });
    }
    console.error('[works DELETE]', e);
    return NextResponse.json({ error: '删除失败' }, { status: 500 });
  }
}
