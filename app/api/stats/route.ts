// 全站总览统计 API
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDateRange, formatDate } from '@/lib/utils';

export async function GET() {
  try {
    const [works, allStats, teamCount] = await Promise.all([
      prisma.works.findMany(),
      prisma.dailyStats.findMany(),
      prisma.teamMembers.count()
    ]);

    const totalViews = works.reduce((s, w) => s + w.totalViews, 0);
    const totalLikes = works.reduce((s, w) => s + w.totalLikes, 0);
    const totalComments = works.reduce((s, w) => s + w.totalComments, 0);

    // 14 日趋势
    const days = getDateRange(14);
    const trend = days.map(d => {
      const dateStr = formatDate(d);
      const dayStats = allStats.filter(s => formatDate(s.date) === dateStr);
      return {
        date: dateStr,
        views: dayStats.reduce((s, x) => s + x.views, 0),
        likes: dayStats.reduce((s, x) => s + x.likes, 0),
        comments: dayStats.reduce((s, x) => s + x.comments, 0)
      };
    });

    return NextResponse.json({
      totals: { totalViews, totalLikes, totalComments, workCount: works.length, teamCount },
      trend
    });
  } catch (e) {
    return NextResponse.json({ error: '获取失败' }, { status: 500 });
  }
}
