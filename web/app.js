/* 斑斓课堂 · 老师端（纯静态页面，部署在 Vercel；数据在 banlan-api 的 /api/ketang）
 * 原则：点星星、点名先在本机生效，再排队上传；断网或免费额度用完时操作留在本机，恢复后自动补传。
 */
'use strict';

// ─── 基础 ───
const API = new URLSearchParams(location.search).get('api') || 'https://banlan-api.bruce-wu9207.workers.dev';
const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 存不下就算了 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { } },
};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const fmt = v => v === null || v === undefined || v === '' ? '' : (Math.round(v * 10) / 10).toString();

const S = {
  token: store.get('kt_token'),
  me: store.get('kt_me'),
  boot: null,       // bootstrap：班级、方案、付费意愿
  cls: null,        // 当前打开的班
  lessonIdx: null,
  draft: {},        // 点名草稿 { lessonIdx: { studentId: status } }
  quotaShown: false,
};

function toast(msg, bad = false) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), bad ? 5000 : 2200);
}

function modal(html, onMount) {
  const m = $('#modal'), sh = m.querySelector('.sheet');
  sh.innerHTML = html; m.hidden = false;
  const close = () => { m.hidden = true; sh.innerHTML = ''; };
  sh.querySelectorAll('[data-close]').forEach(b => (b.onclick = close));
  m.onclick = e => { if (e.target === m) close(); };
  onMount && onMount(sh, close);
  const f = sh.querySelector('input,textarea,select'); f && setTimeout(() => f.focus(), 30);
  return close;
}
function confirmBox(title, text, okText = '确定', danger = false) {
  return new Promise(res => modal(`<h2>${esc(title)}</h2><p>${text}</p><div class="actions"><button data-close>取消</button><button class="${danger ? 'danger' : 'primary'}" id="ok">${esc(okText)}</button></div>`,
    (sh, close) => { sh.querySelector('#ok').onclick = () => { close(); res(true); }; sh.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => res(false))); }));
}

// ─── 接口 ───
async function api(method, path, body) {
  let res;
  try {
    res = await fetch(API + path, { method, headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) { return { ok: false, status: 0, data: { error: '连不上服务器，请检查网络' }, offline: true }; }
  let data = {}; try { data = await res.json(); } catch { }
  if (res.status === 401 && S.token) { logout(true); }
  if (res.status === 503) quotaNotice(data);
  return { ok: res.ok, status: res.status, data };
}

function quotaNotice(data) {
  setNet();
  if (S.quotaShown) return; S.quotaShown = true;
  const quota = data && data.code === 'quota';
  modal(`<h2>${quota ? '今天的免费用量用完了' : '服务器暂时不可用'}</h2>
    <p>${quota ? '斑斓课堂用的是免费服务器，每天有用量上限。' : '数据库暂时连不上。'}<b>你刚才的操作已经保存在这台设备上</b>，恢复后会自动补传，不会丢。</p>
    <p class="muted small">请先不要清除浏览器数据，也尽量继续用这台设备记录。${quota ? '额度每天阿联酋时间凌晨 4 点重置。' : ''}</p>
    ${quota ? '<p>如果以后需要付费来保证不受限制，你愿意支持吗？</p>' : ''}
    <div class="actions">${quota ? '<button id="pay">我愿意付费支持</button>' : ''}<button class="primary" data-close>知道了</button></div>`,
  (sh, close) => { const p = sh.querySelector('#pay'); if (p) p.onclick = async () => { close(); await payInterest(true); }; });
}

// ─── 离线操作队列 ───
const Q = {
  list: store.get('kt_queue', []),
  busy: false,
  save() { store.set('kt_queue', this.list); setNet(); },
  add(op) { op.id = op.id || uid(); op.at = Date.now(); this.list.push(op); this.save(); this.flush(); },
  async flush() {
    if (this.busy || !this.list.length || !S.token) return;
    this.busy = true; let reload = false;
    while (this.list.length) {
      const op = this.list[0];
      const r = await api(op.m, op.u, op.b);
      if (r.offline || r.status === 503 || r.status >= 500) { Q.lastError = r.data.error || '上传失败'; break; }
      Q.lastError = null;
      this.list.shift(); this.save();
      if (!r.ok && r.status !== 401) { toast(`「${op.label || '一条操作'}」没保存成功：${r.data.error || r.status}`, true); reload = true; }
    }
    this.busy = false; setNet();
    if (reload && S.cls && !this.list.length) loadClass(S.cls.class.id, true);
  },
  pendingFor(classId) { return this.list.filter(o => o.cls === classId).length; },
};
setInterval(() => Q.flush(), 20000);
addEventListener('online', () => Q.flush());
addEventListener('beforeunload', e => { if (Q.list.length) { e.preventDefault(); e.returnValue = ''; } });

function setNet() {
  const n = $('#net'); if (!n) return;
  if (!Q.list.length) { n.hidden = true; return; }
  n.hidden = false; n.className = 'net' + (Q.lastError ? ' bad' : '');
  n.textContent = (Q.lastError ? '⚠ ' : '⏳ ') + Q.list.length + ' 条待上传';
  n.title = Q.lastError || '正在上传';
  n.onclick = () => modal(`<h2>${Q.list.length} 条操作待上传</h2><p>${Q.lastError ? esc(Q.lastError) + '。' : ''}这些操作已经保存在这台设备上，网络或服务器恢复后会自动补传。</p>
    <div class="list">${Q.list.slice(0, 30).map(o => `<div class="item small"><span class="grow">${esc(o.label || o.u)}</span><span class="muted">${new Date(o.at).toLocaleTimeString()}</span></div>`).join('')}</div>
    <div class="actions"><button class="primary" id="retry">现在重试</button><button data-close>关闭</button></div>`,
  (sh, close) => { sh.querySelector('#retry').onclick = () => { close(); Q.flush(); }; });
}

// ─── 登录 ───
function logout(expired) {
  S.token = null; S.me = null; store.del('kt_token'); store.del('kt_me');
  if (expired) toast('登录已过期，请重新登录', true);
  location.hash = '#/login'; route();
}

function renderLogin() {
  $('#crumb').textContent = ''; $('#who').textContent = '';
  $('#app').innerHTML = `<div class="login card stack">
    <h1>★ 斑斓课堂</h1>
    <p class="muted center">课堂记录 · 星星榜 · 学期成绩<br>用<b>斑斓老师账号</b>登录（和斑斓汉字同一个账号）</p>
    <form id="lf" class="stack">
      <label class="f"><span>用户名</span><input name="u" autocomplete="username" autocapitalize="off" required></label>
      <label class="f"><span>密码</span><input name="p" type="password" autocomplete="current-password" required></label>
      <p class="err" id="le"></p>
      <button class="primary" style="width:100%">登录</button>
    </form>
    <p class="muted small center">还没有斑斓账号？先到斑斓汉字老师端注册。忘记密码请联系管理员重置。</p>
  </div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button'); btn.disabled = true; $('#le').textContent = '';
    const r = await api('POST', '/api/teacher/login', { username: f.u.value.trim(), password: f.p.value });
    btn.disabled = false;
    if (!r.ok) { $('#le').textContent = r.data.error || '登录失败'; return; }
    S.token = r.data.token; S.me = { name: r.data.teacher.displayName || r.data.teacher.username, username: r.data.teacher.username };
    store.set('kt_token', S.token); store.set('kt_me', S.me);
    location.hash = '#/'; Q.flush();
  };
}

// ─── 首页：我的班级 ───
async function loadBoot() {
  const r = await api('GET', '/api/ketang/bootstrap');
  if (r.ok) { S.boot = r.data; store.set('kt_boot', r.data); }
  else if (!S.boot) S.boot = store.get('kt_boot');
  return S.boot;
}
const schemeName = id => { const s = S.boot && S.boot.schemes.find(x => x.id === id); return s ? s.name : '评分方案'; };

async function renderHome() {
  $('#crumb').textContent = '';
  const b = await loadBoot();
  if (!b) { $('#app').innerHTML = `<p class="err center">连不上服务器，请检查网络后刷新。</p>`; return; }
  $('#app').innerHTML = `
    <h1>我的班级 <span class="muted small">${esc(b.term.year)} ${esc(b.term.name)}</span></h1>
    <div class="toolbar">
      <button class="primary" id="newc">＋ 新建班级</button>
      <button id="imp">从 Mac 版星星榜导入</button>
      <a class="btn" href="#/schemes">评分方案</a>
      <a class="btn" href="#/trash">回收站</a>
      <span class="grow"></span>
      <button id="pay" title="斑斓课堂目前免费">${b.payInterest.mine ? '✓ 已登记付费意愿' : '💛 愿意付费支持'}</button>
    </div>
    ${b.classes.length ? `<div class="classes">${b.classes.map(c => `<a class="cls" href="#/c/${esc(c.id)}/lesson">
        <b>${esc(c.name)}</b><span class="muted">${esc(c.school || '')}</span>
        <div class="row small" style="margin-top:8px"><span class="pill green">${c.students} 名学生</span><span class="pill">${esc(schemeName(c.scheme_id))}</span>
        ${Q.pendingFor(c.id) ? `<span class="pill gold">${Q.pendingFor(c.id)} 条待上传</span>` : ''}</div></a>`).join('')}</div>`
      : `<div class="card center stack"><p>还没有班级。</p><p class="muted">点「新建班级」开始，或者从 Mac 版星星榜导入。</p></div>`}`;
  $('#newc').onclick = newClassDialog;
  $('#imp').onclick = importDialog;
  $('#pay').onclick = () => payInterest(!b.payInterest.mine);
}

function schemeChoices(selected = 'standard') {
  const list = S.boot.schemes;
  return `<div class="radio-cards">${list.map(s => `<label><input type="radio" name="scheme" value="${esc(s.id)}" ${s.id === selected ? 'checked' : ''}>
    <span><b>${esc(s.name)}</b><br><span class="muted small">${s.id === 'standard' ? '项目组统一的评分方式（推荐）' : '我的个性化方案'}</span></span></label>`).join('')}</div>
    <p class="small muted">想按自己的方式计分？到「评分方案」里新建一个个性化方案。</p>`;
}

function newClassDialog() {
  modal(`<h2>新建班级</h2><form id="f" class="stack">
    <label class="f"><span>班级名称</span><input name="name" placeholder="例如 9A" maxlength="40" required></label>
    <label class="f"><span>学校（可不填）</span><input name="school" maxlength="80"></label>
    <div><span class="muted small">评分方案</span>${schemeChoices()}</div>
    <label class="f"><span>学生名单（可以以后再加）：每行一个，学号和姓名用空格或 Tab 隔开</span><textarea name="list" placeholder="2016036455 ABDALLA ADIL"></textarea></label>
    <div class="actions"><button type="button" data-close>取消</button><button class="primary">创建</button></div></form>`,
  (sh, close) => sh.querySelector('#f').onsubmit = async e => {
    e.preventDefault(); const f = e.target, btn = f.querySelector('.primary'); btn.disabled = true;
    const r = await api('POST', '/api/ketang/classes', { name: f.name.value, school: f.school.value, schemeId: f.scheme.value });
    if (!r.ok) { btn.disabled = false; toast(r.data.error || '创建失败', true); return; }
    const students = parseRoster(f.list.value);
    if (students.length) { const a = await api('POST', `/api/ketang/classes/${r.data.id}/students`, { students }); if (a.ok && a.data.skipped.length) toast(`${a.data.skipped.length} 行没导入（学号重复或为空）`, true); }
    close(); location.hash = `#/c/${r.data.id}/lesson`;
  });
}

