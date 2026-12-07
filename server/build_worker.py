#!/usr/bin/env python3
"""把「斑斓课堂」后台（课堂模块.js + 计分引擎 scoring.js）加进现有 banlan-api Worker。
用法：python3 组装Worker.py <现有worker.js> <输出worker.js> <标记> <日期> <线上版文件夹>
只做 3 处插入（每处 assert 只命中 1 次），其余原样保留；已经加过就先拿掉旧的再加新的。"""
import re, sys
from pathlib import Path
src, out, tag, day, online = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], Path(sys.argv[5])
HERE = Path(__file__).resolve().parent
s = Path(src).read_text(encoding='utf-8')
BEGIN, END = '// ▼▼▼ 斑斓课堂（自动嵌入，勿手改）▼▼▼', '// ▲▲▲ 斑斓课堂 ▲▲▲'
s = re.sub(re.escape(BEGIN) + r'.*?' + re.escape(END) + r'\n?', '', s, flags=re.S)  # 拿掉旧版本
s = s.replace("    ...ketangRoutes,  // ★ ketang: 斑斓课堂\n", '')

def rep(old, new):
    global s
    n = s.count(old); assert n == 1, f'锚点应只出现 1 次，实际 {n} 次：{old[:60]!r}'
    s = s.replace(old, new)

# 1) 路由表：在线测试路由后面加斑斓课堂
rep("    ...examRoutes,  // ★ exam: 在线单元测试\n", "    ...examRoutes,  // ★ exam: 在线单元测试\n    ...ketangRoutes,  // ★ ketang: 斑斓课堂\n")
# 2) build 标识 + 更新历史
m = re.search(r"build: '[^']*',", s); assert m and s.count(m.group(0)) == 1
s = s.replace(m.group(0), f"build: '{tag}-{day}',")
m = re.search(r"console\.log\('\[Worker\] banlan-api build [^']*'\);", s)
if m: s = s.replace(m.group(0), f"console.log('[Worker] banlan-api build {tag} ({day}) loaded');")
rep(' * ── 更新历史 ──────────────────────────────────────\n',
    ' * ── 更新历史 ──────────────────────────────────────\n'
    f' *   {day}  {tag}: 斑斓课堂（星星榜线上版）后台\n'
    ' *     [增] /api/ketang/* — 班级、学生、点名（必须全选）、加星（增量+离线去重）、表现/警告、分数、操作记录/撤销、回收站、班级转交、评分方案、付费意愿、导入\n'
    ' *     [增] 新绑定 DB（D1 数据库 starboard）；斑斓原有接口、KV 键名均未改动\n')
# 3) 末尾追加计分引擎 + 课堂模块
s = s.rstrip() + '\n\n' + BEGIN + '\n' + (online / 'scoring.js').read_text(encoding='utf-8').strip() + '\n\n' + (HERE / '课堂模块.js').read_text(encoding='utf-8').strip() + '\n' + END + '\n'
Path(out).write_text(s, encoding='utf-8')
print('✅ 已生成', Path(out).name, f'（{len(s.encode()) // 1024} KB）')
