'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, User, Eye, EyeOff } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '登录失败');
      } else {
        router.push('/admin');
        router.refresh();
      }
    } catch {
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-block px-4 py-1.5 rounded-full bg-neon-blue/10 border border-neon-blue/30 text-neon-blue text-xs font-semibold mb-4">
            ADMIN PORTAL
          </div>
          <h1 className="text-3xl font-extrabold neon-text mb-2">漫托者管理后台</h1>
          <p className="text-slate-400 text-sm">请使用管理员账号登录</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-8 space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-2 font-semibold">用户名</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text" value={username} onChange={e => setUsername(e.target.value)} required
                className="w-full bg-bg-0 border border-neon-blue/15 rounded-lg pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-2 font-semibold">密码</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required
                className="w-full bg-bg-0 border border-neon-blue/15 rounded-lg pl-10 pr-10 py-3 text-sm focus:outline-none focus:border-neon-blue focus:ring-2 focus:ring-neon-blue/10"
              />
              <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-neon-blue">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-neon-pink/10 border border-neon-pink/30 text-neon-pink text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? '登录中...' : '登录'}
          </button>

          <div className="text-xs text-slate-500 text-center pt-2 border-t border-neon-blue/10">
            默认账号: <code className="text-neon-cyan">admin</code> / <code className="text-neon-cyan">admin123</code>
          </div>
        </form>

        <div className="text-center mt-6">
          <a href="/" className="text-sm text-slate-500 hover:text-neon-blue">← 返回前台</a>
        </div>
      </div>
    </div>
  );
}
