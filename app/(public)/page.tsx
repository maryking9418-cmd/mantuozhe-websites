import { prisma } from '@/lib/prisma';
import { CountUp } from '@/components/CountUp';
import { TrendChart, StatusPie, RankBar, ComputePowerLine } from '@/components/Charts';
import { getDateRange, getCurrentMonthDays, formatDate } from '@/lib/utils';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

async function getStats() {
  const [works, allDailyStats, teamCount] = await Promise.all([
    prisma.works.findMany(),
    prisma.dailyStats.findMany(),
    prisma.teamMembers.count()
  ]);

  const totalViews = works.reduce((s, w) => s + w.totalViews, 0);
  const totalLikes = works.reduce((s, w) => s + w.totalLikes, 0);
  const totalComments = works.reduce((s, w) => s + w.totalComments, 0);
  const totalShares = works.reduce((s, w) => s + w.totalShares, 0);

  // 状态分布
  const statusMap: Record<string, number> = {};
  works.forEach(w => { statusMap[w.status] = (statusMap[w.status] || 0) + 1; });
  const statusData = Object.entries(statusMap).map(([label, value]) => ({ label, value }));

  // 14 日趋势
  const days = getDateRange(14);
  const trendData = days.map(d => {
    const dateStr = formatDate(d);
    const dayStats = allDailyStats.filter(s => formatDate(s.date) === dateStr);
    return {
      date: dateStr.slice(5), // MM-DD
      views: Math.round(dayStats.reduce((s, x) => s + x.views, 0) / 10000 * 10) / 10, // 万
      likes: Math.round(dayStats.reduce((s, x) => s + x.likes, 0) / 10000 * 10) / 10,
      comments: Math.round(dayStats.reduce((s, x) => s + x.comments, 0) / 1000 * 10) / 10 // 千
    };
  });

  // 作品 Top 5
  const topWorks = [...works].sort((a, b) => b.totalViews - a.totalViews).slice(0, 5);
  const rankData = topWorks.map(w => ({
    title: w.title,
    views: Math.round(w.totalViews / 10000)
  }));

  // 当月每天算力消耗(1号 → 今天)
  const monthDays = getCurrentMonthDays();
  const computePowerData = monthDays.map(d => {
    const dateStr = formatDate(d);
    const dayStats = allDailyStats.filter(s => formatDate(s.date) === dateStr);
    const compute = dayStats.reduce((s, x) => s + (x.computePower || 0), 0);
    return {
      date: dateStr.slice(5), // MM-DD
      fullDate: dateStr,
      compute: Math.round(compute * 100) / 100,
      isWeekend: [0, 6].includes(d.getDay())
    };
  });

  return {
    totalViews, totalLikes, totalComments, totalShares,
    workCount: works.length, teamCount,
    statusData, trendData, rankData, computePowerData,
    featured: works.filter(w => w.isFeatured)
  };
}

