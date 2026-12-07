#!/usr/bin/env python3
"""星星榜线上版 · 导入程序：把现在的班级 Excel + 星星榜附带的 JSON 转成线上版的数据。
用法：python3 import_classes.py <星星榜文件夹> <输出文件夹> 9A 9G1 9G2 9G3
输出：<输出>/import.sqlite（按 schema.sql 建表）和 <输出>/<班>.json（给计分引擎核对用）。
只读不改：不会修改任何 Excel 或 JSON。
"""
import json, os, re, sqlite3, sys, datetime as dt
from pathlib import Path

src, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
classes = sys.argv[3:]
os.environ['CLASSROOM_DATA_ROOT'] = str(src)
sys.path.insert(0, str(src / '课堂星星榜.app/Contents/Resources'))
import classroom_server as S  # 用星星榜自己的读表函数，保证读法完全一样

HERE = Path(__file__).resolve().parent
TEACHER = 'bruce'
NOW = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
STATUS = {'✓ Present': 'present', '⏰ Late': 'late', '✖ Absent': 'absent', '❌ Absent': 'absent', '🚫 outside': 'outside',
          '🚫 未进班': 'outside', '⬜ N/A 未进班': 'outside', '🚫 N/A 未进班': 'outside', 'N/A': 'na', '📝 Makeup': 'makeup', '': ''}
load = lambda name: json.loads((src / name).read_text()) if (src / name).exists() else {}
ls_split, extra_stars, progress = load('听说分项.json'), load('转入星星.json'), load('课堂进度.json')
tiers, groups, monitors, exits = load('课堂分层.json'), load('课堂固定分组.json'), load('课堂小班长.json'), load('外出卡记录.json')

def num(v):
    if v in (None, ''): return None
    try: return float(v)
    except ValueError: return None

def stars_of(part, note):
    """和星星榜一样数星星：「⭐×N」；第 12 周的课星星记在备注「日期；星 N」里。"""
    m = re.search(r'[⭐🌟]\s*[×x]\s*(\d+)', part)
    if not m and re.match(r'^\d{4}-\d{2}-\d{2}；', note): m = re.search(r'(?:^|；)星\s*(\d+)(?:；|$)', note)
    return int(m.group(1)) if m else 0

def stars_for_score(part):
    """和 Excel 参与分公式一样：VALUE(MID(F,3,20))，算不出来就是 0（「⭐ Excellent」另算 5）。"""
    try: return float(part[2:22].strip()) if part[2:22].strip() else 0
    except ValueError: return 0

def level_of(part):
    if part == '待录入': return 'pending'
    if part == '⭐ Excellent': return 'excellent'
    if part == '➖ Normal': return 'normal'
    if part.endswith('Poor'): return 'poor'
    return ''

out.mkdir(parents=True, exist_ok=True)
import shutil, tempfile
final_db = out / 'import.sqlite'
db_path = Path(tempfile.mkdtemp()) / 'import.sqlite'  # 同步盘里的文件夹不支持 SQLite 加锁：先在临时目录建库，最后复制过去
db = sqlite3.connect(db_path)
db.executescript((HERE / 'schema.sql').read_text())
scheme = (HERE / 'scheme-bruce.json').read_text()
db.execute('INSERT INTO teachers VALUES (?,?,?,?)', (TEACHER, 'Bruce', '', NOW))
db.execute('INSERT INTO schemes VALUES (?,?,?,?,?,?)', ('bruce', TEACHER, json.loads(scheme)['name'], 1, scheme, NOW))
db.execute('INSERT INTO scheme_versions VALUES (?,?,?,?,?)', ('bruce', 1, scheme, NOW, TEACHER))
year = load('学期.json').get('year', ''); term_name = load('学期.json').get('current', 'Term 1')
db.execute('INSERT INTO terms VALUES (?,?,?,?,?,?,?,?)', ('t1', TEACHER, year, term_name, 'active', 'bruce', None, NOW))

