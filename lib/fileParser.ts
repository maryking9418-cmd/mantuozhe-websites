// 文件解析器 - 支持 Excel (.xlsx/.xls) 和 CSV
// 字段映射:作品 slug / 日期 / 播放 / 点赞 / 评论 / 分享 / 算力
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

// 字段规范定义
export const FIELD_SCHEMA = {
  // ============== 作品数据(每行 = 一部作品某一天的指标) ==============
  // 必填
  workSlug:    { key: 'workSlug',    aliases: ['作品', '作品标识', 'slug', 'work_slug', '作品名', 'work', 'title', '名称'], required: true,  type: 'string' },
  date:        { key: 'date',        aliases: ['日期', 'date', '统计日期', 'day', '统计日', '时间'], required: true,  type: 'date' },
  // 可选 - 基础指标
  views:       { key: 'views',       aliases: ['播放', '播放量', 'views', 'view', 'PV'], required: false, type: 'number' },
  likes:       { key: 'likes',       aliases: ['点赞', 'likes', 'like', '赞'], required: false, type: 'number' },
  comments:    { key: 'comments',    aliases: ['评论', 'comments', 'comment', '评论数'], required: false, type: 'number' },
  shares:      { key: 'shares',      aliases: ['分享', 'shares', 'share', '转发'], required: false, type: 'number' },
  computePower:{ key: 'computePower',aliases: ['算力', '算力消耗', 'compute', 'compute_power', '算力(PFLOPS·h)', '算力消耗(PFLOPS·h)'], required: false, type: 'number' },

  // ============== 作品主数据(可选 - 用于更新作品名称、发行状态) ==============
  workName:    { key: 'workName',    aliases: ['作品名称', 'work_name', 'name', '全称'], required: false, type: 'string' },
  releaseStatus:{ key: 'releaseStatus', aliases: ['发行状态', 'release_status', 'status', '状态'], required: false, type: 'enum', enumValues: ['已发行', '未发行', '制作中'] },

  // ============== 团队成员消耗明细(可选 - 用于记录每日每位成员的算力消耗) ==============
  memberName:  { key: 'memberName',  aliases: ['团队成员', '成员姓名', 'member', 'member_name', '姓名'], required: false, type: 'string' },
  memberRole:  { key: 'memberRole',  aliases: ['成员角色', '角色', 'role', 'member_role', '职位'], required: false, type: 'string' },
  dailyConsumption: { key: 'dailyConsumption', aliases: ['当日消耗', '消耗(PFLOPS·h)', 'daily_consumption', '消耗', '成员算力'], required: false, type: 'number' },
  workMinutes: { key: 'workMinutes', aliases: ['工作分钟数', '工作时长', 'minutes', 'work_minutes', '工时(分钟)'], required: false, type: 'number' },
};

export type ParsedRow = {
  workSlug: string;
  workName?: string;
  releaseStatus?: '已发行' | '未发行' | '制作中' | string;
  date: string;        // YYYY-MM-DD
  views: number;
  likes: number;
  comments: number;
  shares: number;
  computePower: number;
  // 团队成员消耗明细(可选)
  memberName?: string;
  memberRole?: string;
  dailyConsumption?: number;
  workMinutes?: number;
  // 内部:行号/错误
  _rowIndex: number;
  _errors: string[];
};

export type ParseResult = {
  rows: ParsedRow[];
  totalRows: number;
  validRows: number;
  invalidRows: number;
  headers: string[];
  fieldMapping: Record<string, string>;  // 原始列名 → 标准 key
  errors: Array<{ row: number; field?: string; message: string }>;
};

