import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { TrendChart } from '@/components/Charts';
import { formatDate, getDateRange } from '@/lib/utils';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

async function getWork(slug: string) {
  const work = await prisma.works.findUnique({
    where: { slug },
    include: {
      dailyStats: {
        orderBy: { date: 'asc' },
        take: 30
      }
    }
  });
  return work;
}

export default async function WorkDetailPage({ params }: { params: { slug: string } }) {
  const work = await getWork(params.slug);
  if (!work) notFound();

  // 重组 30 天趋势
  const statsMap = new Map(work.dailyStats.map(s => [formatDate(s.date), s]));
  const last30 = getDateRange(30);
  const trendData = last30.map(d => {
    const dateStr = formatDate(d);
    const s = statsMap.get(dateStr);
    return {
      date: dateStr.slice(5),
      views: s ? Math.round(s.views / 1000) : 0,
      likes: s ? Math.round(s.likes / 100) : 0,
      comments: s ? s.comments : 0
    };
  });

  return (
    <article className="px-6 py-12 max-w-6xl mx-auto">
      <Link href="/works" className="text-sm text-slate-400 hover:text-neon-blue inline-flex items-center gap-1 mb-6">
        ← 返回作品库
      </Link>

      {/* Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
        <div className="md:col-span-1 aspect-video md:aspect-square bg-gradient-to-br from-neon-blue/30 to-neon-purple/30 rounded-2xl flex items-center justify-center">
          <span className="text-3xl font-extrabold text-white/80 text-center px-4">{work.title}</span>
        </div>
        <div className="md:col-span-2">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="badge">{work.category}</span>
            <span className={`badge ${work.status === '已完结' ? 'badge-green' : work.status === '预告' ? 'badge-purple' : 'badge-pink'}`}>
              {work.status}
            </span>
            {work.isFeatured && <span className="badge badge-purple">★ 推荐</span>}
          </div>
          <h1 className="text-4xl font-extrabold mb-3 neon-text">{work.title}</h1>
          <p className="text-slate-300 leading-relaxed mb-6">{work.description}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="bg-bg-1 border border-neon-blue/10 rounded-lg p-3">
              <div className="text-xs text-slate-500">上线日期</div>
              <div className="font-bold text-slate-200 mt-1">{formatDate(work.releaseDate)}</div>
            </div>
            <div className="bg-bg-1 border border-neon-blue/10 rounded-lg p-3">
              <div className="text-xs text-slate-500">评分</div>
              <div className="font-bold text-neon-cyan mt-1">{work.rating.toFixed(1)} / 10</div>
            </div>
            <div className="bg-bg-1 border border-neon-blue/10 rounded-lg p-3">
              <div className="text-xs text-slate-500">总播放量</div>
              <div className="font-bold text-neon-blue mt-1">{(work.totalViews / 10000).toFixed(1)}万</div>
            </div>
            <div className="bg-bg-1 border border-neon-blue/10 rounded-lg p-3">
              <div className="text-xs text-slate-500">总点赞</div>
              <div className="font-bold text-neon-pink mt-1">{(work.totalLikes / 10000).toFixed(1)}万</div>
            </div>
          </div>
        </div>
      </div>

      {/* 数据看板 */}
      <div className="glass-card p-6 mb-6">
        <h2 className="text-xl font-bold mb-1">数据仪表盘</h2>
        <p className="text-xs text-slate-500 mb-4">近 30 日播放/点赞/评论趋势</p>
        <TrendChart data={trendData} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="glass-card p-6">
          <div className="text-xs text-slate-500 uppercase tracking-widest mb-2">总播放</div>
          <div className="text-3xl font-extrabold text-neon-blue tabular-nums">
            {work.totalViews.toLocaleString()}
          </div>
        </div>
        <div className="glass-card p-6">
          <div className="text-xs text-slate-500 uppercase tracking-widest mb-2">总评论</div>
          <div className="text-3xl font-extrabold text-neon-purple tabular-nums">
            {work.totalComments.toLocaleString()}
          </div>
        </div>
        <div className="glass-card p-6">
          <div className="text-xs text-slate-500 uppercase tracking-widest mb-2">总分享</div>
          <div className="text-3xl font-extrabold text-neon-green tabular-nums">
            {work.totalShares.toLocaleString()}
          </div>
        </div>
      </div>
    </article>
  );
}
