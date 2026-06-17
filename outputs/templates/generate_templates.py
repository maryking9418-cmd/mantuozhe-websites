"""
漫托者 Mantuozhe - 数据上传模板生成器
生成 3 份模板到本地 outputs/templates/ 目录:
  1. mantuozhe-template.xlsx           完整版(说明 + 数据 + 错误示例)
  2. mantuozhe-template.csv            CSV 标准版
  3. mantuozhe-template-multisheet.xlsx  多 Sheet 工作簿版
"""
import os
from datetime import date, timedelta
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

OUT_DIR = r"C:/Users/Administrator/WorkBuddy/2026-06-17-10-25-27/mantuozhe-website/outputs/templates"
os.makedirs(OUT_DIR, exist_ok=True)

# 字段规范(与 lib/fileParser.ts 中的 FIELD_SCHEMA 一一对应)
HEADERS = ['作品标识(slug)', '日期', '播放量', '点赞', '评论', '分享', '算力(PFLOPS·h)']
WORKS = [
    ('fuxue-xing',    '覆雪行'),
    ('fentou-laoliu', '坟头老柳'),
    ('shanhai-jing',  '山海经'),
    ('yaoguai-bu-hao-chi', '这个妖怪不好吃'),
    ('diaolan-kai-hua-shi', '吊兰花开时'),
    ('tiancai-yushoushi',  '天才御兽师'),
    ('liangzi-xintiao',   '量子心跳'),
    ('jiuzhou-piaomiao',  '九州缥缈录'),
]

# ============ 1. 完整版 xlsx ============
wb = Workbook()

# Sheet 1: 使用说明
ws_doc = wb.active
ws_doc.title = "使用说明"
doc_lines = [
    ["漫托者 Mantuozhe · 数据上传模板"],
    [""],
    ["📋 文件说明"],
    ["", "本文件用于向后台上传每日数据(播放量/点赞/评论/分享/算力消耗)"],
    ["", "支持格式:.xlsx / .xls / .csv"],
    ["", "必填列:作品标识(slug)、日期"],
    ["", "可选列:播放量、点赞、评论、分享、算力(PFLOPS·h)"],
    [""],
    ["📝 字段格式要求"],
    ["", "作品标识(slug)",  "必填,字母/数字/连字符,可在 /admin/works 列表查看"],
    ["", "日期",            "必填,支持 YYYY-MM-DD / YYYY/MM/DD / MM-DD-YYYY / Excel 日期序列"],
    ["", "播放量/点赞/评论/分享", "整数,缺省视为 0"],
    ["", "算力(PFLOPS·h)",  "浮点数,单位:千万亿次浮点运算·小时"],
    [""],
    ["⚠️ 常见错误"],
    ["", "• 作品 slug 不存在(请到后台作品管理核对)"],
    ["", "• 日期格式错误(如 2026.06.15 应改为 2026-06-15)"],
    ["", "• 必填列为空"],
    ["", "• 数值字段出现非数字字符"],
    [""],
    ["📌 其他说明"],
    ["", "• 同一(作品,日期)的数据若多次上传,后传覆盖前传"],
    ["", "• 解析失败的行会单独列出,不会影响其他行入库"],
    ["", "• 解析预览时(dryRun=true)不会真正写入数据库"],
]
for row in doc_lines:
    ws_doc.append(row)
# 样式
title = ws_doc['A1']
title.font = Font(size=18, bold=True, color='00D4FF')
section_fonts = [ws_doc.cell(row=3, column=1), ws_doc.cell(row=9, column=1), ws_doc.cell(row=16, column=1), ws_doc.cell(row=22, column=1)]
for c in section_fonts:
    c.font = Font(size=13, bold=True, color='A78BFA')
ws_doc.column_dimensions['A'].width = 6
ws_doc.column_dimensions['B'].width = 24
ws_doc.column_dimensions['C'].width = 60
for r in range(2, len(doc_lines) + 1):
    ws_doc.row_dimensions[r].height = 20

# Sheet 2: 数据模板(干净版)
ws_data = wb.create_sheet("数据模板")
ws_data.append(HEADERS)
# 头部样式
header_fill = PatternFill('solid', fgColor='0a0a1a')
header_font = Font(bold=True, color='00D4FF', size=12)
thin = Side(border_style='thin', color='1f1f3f')
border = Border(left=thin, right=thin, top=thin, bottom=thin)
for col_idx in range(1, len(HEADERS) + 1):
    c = ws_data.cell(row=1, column=col_idx)
    c.fill = header_fill
    c.font = header_font
    c.alignment = Alignment(horizontal='center', vertical='center')
    c.border = border
