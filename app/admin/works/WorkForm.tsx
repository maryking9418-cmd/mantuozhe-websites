'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const CATEGORIES = ['原创', '改编', '系列'];
const STATUSES = ['连载中', '已完结', '预告'];

export function WorkForm({ initial }: { initial?: any }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: initial?.title || '',
    slug: initial?.slug || '',
    coverImage: initial?.coverImage || '/covers/default.svg',
    description: initial?.description || '',
    category: initial?.category || '原创',
    status: initial?.status || '连载中',
    releaseDate: initial?.releaseDate ? new Date(initial.releaseDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
    rating: initial?.rating ?? 0,
    isFeatured: initial?.isFeatured ?? false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const url = initial ? `/api/works/${initial.id}` : '/api/works';
      const method = initial ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '保存失败');
      } else {
        router.push('/admin/works');
        router.refresh();
      }
    } catch {
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4 max-w-2xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="作品名称" required>
          <input
            type="text" required value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value, slug: form.slug || slugify(e.target.value) })}
            className="form-input"
          />
        </Field>
        <Field label="URL Slug" required>
          <input
            type="text" required value={form.slug}
            onChange={e => setForm({ ...form, slug: e.target.value })}
            className="form-input"
          />
        </Field>
      </div>

      <Field label="封面图 URL" required>
        <input
          type="text" required value={form.coverImage}
          onChange={e => setForm({ ...form, coverImage: e.target.value })}
          className="form-input"
        />
      </Field>

      <Field label="简介" required>
        <textarea
          required rows={4} value={form.description}
          onChange={e => setForm({ ...form, description: e.target.value })}
          className="form-input"
        />
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="分类" required>
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="form-input">
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="状态" required>
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="form-input">
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="评分">
          <input
            type="number" min={0} max={10} step={0.1} value={form.rating}
            onChange={e => setForm({ ...form, rating: parseFloat(e.target.value) || 0 })}
            className="form-input"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="上线日期" required>
          <input
            type="date" required value={form.releaseDate}
            onChange={e => setForm({ ...form, releaseDate: e.target.value })}
            className="form-input"
          />
        </Field>
        <Field label="首页推荐">
          <label className="flex items-center gap-2 h-10 cursor-pointer">
            <input
              type="checkbox" checked={form.isFeatured}
              onChange={e => setForm({ ...form, isFeatured: e.target.checked })}
              className="w-4 h-4 accent-neon-blue"
            />
            <span className="text-sm text-slate-300">在首页推荐</span>
          </label>
        </Field>
      </div>

      {error && <div className="bg-neon-pink/10 border border-neon-pink/30 text-neon-pink text-sm rounded-lg px-3 py-2">{error}</div>}

      <div className="flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? '保存中...' : (initial ? '更新' : '创建')}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-ghost">取消</button>
      </div>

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
    </form>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-slate-400 mb-1.5 font-semibold">
        {label}{required && <span className="text-neon-pink ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

function slugify(s: string) {
  return s.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}
