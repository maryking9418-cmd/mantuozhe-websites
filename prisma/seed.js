// Prisma 种子脚本 - 初始化管理员账号、示例作品、团队成员、统计数据
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

function uuid() {
  return crypto.randomUUID();
}

function generateDailyStats(startDaysAgo, totalViews, totalLikes, totalComments, totalShares) {
  const stats = [];
  let remaining = totalViews;
  for (let i = startDaysAgo; i >= 0; i--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    // 末尾几天权重更大
    const baseFactor = 0.4 + (1 - i / startDaysAgo) * 0.6;
    const dayViews = i === 0
      ? Math.floor(remaining * 0.3)
      : Math.floor((remaining / (i + 1)) * baseFactor * (0.7 + Math.random() * 0.6));
    const v = Math.max(0, dayViews);
    remaining -= v;
    // 算力消耗: 基础消耗 + 播放量系数(单集 1.2 ~ 2.0 PFLOPS·h / 100 万次播放)
    // 用 7 天正弦波 + 随机扰动模拟工作负载(周末略高)
    const dow = date.getDay();
    const weekendBoost = (dow === 0 || dow === 6) ? 1.15 : 1.0;
    const baseCompute = 8 + Math.random() * 4;     // 8-12 PFLOPS·h 基础渲染消耗
    const viewCompute = (v / 10000) * (1.2 + Math.random() * 0.8) * weekendBoost;
    const computePower = Math.round((baseCompute + viewCompute) * 100) / 100;
    stats.push({
      id: uuid(),
      date,
      views: v,
      likes: Math.floor(v * (0.12 + Math.random() * 0.05)),
      comments: Math.floor(v * (0.02 + Math.random() * 0.02)),
      shares: Math.floor(v * (0.005 + Math.random() * 0.01)),
      computePower
    });
  }
  return stats;
}

