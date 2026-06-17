'use client';
import { useState } from 'react';
import { Send, Check } from 'lucide-react';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 800));
    setSubmitted(true);
    setSubmitting(false);
  };

  return (
    <div className="px-6 py-12 max-w-5xl mx-auto">
      <h1 className="text-4xl font-extrabold neon-text mb-2">联系我们</h1>
      <p className="text-slate-400 mb-8">合作 · 商务 · 媒体咨询 · 团队招募</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 联系方式 */}
        <div className="glass-card p-8 space-y-5">
          <h2 className="text-xl font-bold mb-4">联系方式</h2>
          {[
            { icon: '✉', title: '邮箱', value: 'contact@mantuozhe.ai' },
            { icon: '☎', title: '电话', value: '+86 138-0000-0000' },
            { icon: '⌂', title: '地址', value: '北京市朝阳区望京 SOHO T2 1801' },
            { icon: '⏱', title: '工作时间', value: '周一至周五 10:00 - 19:00' },
            { icon: '💬', title: '微信', value: 'mantuozhe_ai' },
            { icon: '𝕏', title: '微博', value: '@漫托者Mantuozhe' }
          ].map(c => (
            <div key={c.title} className="flex gap-3">
              <div className="w-10 h-10 rounded-lg bg-neon-blue/10 border border-neon-blue/30 flex items-center justify-center text-lg flex-shrink-0">
                {c.icon}
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-200">{c.title}</div>
                <div className="text-sm text-slate-400">{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* 表单 */}
        <div className="glass-card p-8">
          {submitted ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-neon-green/20 flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-neon-green" />
              </div>
              <h3 className="text-xl font-bold mb-2">留言已发送</h3>
              <p className="text-slate-400 text-sm mb-4">我们会在 1-2 个工作日内回复您</p>
              <button onClick={() => { setSubmitted(false); setForm({ name: '', email: '', subject: '', message: '' }); }} className="btn-ghost">
                再发一条
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <h2 className="text-xl font-bold mb-4">发送留言</h2>
              <input
                type="text" required placeholder="您的姓名"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full bg-bg-0 border border-neon-blue/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/10"
              />
              <input
                type="email" required placeholder="您的邮箱"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full bg-bg-0 border border-neon-blue/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/10"
              />
              <input
                type="text" required placeholder="主题"
                value={form.subject}
                onChange={e => setForm({ ...form, subject: e.target.value })}
                className="w-full bg-bg-0 border border-neon-blue/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/10"
              />
              <textarea
                required placeholder="请输入您的留言..."
                value={form.message}
                onChange={e => setForm({ ...form, message: e.target.value })}
                rows={5}
                className="w-full bg-bg-0 border border-neon-blue/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/10 resize-none"
              />
              <button type="submit" disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2">
                <Send className="w-4 h-4" />
                {submitting ? '发送中...' : '发送留言'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
