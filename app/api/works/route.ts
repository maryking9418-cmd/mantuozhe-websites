// 作品管理 API - 列表 / 创建
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const works = await prisma.works.findMany({ orderBy: { totalViews: 'desc' } });
    return NextResponse.json({ works });
  } catch (e) {
    return NextResponse.json({ error: '获取失败' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const data = await req.json();
    if (!data.title || !data.slug) {
      return NextResponse.json({ error: '标题和 slug 不能为空' }, { status: 400 });
    }
    const work = await prisma.works.create({
      data: {
        ...data,
        id: undefined,
        releaseDate: data.releaseDate ? new Date(data.releaseDate) : new Date()
      }
    });
    return NextResponse.json({ success: true, work });
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return NextResponse.json({ error: 'slug 已存在' }, { status: 409 });
    }
    console.error('[works POST]', e);
    return NextResponse.json({ error: '创建失败' }, { status: 500 });
  }
}
