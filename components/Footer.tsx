export function Footer() {
  return (
    <footer className="border-t border-neon-blue/10 mt-20 py-10 text-center text-slate-500 text-sm">
      <div className="text-lg font-extrabold mb-3">
        <span className="text-neon-blue">◢</span>
        <span className="ml-1 bg-gradient-to-r from-neon-blue to-neon-purple bg-clip-text text-transparent">
          MANTUOZHE
        </span>
      </div>
      <p>© 2026 漫托者科技 · AI 漫剧创作平台 · 京ICP备 2026000001号</p>
      <p className="mt-2 text-xs">Powered by Next.js 14 · Prisma · Recharts · Tailwind CSS</p>
    </footer>
  );
}
