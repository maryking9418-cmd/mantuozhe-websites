import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const team = await prisma.teamMembers.findMany({ orderBy: { createdAt: 'asc' } });
  const settings = await prisma.siteSettings.findMany();
  const settingMap = Object.fromEntries(settings.map(s => [s.id, s.value]));

  return (
    <div className="px-6 py-12 max-w-6xl mx-auto">
      {/* 公司介绍 */}
      <section className="mb-16">
        <h1 className="text-4xl font-extrabold neon-text mb-4">关于漫托者</h1>
        <div className="glass-card p-8 md:p-12">
          <p className="text-lg text-slate-300 leading-relaxed mb-4">
            <span className="text-neon-blue font-bold">漫托者(Mantuozhe)</span> 是一家专注于
            <span className="text-neon-cyan font-bold"> AI 漫剧创作与数据运营 </span>
            的科技公司,总部位于北京市朝阳区望京 SOHO。
          </p>
          <p className="text-slate-300 leading-relaxed mb-4">
            我们以领先的多模态生成技术驱动从脚本到分镜、从配音到后期的全流程智能化。
            自主研发的 MantoStudio 创作平台,集成 12 项核心 AI 模型,可在 24 小时内完成传统需要
            数周制作的 12 集漫剧内容。
          </p>
          <p className="text-slate-300 leading-relaxed">
            截至 2026 年 6 月,公司已上线 28 部作品,累计播放量突破 8600 万,
            覆盖玄幻、都市、科幻、悬疑、校园、美食六大题材,与多家头部视频平台达成战略合作。
          </p>
        </div>
      </section>

      {/* 核心数据 */}
      <section className="mb-16">
        <h2 className="text-2xl font-bold mb-6">公司核心数据</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: '作品数', value: '28', color: 'neon-blue' },
            { label: '总播放', value: '8600万+', color: 'neon-cyan' },
            { label: '总点赞', value: '120万+', color: 'neon-pink' },
            { label: '团队', value: '48', color: 'neon-purple' }
          ].map(k => (
            <div key={k.label} className="glass-card p-6 text-center">
              <div className={`text-3xl md:text-4xl font-extrabold text-${k.color} tabular-nums mb-2`}>
                {k.value}
              </div>
              <div className="text-xs text-slate-500 uppercase tracking-widest">{k.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 团队 */}
      <section>
        <h2 className="text-2xl font-bold mb-2">核心团队</h2>
        <p className="text-slate-400 mb-6 text-sm">48 位成员 · 来自顶尖科技与内容公司</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {team.map(t => (
            <div key={t.id} className="glass-card p-6 text-center hover:scale-[1.02] transition">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-neon-blue to-neon-purple mx-auto mb-3 flex items-center justify-center text-3xl font-bold">
                {t.name.charAt(0)}
              </div>
              <h3 className="font-bold text-base mb-1">{t.name}</h3>
              <p className="text-neon-cyan text-sm mb-2">{t.role}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{t.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 站点信息 */}
      <section className="mt-16 glass-card p-6 text-sm text-slate-400 text-center">
        <p>📍 {settingMap.site_address || '北京市朝阳区望京 SOHO T2 1801'}</p>
        <p className="mt-2">✉ {settingMap.site_email || 'contact@mantuozhe.ai'} · ☎ {settingMap.site_phone || '+86 138-0000-0000'}</p>
      </section>
    </div>
  );
}
