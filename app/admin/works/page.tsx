import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';
import { prisma } from '@/lib/prisma';
import { WorksTable } from './WorksTable';

export const dynamic = 'force-dynamic';

export default async function AdminWorksPage() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');

  const works = await prisma.works.findMany({ orderBy: { totalViews: 'desc' } });

  return (
    <div className="min-h-screen">
      <AdminNav username={payload.username} role={payload.role} />
      <div className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-extrabold mb-1">作品库管理</h1>
        <p className="text-slate-400 text-sm mb-6">管理作品信息、批量操作、编辑/删除</p>
        <WorksTable works={works} />
      </div>
    </div>
  );
}
