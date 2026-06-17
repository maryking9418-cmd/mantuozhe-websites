# 漫托者 Mantuozhe · AI 漫剧官方网站

> 用 AI 重新定义漫剧内容生产 — 漫托者科技官方展示平台与数据管理后台

## 项目特性

- ⚡ **Next.js 14 App Router** - 最新服务端组件架构
- 🎨 **深色科技数据风** UI - 霓虹蓝/紫/青配色,完全响应式
- 📊 **数据看板** - Recharts 可视化,KPI / 趋势图 / 状态分布 / 排行榜 / 当月算力消耗
- 🔐 **JWT 认证** - jose 加密 + httpOnly cookie,super_admin/admin 角色分级
- 🗄️ **Prisma + SQLite** - 7 张表完整关系模型
- 🎭 **完整后台** - 作品 CRUD / 数据管理 / 团队管理 / 数据中心
- 📤 **数据上传模块** - 拖拽上传 Excel/CSV,字段自动映射,解析预览,错误高亮,完整历史记录,一键回滚
- 🌓 **科技风单 HTML 预览** - `index.html` 可独立运行

## 项目结构

```
mantuozhe-website/
├── index.html                # 单 HTML 预览版(纯 SVG,无依赖)
├── app/
│   ├── (public)/             # 公开页面分组
│   │   ├── page.tsx          # 首页
│   │   ├── works/            # 作品列表 & 详情
│   │   ├── about/            # 关于我们
│   │   └── contact/          # 联系我们
│   ├── admin/                # 管理后台
│   │   ├── login/            # 登录
│   │   ├── page.tsx          # 仪表盘
│   │   ├── works/            # 作品 CRUD
│   │   ├── team/             # 团队管理
│   │   └── data/             # 数据中心
│   └── api/                  # API 路由
├── components/               # 公共组件
├── lib/                      # 工具库 (prisma / auth / utils)
├── prisma/
│   ├── schema.prisma         # 数据库模型
│   └── seed.js               # 种子数据
└── public/                   # 静态资源
```

## 数据模型

| 模型 | 字段 |
|------|------|
| **Works** | title, slug, coverImage, description, category, status, releaseDate, totalViews/Likes/Comments/Shares, rating, isFeatured |
| **DailyStats** | workId, date, views, likes, comments, shares |
| **TeamMembers** | name, role, avatar, bio |
| **SiteSettings** | key-value 站点配置 |
| **Admin** | username, passwordHash, lastLoginAt |

## 快速开始

### 1. 安装依赖

```bash
cd mantuozhe-website
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 修改 JWT_SECRET 为一个长随机字符串
```

### 3. 初始化数据库 + Seed

```bash
npx prisma generate
npx prisma db push
node prisma/seed.js
```

### 4. 启动开发服务器

```bash
npm run dev
# 访问 http://localhost:3000
```

## 默认账号

- 用户名: `admin`
- 密码: `admin123`
- 副账号(普通管理员):`editor` / `editor123`

## 路由

### 公开页面
- `/` 首页(数据看板 + 推荐作品)
- `/works` 作品列表(支持筛选/排序)
- `/works/[slug]` 作品详情(独立数据仪表盘)
- `/about` 关于我们
- `/contact` 联系我们

### 管理后台
- `/admin/login` 登录
- `/admin` 控制台
- `/admin/upload` **数据上传管理**(拖拽上传 + 解析预览 + 历史 + 回滚)
- `/admin/works` 作品管理
- `/admin/works/new` 新增作品
- `/admin/works/[id]/edit` 编辑作品
- `/admin/works/[id]/stats` 数据管理
- `/admin/team` 团队管理
- `/admin/data` 数据中心

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Next.js 14.2 (App Router) |
| 语言 | TypeScript 5.6 |
| 样式 | Tailwind CSS 3.4 |
| 数据库 | SQLite + Prisma 5.22 |
| 认证 | jose (JWT) + bcryptjs |
| 图表 | Recharts 2.13 |
| 图标 | Lucide React |
| 字体 | Inter + Noto Sans SC |

## 单 HTML 预览

`index.html` 是独立可运行的预览版,完全使用纯 SVG 动画,无任何依赖,
双击即可在浏览器中打开查看首页效果。

## 部署

### 本地构建

```bash
npm run build
npm run start
```

### Docker 化(预留)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm install && npx prisma generate && npx prisma db push && node prisma/seed.js
EXPOSE 3000
CMD ["npm", "start"]
```

## License

© 2026 漫托者科技 · AI 漫剧创作平台 · 京ICP备 2026000001号