async function main() {
  console.log('🌱 开始初始化数据库...');

  // 1. 清空旧数据
  await prisma.uploadHistory.deleteMany();
  await prisma.dataSnapshot.deleteMany();
  await prisma.dailyStats.deleteMany();
  await prisma.works.deleteMany();
  await prisma.teamMembers.deleteMany();
  await prisma.siteSettings.deleteMany();
  await prisma.admin.deleteMany();

  // 2. 创建管理员
  const passwordHash = await bcrypt.hash('admin123', 10);
  await prisma.admin.create({
    data: {
      username: 'admin',
      passwordHash,
      role: 'super_admin',
      displayName: '系统管理员'
    }
  });
  await prisma.admin.create({
    data: {
      username: 'editor',
      passwordHash: await bcrypt.hash('editor123', 10),
      role: 'admin',
      displayName: '内容编辑'
    }
  });
  console.log('✅ 管理员账号: admin / admin123 (super_admin) · editor / editor123 (admin)');

  // 3. 创建作品
  const worksData = [
    {
      title: '覆雪行', slug: 'fuxue-xing', category: '原创', status: '连载中',
      description: '少年剑客行走北境,揭开千年雪原之下的阴谋。AI 漫剧年度口碑之作,已更新 18 集。',
      coverImage: '/covers/fuxue.svg', releaseDate: new Date('2025-12-01'),
      totalViews: 2890000, totalLikes: 412000, totalComments: 89000, totalShares: 45000,
      rating: 9.2, isFeatured: true
    },
    {
      title: '坟头老柳', slug: 'fentou-laoliu', category: '原创', status: '连载中',
      description: '都市怪谈 + 民俗悬疑,改编自网络爆款小说。',
      coverImage: '/covers/fentou.svg', releaseDate: new Date('2026-01-15'),
      totalViews: 1850000, totalLikes: 287000, totalComments: 62000, totalShares: 31000,
      rating: 8.9, isFeatured: true
    },
    {
      title: '山海经', slug: 'shanhai-jing', category: '改编', status: '已完结',
      description: '上古神话宇宙,24 集动画短剧,累计播放 1230 万。',
      coverImage: '/covers/shanhai.svg', releaseDate: new Date('2025-08-10'),
      totalViews: 1230000, totalLikes: 195000, totalComments: 41000, totalShares: 22000,
      rating: 9.5, isFeatured: true
    },
    {
      title: '这个妖怪不好吃', slug: 'yaoguai-buhaochi', category: '原创', status: '连载中',
      description: '治愈系美食妖怪轻喜剧,每周三、周日更新。',
      coverImage: '/covers/yaoguai.svg', releaseDate: new Date('2026-03-01'),
      totalViews: 980000, totalLikes: 156000, totalComments: 33000, totalShares: 18000,
      rating: 8.7, isFeatured: true
    },
    {
      title: '吊兰花开时', slug: 'diaolan-hua', category: '原创', status: '预告',
      description: '校园治愈成长故事,2026 Q3 上线。',
      coverImage: '/covers/diaolan.svg', releaseDate: new Date('2026-08-15'),
      totalViews: 0, totalLikes: 0, totalComments: 0, totalShares: 0,
      rating: 0, isFeatured: false
    },
    {
      title: '天才御兽师', slug: 'tiancai-yushou', category: '系列', status: '连载中',
      description: '少年御兽 × 都市冒险,首季 12 集。',
      coverImage: '/covers/yushou.svg', releaseDate: new Date('2026-02-20'),
      totalViews: 645000, totalLikes: 98000, totalComments: 21000, totalShares: 11000,
      rating: 8.5, isFeatured: true
    },
    {
      title: '量子心跳', slug: 'liangzi-xintiao', category: '原创', status: '连载中',
      description: '科幻恋爱题材,平行宇宙的相遇与重逢。',
      coverImage: '/covers/liangzi.svg', releaseDate: new Date('2026-04-10'),
      totalViews: 425000, totalLikes: 68000, totalComments: 14000, totalShares: 7000,
      rating: 8.3, isFeatured: false
    },
    {
      title: '九州缥缈录', slug: 'jiuzhou-piaomiao', category: '改编', status: '已完结',
      description: '史诗奇幻系列,8 集完结,豆瓣 8.7 分。',
      coverImage: '/covers/jiuzhou.svg', releaseDate: new Date('2025-06-01'),
      totalViews: 1100000, totalLikes: 178000, totalComments: 38000, totalShares: 19000,
      rating: 8.7, isFeatured: false
    }
  ];

  for (const w of worksData) {
    const work = await prisma.works.create({ data: w });
    // 生成 30 天的统计数据
    const stats = generateDailyStats(30, w.totalViews, w.totalLikes, w.totalComments, w.totalShares);
    for (const s of stats) {
      await prisma.dailyStats.create({
        data: { ...s, workId: work.id }
      });
    }
  }
  console.log(`✅ 创建 ${worksData.length} 部作品 + 每日统计数据`);

  // 4. 团队成员
  const teamData = [
    { name: '陈墨之', role: 'CEO / 创始人', avatar: '/avatars/chen.svg',
      bio: '前字节跳动 AI 产品负责人,清华大学计算机博士。' },
    { name: '林诗韵', role: 'CTO / 联创', avatar: '/avatars/lin.svg',
      bio: '前商汤科技研究员,多模态大模型领域专家。' },
    { name: '苏野', role: '首席内容官', avatar: '/avatars/su.svg',
      bio: '前光线传媒内容总监,10 年动漫行业经验。' },
    { name: '周深蓝', role: 'AI 算法负责人', avatar: '/avatars/zhou.svg',
      bio: '前阿里达摩院 AIGC 团队,主导多个开源项目。' },
    { name: '叶知秋', role: '运营总监', avatar: '/avatars/ye.svg',
      bio: '前 B 站动漫频道主编,擅长用户增长。' },
    { name: '夏沐之', role: '商务总监', avatar: '/avatars/xia.svg',
      bio: '前腾讯视频商务,主导多部 S 级项目。' },
    { name: '韩雪松', role: '技术总监', avatar: '/avatars/han.svg',
      bio: '前美团基础架构,擅长高并发系统。' },
    { name: '白川', role: '设计总监', avatar: '/avatars/bai.svg',
      bio: '前米哈游角色设计师,代表作品获国际奖项。' }
  ];
  for (const t of teamData) {
    await prisma.teamMembers.create({ data: t });
  }
  console.log(`✅ 创建 ${teamData.length} 位团队成员`);

  // 5. 站点设置
  const settings = [
    { id: 'site_title', value: '漫托者 Mantuozhe · AI 漫剧创作平台' },
    { id: 'site_description', value: '用 AI 重新定义漫剧内容生产' },
    { id: 'site_email', value: 'contact@mantuozhe.ai' },
    { id: 'site_phone', value: '+86 138-0000-0000' },
    { id: 'site_address', value: '北京市朝阳区望京 SOHO T2 1801' },
    { id: 'site_icp', value: '京ICP备 2026000001号' },
    { id: 'site_wechat', value: 'mantuozhe_ai' }
  ];
  for (const s of settings) {
    await prisma.siteSettings.create({ data: s });
  }
  console.log('✅ 站点设置已写入');

  console.log('\n🎉 数据库初始化完成!');
  console.log('📌 默认管理员账号: admin / admin123');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
