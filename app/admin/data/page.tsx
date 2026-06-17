import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';
import { prisma } from '@/lib/prisma';
import { TrendChart } from '@/components/Charts';
import { formatDate, getDateRange } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function DataCenterPage() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');

  const allStats = await prisma.dailyStats.findMany();
  const days = getDateRange(30);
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

  // 按日聚合
  const dayAgg = days.map(d => {
    const dateStr = formatDate(d);
    const dayStats = allStats.filter(s => formatDate(s.date) === dateStr);
    return {
      date: dateStr,
      views: dayStats.reduce((s, x) => s + x.views, 0),
      likes: dayStats.reduce((s, x) => s + x.likes, 0),
      comments: dayStats.reduce((s, x) => s + x.comments, 0)
    };
  });

  const totalAll = dayAgg.reduce(
    (s, d) => ({ views: s.views + d.views, likes: s.likes + d.likes, comments: s.comments + d.comments }),
    { views: 0, likes: 0, comments: 0 }
  );

  return (
    <div className="min-h-screen">
      <AdminNav username={payload.username} role={payload.role} />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-extrabold mb-1">数据中心</h1>
        <p className="text-slate-400 text-sm mb-6">近 30 日全站数据汇总</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="glass-card p-6">
            <div className="text-xs text-slate-500 uppercase tracking-widest mb-2">30 日总播放</div>
            <div className="text-3xl font-extrabold text-neon-blue tabular-nums">
              {(totalAll.views / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="glass-card p-6">
            <div className="text-xs text-slate-500 uppercase tracking-widest mb-2">30 日总点赞</div>
            <div className="text-3xl font-extrabold text-neon-pink tabular-nums">
              {(totalAll.likes / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="glass-card p-6">
            <div className="text-xs text-slate-500 uppercase tracking-widest mb-2">30 日总评论</div>
            <div className="text-3xl font-extrabold text-neon-purple tabular-nums">
              {(totalAll.comments / 1000).toFixed(1)}千
            </div>
          </div>
        </div>

        <div className="glass-card p-6 mb-6">
          <h2 className="text-lg font-bold mb-4">30 日全站趋势</h2>
          <TrendChart data={trendData} />
        </div>

        <div className="glass-card p-6 overflow-x-auto scrollbar-thin">
          <h2 className="text-lg font-bold mb-4">每日数据明细</h2>
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-400 uppercase border-b border-neon-blue/10">
              <tr>
                <th className="text-left p-2">日期</th>
                <th className="text-right p-2">播放</th>
                <th className="text-right p-2">点赞</th>
                <th className="text-right p-2">评论</th>
              </tr>
            </thead>
            <tbody>
              {dayAgg.slice().reverse().map(d => (
                <tr key={d.date} className="border-b border-neon-blue/5 hover:bg-bg-2/30">
                  <td className="p-2 font-mono text-slate-300">{d.date}</td>
                  <td className="p-2 text-right tabular-nums text-neon-blue">{d.views.toLocaleString()}</td>
                  <td className="p-2 text-right tabular-nums text-neon-pink">{d.likes.toLocaleString()}</td>
                  <td className="p-2 text-right tabular-nums text-neon-purple">{d.comments.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