// 字段映射 - 返回 原始列名 → 标准 key 的映射
export function mapHeaders(headers: string[]): { mapping: Record<string, string>; unmapped: string[] } {
  const mapping: Record<string, string> = {};
  const unmapped: string[] = [];
  for (const h of headers) {
    const trimmed = String(h || '').trim();
    let matched = false;
    for (const [key, def] of Object.entries(FIELD_SCHEMA)) {
      if (def.aliases.some(a => a.toLowerCase() === trimmed.toLowerCase())) {
        mapping[trimmed] = key;
        matched = true;
        break;
      }
    }
    if (!matched) unmapped.push(trimmed);
  }
  return { mapping, unmapped };
}

// 把各种日期格式统一成 YYYY-MM-DD
export function normalizeDate(value: any): string | null {
  if (value === null || value === undefined || value === '') return null;
  // Excel 序列日期数字
  if (typeof value === 'number') {
    // Excel epoch starts at 1900-01-01; 25569 = 1970-01-01
    const d = XLSX.SSF.parse_date_code(value);
    if (d) {
      return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    }
  }
  const s = String(value).trim();
  // YYYY-MM-DD / YYYY/MM/DD
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  // MM-DD-YYYY / MM/DD/YYYY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  // 尝试 Date 解析
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  return null;
}

function toNumber(value: any): number {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return value;
  const n = parseFloat(String(value).replace(/[, ]/g, ''));
  return isNaN(n) ? 0 : n;
}

function toStr(value: any): string {
  return value === null || value === undefined ? '' : String(value).trim();
}

// 解析核心
export function parseRows(rawRows: any[][]): ParseResult {
  const errors: ParseResult['errors'] = [];
  if (!rawRows || rawRows.length === 0) {
    return { rows: [], totalRows: 0, validRows: 0, invalidRows: 0, headers: [], fieldMapping: {}, errors: [{ row: 0, message: '文件为空' }] };
  }
  // 第一行作为表头
  const headers = rawRows[0].map((h: any) => toStr(h));
  const { mapping, unmapped } = mapHeaders(headers);
  if (unmapped.length > 0) {
    errors.push({ row: 0, message: `以下列将被忽略(未匹配字段): ${unmapped.join(', ')}` });
  }
  // 检查必填字段
  const mappedKeys = Object.values(mapping);
  for (const [key, def] of Object.entries(FIELD_SCHEMA)) {
    if (def.required && !mappedKeys.includes(key)) {
      errors.push({ row: 0, field: key, message: `必填字段缺失: ${def.aliases[0]} (${key})` });
    }
  }
  if (errors.some(e => e.field && FIELD_SCHEMA[e.field as keyof typeof FIELD_SCHEMA]?.required)) {
    return { rows: [], totalRows: rawRows.length - 1, validRows: 0, invalidRows: rawRows.length - 1, headers, fieldMapping: mapping, errors };
  }
  // 解析数据行
  const rows: ParsedRow[] = [];
  let valid = 0, invalid = 0;
  for (let i = 1; i < rawRows.length; i++) {
    const r = rawRows[i];
    if (!r || r.every((c: any) => c === '' || c === null || c === undefined)) continue; // 跳过空行
    const row: ParsedRow = {
      workSlug: '',
      workName: '',
      releaseStatus: '',
      date: '',
      views: 0, likes: 0, comments: 0, shares: 0, computePower: 0,
      memberName: '',
      memberRole: '',
      dailyConsumption: 0,
      workMinutes: 0,
      _rowIndex: i + 1,
      _errors: []
    };
    for (let c = 0; c < headers.length; c++) {
      const stdKey = mapping[headers[c]];
      if (!stdKey) continue;
      const cellVal = r[c];
      if (stdKey === 'workSlug') row.workSlug = toStr(cellVal);
      else if (stdKey === 'workName') row.workName = toStr(cellVal);
      else if (stdKey === 'releaseStatus') {
        const s = toStr(cellVal);
        if (s && !['已发行', '未发行', '制作中'].includes(s)) {
          row._errors.push(`第 ${c + 1} 列发行状态无效(应为 已发行/未发行/制作中): ${s}`);
        } else {
          row.releaseStatus = s;
        }
      }
      else if (stdKey === 'date') {
        const d = normalizeDate(cellVal);
        if (!d) row._errors.push(`第 ${c + 1} 列日期格式无效: ${cellVal}`);
        else row.date = d;
      }
      else if (stdKey === 'views') row.views = toNumber(cellVal);
      else if (stdKey === 'likes') row.likes = toNumber(cellVal);
      else if (stdKey === 'comments') row.comments = toNumber(cellVal);
      else if (stdKey === 'shares') row.shares = toNumber(cellVal);
      else if (stdKey === 'computePower') row.computePower = toNumber(cellVal);
      else if (stdKey === 'memberName') row.memberName = toStr(cellVal);
      else if (stdKey === 'memberRole') row.memberRole = toStr(cellVal);
      else if (stdKey === 'dailyConsumption') row.dailyConsumption = toNumber(cellVal);
      else if (stdKey === 'workMinutes') row.workMinutes = toNumber(cellVal);
    }
    // 行级校验
    if (!row.workSlug) row._errors.push('作品 slug 不能为空');
    if (!row.date) row._errors.push('日期不能为空');
    if (row.workSlug && !/^[a-z0-9-]+$/i.test(row.workSlug)) {
      row._errors.push(`作品 slug 格式不正确(仅字母/数字/连字符): ${row.workSlug}`);
    }
    if (row._errors.length > 0) {
      invalid++;
      errors.push({ row: row._rowIndex, message: row._errors.join('; ') });
    } else {
      valid++;
      rows.push(row);
    }
  }
  return { rows, totalRows: rawRows.length - 1, validRows: valid, invalidRows: invalid, headers, fieldMapping: mapping, errors };
}

