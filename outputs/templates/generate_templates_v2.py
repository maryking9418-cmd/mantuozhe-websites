"""
漫托者 Mantuozhe - 升级版数据模板生成器(v2)
================================================
5 个 Sheet 完整工作簿:
  1. 使用说明                - 字段规范、版本、变更说明
  2. 作品列表(主数据)        - 8 部作品:slug / 作品名称 / 发行状态 / 类型 / 精选
  3. 团队成员名单(主数据)    - 8 位成员:姓名 / 角色 / 部门 / 邮箱 / 核心成员
  4. 作品每日数据(明细)      - 7 列:作品slug / 日期 / 播放 / 点赞 / 评论 / 分享 / 算力
  5. 当月每日成员消耗明细    - 6 列:日期 / 成员姓名 / 成员角色 / 作品slug / 消耗 / 工作分钟
"""
import os
from datetime import date, timedelta
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

OUT_DIR = r"C:/Users/Administrator/WorkBuddy/2026-06-17-10-25-27/mantuozhe-website/outputs/templates"
os.makedirs(OUT_DIR, exist_ok=True)

# 通用样式
HEADER_FILL = PatternFill('solid', fgColor='0a0a1a')
HEADER_FONT = Font(bold=True, color='00D4FF', size=12)
SUBHEADER_FILL = PatternFill('solid', fgColor='1a1a2e')
THIN = Side(border_style='thin', color='1f1f3f')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
CENTER = Alignment(horizontal='center', vertical='center')
LEFT = Alignment(horizontal='left', vertical='center')

# 业务数据
WORKS = [
    ('fuxue-xing',     '覆雪行',         '已发行', '漫剧', 1),
    ('fentou-laoliu',  '坟头老柳',       '已发行', '漫剧', 1),
    ('shanhai-jing',   '山海经',         '已发行', '番剧', 1),
    ('yaoguai-bu-hao-chi', '这个妖怪不好吃', '已发行', '漫剧', 0),
    ('diaolan-kai-hua-shi', '吊兰花开时',  '已发行', '短剧', 0),
    ('tiancai-yushoushi',  '天才御兽师',   '制作中', '番剧', 1),
    ('liangzi-xintiao',   '量子心跳',      '制作中', '漫剧', 0),
    ('jiuzhou-piaomiao',  '九州缥缈录',    '未发行', '番剧', 0),
]
TEAM = [
    ('李天行', 'CEO/导演',     '管理', 'li.tianxing@mantuozhe.cn',  1),
    ('张雪见', '主笔编剧',     '内容', 'zhang.xuejian@mantuozhe.cn',1),
    ('王若虚', '美术总监',     '美术', 'wang.ruoxu@mantuozhe.cn',   1),
    ('陈墨之', 'AI工程师',     '技术', 'chen.mozhi@mantuozhe.cn',   1),
    ('林清和', '分镜师',       '美术', 'lin.qinghe@mantuozhe.cn',   0),
    ('苏暮云', '配音导演',     '制作', 'su.muyun@mantuozhe.cn',     0),
    ('周观海', '运营总监',     '运营', 'zhou.guanhai@mantuozhe.cn', 1),
    ('吴知秋', '财务总监',     '管理', 'wu.zhiqiu@mantuozhe.cn',    0),
]

def style_header(ws, row_idx, ncols):
    for c in range(1, ncols + 1):
        cell = ws.cell(row=row_idx, column=c)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = CENTER
        cell.border = BORDER

def style_body(ws, first_row, last_row, ncols):
    for row in ws.iter_rows(min_row=first_row, max_row=last_row, max_col=ncols):
        for c in row:
            c.border = BORDER
            if c.column <= 2:
                c.alignment = CENTER
            else:
                c.alignment = LEFT

# ============================================================
# Workbook 1: 完整版 v2(5 Sheet)
# ============================================================
wb = Workbook()

