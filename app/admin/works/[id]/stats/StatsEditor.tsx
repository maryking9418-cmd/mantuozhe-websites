'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { Save } from 'lucide-react';

interface Stat {
  date: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
}

export function StatsEditor({ workId, stats }: { workId: string; stats: Stat[] }) {
  const router = useRouter();
  const [data, setData] = useState<Record<string, Stat>>(Object.fromEntries(stats.map(s => [s.date, s])));
  const [saving, setSaving] = useState<string | null>(null);

  const handleSave = async (date: string) => {
    const s = data[date];
    setSaving(date);
    const res = await fetch(`/api/works/${workId}/stats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workId, date, ...s })
    });
    if (res.ok) {
      router.refresh();
    } else {
      alert('保存失败');
    }
    setSaving(null);
  };

  return (
    <div className="space-y-2">
      {stats.length === 0 ? (
        <div className="text-center py-8 text-slate-500">暂无统计数据</div>
      ) : (
        stats.map(s => {
          const cur = data[s.date];
          return (
            <div key={s.date} className="glass-card p-3 flex flex-wrap items-center gap-3">
              <div className="font-mono text-sm text-slate-300 w-28">{s.date}</div>
              {(['views', 'likes', 'comments', 'shares'] as const).map(k => (
                <div key={k} className="flex flex-col">
                  <label className="text-xs text-slate-500 mb-0.5">
                    {k === 'views' ? '播放' : k === 'likes' ? '点赞' : k === 'comments' ? '评论' : '分享'}
                  </label>
                  <input
                    type="number" min={0} value={cur[k]}
                    onChange={e => setData({ ...data, [s.date]: { ...cur, [k]: parseInt(e.target.value) || 0 } })}
                    className="w-24 bg-bg-0 border border-neon-blue/15 rounded px-2 py-1 text-sm"
                  />
                </div>
              ))}
              <button
                onClick={() => handleSave(s.date)}
                disabled={saving === s.date}
                className="btn-primary !py-1.5 !px-3 !text-xs flex items-center gap-1 ml-auto"
              >
                <Save className="w-3 h-3" />
                {saving === s.date ? '...' : '保存'}
              </button>
            </div>
          );
        })
      )}
    </div>
  );
}
