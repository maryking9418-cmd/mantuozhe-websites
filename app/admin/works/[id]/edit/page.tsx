import { redirect, notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';
import { prisma } from '@/lib/prisma';
import { WorkForm } from '../../WorkForm';

export default async function EditWorkPage({ params }: { params: { id: string } }) {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');

  const work = await prisma.works.findUnique({ where: { id: params.id } });
  if (!work) notFound();

  return (
    <div className="min-h-screen">
      <AdminNav username={payload.username} role={payload.role} />
      <div className="max-w-5xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-extrabold mb-1">编辑作品</h1>
        <p className="text-slate-400 text-sm mb-6">{work.title}</p>
        <WorkForm initial={{ ...work, releaseDate: work.releaseDate.toISOString() }} />
      </div>
    </div>
  );
}
