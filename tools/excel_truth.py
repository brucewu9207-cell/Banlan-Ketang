#!/usr/bin/env python3
"""用星星榜自己的公式引擎算出 Excel「期末汇总」每个学生 C–K 列的值，作为核对标准。
用法：python3 excel_truth.py <星星榜文件夹> <输出文件夹> 9A 9G1 ..."""
import json, os, sys
from pathlib import Path
src, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
os.environ['CLASSROOM_DATA_ROOT'] = str(src)
sys.path.insert(0, str(src / '课堂星星榜.app/Contents/Resources'))
import classroom_server as S
from workbook_engine import Engine

KEYS = ['att', 'part', 'ls', 'read', 'write', 'process', 'outcome', 'total', 'grade']
for name in sys.argv[3:]:
    path = S.FILES[name]; R = S.readbook(path)[S.ROSTER][1]; eng = Engine(S.model(path))
    rows = {}
    for i in range(5, 45):
        if not R.get('B' + str(i)): continue
        code = str(R.get('C' + str(i), '')).strip() or ('row' + str(i))
        vals = [eng.cell(S.FINAL, S.col(c) + str(i + 1)) for c in range(3, 12)]
        rows[code] = {k: (None if v in ('', None) else v) for k, v in zip(KEYS, vals)}
    (out / (name + '.excel.json')).write_text(json.dumps(rows, ensure_ascii=False))
    print(name, len(rows), '名学生')