# ===== Sheet 1: 使用说明 =====
ws = wb.active
ws.title = "使用说明"
ws.append(["漫托者 Mantuozhe · 数据上传模板 v2.0"])
ws.append([])
ws.append(["📦 本工作簿包含 5 个 Sheet(请按顺序填写)"])
ws.append(["", "1. 使用说明",         "本 Sheet - 字段规范与变更说明"])
ws.append(["", "2. 作品列表(主数据)", "用于新增/更新作品(名称、发行状态)"])
ws.append(["", "3. 团队成员名单",     "用于新增/更新团队成员(姓名、角色)"])
ws.append(["", "4. 作品每日数据",     "每日每部作品的核心指标(7 列)"])
ws.append(["", "5. 当月成员消耗明细", "每日每位成员在每部作品上的算力消耗(6 列)"])
ws.append([])
ws.append(["📝 字段规范"])
ws.append(["", "字段", "必填", "类型", "格式/取值", "说明"])
specs = [
    ('作品标识(slug)',     '✅', 'string',  '字母/数字/连字符',  '与 Sheet 2 作品列表的 slug 严格一致'),
    ('作品名称',           '—',  'string',  '中文/英文',         '如"覆雪行",可与 Sheet 2 名称不同则更新'),
    ('发行状态',           '—',  'enum',    '已发行 / 未发行 / 制作中', '三选一,其他值将被拒绝'),
    ('日期',               '✅', 'date',    'YYYY-MM-DD',        '支持 YYYY/MM/DD、MM-DD-YYYY、Excel 序列'),
    ('播放量/点赞/评论/分享','—','integer', '0+',                '整数,缺省视为 0'),
    ('算力(PFLOPS·h)',     '—',  'float',   '0+',                '千万亿次浮点运算·小时'),
    ('团队成员(姓名)',     '—',  'string',  '中文',              '必须存在于 Sheet 3 团队成员名单中'),
    ('成员角色',           '—',  'string',  '中文',              '如"主笔编剧",与 Sheet 3 不一致会更新'),
    ('当日消耗(PFLOPS·h)','—',  'float',   '0+',                '该成员当日在该作品上的算力消耗'),
    ('工作分钟数',         '—',  'integer', '0-1440',            '当日工作时长(分钟)'),
]
for s in specs:
    ws.append(['', *s])
ws.append([])
ws.append(["⚠️ 版本变更(v1 → v2)"])
ws.append(["", "• 新增「作品名称」「发行状态」字段 - 可更新作品主数据"])
ws.append(["", "• 新增「团队成员」「成员角色」字段 - 可上传团队成员名单"])
ws.append(["", "• 新增「当月每日消耗明细」Sheet - 按 (日期, 成员, 作品) 维度记录算力"])
ws.append(["", "• 旧版 7 列字段保持兼容,可直接使用旧模板上传"])
ws.append([])
ws.append(["📌 上传说明"])
ws.append(["", "• 本工作簿可整文件上传,后端会自动识别每个 Sheet 的内容"])
ws.append(["", "• 同一(作品,日期)的数据若多次上传,后传覆盖前传"])
ws.append(["", "• 解析失败的行会单独列出,不会影响其他行入库"])
ws.append(["", "• 解析预览(dryRun=true)不会真正写入数据库"])

# 样式
ws['A1'].font = Font(size=20, bold=True, color='00D4FF')
for r in [3, 10, 22, 27]:
    ws.cell(row=r, column=1).font = Font(size=13, bold=True, color='A78BFA')
ws.column_dimensions['A'].width = 4
ws.column_dimensions['B'].width = 26
ws.column_dimensions['C'].width = 10
ws.column_dimensions['D'].width = 12
ws.column_dimensions['E'].width = 22
ws.column_dimensions['F'].width = 50
for r in range(2, ws.max_row + 1):
    ws.row_dimensions[r].height = 20

# ===== Sheet 2: 作品列表(主数据) =====
ws2 = wb.create_sheet("作品列表")
ws2.append(['作品标识(slug)', '作品名称', '发行状态', '类型', '是否精选(0/1)'])
style_header(ws2, 1, 5)
for slug, name, status, cat, feat in WORKS:
    ws2.append([slug, name, status, cat, feat])