// Excel → 二维数组
export function parseExcelBuffer(buffer: ArrayBuffer): ParseResult {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return parseRows([]);
  const sheet = wb.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
  return parseRows(raw as any[][]);
}

// CSV 字符串 → 解析
export function parseCSVString(csv: string): ParseResult {
  const result = Papa.parse<string[]>(csv.trim(), {
    skipEmptyLines: 'greedy',
  });
  if (result.errors.length > 0) {
    return {
      rows: [],
      totalRows: 0, validRows: 0, invalidRows: 0,
      headers: [], fieldMapping: {},
      errors: result.errors.map(e => ({ row: (e.row || 0) + 1, message: `CSV 解析错误: ${e.message}` }))
    };
  }
  return parseRows(result.data as any[][]);
}

// 推断文件类型
export function detectFileType(fileName: string, mimeType?: string): 'xlsx' | 'csv' | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || mimeType?.includes('spreadsheet')) return 'xlsx';
  if (lower.endsWith('.csv') || mimeType === 'text/csv') return 'csv';
  return null;
}

// 生成 Excel 模板
export function generateTemplate(): ArrayBuffer {
  const sample = [
    ['作品标识(slug)', '日期', '播放量', '点赞', '评论', '分享', '算力(PFLOPS·h)'],
    ['fuxue-xing',  '2026-06-15', 50000, 6500, 1200, 400, 42.5],
    ['fuxue-xing',  '2026-06-16', 55000, 7100, 1350, 450, 45.2],
    ['fentou-laoliu','2026-06-15', 32000, 4200,  850, 280, 31.8],
    ['fentou-laoliu','2026-06-16', 35500, 4600,  920, 310, 34.1],
  ];
  const ws = XLSX.utils.aoa_to_sheet(sample);
  // 强制列宽
  ws['!cols'] = [
    { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 18 }
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '每日数据');
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
}

// 生成 CSV 模板
export function generateCSVTemplate(): string {
  return [
    '作品标识(slug),日期,播放量,点赞,评论,分享,算力(PFLOPS·h)',
    'fuxue-xing,2026-06-15,50000,6500,1200,400,42.5',
    'fuxue-xing,2026-06-16,55000,7100,1350,450,45.2',
  ].join('\n');
}
