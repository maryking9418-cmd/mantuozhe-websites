// 团队管理 API
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const team = await prisma.teamMembers.findMany({
      orderBy: [{ isCore: 'desc' }, { createdAt: 'asc' }]
    });
    return NextResponse.json({ team });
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

    // 字段白名单 + 简单校验
    if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
      return NextResponse.json({ error: '姓名不能为空' }, { status: 400 });
    }
    if (!data.role || typeof data.role !== 'string' || !data.role.trim()) {
      return NextResponse.json({ error: '职位不能为空' }, { status: 400 });
    }
    if (!data.bio || typeof data.bio !== 'string' || !data.bio.trim()) {
      return NextResponse.json({ error: '简介不能为空' }, { status: 400 });
    }
    if (data.email && typeof data.email === 'string' && data.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        return NextResponse.json({ error: '邮箱格式不正确' }, { status: 400 });
      }
    }

    const member = await prisma.teamMembers.create({
      data: {
        name: String(data.name).trim().slice(0, 50),
        role: String(data.role).trim().slice(0, 50),
        avatar: data.avatar || '/avatars/default.svg',
        bio: String(data.bio).trim().slice(0, 500),
        isCore: Boolean(data.isCore),
        department: data.department || '',
        email: data.email || ''
      }
    });
    return NextResponse.json({ success: true, member });
  } catch (e) {
    console.error('[team POST]', e);
    return NextResponse.json({ error: '创建失败' }, { status: 500 });
  }
}