widths2 = [24, 24, 16, 14, 18]
for i, w in enumerate(widths2, 1):
    ws2.column_dimensions[get_column_letter(i)].width = w
ws2.row_dimensions[1].height = 28
style_body(ws2, 2, ws2.max_row, 5)

# 发行状态下拉校验
from openpyxl.worksheet.datavalidation import DataValidation
dv = DataValidation(type='list', formula1='"已发行,未发行,制作中"', allow_blank=True, showErrorMessage=True, errorTitle='发行状态错误', error='请从下拉列表选择:已发行 / 未发行 / 制作中')
dv.add(f'C2:C{ws2.max_row}')
ws2.add_data_validation(dv)

# ===== Sheet 3: 团队成员名单(主数据) =====
ws3 = wb.create_sheet("团队成员名单")
ws3.append(['姓名', '角色', '部门', '邮箱', '是否核心成员(0/1)'])
style_header(ws3, 1, 5)
for name, role, dept, email, core in TEAM:
    ws3.append([name, role, dept, email, core])
widths3 = [14, 18, 12, 32, 22]
for i, w in enumerate(widths3, 1):
    ws3.column_dimensions[get_column_letter(i)].width = w
ws3.row_dimensions[1].height = 28
style_body(ws3, 2, ws3.max_row, 5)

# ===== Sheet 4: 作品每日数据(明细) =====
ws4 = wb.create_sheet("作品每日数据")
HEADERS_4 = ['作品标识(slug)', '日期', '播放量', '点赞', '评论', '分享', '算力(PFLOPS·h)']
ws4.append(HEADERS_4)
style_header(ws4, 1, len(HEADERS_4))
today = date(2026, 6, 16)
# 7 天 × 4 部作品 = 28 行示例
for d_offset in range(7, 0, -1):
    d = today - timedelta(days=d_offset)
    for slug, _, _, _, _ in WORKS[:4]:
        base = 30000 + abs(hash(slug + d.isoformat())) % 50000
        ws4.append([slug, d.isoformat(), base, int(base*0.13), int(base*0.024), int(base*0.008), round(8+base/20000, 1)])
widths4 = [24, 14, 12, 10, 10, 10, 18]
for i, w in enumerate(widths4, 1):
    ws4.column_dimensions[get_column_letter(i)].width = w
ws4.row_dimensions[1].height = 28
style_body(ws4, 2, ws4.max_row, len(HEADERS_4))

# ===== Sheet 5: 当月每日成员消耗明细 =====
ws5 = wb.create_sheet("当月成员消耗明细")
HEADERS_5 = ['日期', '成员姓名', '成员角色', '所属作品(slug)', '当日消耗(PFLOPS·h)', '工作分钟数']
ws5.append(HEADERS_5)
style_header(ws5, 1, len(HEADERS_5))
# 当月(2026-06-01 ~ 2026-06-16)每天随机选 4 位成员 × 1 部作品 = 16 天 × 4 人 = 64 行
month_start = date(2026, 6, 1)
month_end   = date(2026, 6, 16)
d = month_start
n = 0
while d <= month_end:
    # 周末少排(2 人),工作日多排(5 人)
    is_weekend = d.weekday() >= 5
    ppl = 2 if is_weekend else 5
    for i in range(ppl):
        member = TEAM[(n + i) % len(TEAM)]
        work = WORKS[(n + i) % len(WORKS)]
        base = 5 + (n % 8) * 0.3
        minutes = 240 + (n + i) * 12
        ws5.append([d.isoformat(), member[0], member[1], work[0], round(base + (i * 0.4), 2), minutes])
    d += timedelta(days=1)
    n += 1
widths5 = [14, 14, 16, 22, 22, 14]
for i, w in enumerate(widths5, 1):
    ws5.column_dimensions[get_column_letter(i)].width = w
