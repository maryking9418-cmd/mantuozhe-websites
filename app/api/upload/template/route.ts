// 模板下载 API - 返回 xlsx/csv 模板
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { generateTemplate, generateCSVTemplate } from '@/lib/fileParser';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'xlsx';

  if (type === 'csv') {
    const csv = generateCSVTemplate();
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="mantuozhe-template.csv"'
      }
    });
  }
  const buf = generateTemplate();
  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="mantuozhe-template.xlsx"'
    }
  });
}
