import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyAdminToken, AUTH_COOKIE_NAME } from '@/lib/auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // 跳过登录页的检查
  // 简单实现:在 layout 层面让 children 自己处理
  return <>{children}</>;
}

export async function requireAdmin() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect('/admin/login');
  return payload;
}
