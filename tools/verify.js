// 逐格核对：计分引擎（Bruce 方案）算出来的分数 vs Excel 期末汇总
// 用法：node verify.js <导入结果文件夹> 9A 9G1 ...
const fs = require('fs'), path = require('path');
const { scoreClass, starTotals } = require('./scoring.js');
const scheme = JSON.parse(fs.readFileSync(path.join(__dirname, 'scheme-bruce.json'), 'utf8'));
const dir = process.argv[2], KEYS = ['att', 'part', 'ls', 'read', 'write', 'process', 'outcome', 'total', 'grade'];
let cells = 0, bad = 0;
for (const name of process.argv.slice(3)) {
  const cls = JSON.parse(fs.readFileSync(path.join(dir, name + '.json'), 'utf8'));
  const truth = JSON.parse(fs.readFileSync(path.join(dir, name + '.excel.json'), 'utf8'));
  const got = scoreClass(cls, scheme), stars = starTotals(cls);
  let classBad = 0;
  for (const s of got) {
    const t = truth[s.code] || {};
    for (const k of KEYS) {
      cells++;
      const a = s[k], b = t[k];
      const same = (a === null || a === '') && (b === null || b === '') || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9) || a === b;
      if (!same) { bad++; classBad++; if (classBad <= 15) console.log(`  ✗ ${name} ${s.name}（${s.code}）${k}: 引擎 ${a} ≠ Excel ${b}`, k === 'att' || k === 'part' ? JSON.stringify(s.detail) : ''); }
    }
  }
  console.log(`${name}: ${got.length} 名学生 × ${KEYS.length} 项，${classBad ? '✗ ' + classBad + ' 格不一致' : '✓ 全部一致'}；星星总数示例 ${[...stars.values()].slice(0, 5).join(', ')}`);
}
console.log(`\n共核对 ${cells} 格，${bad ? '✗ 不一致 ' + bad + ' 格' : '✓ 全部一致'}`);
process.exitCode = bad ? 1 : 0;
