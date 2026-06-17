import Link from 'next/link';

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-bg-0/60 border-b border-neon-blue/10">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        <Link href="/" className="text-xl font-extrabold tracking-wide">
          <span className="text-neon-blue">◢</span>
          <span className="ml-1 bg-gradient-to-r from-neon-blue to-neon-purple bg-clip-text text-transparent">
            MANTUOZHE
          </span>
        </Link>
        <div className="flex items-center gap-7">
          <Link href="/" className="text-sm text-slate-400 hover:text-neon-blue transition">首页</Link>
          <Link href="/works" className="text-sm text-slate-400 hover:text-neon-blue transition">作品</Link>
          <Link href="/about" className="text-sm text-slate-400 hover:text-neon-blue transition">团队</Link>
          <Link href="/contact" className="text-sm text-slate-400 hover:text-neon-blue transition">联系</Link>
          <Link href="/admin" className="btn-primary !py-2 !px-4 !text-sm">管理后台</Link>
        </div>
      </div>
    </nav>
  );
}