function parseRoster(text) {
  return String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map((l, i) => {
    const m = l.split(/\t|,|，/).length > 1 ? l.split(/\t|,|，/).map(x => x.trim()) : [l.split(/\s+/)[0], l.split(/\s+/).slice(1).join(' ')];
    return { code: m[0], name: m.slice(1).join(' ').trim(), number: i + 1 };
  });
}

function importDialog() {
  const mine = S.boot.schemes.filter(s => s.mine);
  modal(`<h2>从 Mac 版星星榜导入</h2>
    <p class="muted small">选择 Mac 上「线上版/导入结果」文件夹里的班级文件（9A.json 这类，可一次多选）。导入后是一个新班，不会覆盖已有的班。</p>
    <form id="f" class="stack">
      <label class="f"><span>班级文件</span><input type="file" name="files" accept=".json,application/json" multiple required></label>
      <div class="radio-cards">
        <label><input type="radio" name="mode" value="standard" checked><span><b>用项目组标准版计分</b></span></label>
        ${mine.map(s => `<label><input type="radio" name="mode" value="${esc(s.id)}"><span><b>用我的方案：${esc(s.name)}</b></span></label>`).join('')}
        <label><input type="radio" name="mode" value="file"><span><b>同时导入我的个人方案文件</b><br><span class="muted small">scheme-bruce.json 这类，导入后成为只有你自己能看到的方案</span></span></label>
      </div>
      <label class="f" id="sf" hidden><span>个人方案文件</span><input type="file" name="scheme" accept=".json,application/json"></label>
      <p id="msg" class="small"></p>
      <div class="actions"><button type="button" data-close>取消</button><button class="primary">导入</button></div></form>`,
  (sh, close) => {
    const f = sh.querySelector('#f');
    f.addEventListener('change', () => (sh.querySelector('#sf').hidden = f.mode.value !== 'file'));
    f.onsubmit = async e => {
      e.preventDefault(); const btn = f.querySelector('.primary'), msg = sh.querySelector('#msg');
      const read = file => file.text().then(JSON.parse);
      let scheme = null, schemeId = f.mode.value === 'file' ? null : f.mode.value;
      try { if (f.mode.value === 'file') { if (!f.scheme.files[0]) { msg.textContent = '请选择个人方案文件'; return; } scheme = await read(f.scheme.files[0]); } }
      catch { msg.textContent = '方案文件读不出来'; return; }
      btn.disabled = true;
      for (const file of f.files.files) {
        msg.textContent = `正在导入 ${file.name}…`;
        let data; try { data = await read(file); } catch { msg.innerHTML = `<span class="err">${esc(file.name)} 读不出来</span>`; btn.disabled = false; return; }
        const r = await api('POST', '/api/ketang/import', scheme && !schemeId ? { data, scheme } : { data, schemeId });
        if (!r.ok) { msg.innerHTML = `<span class="err">${esc(file.name)}：${esc(r.data.error || '导入失败')}</span>`; btn.disabled = false; return; }
        schemeId = r.data.schemeId;  // 第二个班起沿用同一个方案，不重复建
      }
      close(); toast('导入完成'); renderHome();
    };
  });
}

async function payInterest(want) {
  const r = await api('POST', '/api/ketang/pay-interest', { want });
  if (!r.ok) return toast(r.data.error || '没保存成功', true);
  modal(`<h2>${want ? '谢谢你的支持 💛' : '已取消登记'}</h2><p>${want ? '已登记你的付费意愿。斑斓课堂现在仍然免费，以后如果要收费会提前通知。' : '没关系，斑斓课堂现在仍然免费。'}</p>
    <p class="muted">目前一共有 ${r.data.total} 位老师登记了付费意愿。</p><div class="actions"><button class="primary" data-close>好的</button></div>`);
  if (S.boot) S.boot.payInterest = { total: r.data.total, mine: want };
  if (location.hash === '#/' || location.hash === '') renderHome();
}

