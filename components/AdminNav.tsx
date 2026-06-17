'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Film, Users, Settings, LogOut, Database, BarChart3, Upload, Shield } from 'lucide-react';

const links = [
  { href: '/admin', label: '仪表盘', icon: LayoutDashboard },
  { href: '/admin/upload', label: '数据上传', icon: Upload },
  { href: '/admin/works', label: '作品管理', icon: Film },
  { href: '/admin/team', label: '团队管理', icon: Users },
  { href: '/admin/data', label: '数据中心', icon: Database }
];

export function AdminNav({ username, role }: { username: string; role?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  const isSuperAdmin = role === 'super_admin';

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-bg-0/80 border-b border-neon-blue/10">
      <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-8">
          <Link href="/admin" className="text-lg font-extrabold">
            <span className="text-neon-blue">◢</span>
            <span className="ml-1 bg-gradient-to-r from-neon-blue to-neon-purple bg-clip-text text-transparent">
              MANTUOZHE · Admin
            </span>
          </Link>
          <div className="hidden md:flex gap-1">
            {links.map(l => {
              const Icon = l.icon;
              const active = pathname === l.href || (l.href !== '/admin' && pathname.startsWith(l.href));
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-neon-blue/20 to-neon-purple/20 text-neon-blue'
                      : 'text-slate-400 hover:text-neon-blue hover:bg-bg-2'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {l.label}
                </Link>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm text-slate-400 hover:text-neon-blue">前台</Link>
          <span className="text-sm text-slate-300 flex items-center gap-1">
            {isSuperAdmin && <Shield className="w-3.5 h-3.5 text-amber-400" />}
            👤 {username}
          </span>
          <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-slate-400 hover:text-neon-pink">
            <LogOut className="w-4 h-4" /> 退出
          </button>
        </div>
      </div>
    </nav>
  );
}
