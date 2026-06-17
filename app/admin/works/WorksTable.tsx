'use client';
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Edit, Trash2, BarChart3, ExternalLink, Plus } from 'lucide-react';

interface Work {
  id: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  rating: number;
  totalViews: number;
  totalLikes: number;
  isFeatured: boolean;
  releaseDate: string;
}

export function WorksTable({ works }: { works: Work[] }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const allChecked = useMemo(() => works.length > 0 && selected.size === works.length, [works, selected]);
  const someChecked = useMemo(() => selected.size > 0 && selected.size < works.length, [selected, works]);

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 2500);
  };

  const toggleAll = () => {
    if (allChecked) setSelected(new Set());
    else setSelected(new Set(works.map(w => w.id)));
  };

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`确认删除「${title}」?\n\n该操作不可恢复!`)) return;
    setDeleting(id);
    const res = await fetch(`/api/works/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('success', `已删除「${title}」`);
      const next = new Set(selected); next.delete(id); setSelected(next);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast('error', data.error || '删除失败');
    }
    setDeleting(null);
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(`确认批量删除选中的 ${selected.size} 部作品?\n\n该操作不可恢复!`)) return;
    setBulkBusy(true);
    let ok = 0; let fail = 0;
    for (const id of Array.from(selected)) {
      const res = await fetch(`/api/works/${id}`, { method: 'DELETE' });
      if (res.ok) ok++; else fail++;
    }
    setBulkBusy(false);
    setSelected(new Set());
    showToast(fail === 0 ? 'success' : 'info', `批量删除完成:成功 ${ok} 部${fail > 0 ? `,失败 ${fail} 部` : ''}`);
    router.refresh();
  };

  return (
    <div>
      {/* 工具栏 */}
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div className="text-sm text-slate-400">
          共 <span className="text-neon-cyan font-bold">{works.length}</span> 部作品
          {selected.size > 0 && (
            <span className="ml-3 text-amber-400">
              · 已选 <span className="font-bold">{selected.size}</span> 部
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              disabled={bulkBusy}
              className="px-3 py-1.5 bg-neon-pink/10 border border-neon-pink/40 text-neon-pink rounded text-sm flex items-center gap-1.5 hover:bg-neon-pink/20 disabled:opacity-50"
            >
              {bulkBusy ? <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              批量删除
            </button>
          )}
          <Link href="/admin/works/new" className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" /> 新增作品
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto glass-card">
        <table className="w-full text-sm">
          <thead className="bg-bg-2 text-xs text-slate-400 uppercase">
            <tr>
              <th className="p-3 w-10 text-left">
                <input
                  type="checkbox"
                  checked={allChecked}
                  ref={(el) => { if (el) el.indeterminate = someChecked; }}
                  onChange={toggleAll}
                  className="w-4 h-4 accent-neon-blue cursor-pointer"
                />
              </th>
              <th className="text-left p-3">作品</th>
              <th className="text-left p-3">分类</th>
              <th className="text-left p-3">状态</th>
              <th className="text-right p-3">播放</th>
              <th className="text-right p-3">点赞</th>
              <th className="text-right p-3">评分</th>
              <th className="text-left p-3">推荐</th>
              <th className="text-left p-3">上线日期</th>
              <th className="text-right p-3 min-w-[180px]">操作</th>
            </tr>
          </thead>
          <tbody>
            {works.map(w => (
              <tr key={w.id} className={`border-t border-neon-blue/10 hover:bg-bg-2/50 ${selected.has(w.id) ? 'bg-neon-blue/5' : ''}`}>
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selected.has(w.id)}
                    onChange={() => toggleOne(w.id)}
                    className="w-4 h-4 accent-neon-blue cursor-pointer"
                  />
                </td>
                <td className="p-3">
                  <div className="font-semibold text-slate-200">{w.title}</div>
                  <div className="text-xs text-slate-500">/{w.slug}</div>
                </td>
                <td className="p-3"><span className="badge">{w.category}</span></td>
                <td className="p-3">
                  <span className={`badge ${w.status === '已完结' ? 'badge-green' : w.status === '预告' ? 'badge-purple' : 'badge-pink'}`}>
                    {w.status}
                  </span>
                </td>
                <td className="p-3 text-right tabular-nums text-neon-blue">{(w.totalViews / 10000).toFixed(1)}万</td>
                <td className="p-3 text-right tabular-nums text-neon-pink">{(w.totalLikes / 10000).toFixed(1)}万</td>
                <td className="p-3 text-right tabular-nums text-neon-cyan">{w.rating.toFixed(1)}</td>
                <td className="p-3">{w.isFeatured ? '⭐' : '—'}</td>
                <td className="p-3 text-xs text-slate-400">{formatDate(w.releaseDate)}</td>
                <td className="p-3">
                  <div className="flex justify-end gap-1">
                    <Link href={`/works/${w.slug}`} target="_blank" className="px-2 py-1 hover:bg-bg-1 rounded text-xs text-slate-400 flex items-center gap-1" title="前台预览">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <Link href={`/admin/works/${w.id}/edit`} className="px-2 py-1 hover:bg-neon-blue/10 rounded text-xs text-neon-blue flex items-center gap-1" title="编辑">
                      <Edit className="w-3.5 h-3.5" /> 编辑
                    </Link>
                    <Link href={`/admin/works/${w.id}/stats`} className="px-2 py-1 hover:bg-neon-cyan/10 rounded text-xs text-neon-cyan flex items-center gap-1" title="数据管理">
                      <BarChart3 className="w-3.5 h-3.5" /> 数据
                    </Link>
                    <button
                      onClick={() => handleDelete(w.id, w.title)}
                      disabled={deleting === w.id}
                      className="px-2 py-1 hover:bg-neon-pink/10 rounded text-xs text-neon-pink flex items-center gap-1 disabled:opacity-50"
                      title="删除"
                    >
                      {deleting === w.id ? <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {works.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            暂无作品,点击右上角"新增作品"开始创建
          </div>
        )}
      </div>

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg shadow-2xl border text-sm font-medium ${
          toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' :
          toast.type === 'error' ? 'bg-neon-pink/10 border-neon-pink/40 text-neon-pink' :
          'bg-neon-blue/10 border-neon-blue/40 text-neon-blue'
        }`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

function formatDate(d: string) {
  return new Date(d).toISOString().slice(0, 10);
}
