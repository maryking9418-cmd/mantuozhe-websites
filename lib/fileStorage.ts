// 文件存储工具 - 路径安全 + 唯一文件名 + 落盘
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');
const CATEGORY_DIRS: Record<string, string> = {
  data: 'data',
  template: 'templates',
  other: 'other'
};

/** 允许的文件类型 */
export const ALLOWED_EXTENSIONS = ['.xlsx', '.xls', '.csv', '.json', '.txt'];
export const ALLOWED_MIME_PREFIXES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml',
  'application/vnd.ms-excel',
  'text/csv',
  'application/csv',
  'text/plain',
  'application/json'
];
export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export interface FileMeta {
  originalName: string;
  savedName: string;
  storagePath: string;     // 物理绝对路径
  relativePath: string;    // 相对 public/ 的路径
  publicUrl: string;       // 浏览器可访问 URL
  fileSize: number;
  mimeType: string;
  extension: string;
  category: string;
}

/** 防止路径遍历 - 仅返回安全的基础名 */
export function sanitizeFileName(name: string): string {
  const base = path.basename(name);
  // 去掉 .. 反斜杠等
  return base.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 200);
}

/** 解析文件后缀(小写,带点) */
export function getExtension(name: string): string {
  const ext = path.extname(name).toLowerCase();
  return ext || '';
}

/** 生成唯一保存名 - 时间戳 + 8位随机 + 原扩展 */
export function generateUniqueName(originalName: string): string {
  const ext = getExtension(originalName);
  const ts = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const rand = crypto.randomBytes(4).toString('hex');
  return `${ts}_${rand}${ext}`;
}

/** 校验文件类型 */
export function isAllowedFile(name: string, mime: string, size: number): { ok: boolean; reason?: string } {
  if (size <= 0) return { ok: false, reason: '文件为空' };
  if (size > MAX_FILE_SIZE) return { ok: false, reason: `文件超过 20MB 上限 (当前 ${(size / 1024 / 1024).toFixed(1)}MB)` };
  const ext = getExtension(name);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return { ok: false, reason: `不支持的文件类型: ${ext || '(无后缀)'} (仅支持 ${ALLOWED_EXTENSIONS.join(' / ')})` };
  }
  // MIME 校验(允许空 MIME,例如某些浏览器不发送)
  if (mime && mime !== 'application/octet-stream') {
    const mimeOk = ALLOWED_MIME_PREFIXES.some(p => mime.toLowerCase().startsWith(p));
    if (!mimeOk) {
      return { ok: false, reason: `MIME 类型不符: ${mime}` };
    }
  }
  return { ok: true };
}

/** 确保目录存在,返回目录绝对路径 */
export async function ensureCategoryDir(category: string): Promise<string> {
  const sub = CATEGORY_DIRS[category] || 'other';
  const dir = path.join(UPLOAD_ROOT, sub);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

/** 落盘文件 */
export async function persistFile(
  buf: Buffer,
  originalName: string,
  mime: string,
  category: string = 'data'
): Promise<FileMeta> {
  const ext = getExtension(originalName);
  const safeOriginal = sanitizeFileName(originalName);
  const savedName = generateUniqueName(safeOriginal);
  const dir = await ensureCategoryDir(category);
  const absPath = path.join(dir, savedName);

  // 二次保险:再次确认解析后路径仍在允许目录内(防 symlink 绕过)
  const resolved = path.resolve(absPath);
  if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) {
    throw new Error('非法的文件路径');
  }
  await fs.writeFile(resolved, buf);

  const sub = CATEGORY_DIRS[category] || 'other';
  const relativePath = path.join('uploads', sub, savedName).replace(/\\/g, '/');
  const publicUrl = `/${relativePath}`;

  return {
    originalName: safeOriginal,
    savedName,
    storagePath: resolved,
    relativePath,
    publicUrl,
    fileSize: buf.length,
    mimeType: mime || 'application/octet-stream',
    extension: ext,
    category
  };
}

/** 删除落盘文件(物理) */
export async function removeStoredFile(relativePath: string): Promise<boolean> {
  try {
    const abs = path.join(process.cwd(), 'public', relativePath);
    const resolved = path.resolve(abs);
    if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) return false;
    await fs.unlink(resolved);
    return true;
  } catch {
    return false;
  }
}

/** 读取文件字节(下载用) */
export async function readStoredFile(relativePath: string): Promise<Buffer> {
  const abs = path.join(process.cwd(), 'public', relativePath);
  const resolved = path.resolve(abs);
  if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) {
    throw new Error('非法的文件路径');
  }
  return await fs.readFile(resolved);
}

/** 读取时尝试取 MIME */
export function guessMimeByExt(ext: string): string {
  const map: Record<string, string> = {
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.xls': 'application/vnd.ms-excel',
    '.csv': 'text/csv; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8'
  };
  return map[ext.toLowerCase()] || 'application/octet-stream';
}
