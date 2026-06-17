// 回滚 API - 把数据恢复到指定上传记录之前的快照
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  // 仅 super_admin 可回滚
  if (auth.role !== 'super_admin') {
    return NextResponse.json({ error: '仅超级管理员可执行回滚' }, { status: 403 });
  }

  const id = params.id;
  const history = await prisma.uploadHistory.findUnique({ where: { id } });
  if (!history) {
    return NextResponse.json({ error: '上传记录不存在' }, { status: 404 });
  }
  if (!history.snapshotId) {
    return NextResponse.json({ error: '该上传没有关联快照,无法回滚' }, { status: 400 });
  }
  if (history.status === 'rolled_back') {
    return NextResponse.json({ error: '该上传已被回滚' }, { status: 400 });
  }

  const snapshot = await prisma.dataSnapshot.findUnique({ where: { id: history.snapshotId } });
  if (!snapshot) {
    return NextResponse.json({ error: '快照数据不存在' }, { status: 404 });
  }

  try {
    const previousData: any[] = JSON.parse(snapshot.payload);
    // 先备份当前数据(用于"再次回滚"链式回滚)
    const currentData = await prisma.dailyStats.findMany();
    const backupSnapshot = await prisma.dataSnapshot.create({
      data: {
        uploadId: id,
        type: 'daily_stats',
        payload: JSON.stringify(currentData),
        recordCount: currentData.length
      }
    });

    // 清空并重新插入
    await prisma.dailyStats.deleteMany();
    for (const d of previousData) {
      await prisma.dailyStats.create({
        data: {
          id: d.id,
          workId: d.workId,
          date: new Date(d.date),
          views: d.views,
          likes: d.likes,
          comments: d.comments,
          shares: d.shares,
          computePower: d.computePower
        }
      });
    }

    await prisma.uploadHistory.update({
      where: { id },
      data: { status: 'rolled_back', errorSummary: JSON.stringify([{ row: 0, message: `已回滚到 ${previousData.length} 条历史数据 · 备份至 ${backupSnapshot.id}` }]) }
    });

    try { revalidatePath('/'); } catch {}

    return NextResponse.json({
      success: true,
      message: '回滚成功',
      restoredRows: previousData.length,
      backupSnapshotId: backupSnapshot.id
    });
  } catch (e: any) {
    return NextResponse.json({ error: '回滚失败', message: e.message }, { status: 500 });
  }
}
