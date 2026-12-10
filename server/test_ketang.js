// 本地模拟测试：用 Node 自带的 SQLite 模拟 D1，按真实接口跑一遍斑斓课堂后台
// 用法：node --experimental-sqlite test_ketang.js <线上版文件夹> <课堂模块.js>
const fs = require('fs'), path = require('path'), vm = require('vm');
const { DatabaseSync } = require('node:sqlite');
const [ONLINE, MODULE] = process.argv.slice(2);
let fail = 0, pass = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };

// ── D1 模拟 ──
function makeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  const clean = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
  const D1 = {
    broken: null,
    prepare(sql) {
      const st = { sql, args: [], bind(...a) { this.args = clean(a); return this; },
        _check() { if (D1.broken) throw new Error(D1.broken); return db.prepare(sql); },
        async first() { return this._check().get(...this.args) || null; },
        async all() { return { results: this._check().all(...this.args) }; },
        async run() { const r = this._check().run(...this.args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } };
      return st;
    },
    async batch(stmts) { db.exec('BEGIN'); try { const out = []; for (const s of stmts) out.push(await s.run()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } },
    raw: db,
  };
  return D1;
}

const D1 = makeD1();
D1.raw.exec(fs.readFileSync(path.join(ONLINE, 'schema.sql'), 'utf8'));
const std = fs.readFileSync(path.join(ONLINE, 'scheme-standard.json'), 'utf8');
D1.raw.prepare("INSERT INTO schemes (id, owner_id, name, version, config, updated_at) VALUES ('standard', NULL, ?, 1, ?, ?)").run(JSON.parse(std).name, std, new Date().toISOString());
const kv = new Map([['teacher_username:mozhou', 'T-bruce'], ['teacher_username:alice', 'T-alice'],
  ['teacher:T-bruce', JSON.stringify({ id: 'T-bruce', username: 'mozhou', displayName: 'Bruce' })], ['teacher:T-alice', JSON.stringify({ id: 'T-alice', username: 'alice' })]]);
const env = { DB: D1, BANLAN_KV: { get: async k => kv.get(k) ?? null } };

const ctx = { console, Response, Request, URL, crypto, JSON, Date, Math, Number, String, Array, Object, Map, Set, Promise, Error, RegExp, globalThis: null };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(`
function jsonResponse(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } }); }
async function safeJSON(request) { try { return await request.json(); } catch { return null; } }
const OWNER_USERNAMES = ['mozhou'];
` + fs.readFileSync(path.join(ONLINE, 'scoring.js'), 'utf8') + '\n' + fs.readFileSync(MODULE, 'utf8') + '\nthis.ketangRoutes = ketangRoutes;', ctx);

const T = { bruce: { id: 'T-bruce', username: 'mozhou', displayName: 'Bruce' }, alice: { id: 'T-alice', username: 'alice' } };
async function call(who, method, url, body) {
  const req = new Request('https://x' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  for (const r of ctx.ketangRoutes) { if (r.m !== method) continue; const m = url.split("?")[0].match(r.p); if (!m) continue; const res = await r.h(req, env, m, T[who]); return { status: res.status, body: await res.json() }; }
  return { status: 404, body: { error: 'no route' } };
}

(async () => {
  const boot = await call('bruce', 'GET', '/api/ketang/bootstrap');
  ok(boot.status === 200 && boot.body.classes.length === 0, '第一次进来没有班级');
  ok(boot.body.schemes.some(s => s.id === 'standard'), '能看到项目组标准版');

  // 1) 导入 4 个班（带 Bruce 的个人方案），核对分数
  const scheme = JSON.parse(fs.readFileSync(path.join(ONLINE, 'scheme-bruce.json'), 'utf8'));
  const stars = JSON.parse(fs.readFileSync(path.join(process.env.HOME, 'stars.json'), 'utf8'));
  const ids = {}; let mySchemeId = null;
  for (const name of ['9A', '9G1', '9G2', '9G3']) {
    const data = JSON.parse(fs.readFileSync(path.join(ONLINE, '导入结果', name + '.json'), 'utf8'));
    const r = await call('bruce', 'POST', '/api/ketang/import', mySchemeId ? { data, schemeId: mySchemeId } : { data, scheme });
    ok(r.status === 200, `导入 ${name}: ${JSON.stringify(r.body).slice(0, 120)}`);
    ids[name] = r.body.id; mySchemeId = r.body.schemeId;
    const g = await call('bruce', 'GET', '/api/ketang/classes/' + r.body.id);
    const truth = JSON.parse(fs.readFileSync(path.join(ONLINE, '导入结果', name + '.excel.json'), 'utf8'));
    let bad = 0;
    for (const s of g.body.results) {
      const t = truth[s.code];
      for (const k of ['att', 'part', 'ls', 'read', 'write', 'process', 'outcome', 'total', 'grade']) {
        const a = s[k], b = t[k]; const same = (a == null || a === '') && (b == null || b === '') || a === b || (typeof a === 'number' && Math.abs(a - b) < 1e-9);
        if (!same) { bad++; if (bad < 5) console.log(`   ${name} ${s.name} ${k}: 接口 ${a} ≠ Excel ${b}`); }
      }
      if (stars[name][s.code] !== undefined && stars[name][s.code] !== s.stars) { bad++; console.log(`   ${name} ${s.name} 星星: 接口 ${s.stars} ≠ 星星榜 ${stars[name][s.code]}`); }
    }
    ok(bad === 0, `${name} 通过接口算出的分数和星星与 Excel / 星星榜一致（${g.body.results.length} 人）`);
  }

  // 2) 老师之间互相看不到
  const a1 = await call('alice', 'GET', '/api/ketang/classes/' + ids['9A']);
  ok(a1.status === 404, '别的老师打不开 Bruce 的班');
  const a2 = await call('alice', 'GET', '/api/ketang/bootstrap');
  ok(a2.body.classes.length === 0 && !a2.body.schemes.some(s => s.id === mySchemeId), '别的老师看不到 Bruce 的班和个人方案');
  const a3 = await call('alice', 'POST', `/api/ketang/classes/${ids['9A']}/lessons/3/stars`, { studentId: 'x', delta: 1 });
  ok(a3.status === 404, '别的老师不能给 Bruce 的班加星');

  // 3) 新建班、加学生、点名必须全选
  const c = await call('alice', 'POST', '/api/ketang/classes', { name: '7B' });
  ok(c.status === 200, '建班');
  const cid = c.body.id;
  const add = await call('alice', 'POST', `/api/ketang/classes/${cid}/students`, { students: [{ code: '1', name: '阿里', number: 1 }, { code: '2', name: '哈桑', number: 2 }, { code: '2', name: '重复', number: 3 }] });
  ok(add.body.added.length === 2 && add.body.skipped.length === 1, '加学生，重复学号跳过');
  const [s1, s2] = add.body.added.map(s => s.id);
  const att1 = await call('alice', 'POST', `/api/ketang/classes/${cid}/lessons/0/attendance`, { records: [{ studentId: s1, status: 'present' }] });
  ok(att1.status === 400 && att1.body.code === 'incomplete' && att1.body.missing[0] === s2, '有人没点名就不能保存');
  const att2 = await call('alice', 'POST', `/api/ketang/classes/${cid}/lessons/0/attendance`, { opId: 'att-1', records: [{ studentId: s1, status: 'present' }, { studentId: s2, status: 'absent' }] });
  ok(att2.status === 200, '全部点名后保存成功');

  // 4) 加星：重复补传只算一次；撤销
  const st1 = await call('alice', 'POST', `/api/ketang/classes/${cid}/lessons/0/stars`, { studentId: s1, delta: 1, opId: 'op-a' });
  const st2 = await call('alice', 'POST', `/api/ketang/classes/${cid}/lessons/0/stars`, { studentId: s1, delta: 1, opId: 'op-a' });
  const st3 = await call('alice', 'POST', `/api/ketang/classes/${cid}/lessons/0/stars`, { studentId: s1, delta: 1, opId: 'op-b' });
  ok(st1.body.stars === 1 && st2.body.duplicate && st3.body.stars === 2, '同一个操作补传两次只加一次星');
  const st4 = await call('alice', 'POST', `/api/ketang/classes/${cid}/lessons/0/stars`, { studentId: s2, delta: -1, opId: 'op-c' });
  ok(st4.body.stars === 0, '减星不会变成负数');
  let h = await call('alice', 'GET', `/api/ketang/classes/${cid}/history`);
  const lastStar = h.body.history.find(x => x.action === 'stars.add' && x.target.includes(s1));
  const u1 = await call('alice', 'POST', '/api/ketang/undo', { id: lastStar.id });
  let g = await call('alice', 'GET', '/api/ketang/classes/' + cid);
  ok(u1.status === 200 && g.body.results.find(r => r.id === s1).stars === 1, '撤销最后一次加星');
  const u2 = await call('alice', 'POST', '/api/ketang/undo', { id: lastStar.id });
  ok(u2.status === 400, '同一条不能撤销两次');
  const u3 = await call('bruce', 'POST', '/api/ketang/undo', { id: lastStar.id });
  ok(u3.status === 404, '不能撤销别人的操作');

  // 5) 分数、计分（标准版）、撤销分数
  const as = g.body.assessments.find(a => a.kind === 'unit' && a.idx === 0);
  await call('alice', 'PUT', `/api/ketang/classes/${cid}/scores`, { assessmentId: as.id, studentId: s1, item: 'read', value: 12 });
  await call('alice', 'PUT', `/api/ketang/classes/${cid}/scores`, { assessmentId: as.id, studentId: s1, item: 'read', value: 9 });
  g = await call('alice', 'GET', '/api/ketang/classes/' + cid);
  ok(g.body.results.find(r => r.id === s1).read === 9, '改分数');
  h = await call('alice', 'GET', `/api/ketang/classes/${cid}/history`);
  await call('alice', 'POST', '/api/ketang/undo', { id: h.body.history.find(x => x.action === 'score.set').id });
  g = await call('alice', 'GET', '/api/ketang/classes/' + cid);
  const r1 = g.body.results.find(r => r.id === s1), r2 = g.body.results.find(r => r.id === s2);
  ok(r1.read === 12, '撤销改分，回到 12');
  ok(r1.att === 10 && r2.att === 0 && r1.part === 7 && r2.part === null, `标准版计分：出勤 ${r1.att}/${r2.att}，参与 ${r1.part}/${r2.part}`);
  const bad = await call('alice', 'PUT', `/api/ketang/classes/${cid}/scores`, { assessmentId: as.id, studentId: s1, item: 'read', value: 'abc' });
  ok(bad.status === 400, '不合法的分数被拒绝');

  // 6) 回收站：删学生、删班、恢复
  await call('alice', 'DELETE', `/api/ketang/classes/${cid}/students/${s2}`);
  let t = await call('alice', 'GET', '/api/ketang/trash');
  ok(t.body.students.some(s => s.id === s2), '删掉的学生在回收站');
  await call('alice', 'POST', '/api/ketang/trash/restore', { kind: 'student', id: s2 });
  await call('alice', 'DELETE', `/api/ketang/classes/${cid}`);
  ok((await call('alice', 'GET', '/api/ketang/classes/' + cid)).status === 404, '删掉的班打不开');
  await call('alice', 'POST', '/api/ketang/trash/restore', { kind: 'class', id: cid });
  g = await call('alice', 'GET', '/api/ketang/classes/' + cid);
  ok(g.status === 200 && g.body.students.length === 2, '班级和学生都恢复了');

  // 7) 个性化方案：自己的能改，别人的、公共的不能改
  const sv = await call('alice', 'POST', '/api/ketang/schemes', { config: { ...JSON.parse(std), name: 'Alice 的方案' } });
  ok(sv.status === 200, '保存个性化方案');
  ok((await call('bruce', 'POST', '/api/ketang/schemes', { id: sv.body.id, config: JSON.parse(std) })).status === 403, '不能改别人的方案');
  ok((await call('alice', 'POST', '/api/ketang/schemes', { id: 'standard', config: JSON.parse(std) })).status === 403, '普通老师不能改项目组标准版');
  ok((await call('bruce', 'POST', '/api/ketang/schemes', { id: 'standard', config: JSON.parse(std) })).status === 200, 'Bruce 可以更新项目组标准版');

  // 8) 班级转交
  const tr0 = await call('alice', 'POST', `/api/ketang/classes/${cid}/transfer`, { username: 'mozhou', confirmName: '错的' });
  ok(tr0.status === 400, '转交要输入班名确认');
  const tr = await call('alice', 'POST', `/api/ketang/classes/${cid}/transfer`, { username: 'mozhou', confirmName: '7B' });
  ok(tr.status === 200 && (await call('bruce', 'GET', '/api/ketang/classes/' + cid)).status === 200 && (await call('alice', 'GET', '/api/ketang/classes/' + cid)).status === 404, '班级转交给 Bruce');


  // 8b) Mac 版页面：整节课保存（出勤阶段 → 课堂表现阶段）、补课保留、通用小文件
  const ls0 = await call('bruce', 'POST', `/api/ketang/classes/${cid}/lessons/5/save`, { opId: 'ls-1', date: '2026-12-01', stage: 'attendance', students: [{ studentId: s1, status: 'present' }] });
  ok(ls0.status === 400 && ls0.body.code === 'roster', '整节保存：名单不全会被拒绝');
  const ls1 = await call('bruce', 'POST', `/api/ketang/classes/${cid}/lessons/5/save`, { opId: 'ls-2', date: '2026-12-01', stage: 'attendance', students: [{ studentId: s1, status: 'present' }, { studentId: s2, status: 'absent' }] });
  g = await call('bruce', 'GET', '/api/ketang/classes/' + cid);
  let rr = g.body.records.filter(r => r.lesson === 5);
  ok(ls1.status === 200 && rr.find(r => r.student === s1).level === 'pending' && rr.find(r => r.student === s2).status === 'absent', '出勤阶段：出勤的学生参与分待录入');
  await call('bruce', 'PUT', `/api/ketang/classes/${cid}/lessons/5/records/${s2}`, { status: 'makeup' });
  const ls2 = await call('bruce', 'POST', `/api/ketang/classes/${cid}/lessons/5/save`, { opId: 'ls-3', date: '2026-12-01', stage: 'full', students: [{ studentId: s1, status: 'present', stars: 6, warn: 1, warningNote: '说话', note: 'x', notebook: true }, { studentId: s2, status: 'absent', stars: 3 }] });
  g = await call('bruce', 'GET', '/api/ketang/classes/' + cid);
  rr = g.body.records.filter(r => r.lesson === 5);
  const x1 = rr.find(r => r.student === s1), x2 = rr.find(r => r.student === s2);
  ok(ls2.status === 200 && x1.stars === 6 && x1.level === '' && JSON.parse(x1.extra).warn === 1 && JSON.parse(x1.extra).notebook && x1.warning_note === '说话', '课堂表现阶段：星星、警告、作业本奖励都保存');
  ok(x2.status === 'makeup' && x2.stars === 0, '已登记的补课保留，缺勤不计星');
  ok(g.body.lessons.find(l => l.idx === 5).date === '2026-12-01', '课次日期保存');
  const dup = await call('bruce', 'POST', `/api/ketang/classes/${cid}/lessons/5/save`, { opId: 'ls-3', date: '2026-12-01', stage: 'full', students: [] });
  ok(dup.body.duplicate, '整节保存重复补传只执行一次');
  h = await call('bruce', 'GET', `/api/ketang/classes/${cid}/history`);
  await call('bruce', 'POST', '/api/ketang/undo', { id: h.body.history.find(x => x.action === 'lesson.save').id });
  g = await call('bruce', 'GET', '/api/ketang/classes/' + cid);
  ok(g.body.records.find(r => r.lesson === 5 && r.student === s1).level === 'pending', '撤销整节保存，回到出勤阶段');
  const nt = await call('bruce', 'POST', `/api/ketang/classes/${cid}/lessons/6/save`, { opId: 'ls-4', date: '2026-12-02', notTaught: true, reason: '', students: [{ studentId: s1 }, { studentId: s2 }] });
  ok(nt.status === 400, '未授课要填原因');
  await call('bruce', 'PUT', '/api/ketang/docs/tiers%3A' + cid, { value: [{ name: 'A', ids: [s1] }] });
  await call('bruce', 'PUT', '/api/ketang/docs/progress', { value: { a: 1 } });
  const d1 = await call('bruce', 'GET', '/api/ketang/docs?keys=progress,tiers:' + cid + ',none');
  ok(d1.body.docs.progress.value.a === 1 && d1.body.docs['tiers:' + cid].value[0].name === 'A' && !d1.body.docs.none, '通用小文件读写');
  const d2 = await call('alice', 'GET', '/api/ketang/docs?keys=progress');
  ok(!d2.body.docs.progress, '别的老师读不到我的小文件');
  const d3 = await call('bruce', 'GET', '/api/ketang/docs?prefix=tiers:');
  ok(Object.keys(d3.body.docs).length === 1, '按前缀读小文件');

  // 9) 付费意愿
  const p = await call('alice', 'POST', '/api/ketang/pay-interest', {});
  await call('alice', 'POST', '/api/ketang/pay-interest', {});
  ok(p.body.total === 1, '愿意付费只记一次');

  // 10) 免费额度用完：返回 503 + quota，不崩溃
  D1.broken = 'D1_ERROR: Exceeded maximum daily rows written limit';
  const q = await call('bruce', 'GET', '/api/ketang/bootstrap');
  ok(q.status === 503 && q.body.code === 'quota', '额度用完返回 quota 提示');
  D1.broken = null;

  console.log(`\n斑斓课堂后台模拟测试：通过 ${pass} 项，失败 ${fail} 项`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error('测试中断：', e); process.exitCode = 1; });