# 数据示例(最近 7 天)
today = date(2026, 6, 16)
sample_rows = []
for d_offset in range(7, 0, -1):
    d = today - timedelta(days=d_offset)
    for slug, _ in WORKS[:3]:  # 只示例前 3 部
        base = 30000 + abs(hash(slug + d.isoformat())) % 50000
        sample_rows.append([slug, d.isoformat(), base, int(base * 0.13), int(base * 0.024), int(base * 0.008), round(8 + base / 20000, 1)])
for r in sample_rows:
    ws_data.append(r)
# 列宽
widths = [22, 14, 12, 10, 10, 10, 18]
for i, w in enumerate(widths, 1):
    ws_data.column_dimensions[get_column_letter(i)].width = w
ws_data.row_dimensions[1].height = 28
# 数据行边框
for row in ws_data.iter_rows(min_row=2, max_row=ws_data.max_row, max_col=len(HEADERS)):
    for c in row:
        c.border = border
        c.alignment = Alignment(horizontal='center' if c.column <= 2 else 'right', vertical='center')

# Sheet 3: 错误示例(故意造错)
ws_err = wb.create_sheet("错误示例(勿提交)")
ws_err.append(HEADERS + ['错误说明'])
err_data = [
    ['fuxue-xing',  '2026-06-15', 50000, 6500, 1200, 400, 42.5, '✅ 正常行'],
    ['',            '2026-06-15', 30000, 4000,  900, 300, 30.0, '❌ 作品 slug 为空'],
    ['unknown-work','2026-06-15', 20000, 2500,  500, 150, 22.0, '⚠️ 作品不存在(后台上无此 slug)'],
    ['fentou-laoliu', '2026/06/16', 33000, 4400,  880, 290, 33.5, '✅ 正常(斜杠日期也能识别)'],
    ['fentou-laoliu', '06-17-2026', 35000, 4600,  920, 310, 34.1, '✅ 正常(美式日期也能识别)'],
    ['shanhai-jing',  '2026-13-99', 40000, 5200, 1000, 350, 38.2, '❌ 日期无效(月日超出范围)'],
    ['shanhai-jing',  '昨天',         28000, 3600,  720, 240, 26.0, '❌ 日期格式无法识别'],
    ['yaoguai!@#',    '2026-06-15', 50000, 6500, 1200, 400, 42.5, '❌ slug 含特殊字符(仅允许字母数字连字符)'],
    ['tiancai-yushoushi', '2026-06-15', 60000, '一万二', 1500, 500, 50.0, '⚠️ 点赞字段非数字(将记为 0)'],
]
for r in err_data:
    ws_err.append(r)
# 头部样式
for col_idx in range(1, len(HEADERS) + 2):
    c = ws_err.cell(row=1, column=col_idx)
    c.fill = header_fill
    c.font = header_font
    c.alignment = Alignment(horizontal='center', vertical='center')
    c.border = border
for i, w in enumerate(widths + [38], 1):
    ws_err.column_dimensions[get_column_letter(i)].width = w
ws_err.row_dimensions[1].height = 28
for row in ws_err.iter_rows(min_row=2, max_row=ws_err.max_row, max_col=len(HEADERS) + 1):
    for c in row:
        c.border = border
        c.alignment = Alignment(horizontal='center' if c.column <= 2 else 'right', vertical='center')

xlsx_path = os.path.join(OUT_DIR, "mantuozhe-template.xlsx")
wb.save(xlsx_path)
print(f"✅ 完整版 xlsx: {xlsx_path}")

# ============ 2. CSV 标准版 ============
csv_path = os.path.join(OUT_DIR, "mantuozhe-template.csv")
with open(csv_path, 'w', encoding='utf-8-sig', newline='') as f:  # utf-8-sig 让 Excel 正确识别中文
    f.write(','.join(HEADERS) + '\n')
    f.write('# 漫托者 Mantuozhe · CSV 数据模板\n')
    f.write('# 必填:作品标识(slug)、日期 | 可选:播放量、点赞、评论、分享、算力\n')
    f.write('# 日期格式:YYYY-MM-DD / YYYY/MM/DD / MM-DD-YYYY\n')
    f.write('# 删除本注释行(以 # 开头)后上传\n')
    f.write('\n')
    today = date(2026, 6, 16)
    for d_offset in range(5, 0, -1):
        d = today - timedelta(days=d_offset)
        for slug, _ in WORKS[:3]:
            base = 30000 + abs(hash(slug + d.isoformat())) % 50000
            f.write(f'{slug},{d.isoformat()},{base},{int(base*0.13)},{int(base*0.024)},{int(base*0.008)},{round(8+base/20000,1)}\n')
