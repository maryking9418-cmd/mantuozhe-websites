// 作品数据统计 API - 批量添加 / 更新每日数据
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token || !(await verifyAdminToken(token))) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  try {
    const { workId, date, views, likes, comments, shares } = await req.json();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const stat = await prisma.dailyStats.upsert({
      where: { workId_date: { workId, date: targetDate } },
      create: { workId, date: targetDate, views, likes, comments, shares },
      update: { views, likes, comments, shares }
    });

    // 重新累加该作品的总数据
    const all = await prisma.dailyStats.findMany({ where: { workId } });
    const totals = all.reduce(
      (s, x) => ({
        totalViews: s.totalViews + x.views,
        totalLikes: s.totalLikes + x.likes,
        totalComments: s.totalComments + x.comments,
        totalShares: s.totalShares + x.shares
      }),
      { totalViews: 0, totalLikes: 0, totalComments: 0, totalShares: 0 }
    );
    await prisma.works.update({ where: { id: workId }, data: totals });

    return NextResponse.json({ success: true, stat });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: '保存失败' }, { status: 500 });
  }
}
