'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Edit3, Star, X, Save } from 'lucide-react';

interface Member {
  id: string;
  name: string;
  role: string;
  avatar: string;
  bio: string;
  isCore: boolean;
  department: string;
  email: string;
  createdAt?: string;
}

export function TeamManager({ initial }: { initial: Member[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-slate-400">
          共 <span className="text-neon-cyan font-bold">{initial.length}</span> 位成员 ·
          核心 <span className="text-amber-400 font-bold">{initial.filter(m => m.isCore).length}</span> 位
        </div>
        {!adding && !editing && (
          <button onClick={() => setAdding(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> 新增成员
          </button>
        )}
      </div>

      {(adding || editing) && (
        <MemberForm
          mode={editing ? 'edit' : 'create'}
          initial={editing || undefined}
          onCancel={() => { setAdding(false); setEditing(null); }}
          onSuccess={(msg) => {
            setAdding(false);
            setEditing(null);
            showToast('success', msg);
            router.refresh();
          }}
          onError={(msg) => showToast('error', msg)}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {initial.map(t => (
          <div key={t.id} className="glass-card p-5 text-center relative group">
            {/* 核心成员徽标 */}
            {t.isCore && (
              <div className="absolute top-2 right-2 bg-amber-500/20 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <Star className="w-3 h-3 fill-current" /> 核心
              </div>
            )}

            {/* 操作按钮 (hover 显示) */}
            <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
              <button
                onClick={() => setEditing(t)}
                className="p-1.5 bg-bg-1/80 hover:bg-neon-blue/20 rounded text-neon-blue"
                title="编辑"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleDelete(t, router, setBusyId, showToast)}
                disabled={busyId === t.id}
                className="p-1.5 bg-bg-1/80 hover:bg-neon-pink/20 rounded text-neon-pink disabled:opacity-50"
                title="删除"
              >
                {busyId === t.id ? (
                  <span className="block w-3.5 h-3.5 border-2 border-neon-pink border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-neon-blue to-neon-purple mx-auto mb-3 flex items-center justify-center text-2xl font-bold">
              {t.name.charAt(0)}
            </div>
            <h3 className="font-bold">{t.name}</h3>
            <p className="text-neon-cyan text-sm mb-1">{t.role}</p>
            {t.department && (
              <p className="text-[11px] text-slate-500 mb-1">{t.department}</p>
            )}
            <p className="text-xs text-slate-400 line-clamp-2 mt-2">{t.bio}</p>
          </div>
        ))}
      </div>

      {initial.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          暂无成员,点击右上角"新增成员"开始组建团队
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg shadow-2xl border text-sm font-medium ${
          toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' :
          toast.type === 'error' ? 'bg-neon-pink/10 border-neon-pink/40 text-neon-pink' :
          'bg-neon-blue/10 border-neon-blue/40 text-neon-blue'
        }`}>
          {toast.text}
        </div>
      )}

      <style jsx>{`
        .form-input {
          width: 100%;
          background: #05050f;
          border: 1px solid rgba(0, 212, 255, 0.15);
          border-radius: 8px;
          padding: 10px 14px;
          color: #f1f5f9;
          font-size: 14px;
          font-family: inherit;
        }
        .form-input:focus { outline: none; border-color: #00d4ff; box-shadow: 0 0 0 3px rgba(0, 212, 255, 0.1); }
      `}</style>
    </div>
  );
}

function MemberForm({
  mode,
  initial,
  onCancel,
  onSuccess,
  onError
}: {
  mode: 'create' | 'edit';
  initial?: Member;
  onCancel: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    role: initial?.role || '',
    avatar: initial?.avatar || '/avatars/default.svg',
    bio: initial?.bio || '',
    isCore: initial?.isCore || false,
    department: initial?.department || '',
    email: initial?.email || ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = mode === 'edit' ? `/api/team/${initial!.id}` : '/api/team';
      const method = mode === 'edit' ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || '保存失败');
        return;
      }
      onSuccess(mode === 'edit' ? `已更新「${form.name}」` : `已新增「${form.name}」`);
    } catch {
      onError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card p-5 mb-4 space-y-3 border-2 border-neon-blue/30">
      <div className="flex items-center justify-between">
        <h3 className="font-bold flex items-center gap-2">
          {mode === 'edit' ? <Edit3 className="w-4 h-4 text-neon-blue" /> : <Plus className="w-4 h-4 text-neon-blue" />}
          {mode === 'edit' ? '编辑团队成员' : '新增团队成员'}
        </h3>
        <button type="button" onClick={onCancel} className="text-slate-500 hover:text-slate-300">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input type="text" required placeholder="姓名 *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="form-input" />
        <input type="text" required placeholder="职位 *" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="form-input" />
        <input type="text" placeholder="部门" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="form-input" />
        <input type="email" placeholder="邮箱" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="form-input" />
        <input type="text" placeholder="头像 URL" value={form.avatar} onChange={e => setForm({ ...form, avatar: e.target.value })} className="form-input md:col-span-2" />
      </div>
      <textarea required rows={3} placeholder="个人简介 *" value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} className="form-input" />

      <label className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-amber-500/5">
        <input
          type="checkbox"
          checked={form.isCore}
          onChange={e => setForm({ ...form, isCore: e.target.checked })}
          className="w-4 h-4 accent-amber-500"
        />
        <Star className={`w-4 h-4 ${form.isCore ? 'text-amber-400 fill-current' : 'text-slate-500'}`} />
        <span className="text-sm text-slate-300">标记为<strong className="text-amber-400"> 核心成员 </strong>(首页会优先展示)</span>
      </label>

      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
          {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> :
            mode === 'edit' ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {loading ? '保存中...' : (mode === 'edit' ? '保存修改' : '添加成员')}
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost">取消</button>
      </div>
    </form>
  );
}

async function handleDelete(
  m: Member,
  router: ReturnType<typeof useRouter>,
  setBusyId: (id: string | null) => void,
  showToast: (type: 'success' | 'error' | 'info', text: string) => void
) {
  if (!confirm(`确认删除「${m.name}」?\n\n该操作不可恢复!`)) return;

  setBusyId(m.id);
  let cascade = false;
  try {
    let res = await fetch(`/api/team/${m.id}`, { method: 'DELETE' });
    let data = await res.json();

    // 409 = 有消耗记录,询问是否级联删除
    if (res.status === 409 && data.code === 'HAS_CONSUMPTIONS') {
      const ok = confirm(
        `「${m.name}」有 ${data.consumptionCount} 条算力消耗记录。\n\n` +
        `点击"确定"→ 一并删除成员及其所有消耗记录\n` +
        `点击"取消"→ 保留记录,取消删除`
      );
      if (!ok) {
        showToast('info', '已取消删除');
        return;
      }
      cascade = true;
      res = await fetch(`/api/team/${m.id}?cascade=true`, { method: 'DELETE' });
      data = await res.json();
    }

    if (!res.ok) {
      showToast('error', data.error || '删除失败');
      return;
    }
    showToast('success', cascade ? `已删除「${m.name}」及其 ${data.deletedConsumptions} 条消耗记录` : `已删除「${m.name}」`);
    router.refresh();
  } catch {
    showToast('error', '网络错误');
  } finally {
    setBusyId(null);
  }
}