report = {}
for name in classes:
    path = S.FILES[name]
    sheets = S.readbook(path)
    R, C, U, P = (sheets[k][1] for k in (S.ROSTER, S.CLASS, S.UNIT, S.PBL))
    cid = 'c-' + name
    settings = {'tiers': tiers.get(name, []), 'groups': groups.get(name, []), 'monitor': monitors.get(name, '')}
    db.execute('INSERT INTO classes VALUES (?,?,?,?,?,?,?,?,?)', (cid, TEACHER, 't1', name, R.get('C1', ''), 'bruce', json.dumps(settings, ensure_ascii=False), NOW, None))
    # 学生：名单第 5–44 行，有名字的都导入（【已移出】的标记 removed，Excel 仍会计算他们）
    students = []
    for i in range(5, 45):
        nm = R.get('B' + str(i), '')
        if not nm: continue
        code = str(R.get('C' + str(i), '')).strip() or ('row' + str(i))
        jd = R.get('E' + str(i), '')
        join = (dt.date(1899, 12, 30) + dt.timedelta(days=float(jd))).isoformat() if jd and re.fullmatch(r'\d+(?:\.\d+)?', jd) else (jd or None)
        st = {'id': cid + '-' + code, 'code': code, 'name': nm, 'row': i, 'removed': R.get('D' + str(i), '').startswith('【已移出】'),
              'extraStars': int(extra_stars.get(name, {}).get(code, 0)), 'number': int(num(R.get('A' + str(i))) or 0) or None,
              'note': R.get('D' + str(i), ''), 'joinDate': join}
        students.append(st)
        db.execute('INSERT INTO students VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', (st['id'], TEACHER, cid, code, nm, int(num(R.get('A' + str(i))) or 0) or None,
                   R.get('D' + str(i), ''), join, int(st['removed']), st['extraStars'], NOW, None))
    # 课次：24 节（第 23–24 节来自「额外课次.json」，readbook 已经合进来了）
    prog = {}
    for k, v in progress.items():
        if v.get('className') == name: prog[int(v['lesson'])] = v
    lessons, records = [], []
    for L in range(S.LESSONS):
        base = 5 + L * 3
        header = C.get(S.col(base) + '1', '')
        m = re.match(r'Week(\d+)_Lesson(\d+)', header)
        pg = prog.get(L, {})
        lesson = {'idx': L, 'id': cid + '-L' + str(L), 'header': header, 'notTaught': '未授课' in header, 'week': int(m.group(1)) if m else None,
                  'slot': int(m.group(2)) if m else None, 'date': pg.get('date'), 'title': re.sub(r'^Week\d+_Lesson\d+\s*·?\s*', '', header),
                  'learned': pg.get('learned', ''), 'next': pg.get('next', '')}
        lessons.append(lesson)
        db.execute('INSERT INTO lessons VALUES (?,?,?,?,?,?,?,?,?,?,?)', (lesson['id'], TEACHER, cid, L, int(m.group(1)) if m else None, int(m.group(2)) if m else None,
                   pg.get('date'), re.sub(r'^Week\d+_Lesson\d+\s*·?\s*', '', header), int(lesson['notTaught']), pg.get('learned', ''), pg.get('next', '')))
        for st in students:
            row = str(st['row'] - 2)
            att, part, note = (C.get(S.col(base + j) + row, '') for j in range(3))
            if not (att or part or note): continue
            status = STATUS.get(att)
            if status is None: report.setdefault(name, []).append(f'第 {L+1} 节 {st["name"]}：不认识的出勤「{att}」'); status = att
            rec = {'lesson': L, 'student': st['id'], 'status': status, 'stars': stars_of(part, note), 'starsForScore': stars_for_score(part),
                   'level': level_of(part), 'warned': note.startswith('警告：'), 'raw': bool(part or note), 'part': part,
                   'warningNote': note[3:] if note.startswith('警告：') else '', 'note': '' if note.startswith('警告：') else note}
            records.append(rec)
            db.execute('INSERT INTO lesson_records VALUES (?,?,?,?,?,?,?,?,?,?)', (lesson['id'], st['id'], TEACHER, status, rec['stars'], rec['level'],
                       int(rec['warned']), note[3:] if rec['warned'] else '', '' if rec['warned'] else note, NOW))
    # 单元测评：Unit 1–4 + 期末小测；听和说用「听说分项.json」，没有就用 Excel 的听说合计
    assessments, scores = [], []
    split = ls_split.get(name, {})
    for u in range(5):
        kind, idx = ('unit', u) if u < 4 else ('final_quiz', 0)
        aid = f'{cid}-{kind}{idx}'
        topic = U.get(S.col(3 + u * 3) + '3', '')
        assessments.append({'id': aid, 'kind': kind, 'idx': idx, 'title': topic})
        db.execute('INSERT INTO assessments VALUES (?,?,?,?,?,?)', (aid, TEACHER, cid, kind, idx, topic))
        for st in students:
            r = str(st['row'])
            vals = {'ls': num(U.get(S.col(3 + u * 3) + r)), 'read': num(U.get(S.col(4 + u * 3) + r)), 'write': num(U.get(S.col(5 + u * 3) + r))}
            sp = split.get(str(u), {}).get(st['code']) or split.get(str(u), {}).get('name:' + st['name']) or {}
            if num(sp.get('listen')) is not None: vals['listen'] = float(sp['listen'])
            if num(sp.get('speak')) is not None: vals['speak'] = float(sp['speak'])
            for item, v in vals.items():
                if v is None: continue
                scores.append({'assessment': aid, 'student': st['id'], 'item': item, 'value': v})
                db.execute('INSERT INTO scores VALUES (?,?,?,?,?,?,?)', (aid, st['id'], TEACHER, item, v, 'import', NOW))
    # PBL 1–4：过程、成果
    for p in range(4):
        aid = f'{cid}-pbl{p}'
        assessments.append({'id': aid, 'kind': 'pbl', 'idx': p, 'title': P.get(S.col(3 + p * 2) + '2', '')})
        db.execute('INSERT INTO assessments VALUES (?,?,?,?,?,?)', (aid, TEACHER, cid, 'pbl', p, P.get(S.col(3 + p * 2) + '2', '')))
        for st in students:
            r = str(st['row'] - 1)
            for j, item in enumerate(('process', 'outcome')):
                v = num(P.get(S.col(3 + p * 2 + j) + r))
                if v is None: continue
                scores.append({'assessment': aid, 'student': st['id'], 'item': item, 'value': v})
                db.execute('INSERT INTO scores VALUES (?,?,?,?,?,?,?)', (aid, st['id'], TEACHER, item, v, 'import', NOW))
    # 外出卡
    for k, e in enumerate(exits.get('history', [])):
        if e.get('className') != name: continue
        sid = cid + '-' + str(e.get('studentId'))
        if not any(s['id'] == sid for s in students): continue
        db.execute('INSERT INTO exit_cards VALUES (?,?,?,?,?,?,?)', (f'{cid}-x{k}', TEACHER, cid, sid, e.get('destination', ''), e.get('outAt'), e.get('backAt')))
    data = {'name': name, 'school': R.get('C1', ''), 'settings': settings, 'lessons': lessons, 'students': students, 'records': records, 'assessments': assessments, 'scores': scores,
            'finalQuizIncluded': str(U.get('E1', '')).strip().lower() == 'yes'}
    (out / (name + '.json')).write_text(json.dumps(data, ensure_ascii=False))
    print(f'{name}: {len(students)} 名学生，{len(records)} 条课堂记录，{len(scores)} 个分数')
db.commit(); db.close()
shutil.copyfile(db_path, final_db)
for name, problems in report.items():
    print(f'⚠ {name}:', *problems[:10], sep='\n  ')
print('已写入', final_db)
