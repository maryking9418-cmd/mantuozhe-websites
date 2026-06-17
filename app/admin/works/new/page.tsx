import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';
import { WorkForm } from '../WorkForm';

export default async function NewWorkPage() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');

  return (
    <div className="min-h-screen">
      <AdminNav username={payload.username} role={payload.role} />
      <div className="max-w-5xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-extrabold mb-1">新增作品</h1>
        <p className="text-slate-400 text-sm mb-6">填写作品基本信息</p>
        <WorkForm />
      </div>
    </div>
  );
}
