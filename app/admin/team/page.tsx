import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';
import { prisma } from '@/lib/prisma';
import { TeamManager } from './TeamManager';

export const dynamic = 'force-dynamic';

export default async function AdminTeamPage() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');

  const team = await prisma.teamMembers.findMany({ orderBy: { createdAt: 'asc' } });

  return (
    <div className="min-h-screen">
      <AdminNav username={payload.username} role={payload.role} />
      <div className="max-w-5xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-extrabold mb-1">团队管理</h1>
        <p className="text-slate-400 text-sm mb-6">共 {team.length} 位成员</p>
        <TeamManager initial={team} />
      </div>
    </div>
  );
}
