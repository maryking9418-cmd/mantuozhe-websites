import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

async function getWorks() {
  return await prisma.works.findMany({
    orderBy: { totalViews: 'desc' }
  });
}

export default async function WorksPage({
  searchParams
}: {
  searchParams: { category?: string; status?: string; sort?: string }
}) {
  let works = await getWorks();

  // 筛选
  if (searchParams.category && searchParams.category !== 'all') {
    works = works.filter(w => w.category === searchParams.category);
  }
  if (searchParams.status && searchParams.status !== 'all') {
    works = works.filter(w => w.status === searchParams.status);
  }
  // 排序
  switch (searchParams.sort) {
    case 'rating': works = works.sort((a, b) => b.rating - a.rating); break;
    case 'latest': works = works.sort((a, b) => b.releaseDate.getTime() - a.releaseDate.getTime()); break;
    case 'hot':
    default: works = works.sort((a, b) => b.totalViews - a.totalViews);
  }

  const categories = ['all', '原创', '改编', '系列'];
  const statuses = ['all', '连载中', '已完结', '预告'];
  const sorts = [
    { key: 'hot', label: '热度' },
    { key: 'rating', label: '评分' },
    { key: 'latest', label: '最新' }
  ];

  return (
    <section className="px-6 py-12 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold neon-text mb-2">作品库</h1>
        <p className="text-slate-400">共 {works.length} 部作品 · 数据实时更新</p>
      </div>

      {/* 筛选器 */}
      <div className="glass-card p-4 mb-6 flex flex-wrap gap-4 items-center text-sm">
        <FilterGroup label="分类" options={categories} paramKey="category" current={searchParams.category || 'all'} />
        <FilterGroup label="状态" options={statuses} paramKey="status" current={searchParams.status || 'all'} />
        <FilterGroup label="排序" options={sorts.map(s => s.key)} labels={sorts.map(s => s.label)} paramKey="sort" current={searchParams.sort || 'hot'} />
      </div>

      {/* 列表 */}
      {works.length === 0 ? (
        <div className="text-center py-20 text-slate-500">没有符合条件的作品</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {works.map(w => (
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
                <div className="flex justify-between items-center pt-3 border-t border-neon-blue/10 text-xs text-slate-400">
                  <span>{formatDate(w.releaseDate)} 上线</span>
                  <span>评分 <b className="text-neon-cyan">{w.rating.toFixed(1)}</b></span>
                </div>
                <div className="flex gap-4 mt-2 text-xs text-slate-400">
                  <span>播放 <b className="text-slate-200">{(w.totalViews / 10000).toFixed(1)}万</b></span>
                  <span>点赞 <b className="text-slate-200">{(w.totalLikes / 10000).toFixed(1)}万</b></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function FilterGroup({
  label, options, labels, paramKey, current
}: {
  label: string;
  options: string[];
  labels?: string[];
  paramKey: string;
  current: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-500">{label}:</span>
      <div className="flex gap-1">
        {options.map((opt, i) => {
          const isActive = opt === current;
          const display = labels ? labels[i] : opt === 'all' ? '全部' : opt;
          return (
            <Link
              key={opt}
              href={`/works?${paramKey}=${opt}`}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                isActive
                  ? 'bg-gradient-to-r from-neon-blue to-neon-purple text-white'
                  : 'bg-bg-2 text-slate-400 hover:text-neon-blue'
              }`}
            >
              {display}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
