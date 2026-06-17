// 团队成员详情 / 更新 / 删除 API
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const member = await prisma.teamMembers.findUnique({ where: { id: params.id } });
    if (!member) return NextResponse.json({ error: '成员不存在' }, { status: 404 });
    return NextResponse.json({ member });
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

    // 字段白名单 + 简单校验
    const allowed = ['name', 'role', 'avatar', 'bio', 'isCore', 'department', 'email'] as const;
    const patch: Record<string, unknown> = {};
    for (const k of allowed) if (k in data) patch[k] = data[k];

    if (patch.name !== undefined) {
      if (typeof patch.name !== 'string' || !patch.name.trim()) {
        return NextResponse.json({ error: '姓名不能为空' }, { status: 400 });
      }
      patch.name = String(patch.name).trim().slice(0, 50);
    }
    if (patch.role !== undefined) {
      if (typeof patch.role !== 'string' || !patch.role.trim()) {
        return NextResponse.json({ error: '职位不能为空' }, { status: 400 });
      }
      patch.role = String(patch.role).trim().slice(0, 50);
    }
    if (patch.isCore !== undefined) {
      patch.isCore = Boolean(patch.isCore);
    }
    if (patch.email !== undefined && typeof patch.email === 'string') {
      const email = patch.email.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: '邮箱格式不正确' }, { status: 400 });
      }
      patch.email = email;
    }

    const member = await prisma.teamMembers.update({
      where: { id: params.id },
      data: patch
    });
    return NextResponse.json({ success: true, member });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: '成员不存在' }, { status: 404 });
    }
    console.error('[team PUT]', e);
    return NextResponse.json({ error: '更新失败' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const cascade = searchParams.get('cascade') === 'true';

  try {
    // 先统计其消费记录数量
    const consumptionCount = await prisma.teamConsumption.count({
      where: { memberId: params.id }
    });

    if (consumptionCount > 0 && !cascade) {
      return NextResponse.json({
        error: `该成员有 ${consumptionCount} 条消耗记录`,
        code: 'HAS_CONSUMPTIONS',
        consumptionCount,
        hint: '请使用 cascade=true 一并删除'
      }, { status: 409 });
    }

    // 事务:删除消费记录 → 删除成员
    await prisma.$transaction(async (tx) => {
      if (cascade) {
        await tx.teamConsumption.deleteMany({ where: { memberId: params.id } });
      }
      await tx.teamMembers.delete({ where: { id: params.id } });
    });

    return NextResponse.json({
      success: true,
      cascade,
      deletedConsumptions: cascade ? consumptionCount : 0
    });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return NextResponse.json({ error: '成员不存在' }, { status: 404 });
    }
    console.error('[team DELETE]', e);
    return NextResponse.json({ error: '删除失败' }, { status: 500 });
  }
}
