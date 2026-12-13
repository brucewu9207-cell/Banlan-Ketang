// 本地预览服务器：不用部署，在电脑上把「斑斓课堂」前后台一起跑起来
// 用法：node --experimental-sqlite server/dev_server.js [端口]
//   打开 http://localhost:8787/?api=http://localhost:8787
//   测试账号：mozhou / 1234（老板账号）、alice / 1234
// 数据只在内存里，关掉就没了。
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), PORT = Number(process.argv[2] || 8787);

const db = new DatabaseSync(':memory:');
const clean = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const D1 = {
  broken: null,
  prepare(sql) {
    return { args: [], bind(...a) { this.args = clean(a); return this; },
      _s() { if (D1.broken) throw new Error(D1.broken); return db.prepare(sql); },
      async first() { return this._s().get(...this.args) || null; },
      async all() { return { results: this._s().all(...this.args) }; },
      async run() { const r = this._s().run(...this.args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } };
  },
  async batch(stmts) { db.exec('BEGIN'); try { const o = []; for (const s of stmts) o.push(await s.run()); db.exec('COMMIT'); return o; } catch (e) { db.exec('ROLLBACK'); throw e; } },
};
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
const std = fs.readFileSync(path.join(__dirname, 'scheme-standard.json'), 'utf8');
db.prepare("INSERT INTO schemes (id, owner_id, name, version, config, updated_at) VALUES ('standard', NULL, ?, 1, ?, ?)").run(JSON.parse(std).name, std, new Date().toISOString());

const users = { mozhou: { id: 'T-bruce', username: 'mozhou', displayName: 'Bruce' }, alice: { id: 'T-alice', username: 'alice', displayName: 'Alice' } };
const kv = new Map();
for (const u of Object.values(users)) { kv.set('teacher_username:' + u.username, u.id); kv.set('teacher:' + u.id, JSON.stringify(u)); }
const env = { DB: D1, BANLAN_KV: { get: async k => kv.get(k) ?? null } };
const sessions = new Map();

const ctx = { console, Response, Request, URL, crypto, JSON, Date, Math, Number, String, Array, Object, Map, Set, Promise, Error, RegExp };
ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(`function jsonResponse(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8' } }); }
async function safeJSON(r) { try { return await r.json(); } catch { return null; } }
const OWNER_USERNAMES = ['mozhou'];
` + fs.readFileSync(path.join(__dirname, 'scoring.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'ketang-module.js'), 'utf8') + '\nthis.ketangRoutes = ketangRoutes;', ctx);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const send = (status, body, type = 'application/json; charset=utf-8') => { res.writeHead(status, { 'Content-Type': type, ...cors }); res.end(body); };
  if (req.method === 'OPTIONS') return send(204, '');
  if (url.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks).toString() : undefined;
    // 调试开关：/api/dev/break?msg=... 模拟数据库出错或额度用完；/api/dev/fix 恢复
    if (url.pathname === '/api/dev/break') { D1.broken = url.searchParams.get('msg') || 'D1 daily limit exceeded'; return send(200, '{"ok":true}'); }
    if (url.pathname === '/api/dev/fix') { D1.broken = null; return send(200, '{"ok":true}'); }
    if (url.pathname === '/api/teacher/login' && req.method === 'POST') {
      const b = JSON.parse(body || '{}'), u = users[b.username];
      if (!u || b.password !== '1234') return send(401, JSON.stringify({ error: '用户名或密码错误' }));
      const token = crypto.randomUUID(); sessions.set(token, u);
      return send(200, JSON.stringify({ teacher: u, token }));
    }
    for (const r of ctx.ketangRoutes) { // 不用登录的接口（如日历订阅）
      if (r.auth !== false || r.m !== req.method) continue; const m = url.pathname.match(r.p); if (!m) continue;
      const out = await r.h(new Request('http://x' + url.pathname + url.search, { method: req.method }), env, m, null);
      res.writeHead(out.status, { ...Object.fromEntries(out.headers), ...cors }); return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const token = (req.headers.authorization || '').replace(/^Bearer /, ''), teacher = sessions.get(token);
    if (!teacher) return send(401, JSON.stringify({ error: '请先登录' }));
    if (url.pathname === '/api/teacher/me') return send(200, JSON.stringify({ teacher }));
    for (const r of ctx.ketangRoutes) {
      if (r.m !== req.method) continue; const m = url.pathname.match(r.p); if (!m) continue;
      const request = new Request('http://x' + url.pathname + url.search, { method: req.method, headers: { 'Content-Type': 'application/json' }, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
      const out = await r.h(request, env, m, teacher);
      return send(out.status, await out.text());
    }
    return send(404, JSON.stringify({ error: '没有这个接口' }));
  }
  let file = path.join(ROOT, 'web', decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(path.join(ROOT, 'web')) || !fs.existsSync(file)) return send(404, 'not found', 'text/plain');
  send(200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
}).listen(PORT, () => console.log(`斑斓课堂本地预览：http://localhost:${PORT}/?api=http://localhost:${PORT}`));
