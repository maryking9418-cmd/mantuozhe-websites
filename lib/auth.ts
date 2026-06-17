// JWT 认证工具 - 使用 jose 库
import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'mantuozhe-default-secret-change-in-production'
);

export interface AdminTokenPayload {
  adminId: string;
  username: string;
  role: string;
  displayName?: string;
}

export async function signAdminToken(payload: AdminTokenPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET);
}

export async function verifyAdminToken(token: string): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return {
      adminId: payload.adminId as string,
      username: payload.username as string,
      role: (payload.role as string) || 'admin',
      displayName: payload.displayName as string | undefined
    };
  } catch {
    return null;
  }
}

export const AUTH_COOKIE_NAME = 'mantuozhe_admin_token';

// 从请求中提取 token:优先 Authorization: Bearer,回退到 cookie
async function extractToken(): Promise<string | null> {
  try {
    const auth = headers().get('authorization');
    if (auth && auth.toLowerCase().startsWith('bearer ')) {
      const t = auth.slice(7).trim();
      if (t) return t;
    }
  } catch {}
  try {
    const c = cookies().get(AUTH_COOKIE_NAME)?.value;
    if (c) return c;
  } catch {}
  return null;
}

// 服务端鉴权 - 返回当前登录管理员或 null
export async function getCurrentAdmin(): Promise<AdminTokenPayload | null> {
  const token = await extractToken();
  if (!token) return null;
  return await verifyAdminToken(token);
}

// 服务端鉴权 - 强制要求登录(API 用)
export async function requireAdmin(): Promise<AdminTokenPayload | { error: string; status: number }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { error: '未登录', status: 401 };
  return admin;
}