print(f"✅ CSV 标准版: {csv_path}")

# ============ 3. 多 Sheet 工作簿版 ============
wb2 = Workbook()
ws_a = wb2.active
ws_a.title = "作品日数据"
ws_a.append(HEADERS)
for c in range(1, len(HEADERS) + 1):
    cell = ws_a.cell(row=1, column=c)
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = Alignment(horizontal='center', vertical='center')
    cell.border = border
for d_offset in range(14, 0, -1):
    d = date(2026, 6, 16) - timedelta(days=d_offset)
    for slug, _ in WORKS:
        base = 20000 + abs(hash(slug + d.isoformat())) % 60000
        ws_a.append([slug, d.isoformat(), base, int(base * 0.13), int(base * 0.024), int(base * 0.008), round(8 + base / 20000, 1)])
for i, w in enumerate(widths, 1):
    ws_a.column_dimensions[get_column_letter(i)].width = w
ws_a.row_dimensions[1].height = 28

# 作品主数据 Sheet
ws_b = wb2.create_sheet("作品主数据")
ws_b.append(['作品标识(slug)', '作品名称', '状态(已上架/制作中/已完结)', '类型(漫剧/短剧/番剧)', '是否精选(0/1)'])
for c in range(1, 5):
    cell = ws_b.cell(row=1, column=c)
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = Alignment(horizontal='center', vertical='center')
    cell.border = border
for slug, name in WORKS:
    ws_b.append([slug, name, '已上架', '漫剧', 1 if slug in ['fuxue-xing', 'shanhai-jing'] else 0])
for i, w in enumerate([22, 24, 26, 22, 16], 1):
    ws_b.column_dimensions[get_column_letter(i)].width = w

# 团队主数据 Sheet
ws_c = wb2.create_sheet("团队主数据")
ws_c.append(['姓名', '职位', '部门', '邮箱', '是否核心成员(0/1)'])
for c in range(1, 6):
    cell = ws_c.cell(row=1, column=c)
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = Alignment(horizontal='center', vertical='center')
    cell.border = border
team = [
    ['李天行', 'CEO/导演',  '管理',   'li.tianxing@mantuozhe.cn', 1],
    ['张雪见', '主笔编剧',  '内容',   'zhang.xuejian@mantuozhe.cn', 1],
    ['王若虚', '美术总监',  '美术',   'wang.ruoxu@mantuozhe.cn', 1],
    ['陈墨之', 'AI工程师',  '技术',   'chen.mozhi@mantuozhe.cn', 1],
    ['林清和', '分镜师',    '美术',   'lin.qinghe@mantuozhe.cn', 0],
    ['苏暮云', '配音导演',  '制作',   'su.muyun@mantuozhe.cn', 0],
    ['周观海', '运营总监',  '运营',   'zhou.guanhai@mantuozhe.cn', 1],
    ['吴知秋', '财务总监',  '管理',   'wu.zhiqiu@mantuozhe.cn', 0],
]
for r in team:
    ws_c.append(r)
for i, w in enumerate([12, 14, 10, 32, 18], 1):
    ws_c.column_dimensions[get_column_letter(i)].width = w

multi_path = os.path.join(OUT_DIR, "mantuozhe-template-multisheet.xlsx")
wb2.save(multi_path)
print(f"✅ 多 Sheet 工作簿版: {multi_path}")

# ============ 输出汇总 ============
print("\n" + "=" * 70)
print("📦 模板生成完毕")
print("=" * 70)
total_size = 0
for f in os.listdir(OUT_DIR):
    p = os.path.join(OUT_DIR, f)
    size = os.path.getsize(p)
    total_size += size
    print(f"  📄 {f:<45} {size:>8,} bytes")
print(f"\n  📂 目录: {OUT_DIR}")
print(f"  💾 总大小: {total_size:,} bytes")
