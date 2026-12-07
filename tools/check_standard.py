#!/usr/bin/env python3
"""核对「项目组标准版」方案：往项目组空白模板里填一批模拟数据，用公式引擎算 Excel 期末汇总，
再用 scoring.js（scheme-standard.json）算一遍，逐格比较。不改模板文件（只在内存里填数据）。
用法：python3 check_standard.py <星星榜文件夹> [轮数]"""
import json, os, random, subprocess, sys, tempfile
from pathlib import Path
src = Path(sys.argv[1]).resolve(); rounds = int(sys.argv[2]) if len(sys.argv) > 2 else 20
os.environ['CLASSROOM_DATA_ROOT'] = str(src)
sys.path.insert(0, str(src / '课堂星星榜.app/Contents/Resources'))
import classroom_server as S
from workbook_engine import Engine
HERE = Path(__file__).resolve().parent
template = src / '项目组标准版' / '01-课堂记录与成绩跟踪表_2026-2027.xlsx'
base_model = S.model(template)
ATT = {'✓ Present': 'present', '❌ Absent': 'absent', '📝 Late': 'late', '⬜ N/A 未入班': 'na', '': ''}
LEV = {'⭐ Excellent': 'excellent', '➖ Normal': 'normal', '⚠️ Poor': 'poor', '': ''}
KEYS = ['att', 'part', 'ls', 'read', 'write', 'process', 'outcome', 'total', 'grade']
total_cells = bad = 0
for seed in range(rounds):
    rnd = random.Random(seed)
    m = json.loads(json.dumps(base_model))
    put = lambda sheet, addr, v: m[sheet]['cells'].__setitem__(addr, {'value': v})
    n = rnd.randint(5, 40); taught = rnd.randint(0, 22); quiz = rnd.choice(['Yes', 'No'])
    put(S.UNIT, 'E1', quiz)
    students, records, scores = [], [], []
    for i in range(n):
        r = 5 + i; sid = 's' + str(i)
        put(S.ROSTER, 'B' + str(r), f'学生{i}'); put(S.ROSTER, 'C' + str(r), sid)
        students.append({'id': sid, 'code': sid, 'name': f'学生{i}'})
        for L in range(22):
            if L >= taught and rnd.random() < 0.9: continue          # 还没上的课大多空着
            empty_lesson = rnd.random() < 0.05
            if empty_lesson: continue
            att = rnd.choices(list(ATT), weights=[5, 2, 2, 1, 6])[0]
            lev = rnd.choices(list(LEV), weights=[2, 2, 1, 5])[0]
            note = '备注' if rnd.random() < 0.05 else ''
            c = S.col(5 + L * 3); row = str(r - 2)
            if att: put(S.CLASS, c + row, att)
            if lev: put(S.CLASS, S.col(6 + L * 3) + row, lev)
            if note: put(S.CLASS, S.col(7 + L * 3) + row, note)
            if att or lev or note:
                records.append({'lesson': L, 'student': sid, 'status': ATT[att], 'level': LEV[lev], 'stars': 0, 'starsForScore': 0, 'warned': False, 'raw': bool(lev or note)})
        for u in range(5):
            for j, item in enumerate(('ls', 'read', 'write')):
                if rnd.random() < 0.3: continue
                v = round(rnd.uniform(0, 20 if j == 0 else 15), rnd.choice([0, 1]))
                put(S.UNIT, S.col(3 + u * 3 + j) + str(r), v)
                scores.append({'assessment': 'u' + str(u), 'student': sid, 'item': item, 'value': v})
        for p in range(4):
            for j, item in enumerate(('process', 'outcome')):
                if rnd.random() < 0.4: continue
                v = round(rnd.uniform(0, 15), rnd.choice([0, 1]))
                put(S.PBL, S.col(3 + p * 2 + j) + str(r - 1), v)
                scores.append({'assessment': 'p' + str(p), 'student': sid, 'item': item, 'value': v})
    eng = Engine(m)
    truth = {}
    for i in range(n):
        vals = [eng.cell(S.FINAL, S.col(c) + str(6 + i)) for c in range(3, 12)]
        truth['s' + str(i)] = {k: (None if v in ('', None) else v) for k, v in zip(KEYS, vals)}
    cls = {'lessons': [{'idx': L, 'notTaught': False} for L in range(24)], 'students': students, 'records': records,
           'assessments': [{'id': 'u' + str(u), 'kind': 'unit' if u < 4 else 'final_quiz', 'idx': u} for u in range(5)] + [{'id': 'p' + str(p), 'kind': 'pbl', 'idx': p} for p in range(4)],
           'scores': scores, 'finalQuizIncluded': quiz == 'Yes'}
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(cls, f)
    js = ("const {scoreClass}=require(%r);const s=require(%r);const c=require(%r);"
          "process.stdout.write(JSON.stringify(scoreClass(c,s)))") % (str(HERE / 'scoring.js'), str(HERE / 'scheme-standard.json'), f.name)
    got = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
    for g in got:
        t = truth[g['code']]
        for k in KEYS:
            total_cells += 1
            a, b = g[k], t[k]
            same = (a in (None, '') and b in (None, '')) or (isinstance(a, (int, float)) and isinstance(b, (int, float)) and abs(a - b) < 1e-9) or a == b
            if not same:
                bad += 1
                if bad <= 20: print(f'✗ 第{seed}轮 {g["name"]} {k}: 引擎 {a} ≠ Excel {b}')
print(f'标准版核对：{rounds} 轮模拟数据，共 {total_cells} 格，' + ('✓ 全部一致' if not bad else f'✗ {bad} 格不一致'))