// ─── 班级页 ───
const STATUS_ORDER = ['present', 'late', 'absent', 'outside', 'makeup', 'na'];
const STATUS_DEFAULT = { present: '✓ 出勤', late: '⏰ 迟到', absent: '✖ 缺勤', outside: '🚫 校内未进班', makeup: '📝 补课', na: 'N/A 未入班' };
const LEVEL_DEFAULT = { excellent: '⭐ Excellent', normal: '➖ Normal', poor: '⚠️ Poor' };
const ITEM_NAMES = { listen: '听', speak: '说', ls: '听说', read: '读', write: '写', process: '过程', outcome: '成果' };

function schemeUI(cfg) {
  const labels = (cfg.excel && cfg.excel.statusLabels) || {};
  const keys = Object.keys(cfg.attendance.statuses).filter(k => k);
  const shown = Object.keys(labels).length ? STATUS_ORDER.filter(k => labels[k] && keys.includes(k)) : STATUS_ORDER.filter(k => keys.includes(k));
  return {
    statuses: shown.map(k => ({ k, label: labels[k] || STATUS_DEFAULT[k] })),
    levels: cfg.participation.perLesson.type === 'levels' ? ['excellent', 'normal', 'poor'].map(k => ({ k, label: ((cfg.excel && cfg.excel.levelLabels) || {})[k] || LEVEL_DEFAULT[k] })) : null,
    starsMode: cfg.participation.perLesson.type === 'stars',
  };
}
const statusLabel = (ui, k) => (ui.statuses.find(s => s.k === k) || { label: STATUS_DEFAULT[k] || k }).label;

async function loadClass(id, force) {
  const cacheKey = 'kt_class_' + id;
  // 还有没上传的操作时，用本机的版本（里面已经包含这些操作），避免把它们「刷没」
  if (!force && Q.pendingFor(id)) { const c = store.get(cacheKey); if (c) { S.cls = c; recompute(); return true; } }
  const r = await api('GET', '/api/ketang/classes/' + id);
  if (r.ok) { S.cls = r.data; store.set(cacheKey, r.data); return true; }
  const c = store.get(cacheKey);
  if (c) { S.cls = c; recompute(); toast(r.offline ? '离线中：显示的是这台设备上保存的数据' : (r.data.error || '加载失败'), true); return true; }
  $('#app').innerHTML = `<p class="err center">${esc(r.data.error || '加载失败')}</p><p class="center"><a href="#/">返回</a></p>`;
  return false;
}
function saveLocal() { if (S.cls) store.set('kt_class_' + S.cls.class.id, S.cls); }

// 和后台 ktGetClass 一样的算法，在本机重算（点星星后马上看到分数变化，不用再请求服务器）
function recompute() {
  const d = S.cls, settings = d.class.settings || {};
  const records = d.records.map(r => ({ ...r, warned: !!r.warned, starsForScore: r.level === 'poor' ? 0 : r.stars, raw: !!(r.stars || r.level || r.note || r.warned) }));
  const cls = { lessons: d.lessons.map(l => ({ ...l, notTaught: !!l.not_taught })), students: d.students.map(s => ({ id: s.id, code: s.code, name: s.name, extraStars: s.extra_stars })),
    records, assessments: d.assessments, scores: d.scores, finalQuizIncluded: !!settings.finalQuizIncluded };
  const res = StarScoring.scoreClass(cls, d.scheme.config), stars = StarScoring.starTotals(cls);
  d.results = res.map(r => ({ ...r, stars: stars.get(r.id) || 0 }));
}
function rec(lesson, student) {
  let r = S.cls.records.find(x => x.lesson === lesson && x.student === student);
  if (!r) { r = { lesson, student, status: '', stars: 0, level: '', warned: 0, warning_note: '', note: '' }; S.cls.records.push(r); }
  return r;
}
const activeStudents = () => S.cls.students.filter(s => !s.removed);
const clsUrl = (p = '') => `/api/ketang/classes/${S.cls.class.id}${p}`;
function op(m, path, b, label, apply) { apply && apply(); recompute(); saveLocal(); Q.add({ m, u: clsUrl(path), b, label, cls: S.cls.class.id }); }

async function renderClass(id, tab) {
  if (!S.cls || S.cls.class.id !== id) { $('#app').innerHTML = '<p class="muted center">加载中…</p>'; S.lessonIdx = null; S.draft = {}; if (!(await loadClass(id))) return; }
  if (!S.boot) loadBoot();
  const c = S.cls;
  $('#crumb').textContent = '› ' + c.class.name;
  const tabs = [['lesson', '上课'], ['scores', '测评成绩'], ['summary', '学期总评'], ['students', '学生'], ['settings', '设置']];
  $('#app').innerHTML = `<div class="tabs">${tabs.map(([k, n]) => `<a href="#/c/${esc(id)}/${k}" class="${k === tab ? 'on' : ''}">${n}</a>`).join('')}</div><div id="pane"></div>`;
  ({ lesson: paneLesson, scores: paneScores, summary: paneSummary, students: paneStudents, settings: paneSettings }[tab] || paneLesson)();
}

// —— 上课：点名、星星、表现 ——
function pickDefaultLesson() {
  const L = S.cls.lessons, has = i => S.cls.records.some(r => r.lesson === i && r.status);
  const today = new Date().toISOString().slice(0, 10);
  const byDate = L.find(l => l.date === today); if (byDate) return byDate.idx;
  // 最后一节点过名的课的下一节（跳过未授课）；都没点过就从第 1 课开始
  const last = Math.max(-1, ...L.filter(l => has(l.idx)).map(l => l.idx));
  const next = L.find(l => l.idx > last && !l.not_taught); return next ? next.idx : Math.max(0, last);
}

