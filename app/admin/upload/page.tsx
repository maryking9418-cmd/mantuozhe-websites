// 管理后台 - 数据上传页面(服务端)
import { AdminNav } from '@/components/AdminNav';
import { getCurrentAdmin } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { UploadManager } from './UploadManager';
import { UploadHistory } from './UploadHistory';
import { Upload, History as HistoryIcon, FileSpreadsheet } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function UploadPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect('/admin/login');

  return (
    <div className="min-h-screen bg-bg-0">
      <AdminNav username={admin.username || 'admin'} role={admin.role} />
      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-baseline justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Upload className="w-6 h-6 text-neon-blue" />
              数据上传管理
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              上传 Excel/CSV 文件,自动解析并更新主页面板数据看板内容
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 左:上传区 */}
          <div className="lg:col-span-2">
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileSpreadsheet className="w-4 h-4 text-neon-blue" />
                <span className="font-semibold text-sm">上传数据文件</span>
              </div>
              <UploadManager />
            </div>
          </div>

          {/* 右:历史记录 */}
          <div className="lg:col-span-1">
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <HistoryIcon className="w-4 h-4 text-neon-cyan" />
                <span className="font-semibold text-sm">上传历史</span>
              </div>
              <UploadHistory />
            </div>
          </div>
        </div>

        {/* 说明卡片 */}
        <div className="mt-5 glass-card p-5">
          <div className="text-sm font-semibold mb-3 text-neon-cyan">使用说明</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-400">
            <div>
              <div className="text-slate-300 font-semibold mb-1">① 准备文件</div>
              <p>下载模板,按格式填写作品标识(slug)、日期、各数据列。slug 必须是已存在的作品(如 fuxue-xing)。</p>
            </div>
            <div>
              <div className="text-slate-300 font-semibold mb-1">② 解析预览</div>
              <p>系统自动识别表头字段映射,展示前 10 行数据预览,标红所有错误行。确认无误后点击"确认导入"。</p>
            </div>
            <div>
              <div className="text-slate-300 font-semibold mb-1">③ 自动更新</div>
              <p>数据写入后,首页数据看板会实时刷新。可在"上传历史"中查看、筛选,并支持一键回滚到任意历史快照。</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
