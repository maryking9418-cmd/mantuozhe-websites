import { redirect, notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';
import { prisma } from '@/lib/prisma';
import { formatDate, getDateRange } from '@/lib/utils';
import { StatsEditor } from './StatsEditor';

export const dynamic = 'force-dynamic';

export default async function WorkStatsPage({ params }: { params: { id: string } }) {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');

  const work = await prisma.works.findUnique({
    where: { id: params.id },
    include: { dailyStats: { orderBy: { date: 'desc' }, take: 30 } }
  });
  if (!work) notFound();

  const stats = work.dailyStats.map(s => ({
    date: formatDate(s.date),
    views: s.views,
    likes: s.likes,
    comments: s.comments,
    shares: s.shares
  })).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="min-h-screen">
      <AdminNav username={payload.username} role={payload.role} />
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold mb-1">{work.title} · 数据管理</h1>
          <p className="text-slate-400 text-sm">更新每日数据,系统会自动重新计算总数据</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: '总播放', value: work.totalViews.toLocaleString(), color: 'neon-blue' },
            { label: '总点赞', value: work.totalLikes.toLocaleString(), color: 'neon-pink' },
            { label: '总评论', value: work.totalComments.toLocaleString(), color: 'neon-purple' },
            { label: '总分享', value: work.totalShares.toLocaleString(), color: 'neon-green' }
          ].map(k => (
            <div key={k.label} className="glass-card p-4">
              <div className="text-xs text-slate-500 mb-1">{k.label}</div>
              <div className={`text-2xl font-extrabold text-${k.color} tabular-nums`}>{k.value}</div>
            </div>
          ))}
        </div>

        <StatsEditor workId={work.id} stats={stats} />
      </div>
    </div>
  );
}