function paneLesson() {
  const c = S.cls, ui = schemeUI(c.scheme.config);
  if (S.lessonIdx === null) S.lessonIdx = pickDefaultLesson();
  const i = S.lessonIdx, L = c.lessons.find(l => l.idx === i) || { idx: i };
  const studs = activeStudents();
  const saved = Object.fromEntries(c.records.filter(r => r.lesson === i && r.status).map(r => [r.student, r.status]));
  const draft = S.draft[i] || (S.draft[i] = { ...saved });
  const marked = studs.filter(s => draft[s.id]).length, dirty = studs.some(s => (draft[s.id] || '') !== (saved[s.id] || ''));
  const taken = i2 => c.records.some(r => r.lesson === i2 && r.status);
  const resultById = new Map(c.results.map(r => [r.id, r]));
  const excelN = c.scheme.config.excelLessons;
  $('#pane').innerHTML = `
    <div class="lessons" id="lsn">${c.lessons.map(l => `<button data-l="${l.idx}" class="${l.idx === i ? 'on ' : ''}${l.not_taught ? 'off' : taken(l.idx) ? 'done' : ''}${l.idx >= excelN ? ' extra' : ''}" title="${esc(l.title || '')}">
      <span>第${l.idx + 1}课</span><small>${l.idx >= excelN ? '只算星星' : `W${l.week || Math.floor(l.idx / 2) + 1}-${l.slot || l.idx % 2 + 1}`}</small></button>`).join('')}</div>
    <div class="bar">
      <b>第 ${i + 1} 课</b><span class="muted">${esc(L.title || '')}${L.date ? ' · ' + esc(L.date) : ''}</span>
      ${L.not_taught ? '<span class="pill">未授课</span>' : ''}
      <button class="sm" id="linfo">课次信息</button>
      <span class="grow"></span>
      <span class="${marked < studs.length ? 'muted' : ''}">已点名 ${marked}/${studs.length}</span>
      <button class="sm" id="allp" ${marked === studs.length ? 'disabled' : ''}>其余都出勤</button>
      <button class="primary" id="savea" ${marked < studs.length || !dirty ? 'disabled' : ''}>${dirty ? '保存点名' : saved && Object.keys(saved).length ? '✓ 已保存' : '保存点名'}</button>
    </div>
    ${L.not_taught ? '<p class="muted">这节课标记为「未授课」，不计入出勤和参与分。</p>' : ''}
    ${studs.length ? '' : `<div class="card center">这个班还没有学生。<a href="#/c/${esc(c.class.id)}/students">去添加</a></div>`}
    <div id="rows">${studs.map(s => {
      const r = c.records.find(x => x.lesson === i && x.student === s.id) || {}, st = draft[s.id] || '', tot = resultById.get(s.id);
      return `<div class="stu ${!st && marked > 0 ? 'miss' : ''}" data-s="${esc(s.id)}">
        <div class="nm">${s.number ? `<span class="muted">${s.number}.</span> ` : ''}${esc(s.name)}<small>${esc(s.code)}${s.note ? ' · ' + esc(s.note) : ''}</small></div>
        <div class="stars"><button data-star="-1" aria-label="减一颗星">−</button><span class="n">${r.stars || 0}<small>共 ${tot ? tot.stars : 0}</small></span><button data-star="1" aria-label="加一颗星">＋</button></div>
        <div class="chips-wrap"><div class="chips">${ui.statuses.map(o => `<button class="chip s-${o.k} ${st === o.k ? 'on' : ''}" data-st="${o.k}">${esc(o.label)}</button>`).join('')}</div></div>
        <div class="extra-tools">
          ${ui.levels ? `<div class="chips">${ui.levels.map(o => `<button class="chip l-${o.k} ${r.level === o.k ? 'on' : ''}" data-lv="${o.k}" title="${esc(o.label)}">${esc(o.label.split(' ')[0])}</button>`).join('')}</div>` : ''}
          ${ui.starsMode ? `<button class="chip warn ${r.warned ? 'on' : ''}" data-warn title="警告">⚠️</button>` : ''}
          <button class="chip" data-more title="备注">✎${r.note || r.warning_note || (ui.starsMode && r.level) ? '<span class="dot"></span>' : ''}</button>
        </div></div>`;
    }).join('')}</div>`;

  const pane = $('#pane');
  pane.querySelector('#lsn').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { S.lessonIdx = +b.dataset.l; paneLesson(); } };
  const on = pane.querySelector('#lsn .on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest' });
  pane.querySelector('#linfo').onclick = () => lessonDialog(L);
  pane.querySelector('#allp').onclick = () => { studs.forEach(s => { if (!draft[s.id]) draft[s.id] = 'present'; }); paneLesson(); };
  pane.querySelector('#savea').onclick = () => {
    const missing = studs.filter(s => !draft[s.id]);
    if (missing.length) return toast(`还有 ${missing.length} 个学生没点名`, true);
    const records = studs.map(s => ({ studentId: s.id, status: draft[s.id] }));
    op('POST', `/lessons/${i}/attendance`, { records, opId: uid() }, `第${i + 1}课点名`, () => records.forEach(x => (rec(i, x.studentId).status = x.status)));
    toast('点名已保存'); paneLesson();
  };
  pane.querySelector('#rows').onclick = e => {
    const row = e.target.closest('[data-s]'); if (!row) return; const sid = row.dataset.s, s = studs.find(x => x.id === sid);
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.st) { draft[sid] = draft[sid] === b.dataset.st ? '' : b.dataset.st; if (!draft[sid]) delete draft[sid]; paneLesson(); }
    else if (b.dataset.star) {
      const d = +b.dataset.star, r = rec(i, sid);
      if (d < 0 && !r.stars) return;
      op('POST', `/lessons/${i}/stars`, { studentId: sid, delta: d, opId: uid() }, `${s.name} ${d > 0 ? '+1' : '−1'}⭐`, () => (r.stars = Math.max(0, (r.stars || 0) + d)));
      paneLesson();
    }
    else if (b.dataset.lv) { const r = rec(i, sid); saveRecord(i, s, { level: r.level === b.dataset.lv ? '' : b.dataset.lv }); }
    else if (b.dataset.warn !== undefined) { const r = rec(i, sid); saveRecord(i, s, { warned: !r.warned }); }
    else if (b.dataset.more !== undefined) recordDialog(i, s, ui);
  };
}

function saveRecord(i, s, patch) {
  const r = rec(i, s.id), body = { opId: uid() };
  if ('level' in patch) body.level = patch.level;
  if ('warned' in patch) body.warned = patch.warned;
  if ('warning_note' in patch) body.warningNote = patch.warning_note;
  if ('note' in patch) body.note = patch.note;
  op('PUT', `/lessons/${i}/records/${encodeURIComponent(s.id)}`, body, `${s.name} 第${i + 1}课表现`, () => Object.assign(r, patch, 'warned' in patch ? { warned: patch.warned ? 1 : 0 } : {}));
  paneLesson();
}

function recordDialog(i, s, ui) {
  const r = rec(i, s.id);
  modal(`<h2>${esc(s.name)} · 第 ${i + 1} 课</h2><form id="f" class="stack">
    ${ui.starsMode ? `<label class="f"><span>参与分特殊情况</span><select name="level">
      <option value="">按星星计算</option><option value="excellent" ${r.level === 'excellent' ? 'selected' : ''}>Excellent（按满星计算）</option>
      <option value="poor" ${r.level === 'poor' ? 'selected' : ''}>Poor（星星不计分）</option><option value="pending" ${r.level === 'pending' ? 'selected' : ''}>待录入（这节暂不计参与分）</option></select></label>
      <label class="check"><input type="checkbox" name="warned" ${r.warned ? 'checked' : ''}> 这节课被警告</label>
      <label class="f"><span>警告原因</span><input name="wn" value="${esc(r.warning_note || '')}" maxlength="500"></label>` : ''}
    <label class="f"><span>备注</span><textarea name="note" maxlength="500">${esc(r.note || '')}</textarea></label>
    <div class="actions"><button type="button" data-close>取消</button><button class="primary">保存</button></div></form>`,
  (sh, close) => sh.querySelector('#f').onsubmit = e => {
    e.preventDefault(); const f = e.target, patch = { note: f.note.value };
    if (ui.starsMode) Object.assign(patch, { level: f.level.value, warned: f.warned.checked, warning_note: f.wn.value });
    close(); saveRecord(i, s, patch);
  });
}

function lessonDialog(L) {
  modal(`<h2>第 ${L.idx + 1} 课 · 课次信息</h2><form id="f" class="stack">
    <div class="grid2"><label class="f"><span>日期</span><input type="date" name="date" value="${esc(L.date || '')}"></label>
    <label class="f"><span>课题</span><input name="title" value="${esc(L.title || '')}" maxlength="120"></label></div>
    <label class="check"><input type="checkbox" name="nt" ${L.not_taught ? 'checked' : ''}> 这节课没上（不计入出勤和参与分）</label>
    <label class="f"><span>本课学了什么</span><textarea name="learned" maxlength="1000">${esc(L.learned || '')}</textarea></label>
    <label class="f"><span>下节课计划</span><textarea name="next" maxlength="1000">${esc(L.next_plan || '')}</textarea></label>
    <div class="actions"><button type="button" data-close>取消</button><button class="primary">保存</button></div></form>`,
  (sh, close) => sh.querySelector('#f').onsubmit = e => {
    e.preventDefault(); const f = e.target, body = { date: f.date.value || null, title: f.title.value, notTaught: f.nt.checked, learned: f.learned.value, next: f.next.value };
    const l = S.cls.lessons.find(x => x.idx === L.idx);
    op('PUT', `/lessons/${L.idx}`, body, `第${L.idx + 1}课信息`, () => Object.assign(l, { date: body.date, title: body.title, not_taught: body.notTaught ? 1 : 0, learned: body.learned, next_plan: body.next }));
    close(); paneLesson();
  });
}