ws5.row_dimensions[1].height = 28
style_body(ws5, 2, ws5.max_row, len(HEADERS_5))

# 输出
xlsx_path = os.path.join(OUT_DIR, "mantuozhe-template-v2.xlsx")
wb.save(xlsx_path)
print(f"✅ 完整版 v2 xlsx(5 Sheet): {xlsx_path}")
print(f"   Sheet 1: 使用说明")
print(f"   Sheet 2: 作品列表(8 部)")
print(f"   Sheet 3: 团队成员名单(8 位)")
print(f"   Sheet 4: 作品每日数据(28 行示例)")
print(f"   Sheet 5: 当月成员消耗明细({ws5.max_row - 1} 行示例)")

# ============================================================
# Workbook 2: 成员消耗明细专用(单 Sheet 简化版)
# ============================================================
wb_c = Workbook()
ws_c = wb_c.active
ws_c.title = "成员消耗明细"
ws_c.append(HEADERS_5)
style_header(ws_c, 1, len(HEADERS_5))
d = month_start
n = 0
while d <= month_end:
    is_weekend = d.weekday() >= 5
    ppl = 2 if is_weekend else 5
    for i in range(ppl):
        member = TEAM[(n + i) % len(TEAM)]
        work = WORKS[(n + i) % len(WORKS)]
        base = 5 + (n % 8) * 0.3
        minutes = 240 + (n + i) * 12
        ws_c.append([d.isoformat(), member[0], member[1], work[0], round(base + (i * 0.4), 2), minutes])
    d += timedelta(days=1)
    n += 1
for i, w in enumerate(widths5, 1):
    ws_c.column_dimensions[get_column_letter(i)].width = w
ws_c.row_dimensions[1].height = 28
style_body(ws_c, 2, ws_c.max_row, len(HEADERS_5))
csv_path_xlsx = os.path.join(OUT_DIR, "mantuozhe-member-consumption.xlsx")
wb_c.save(csv_path_xlsx)
print(f"\n✅ 成员消耗明细专用 xlsx: {csv_path_xlsx}")

# ============================================================
# CSV: 成员消耗明细(轻量版)
# ============================================================
csv_path = os.path.join(OUT_DIR, "mantuozhe-member-consumption.csv")
with open(csv_path, 'w', encoding='utf-8-sig', newline='') as f:
    f.write(','.join(HEADERS_5) + '\n')
    f.write('# 漫托者 Mantuozhe · 团队成员当月每日消耗明细\n')
    f.write('# 列:日期, 成员姓名, 成员角色, 所属作品(slug), 当日消耗(PFLOPS·h), 工作分钟数\n')
    f.write('# 删除以 # 开头的注释行后上传\n')
    f.write('\n')
    d = month_start
    n = 0
    while d <= month_end:
        is_weekend = d.weekday() >= 5
        ppl = 2 if is_weekend else 5
        for i in range(ppl):
            member = TEAM[(n + i) % len(TEAM)]
            work = WORKS[(n + i) % len(WORKS)]
            base = 5 + (n % 8) * 0.3
            minutes = 240 + (n + i) * 12
            f.write(f'{d.isoformat()},{member[0]},{member[1]},{work[0]},{round(base + (i * 0.4), 2)},{minutes}\n')
        d += timedelta(days=1)
        n += 1
print(f"✅ 成员消耗明细 CSV: {csv_path}")

# ============================================================
# 输出汇总
# ============================================================
print("\n" + "=" * 70)
print("📦 v2 模板生成完毕")
print("=" * 70)
total = 0
for f in sorted(os.listdir(OUT_DIR)):
    if f.endswith(('.xlsx', '.csv')):
        p = os.path.join(OUT_DIR, f)
        size = os.path.getsize(p)
        total += size
        print(f"  📄 {f:<45} {size:>8,} bytes")
print(f"\n  📂 目录: {OUT_DIR}")
print(f"  💾 模板文件总大小: {total:,} bytes")
