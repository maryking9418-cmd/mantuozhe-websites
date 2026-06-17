import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminNav } from '@/components/AdminNav';
import { TrendChart, StatusPie, RankBar } from '@/components/Charts';
import { getDateRange, formatDate } from '@/lib/utils';
import { Film, Users, Eye, Heart, MessageCircle, TrendingUp } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');

  const [works, allStats, teamCount] = await Promise.all([
    prisma.works.findMany(),
    prisma.dailyStats.findMany(),
    prisma.teamMembers.count()
  ]);

  const totalViews = works.reduce((s, w) => s + w.totalViews, 0);
  const totalLikes = works.reduce((s, w) => s + w.totalLikes, 0);
  const totalComments = works.reduce((s, w) => s + w.totalComments, 0);

  // 7 日趋势
  const days = getDateRange(7);
  const trendData = days.map(d => {
    const dateStr = formatDate(d);
    const dayStats = allStats.filter(s => formatDate(s.date) === dateStr);
    return {
      date: dateStr.slice(5),
      views: Math.round(dayStats.reduce((s, x) => s + x.views, 0) / 10000 * 10) / 10,
      likes: Math.round(dayStats.reduce((s, x) => s + x.likes, 0) / 10000 * 10) / 10,
      comments: Math.round(dayStats.reduce((s, x) => s + x.comments, 0) / 1000 * 10) / 10
    };
  });

  const statusMap: Record<string, number> = {};
  works.forEach(w => { statusMap[w.status] = (statusMap[w.status] || 0) + 1; });
  const statusData = Object.entries(statusMap).map(([label, value]) => ({ label, value }));

  const topWorks = [...works].sort((a, b) => b.totalViews - a.totalViews).slice(0, 5);
  const rankData = topWorks.map(w => ({
    title: w.title,
    views: Math.round(w.totalViews / 10000)
  }));

  return (
    <div className="min-h-screen">
      <AdminNav username={payload.username} role={payload.role} />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold mb-1">仪表盘</h1>
          <p className="text-slate-400 text-sm">欢迎回来,{payload.username} · 今天 {formatDate(new Date())}</p>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {[
            { label: '作品数', value: works.length, icon: Film, color: 'neon-blue' },
            { label: '团队成员', value: teamCount, icon: Users, color: 'neon-purple' },
            { label: '总播放(万)', value: Math.floor(totalViews / 10000), icon: Eye, color: 'neon-cyan' },
            { label: '总点赞(万)', value: Math.floor(totalLikes / 10000), icon: Heart, color: 'neon-pink' },
            { label: '总评论(万)', value: Math.floor(totalComments / 10000), icon: MessageCircle, color: 'neon-green' },
            { label: '日均播放(万)', value: Math.floor(totalViews / 30 / 10000), icon: TrendingUp, color: 'neon-blue' }
          ].map(k => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="glass-card p-4">
                <Icon className={`w-5 h-5 text-${k.color} mb-2`} />
                <div className="text-xs text-slate-500 mb-1">{k.label}</div>
                <div className={`text-2xl font-extrabold text-${k.color} tabular-nums`}>
                  {k.value.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="glass-card p-6 lg:col-span-2">
            <h2 className="text-lg font-bold mb-4">近 7 日趋势</h2>
            <TrendChart data={trendData} />
          </div>
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold mb-4">状态分布</h2>
            <StatusPie data={statusData} />
          </div>
        </div>

        <div className="glass-card p-6 mt-5">
          <h2 className="text-lg font-bold mb-4">播放 Top 5</h2>
          <RankBar data={rankData} />
        </div>
      </div>
    </div>
  );
}