// —— 测评成绩 ——
function assessName(a) {
  const base = a.kind === 'unit' ? `单元测评 ${a.idx + 1}` : a.kind === 'final_quiz' ? '期末小测' : `PBL 项目 ${a.idx + 1}`;
  return base + (a.title && !/^\(.*\)$/.test(a.title) ? ' · ' + a.title : '');
}
function paneScores() {
  const c = S.cls, cfg = c.scheme.config;
  const order = { unit: 0, final_quiz: 1, pbl: 2 };
  const list = [...c.assessments].sort((a, b) => order[a.kind] - order[b.kind] || a.idx - b.idx);
  S.assess = S.assess && list.find(a => a.id === S.assess) ? S.assess : list[0].id;
  const a = list.find(x => x.id === S.assess);
  const items = a.kind === 'pbl' ? Object.keys(cfg.pbl.items) : ['listen', 'speak', 'ls', 'read', 'write'];
  const maxOf = it => a.kind === 'pbl' ? cfg.pbl.items[it] : cfg.units.items[it] || (it === 'listen' || it === 'speak' ? cfg.units.items.ls / 2 : '');
  const val = (sid, it) => { const s = c.scores.find(x => x.assessment === a.id && x.student === sid && x.item === it); return s ? s.value : null; };
  const fq = a.kind === 'final_quiz' && cfg.units.finalQuiz === 'switch' && !(c.class.settings || {}).finalQuizIncluded;
  $('#pane').innerHTML = `
    <div class="row" style="margin-bottom:12px"><label class="f" style="min-width:260px"><span>选择测评</span><select id="as">${list.map(x => `<option value="${esc(x.id)}" ${x.id === a.id ? 'selected' : ''}>${esc(assessName(x))}</option>`).join('')}</select></label></div>
    ${fq ? `<p class="small muted">期末小测现在<b>不计入</b>单元成绩，可在「设置」里打开。</p>` : ''}
    ${a.kind !== 'pbl' ? '<p class="small muted">听、说都填了时，「听说」自动等于两者相加；只有总分时直接填「听说」。</p>' : ''}
    <div class="tablewrap"><table><thead><tr><th>#</th><th>学生</th>${items.map(it => `<th class="num">${ITEM_NAMES[it]}${maxOf(it) ? `<br><small>/${maxOf(it)}</small>` : ''}</th>`).join('')}</tr></thead>
    <tbody id="tb">${c.students.filter(s => !s.removed).map(s => `<tr data-s="${esc(s.id)}"><td class="muted">${s.number || ''}</td><td>${esc(s.name)}</td>${items.map(it => {
      const v = val(s.id, it), auto = it === 'ls' && val(s.id, 'listen') !== null && val(s.id, 'speak') !== null;
      return `<td class="num">${auto ? `<span class="calc">${fmt(val(s.id, 'listen') + val(s.id, 'speak'))}</span>` : `<input class="score" inputmode="decimal" data-it="${it}" value="${v === null ? '' : esc(v)}">`}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;
  $('#as').onchange = e => { S.assess = e.target.value; paneScores(); };
  $('#tb').addEventListener('change', e => {
    const inp = e.target.closest('input.score'); if (!inp) return;
    const sid = inp.closest('tr').dataset.s, it = inp.dataset.it, raw = inp.value.trim();
    const v = raw === '' ? null : Number(raw);
    const max = Number(maxOf(it)) || 100;
    if (v !== null && !(Number.isFinite(v) && v >= 0 && v <= 100)) { toast('分数要在 0–100 之间', true); inp.value = ''; return; }
    if (v !== null && v > max) toast(`提示：${ITEM_NAMES[it]} 满分是 ${max}`, true);
    const s = c.students.find(x => x.id === sid);
    op('PUT', '/scores', { assessmentId: a.id, studentId: sid, item: it, value: v }, `${s.name} ${assessName(a)} ${ITEM_NAMES[it]}`, () => {
      c.scores = c.scores.filter(x => !(x.assessment === a.id && x.student === sid && x.item === it));
      if (v !== null) c.scores.push({ assessment: a.id, student: sid, item: it, value: v, source: 'manual' });
    });
    inp.classList.add('saved');
    if (it === 'listen' || it === 'speak') paneScores();
  });
  $('#tb').addEventListener('keydown', e => {  // 回车跳到下一行同一列
    if (e.key !== 'Enter' || !e.target.matches('input.score')) return; e.preventDefault();
    const tr = e.target.closest('tr').nextElementSibling; const n = tr && tr.querySelector(`input[data-it="${e.target.dataset.it}"]`); n ? n.focus() : e.target.blur();
  });
}

// —— 学期总评 ——
function paneSummary() {
  const c = S.cls, cfg = c.scheme.config;
  const cols = [['att', '出勤', cfg.attendance.points], ['part', '参与', cfg.participation.points], ['ls', '听说', cfg.units.items.ls], ['read', '读', cfg.units.items.read], ['write', '写', cfg.units.items.write], ['process', '过程', cfg.pbl.items.process], ['outcome', '成果', cfg.pbl.items.outcome]];
  const removed = new Set(c.students.filter(s => s.removed).map(s => s.id)), num = new Map(c.students.map(s => [s.id, s.number]));
  const sort = S.sort || 'number';
  const rows = [...c.results].sort((a, b) => sort === 'number' ? (num.get(a.id) || 999) - (num.get(b.id) || 999) || a.name.localeCompare(b.name)
    : sort === 'name' ? a.name.localeCompare(b.name) : ((b[sort] ?? -1) - (a[sort] ?? -1)));
  $('#pane').innerHTML = `
    <div class="row" style="margin-bottom:12px"><span class="muted">计分方案：<b>${esc(c.scheme.name)}</b></span><span class="grow"></span>
      <button id="csv">导出 CSV（可用 Excel 打开）</button></div>
    <div class="tablewrap"><table><thead><tr><th class="sort" data-k="number">#</th><th class="sort" data-k="name">学生</th>
      ${cols.map(([k, n, p]) => `<th class="num sort" data-k="${k}">${n}${p ? `<br><small>/${p}</small>` : ''}</th>`).join('')}
      <th class="num sort" data-k="total">总分</th><th>等级</th><th class="num sort" data-k="stars">⭐</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${removed.has(r.id) ? 'removed' : ''}"><td class="muted">${num.get(r.id) || ''}</td><td>${esc(r.name)}</td>
      ${cols.map(([k]) => `<td class="num">${fmt(r[k])}</td>`).join('')}<td class="num"><b>${fmt(r.total)}</b></td>
      <td class="grade g-${esc((r.grade || '')[0])}">${esc(r.grade)}</td><td class="num">${r.stars}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">空白的分项不计入总分（比如还没考的测评）。分数随记录实时更新。</p>`;
  $('#pane').querySelector('thead').onclick = e => { const th = e.target.closest('[data-k]'); if (th) { S.sort = th.dataset.k; paneSummary(); } };
  $('#csv').onclick = () => {
    const head = ['#', '学号', '姓名', ...cols.map(c2 => c2[1]), '总分', '等级', '星星'];
    const code = new Map(c.students.map(s => [s.id, s.code]));
    const lines = [head, ...rows.map(r => [num.get(r.id) || '', code.get(r.id), r.name, ...cols.map(([k]) => fmt(r[k])), fmt(r.total), r.grade, r.stars])];
    const csv = '﻿' + lines.map(l => l.map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${c.class.name}-学期总评.csv`; a.click();
  };
}

// —— 学生 ——
function paneStudents() {
  const c = S.cls;
  const list = [...c.students].sort((a, b) => (a.number || 999) - (b.number || 999) || a.name.localeCompare(b.name));
  $('#pane').innerHTML = `
    <div class="toolbar"><button class="primary" id="add">＋ 添加学生</button><span class="muted small" style="align-self:center">共 ${c.students.filter(s => !s.removed).length} 人在班</span></div>
    <div class="tablewrap"><table><thead><tr><th>#</th><th>学号</th><th>姓名</th><th>备注</th><th>状态</th><th></th></tr></thead>
    <tbody id="tb">${list.map(s => `<tr data-s="${esc(s.id)}" class="${s.removed ? 'removed' : ''}"><td class="muted">${s.number || ''}</td><td>${esc(s.code)}</td><td>${esc(s.name)}</td>
      <td class="small">${esc(s.note || '')}</td><td>${s.removed ? '<span class="pill">已离班</span>' : '<span class="pill green">在班</span>'}</td>
      <td><button class="sm" data-a="edit">编辑</button> <button class="sm danger" data-a="del">删除</button></td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">「离班」的学生不再出现在点名里，但成绩保留；「删除」会放进回收站，30 天内可以恢复。</p>`;
  $('#add').onclick = () => modal(`<h2>添加学生</h2><form id="f" class="stack">
      <label class="f"><span>每行一个学生：学号和姓名用空格或 Tab 隔开（可从 Excel 直接复制两列粘贴）</span><textarea name="list" rows="8" required></textarea></label>
      <div class="actions"><button type="button" data-close>取消</button><button class="primary">添加</button></div></form>`,
  (sh, close) => sh.querySelector('#f').onsubmit = async e => {
    e.preventDefault();
    const maxNo = Math.max(0, ...c.students.map(s => s.number || 0));
    const students = parseRoster(e.target.list.value).map((s, k) => ({ ...s, number: maxNo + k + 1 }));
    const r = await api('POST', clsUrl('/students'), { students });
    if (!r.ok) return toast(r.data.error || '添加失败', true);
    close(); toast(`添加了 ${r.data.added.length} 人${r.data.skipped.length ? `，${r.data.skipped.length} 行跳过（学号重复或为空）` : ''}`, !!r.data.skipped.length);
    await loadClass(c.class.id, true); paneStudents();
  });
  $('#tb').onclick = async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const s = c.students.find(x => x.id === b.closest('tr').dataset.s);
    if (b.dataset.a === 'del') {
      if (!(await confirmBox('删除学生', `删除 <b>${esc(s.name)}</b>？会放进回收站，30 天内可以恢复。<br>如果只是转走了，建议用「编辑 → 已离班」，成绩会保留在表里。`, '删除', true))) return;
      const r = await api('DELETE', clsUrl('/students/' + encodeURIComponent(s.id)));
      if (!r.ok) return toast(r.data.error || '删除失败', true);
      await loadClass(c.class.id, true); paneStudents(); return;
    }
    modal(`<h2>编辑学生</h2><form id="f" class="stack">
      <div class="grid2"><label class="f"><span>序号</span><input name="number" type="number" min="1" value="${s.number || ''}"></label>
      <label class="f"><span>学号</span><input value="${esc(s.code)}" disabled></label></div>
      <label class="f"><span>姓名</span><input name="name" value="${esc(s.name)}" required maxlength="80"></label>
      <label class="f"><span>备注</span><input name="note" value="${esc(s.note || '')}" maxlength="200"></label>
      <label class="check"><input type="checkbox" name="removed" ${s.removed ? 'checked' : ''}> 已离班（不再点名，成绩保留）</label>
      <div class="actions"><button type="button" data-close>取消</button><button class="primary">保存</button></div></form>`,
    (sh, close) => sh.querySelector('#f').onsubmit = async ev => {
      ev.preventDefault(); const f = ev.target;
      const r = await api('PUT', clsUrl('/students/' + encodeURIComponent(s.id)), { name: f.name.value, number: f.number.value ? parseInt(f.number.value, 10) : null, note: f.note.value, removed: f.removed.checked });
      if (!r.ok) return toast(r.data.error || '保存失败', true);
      close(); await loadClass(c.class.id, true); paneStudents();
    });
  };
}

// —— 设置：班级信息、方案、历史记录、转交、删除 ——
const ACTION_NAMES = { 'class.create': '创建班级', 'class.import': '导入班级', 'class.update': '修改班级设置', 'class.delete': '删除班级', 'class.restore': '恢复班级', 'class.transfer': '转交班级',
  'students.add': '添加学生', 'student.update': '修改学生', 'student.delete': '删除学生', 'student.restore': '恢复学生', 'lesson.update': '修改课次信息',
  'attendance.set': '点名', 'stars.add': '星星', 'record.update': '课堂表现/备注', 'score.set': '测评分数' };
const UNDOABLE = new Set(['class.update', 'students.add', 'student.update', 'student.delete', 'lesson.update', 'attendance.set', 'stars.add', 'record.update', 'score.set']);

async function paneSettings() {
  const c = S.cls, set = c.class.settings || {};
  if (!S.boot) await loadBoot();
  const schemes = S.boot ? S.boot.schemes : [{ id: c.class.schemeId, name: c.scheme.name }];
  $('#pane').innerHTML = `
    <div class="grid2">
      <form id="f" class="card stack">
        <h3 style="margin-top:0">班级信息</h3>
        <label class="f"><span>班级名称</span><input name="name" value="${esc(c.class.name)}" maxlength="40" required></label>
        <label class="f"><span>学校</span><input name="school" value="${esc(c.class.school || '')}" maxlength="80"></label>
        <label class="f"><span>评分方案</span><select name="scheme">${schemes.map(s => `<option value="${esc(s.id)}" ${s.id === c.class.schemeId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
        ${c.scheme.config.units.finalQuiz === 'switch' ? `<label class="check"><input type="checkbox" name="fq" ${set.finalQuizIncluded ? 'checked' : ''}> 期末小测计入单元成绩</label>` : ''}
        <div><button class="primary">保存</button></div>
      </form>
      <div class="card stack">
        <h3 style="margin-top:0">其他</h3>
        <p class="small muted">把整个班（学生、记录、成绩）交给另一位老师，比如换老师接班。转交后这个班就不在你这里了。</p>
        <div><button id="tr">转交给其他老师</button></div>
        <p class="small muted">删除后班级进回收站，30 天内可以恢复。</p>
        <div><button class="danger" id="del">删除这个班</button></div>
      </div>
    </div>
    <h2>操作记录 <span class="muted small">最近 100 条，可以撤销</span></h2>
    <div class="card list" id="hist"><p class="muted">加载中…</p></div>`;
  $('#f').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    const body = { name: f.name.value, school: f.school.value, schemeId: f.scheme.value, settings: { ...set, ...(f.fq ? { finalQuizIncluded: f.fq.checked } : {}) } };
    if (body.schemeId !== c.class.schemeId && !(await confirmBox('更换评分方案', '换方案后，这个班所有学生的分数会按新方案重新计算（原始记录不变，可以随时换回来）。', '更换'))) return;
    const r = await api('PUT', clsUrl(), body);
    if (!r.ok) return toast(r.data.error || '保存失败', true);
    toast('已保存'); await loadClass(c.class.id, true); loadBoot(); renderClass(c.class.id, 'settings');
  };
  $('#del').onclick = async () => {
    if (!(await confirmBox('删除班级', `删除 <b>${esc(c.class.name)}</b>？班级会放进回收站，30 天内可以恢复。`, '删除', true))) return;
    const r = await api('DELETE', clsUrl()); if (!r.ok) return toast(r.data.error || '删除失败', true);
    S.cls = null; toast('已放进回收站'); location.hash = '#/';
  };
  $('#tr').onclick = () => modal(`<h2>转交班级</h2><form id="tf" class="stack">
      <label class="f"><span>对方的斑斓用户名</span><input name="u" required autocapitalize="off"></label>
      <label class="f"><span>请输入班级名称「${esc(c.class.name)}」确认</span><input name="n" required></label>
      <p class="small muted">如果这个班用的是你的个性化方案，转交后会改用项目组标准版（你的方案不会给别人）。</p>
      <div class="actions"><button type="button" data-close>取消</button><button class="danger">确认转交</button></div></form>`,
  (sh, close) => sh.querySelector('#tf').onsubmit = async e => {
    e.preventDefault(); const r = await api('POST', clsUrl('/transfer'), { username: e.target.u.value.trim(), confirmName: e.target.n.value });
    if (!r.ok) return toast(r.data.error || '转交失败', true);
    close(); S.cls = null; toast('已转交'); location.hash = '#/';
  });
  loadHistory();
}

async function loadHistory() {
  const c = S.cls, r = await api('GET', clsUrl('/history')), box = $('#hist'); if (!box) return;
  if (!r.ok) { box.innerHTML = `<p class="muted">${esc(r.data.error || '加载失败')}</p>`; return; }
  const lessonOf = t => { const m = /-L(\d+)/.exec(t); return m ? `第${+m[1] + 1}课` : ''; };
  const stuName = t => { const s = c.students.find(x => t.includes(x.id)); return s ? s.name : ''; };
  box.innerHTML = r.data.history.length ? r.data.history.map(h => `<div class="item"><span class="grow">${esc(ACTION_NAMES[h.action] || h.action)} <span class="muted small">${esc([lessonOf(h.target), stuName(h.target)].filter(Boolean).join(' · '))}</span></span>
    <span class="muted small">${new Date(h.at).toLocaleString()}</span>
    ${h.undone_at ? '<span class="pill">已撤销</span>' : UNDOABLE.has(h.action) ? `<button class="sm" data-u="${h.id}">撤销</button>` : ''}</div>`).join('') : '<p class="muted">还没有操作记录。</p>';
  box.onclick = async e => {
    const b = e.target.closest('[data-u]'); if (!b) return;
    if (Q.pendingFor(c.class.id)) return toast('还有操作没上传完，等上传后再撤销', true);
    b.disabled = true; const u = await api('POST', '/api/ketang/undo', { id: +b.dataset.u });
    if (!u.ok) { b.disabled = false; return toast(u.data.error || '撤销失败', true); }
    toast('已撤销'); await loadClass(c.class.id, true); loadHistory();
  };
}

// ─── 回收站 ───
async function renderTrash() {
  $('#crumb').textContent = '› 回收站';
  const r = await api('GET', '/api/ketang/trash');
  if (!r.ok) { $('#app').innerHTML = `<p class="err center">${esc(r.data.error || '加载失败')}</p>`; return; }
  const d = r.data, when = t => new Date(t).toLocaleDateString();
  $('#app').innerHTML = `<h1>回收站 <span class="muted small">删除 ${d.keepDays} 天内可以恢复</span></h1>
    <div class="card list">${[...d.classes.map(c => ({ kind: 'class', id: c.id, text: `班级：<b>${esc(c.name)}</b>`, at: c.deleted_at })),
      ...d.students.map(s => ({ kind: 'student', id: s.id, text: `学生：<b>${esc(s.name)}</b> <span class="muted small">${esc(s.code)} · ${esc(s.class_name)}</span>`, at: s.deleted_at }))]
      .map(x => `<div class="item"><span class="grow">${x.text}</span><span class="muted small">${when(x.at)} 删除</span><button class="sm" data-k="${x.kind}" data-id="${esc(x.id)}">恢复</button></div>`).join('') || '<p class="muted">回收站是空的。</p>'}</div>`;
  $('#app').onclick = async e => {
    const b = e.target.closest('[data-k]'); if (!b) return; b.disabled = true;
    const x = await api('POST', '/api/ketang/trash/restore', { kind: b.dataset.k, id: b.dataset.id });
    if (!x.ok) { b.disabled = false; return toast(x.data.error || '恢复失败', true); }
    toast('已恢复'); S.cls = null; renderTrash();
  };
}

// ─── 评分方案 ───
async function renderSchemes() {
  $('#crumb').textContent = '› 评分方案';
  const b = await loadBoot(); if (!b) return;
  $('#app').onclick = null;
  $('#app').innerHTML = `<h1>评分方案</h1>
    <p class="muted">每个班选一个方案来计算学期成绩。项目组标准版由项目组统一维护；你也可以做自己的个性化方案，只有你自己能看到和使用。</p>
    <div class="card list">${b.schemes.map(s => `<div class="item"><span class="grow"><b>${esc(s.name)}</b> ${s.id === 'standard' ? '<span class="pill green">项目组标准版</span>' : '<span class="pill gold">我的方案</span>'}
      <br><span class="muted small">${esc(schemeSummary(s.config))}</span></span>
      ${s.mine || (s.id === 'standard' && b.teacher.owner) ? `<a class="btn sm" href="#/scheme/${esc(s.id)}">修改</a>` : `<a class="btn sm" href="#/scheme/${esc(s.id)}">查看</a>`}</div>`).join('')}</div>
    <div class="toolbar" style="margin-top:14px"><a class="btn primary" href="#/scheme/new">＋ 新建我的方案（以标准版为基础）</a></div>`;
}
function schemeSummary(cfg) {
  if (!cfg) return '';
  const p = cfg.participation.perLesson;
  return `出勤 ${cfg.attendance.points} · 参与 ${cfg.participation.points}（${p.type === 'stars' ? '按星星' : '按表现等级'}）· 听说 ${cfg.units.items.ls} · 读 ${cfg.units.items.read} · 写 ${cfg.units.items.write} · 过程 ${cfg.pbl.items.process} · 成果 ${cfg.pbl.items.outcome}；单元取${cfg.units.combine === 'max' ? '最高分' : '平均分'}`;
}

async function renderSchemeEdit(id) {
  const b = await loadBoot(); if (!b) return;
  const base = id === 'new' ? b.schemes.find(s => s.id === 'standard') : b.schemes.find(s => s.id === id);
  if (!base) { $('#app').innerHTML = '<p class="err center">找不到这个方案</p>'; return; }
  const editable = id === 'new' || base.mine || (base.id === 'standard' && b.teacher.owner);
  const cfg = JSON.parse(JSON.stringify(base.config));
  if (id === 'new') { delete cfg.id; cfg.name = '我的方案'; }
  $('#crumb').textContent = '› 评分方案';
  const p = cfg.participation.perLesson, lv = p.levels || { excellent: 10, normal: 7, poor: 3, '': 7 };
  const dis = editable ? '' : 'disabled';
  $('#app').innerHTML = `<h1>${id === 'new' ? '新建我的方案' : esc(base.name)}</h1>
    ${editable ? '' : '<p class="muted">项目组标准版由项目组统一维护，这里只能查看。</p>'}
    <form id="f" class="stack">
      <fieldset class="card stack" ${dis}>
        <label class="f"><span>方案名称</span><input name="name" value="${esc(cfg.name || '')}" maxlength="60" required></label>
        <p class="small">各项满分合计：<span class="sum" id="sum"></span>（应为 100）</p>
      </fieldset>
      <fieldset class="card stack" ${dis}><h3 style="margin-top:0">出勤</h3>
        <div class="grid2"><label class="f"><span>出勤满分</span><input name="attP" type="number" min="0" max="100" value="${cfg.attendance.points}"></label></div>
        <label class="check"><input type="checkbox" name="blank" ${cfg.attendance.statuses[''].attended ? 'checked' : ''}> 没点名的学生算出勤</label>
        <label class="check"><input type="checkbox" name="laterOnly" ${cfg.attendance.lessonCountsWhen === 'this_or_later_lesson_has_records' ? 'checked' : ''}> 只要这节或以后的课有记录，这节就算上过（否则只看这节自己有没有点名）</label>
      </fieldset>
      <fieldset class="card stack" ${dis}><h3 style="margin-top:0">课堂参与</h3>
        <div class="grid2"><label class="f"><span>参与满分</span><input name="partP" type="number" min="0" max="100" value="${cfg.participation.points}"></label>
        <label class="f"><span>每节课怎么算</span><select name="ptype"><option value="levels" ${p.type === 'levels' ? 'selected' : ''}>按表现等级（Excellent / Normal / Poor）</option><option value="stars" ${p.type === 'stars' ? 'selected' : ''}>按星星（基础分 + 当节星星）</option></select></label></div>
        <div id="pl" class="grid2" ${p.type === 'levels' ? '' : 'hidden'}>
          <label class="f"><span>Excellent 得分</span><input name="lvE" type="number" step="0.5" value="${lv.excellent}"></label>
          <label class="f"><span>Normal 得分</span><input name="lvN" type="number" step="0.5" value="${lv.normal}"></label>
          <label class="f"><span>Poor 得分</span><input name="lvP" type="number" step="0.5" value="${lv.poor}"></label>
          <label class="f"><span>没选等级时得分</span><input name="lvB" type="number" step="0.5" value="${lv['']}"></label></div>
        <div id="ps" class="grid2" ${p.type === 'stars' ? '' : 'hidden'}>
          <label class="f"><span>基础分</span><input name="sBase" type="number" step="0.5" value="${p.base ?? 5}"></label>
          <label class="f"><span>平均分上限</span><input name="sCap" type="number" step="0.5" value="${cfg.participation.cap ?? 10}"></label>
          <label class="f"><span>被警告且没星星</span><input name="sW0" type="number" step="0.5" value="${p.warnedNoStars ?? 3}"></label>
          <label class="f"><span>被警告但有星星</span><input name="sW1" type="number" step="0.5" value="${p.warnedWithStars ?? 4}"></label></div>
      </fieldset>
      <fieldset class="card stack" ${dis}><h3 style="margin-top:0">单元测评</h3>
        <div class="grid2"><label class="f"><span>听说满分</span><input name="uLS" type="number" min="0" value="${cfg.units.items.ls}"></label>
        <label class="f"><span>阅读满分</span><input name="uR" type="number" min="0" value="${cfg.units.items.read}"></label>
        <label class="f"><span>写作满分</span><input name="uW" type="number" min="0" value="${cfg.units.items.write}"></label>
        <label class="f"><span>几次测评怎么合成</span><select name="comb"><option value="mean" ${cfg.units.combine === 'mean' ? 'selected' : ''}>取平均分</option><option value="max" ${cfg.units.combine === 'max' ? 'selected' : ''}>取最高分</option></select></label>
        <label class="f"><span>期末小测</span><select name="fq"><option value="switch" ${cfg.units.finalQuiz === 'switch' ? 'selected' : ''}>每个班自己选是否计入</option><option value="always" ${cfg.units.finalQuiz === 'always' ? 'selected' : ''}>总是计入</option></select></label></div>
        <p class="small muted">测评里填的就是这一项的得分（比如听说填 0–20），不再换算。</p>
      </fieldset>
      <fieldset class="card stack" ${dis}><h3 style="margin-top:0">PBL 项目</h3>
        <div class="grid2"><label class="f"><span>过程满分</span><input name="pP" type="number" min="0" value="${cfg.pbl.items.process}"></label>
        <label class="f"><span>成果满分</span><input name="pO" type="number" min="0" value="${cfg.pbl.items.outcome}"></label></div>
      </fieldset>
      <fieldset class="card stack" ${dis}><h3 style="margin-top:0">取整与等级</h3>
        <label class="f"><span>每项分数取整</span><select name="round"><option value="round1" ${cfg.rounding === 'round1' ? 'selected' : ''}>保留一位小数（四舍五入）</option><option value="ceil_after_round1" ${cfg.rounding === 'ceil_after_round1' ? 'selected' : ''}>先保留一位小数，再进位到整数</option></select></label>
        <label class="f"><span>等级线（低于这个分数 = 这个等级；最后一个是最高等级）</span><input name="grades" value="${esc(cfg.grades.map(([n, g]) => n === null ? g : `${n} ${g}`).join(', '))}"></label>
      </fieldset>
      ${editable ? `<div class="row"><button class="primary">保存方案</button><a class="btn" href="#/schemes">取消</a><span class="err" id="fe"></span></div>` : '<a class="btn" href="#/schemes">返回</a>'}
    </form>`;
  const f = $('#f');
  const sum = () => { const n = k => Number(f[k].value) || 0; const t = n('attP') + n('partP') + n('uLS') + n('uR') + n('uW') + n('pP') + n('pO'); const el = $('#sum'); el.textContent = t; el.className = 'sum' + (t === 100 ? '' : ' bad'); };
  sum(); f.addEventListener('input', sum);
  f.ptype.onchange = () => { $('#pl').hidden = f.ptype.value !== 'levels'; $('#ps').hidden = f.ptype.value !== 'stars'; };
  if (!editable) return;
  f.onsubmit = async e => {
    e.preventDefault(); const n = k => Number(f[k].value);
    const grades = f.grades.value.split(/[,，]/).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(\d+(?:\.\d+)?)\s+(\S+)$/); return m ? [Number(m[1]), m[2]] : [null, x]; });
    if (!grades.length || grades[grades.length - 1][0] !== null || grades.slice(0, -1).some(g => g[0] === null)) { $('#fe').textContent = '等级线格式不对，例如：50 F, 60 D, 70 C, 80 B, A'; return; }
    const blank = f.blank.checked;
    const next = { ...cfg, name: f.name.value.trim(),
      attendance: { ...cfg.attendance, points: n('attP'), lessonCountsWhen: f.laterOnly.checked ? 'this_or_later_lesson_has_records' : 'this_lesson_has_records',
        statuses: { ...cfg.attendance.statuses, '': { counted: true, attended: blank } } },
      participation: { ...cfg.participation, points: n('partP'),
        eligible: Array.from(new Set([...(cfg.participation.eligible || []).filter(x => x !== ''), ...(blank ? [''] : [])])),
        perLesson: f.ptype.value === 'levels' ? { type: 'levels', levels: { excellent: n('lvE'), normal: n('lvN'), poor: n('lvP'), '': n('lvB') } }
          : { type: 'stars', base: n('sBase'), excellentStars: p.excellentStars ?? 5, warnedNoStars: n('sW0'), warnedWithStars: n('sW1') },
        cap: f.ptype.value === 'stars' ? n('sCap') : null },
      units: { ...cfg.units, items: { ls: n('uLS'), read: n('uR'), write: n('uW') }, combine: f.comb.value, finalQuiz: f.fq.value },
      pbl: { ...cfg.pbl, items: { process: n('pP'), outcome: n('pO') } },
      rounding: f.round.value, grades };
    const r = await api('POST', '/api/ketang/schemes', { id: id === 'new' ? undefined : base.id, config: next });
    if (!r.ok) { $('#fe').textContent = r.data.error || '保存失败'; return; }
    toast('方案已保存'); S.cls = null; await loadBoot(); location.hash = '#/schemes';
  };
}

// ─── 路由 ───
async function route() {
  const h = location.hash.replace(/^#/, '') || '/';
  $('#who').innerHTML = S.me ? `${esc(S.me.name)} · <a href="#" id="lo" style="color:#cfe3d4">退出</a>` : '';
  const lo = $('#lo'); if (lo) lo.onclick = async e => {
    e.preventDefault();
    if (Q.list.length && !(await confirmBox('还有操作没上传', `还有 ${Q.list.length} 条操作没上传，退出后这些操作会丢失。确定退出吗？`, '仍然退出', true))) return;
    Q.list = []; Q.save(); logout();
  };
  $('#app').onclick = null;
  if (!S.token) return renderLogin();
  let m;
  if (h === '/login') { location.hash = '#/'; return; }
  if ((m = h.match(/^\/c\/([^/]+)\/?(\w*)$/))) return renderClass(decodeURIComponent(m[1]), m[2] || 'lesson');
  if (h === '/trash') return renderTrash();
  if (h === '/schemes') return renderSchemes();
  if ((m = h.match(/^\/scheme\/([^/]+)$/))) return renderSchemeEdit(decodeURIComponent(m[1]));
  S.cls = null;
  return renderHome();
}
addEventListener('hashchange', route);
route(); setNet(); Q.flush();