export default async function HomePage() {
  const stats = await getStats();

  return (
    <>
      {/* HERO */}
      <section className="relative px-6 py-20 md:py-32 text-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-blue/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-neon-purple/10 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-black leading-tight mb-6">
            用 <span className="neon-text">AI 漫剧</span>
            <br />重新定义内容生产
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            漫托者(Mantuozhe)是一家专注于 AI 漫剧创作与数据运营的科技公司,
            以领先的多模态生成技术驱动从脚本到分镜、从配音到后期的全流程智能化。
          </p>
          <div className="flex flex-wrap gap-8 justify-center mb-12">
            <div>
              <div className="text-4xl font-extrabold neon-text tabular-nums">
                <CountUp end={stats.workCount} />
              </div>
              <div className="text-xs text-slate-500 mt-1 uppercase tracking-widest">已上线作品</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold neon-text tabular-nums">
                <CountUp end={Math.floor(stats.totalViews / 10000)} suffix="万+" />
              </div>
              <div className="text-xs text-slate-500 mt-1 uppercase tracking-widest">总播放量</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold neon-text tabular-nums">
                <CountUp end={Math.floor(stats.totalLikes / 10000)} suffix="万+" />
              </div>
              <div className="text-xs text-slate-500 mt-1 uppercase tracking-widest">总点赞数</div>
            </div>
            <div>
              <div className="text-4xl font-extrabold neon-text tabular-nums">
                <CountUp end={stats.teamCount} />
              </div>
              <div className="text-xs text-slate-500 mt-1 uppercase tracking-widest">核心成员</div>
            </div>
          </div>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link href="/works" className="btn-primary">浏览作品</Link>
            <Link href="/contact" className="btn-ghost">联系我们</Link>
          </div>
        </div>
      </section>

      {/* KPI Dashboard */}
      <section className="px-6 py-12 max-w-7xl mx-auto">
        <div className="flex items-baseline justify-between mb-8">
          <h2 className="text-3xl font-bold neon-text">核心数据看板</h2>
          <span className="text-sm text-slate-500">实时更新 · 截至 {formatDate(new Date())}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { label: '总播放量', value: stats.totalViews, color: 'blue', delta: '+12.4%' },
            { label: '总点赞数', value: stats.totalLikes, color: 'pink', delta: '+8.7%' },
            { label: '总评论数', value: stats.totalComments, color: 'purple', delta: '+15.2%' },
            { label: '总分享数', value: stats.totalShares, color: 'green', delta: '+5.9%' }
          ].map(k => (
            <div key={k.label} className="glass-card p-6 hover:scale-[1.02] transition-transform cursor-default">
              <div className="text-sm text-slate-500 uppercase tracking-widest mb-2">{k.label}</div>
              <div className="text-3xl font-extrabold tabular-nums mb-2">
                <CountUp end={k.value} />
              </div>
              <div className={`text-xs font-semibold ${
                k.color === 'pink' ? 'text-neon-pink' :
                k.color === 'green' ? 'text-neon-green' :
                k.color === 'purple' ? 'text-neon-purple' : 'text-neon-blue'
              }`}>
                ▲ {k.delta} 较昨日
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
          <div className="glass-card p-6 lg:col-span-2">
            <h3 className="text-lg font-semibold mb-1">近 14 日播放/点赞/评论趋势</h3>
            <p className="text-xs text-slate-500 mb-4">单位:万 / 万 / 千 · 数据来源:Prisma 聚合</p>
            <TrendChart data={stats.trendData} />
          </div>
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold mb-1">作品状态分布</h3>
            <p className="text-xs text-slate-500 mb-4">总作品数 {stats.workCount}</p>
            <StatusPie data={stats.statusData} />
          </div>
        </div>

        <div className="glass-card p-6 mt-5">
          <h3 className="text-lg font-semibold mb-1">播放量 Top 5 作品</h3>
          <p className="text-xs text-slate-500 mb-4">单位:万次播放</p>
          <RankBar data={stats.rankData} />
        </div>

        <div className="glass-card p-6 mt-5">
          <div className="flex items-baseline justify-between mb-1 flex-wrap gap-2">
            <div>
              <h3 className="text-lg font-semibold">当月算力消耗趋势</h3>
              <p className="text-xs text-slate-500">
                单位:PFLOPS·h · {new Date().getFullYear()} 年 {new Date().getMonth() + 1} 月 1 日 — {formatDate(new Date())}
              </p>
            </div>
            <span className="text-xs px-2 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              AI 渲染集群
            </span>
          </div>
          <ComputePowerLine data={stats.computePowerData} />
        </div>
      </section>

      {/* 推荐作品 */}
      <section className="px-6 py-12 max-w-7xl mx-auto">
        <div className="flex items-baseline justify-between mb-8">
          <h2 className="text-3xl font-bold neon-text">推荐作品</h2>
          <Link href="/works" className="text-sm text-neon-blue hover:underline">查看全部 →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {stats.featured.slice(0, 6).map(w => (
            <Link
              key={w.id}
              href={`/works/${w.slug}`}
              className="group bg-bg-1 border border-neon-blue/10 rounded-2xl overflow-hidden hover:border-neon-purple hover:-translate-y-1 transition-all"
            >
              <div className="aspect-video bg-gradient-to-br from-neon-blue/30 to-neon-purple/30 flex items-center justify-center">
                <span className="text-2xl font-extrabold text-white/80">{w.title}</span>
              </div>
              <div className="p-5">
                <div className="flex gap-2 mb-2">
                  <span className="badge">{w.category}</span>
                  <span className={`badge ${w.status === '已完结' ? 'badge-green' : w.status === '预告' ? 'badge-purple' : 'badge-pink'}`}>
                    {w.status}
                  </span>
                </div>
                <h3 className="text-lg font-bold mb-1 group-hover:text-neon-blue transition">{w.title}</h3>
                <p className="text-sm text-slate-400 line-clamp-2 mb-3">{w.description}</p>
                <div className="flex gap-4 pt-3 border-t border-neon-blue/10 text-xs text-slate-400">
                  <span>播放 <b className="text-slate-200">{(w.totalViews / 10000).toFixed(1)}万</b></span>
                  <span>点赞 <b className="text-slate-200">{(w.totalLikes / 10000).toFixed(1)}万</b></span>
                  <span>评分 <b className="text-neon-cyan">{w.rating.toFixed(1)}</b></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
