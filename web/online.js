/* 斑斓课堂 · 线上转接层
 * Mac 版「课堂星星榜」的页面原样搬上线：页面还是向 /api/... 发请求，这里把这些请求接住，
 * 改成读写斑斓线上数据库（banlan-api 的 /api/ketang）。页面代码不用改。
 * 原则：写操作先改本机数据（页面立刻有反应），再排队上传；断网或免费额度用完时留在本机，恢复后自动补传。
 */
(function () {
  'use strict';
  const API = new URLSearchParams(location.search).get('api') || 'https://banlan-api.bruce-wu9207.workers.dev';
  // ★ Vercel 的快照地址（banlan-ketang-xxxx-bruce11.vercel.app）不会更新：自动转到正式地址
  if (/^banlan-ketang-[a-z0-9]+-bruce11\.vercel\.app$/.test(location.hostname)) { location.replace('https://banlan-ketang.vercel.app' + location.pathname + location.search + location.hash); return; }
  const NATIVE_EARLY = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.local);  // 在 Mac App 里
  const rawFetch = window.fetch.bind(window);
  const LS = {
    get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { } },
  };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const LESSONS = 24, EXCEL_LESSONS = 22;
  const STATUS_OF_ATT = ['present', 'absent', 'late', 'outside', 'na'];
  const ATT_OF_STATUS = { present: 0, absent: 1, makeup: 1, late: 2, outside: 3, na: 4, '': 0 };

  let token = LS.get('kt_token'), me = LS.get('kt_me');
  const M = { boot: null, classes: [], docs: {} };   // classes: [{ id, name, d: 班级完整数据 }]

  // ─── 小工具 ───
  const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  const fail = (msg, status = 400) => json({ error: msg }, status);
  async function api(method, path, body) {
    let r;
    try {
      r = await rawFetch(API + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body) });
    } catch { return { ok: false, status: 0, offline: true, data: { error: '连不上服务器，请检查网络' } }; }
    let data = {}; try { data = await r.json(); } catch { }
    if (r.status === 401 && token) expired();
    if (r.status === 503) quotaNotice(data);
    return { ok: r.ok, status: r.status, data };
  }
  const saveModel = () => LS.set('kt_model', { teacher: me && me.id, boot: M.boot, classes: M.classes, docs: M.docs, at: Date.now() });
  const byName = name => M.classes.find(c => c.name === name);
  const toDate = iso => iso ? new Date(iso + 'T00:00:00') : null;

  // ─── 提示（和 Mac 版风格一致的居中弹窗） ───
  function popup(title, text, buttons = [['知道了', null]]) {
    return new Promise(resolve => {
      const shell = document.createElement('div');
      shell.style.cssText = 'position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:#0005;padding:20px';
      const panel = document.createElement('div');
      panel.style.cssText = 'width:min(520px,92vw);padding:28px;background:#fff;border-radius:18px;box-shadow:0 16px 70px #0004;border:2px solid #80a58a;font-family:inherit;color:#244d32';
      panel.innerHTML = `<h2 style="margin:0 0 12px;font-size:24px"></h2><p style="font-size:17px;line-height:1.7;margin:0 0 20px;white-space:pre-wrap"></p><div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"></div>`;
      panel.querySelector('h2').textContent = title; panel.querySelector('p').textContent = text;
      buttons.forEach(([label, value], i) => {
        const b = document.createElement('button'); b.textContent = label;
        b.style.cssText = 'padding:9px 22px;border-radius:9px;font-size:16px;cursor:pointer;border:1px solid #28643d;' + (i === buttons.length - 1 ? 'background:#28643d;color:#fff' : 'background:#fff;color:#28643d');
        b.onclick = () => { shell.remove(); resolve(value); }; panel.lastChild.append(b);
      });
      shell.append(panel); document.body.append(shell);
    });
  }
  let quotaShown = false;
  function quotaNotice(data) {
    if (quotaShown) return; quotaShown = true;
    const quota = data && data.code === 'quota';
    popup(quota ? '今天的免费用量用完了' : '服务器暂时不可用',
      (quota ? '斑斓课堂用的是免费服务器，每天有用量上限（阿联酋时间凌晨 4 点重置）。' : '数据库暂时连不上。') + '\n\n你的操作已经保存在这台设备上，恢复后会自动补传，不会丢。请先不要清除浏览器数据。' +
      (quota ? '\n\n如果以后需要付费来保证不受限制，你愿意支持吗？' : ''),
      quota ? [['我愿意付费支持', 'pay'], ['知道了', null]] : [['知道了', null]]).then(v => { if (v === 'pay') api('POST', '/api/ketang/pay-interest', { want: true }).then(r => r.ok && popup('谢谢你的支持 💛', `已登记。目前一共有 ${r.data.total} 位老师登记了付费意愿。`)); });
  }
  function expired() {
    LS.del('kt_token'); token = null;
    popup('登录已过期', '请重新登录斑斓账号。没上传的记录还保存在这台设备上，登录后会自动补传。').then(() => location.reload());
  }

  // ─── 离线操作队列 ───
  const Q = {
    list: LS.get('kt_queue', []), busy: false, lastError: null,
    save() { LS.set('kt_queue', this.list); badge(); },
    add(m, u, b, label) { this.list.push({ id: uid(), m, u, b, label, at: Date.now() }); this.save(); this.flush(); },
    async flush() {
      if (this.busy || !this.list.length || !token) return;
      this.busy = true;
      while (this.list.length) {
        const op = this.list[0], r = await api(op.m, op.u, op.b);
        if (r.offline || r.status === 503 || r.status >= 500 || r.status === 401) { this.lastError = r.data.error || '上传失败'; break; }
        this.lastError = null; this.list.shift(); this.save();
        if (!r.ok) popup('有一条记录没保存成功', `「${op.label || op.u}」：${r.data.error || r.status}\n\n页面会重新读取线上数据。`).then(() => location.reload());
      }
      this.busy = false; badge();
    },
  };
  setInterval(() => Q.flush(), 20000);
  addEventListener('online', () => Q.flush());
  addEventListener('beforeunload', e => { if (Q.list.length) { e.preventDefault(); e.returnValue = ''; } });
  function badge() {
    let el = document.getElementById('kt-queue');
    if (!document.body) return;
    if (!Q.list.length) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'kt-queue'; document.body.append(el); el.onclick = () => popup(`${Q.list.length} 条记录待上传`, (Q.lastError ? Q.lastError + '。\n\n' : '') + '这些记录已经保存在这台设备上，网络或服务器恢复后会自动补传。', [['现在重试', 1], ['关闭', null]]).then(v => v && Q.flush()); }
    el.style.cssText = 'position:fixed;right:14px;bottom:44px;z-index:2000;padding:7px 14px;border-radius:99px;border:0;font-size:14px;cursor:pointer;box-shadow:0 4px 14px #0003;' + (Q.lastError ? 'background:#f4b4ae;color:#5a0d08' : 'background:#f2c94c;color:#3a2c00');
    el.textContent = (Q.lastError ? '⚠ ' : '⏳ ') + Q.list.length + ' 条待上传';
  }

  // ─── 登录 ───
  function loginScreen() {
    return new Promise(resolve => {
      const show = () => {
        if (window.ktCover) { const cv = window.ktCover(); document.body.append(cv.el); return wire(cv.el, cv.form); }  // 星空雪山封面
        const shell = document.createElement('div'); shell.id = 'kt-login';
        shell.style.cssText = 'position:fixed;inset:0;z-index:5000;background:#f4f4f2;display:flex;align-items:center;justify-content:center;padding:24px;font-family:"Segoe UI",system-ui,-apple-system,sans-serif';
        shell.innerHTML = `<form style="width:min(420px,94vw);background:#fff;border:1px solid #d8d8d4;border-radius:12px;padding:30px">
          <h1 style="font-size:24px;margin:0 0 6px">★ 斑斓课堂·星星榜</h1>
          <p style="color:#8a8a84;font-size:14px;line-height:1.6;margin:0 0 18px">用<b>斑斓老师账号</b>登录（和斑斓汉字同一个账号）。</p>
          <label style="display:block;font-size:13px;color:#8a8a84;margin:12px 0 5px">用户名</label>
          <input name="u" autocomplete="username" autocapitalize="off" required style="width:100%;padding:11px;border:1px solid #d8d8d4;border-radius:8px;font-size:15px;box-sizing:border-box">
          <label style="display:block;font-size:13px;color:#8a8a84;margin:12px 0 5px">密码</label>
          <input name="p" type="password" autocomplete="current-password" required style="width:100%;padding:11px;border:1px solid #d8d8d4;border-radius:8px;font-size:15px;box-sizing:border-box">
          <p class="e" style="color:#c0392b;min-height:20px;font-size:14px;margin:12px 0"></p>
          <button style="width:100%;padding:12px;border:0;border-radius:8px;background:#1c1c1a;color:#fff;font-size:16px;cursor:pointer">登录</button>
          <p style="color:#8a8a84;font-size:12px;margin:14px 0 0">还没有斑斓账号？先到斑斓汉字老师端注册。忘记密码请联系管理员重置。</p></form>`;
        document.body.append(shell);
        wire(shell, shell.querySelector('form'));
      };
      const wire = (shell, f) => {
        f.onsubmit = async e => {
          e.preventDefault(); const btn = f.querySelector('button'); btn.disabled = true; f.querySelector('.e').textContent = '';
          const r = await api('POST', '/api/teacher/login', { username: f.u.value.trim(), password: f.p.value });
          btn.disabled = false;
          if (!r.ok) { f.querySelector('.e').textContent = r.data.error || '登录失败'; return; }
          token = r.data.token;
          const t = r.data.teacher;
          if (me && me.id !== t.id) { // 换了老师：清掉这台设备上上一位老师的页面数据
            Object.keys(localStorage).filter(k => /^(starboard\.|classroom\.|records-|cls\.|kt_model|kt_queue)/.test(k)).forEach(k => LS.del(k));
            Q.list = [];
          }
          me = { id: t.id, username: t.username, name: t.displayName || t.username };
          LS.set('kt_token', token); LS.set('kt_me', me);
          shell.remove(); resolve();
        };
        f.u.focus();
      };
      if (document.body) show(); else addEventListener('DOMContentLoaded', show, { once: true });
    });
  }

  // ─── 读取全部数据 ───
  async function loadAll() {
    const cached = LS.get('kt_model');
    const b = await api('GET', '/api/ketang/bootstrap');
    if (!b.ok) {
      if (cached && cached.teacher === (me && me.id)) { Object.assign(M, { boot: cached.boot, classes: cached.classes, docs: cached.docs || {} }); notice('离线中：显示的是这台设备上保存的数据'); return; }
      throw Error(b.data.error || '连不上服务器');
    }
    M.boot = b.data;
    // 还有没上传的记录时，以本机为准，避免把它们「刷没」
    if (Q.list.length && cached && cached.teacher === me.id) { Object.assign(M, { classes: cached.classes, docs: cached.docs || {} }); return; }
    const names = new Map();
    M.classes = (await Promise.all(b.data.classes.map(async c => {
      const r = await api('GET', '/api/ketang/classes/' + c.id);
      if (!r.ok) throw Error(r.data.error || '读取班级失败');
      let name = c.name; while (names.has(name)) name += '′'; names.set(name, 1);
      return { id: c.id, name, d: r.data };
    })));
    const ids = M.classes.map(c => c.id);
    const keys = ['progress', 'exitcard', 'banlanlink', 'tests', ...ids.flatMap(id => ['tiers:' + id, 'groups:' + id, 'manager:' + id, 'ls:' + id, 'auto:' + id])];
    const docs = {};
    for (let i = 0; i < keys.length; i += 50) { const r = await api('GET', '/api/ketang/docs?keys=' + encodeURIComponent(keys.slice(i, i + 50).join(','))); if (r.ok) Object.assign(docs, r.data.docs); }
    const ph = await api('GET', '/api/ketang/docs?prefix=photo:'); if (ph.ok) Object.assign(docs, ph.data.docs);
    M.docs = Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, v.value]));
    saveModel();
  }
  function notice(text) { const n = () => { const el = [...document.querySelectorAll('div')].find(d => d.style.position === 'fixed' && d.style.bottom === '0px' && /联动|斑斓课堂|连接/.test(d.textContent)); if (el) el.textContent = text; }; setTimeout(n, 1500); }

  let readyPromise = null;
  function ready() {
    if (!readyPromise) readyPromise = (async () => {
      if (!token) await loginScreen();
      await loadAll();
      Q.flush(); badge();
      addAccountButton();
    })();
    return readyPromise;
  }
  function putDoc(key, value, label) { M.docs[key] = value; saveModel(); Q.add('PUT', '/api/ketang/docs/' + encodeURIComponent(key), { value }, label || key); }

  function addAccountButton() {
    const add = () => {
      if (document.getElementById('kt-account')) return;
      const sel = document.getElementById('classSel');  // ★ 放在顶部一排、班级选择的左边：一个小的头像按钮
      if (!sel) return setTimeout(add, 300);
      const b = document.createElement('button'); b.id = 'kt-account'; b.type = 'button'; b.textContent = '👤';
      b.title = '斑斓账号：' + (me && me.name || ''); b.setAttribute('aria-label', b.title);
      // 顶部按钮有统一的宽度和字号（!important），这里也用 important 盖过去
      Object.entries({ flex: '0 0 auto', width: '38px', 'min-width': '38px', 'max-width': '38px', height: '38px', padding: '0', margin: '0 6px 0 0', 'border-radius': '50%',
        border: '1px solid #c9d8cc', background: '#fff', 'font-size': '18px', 'line-height': '1', cursor: 'pointer' }).forEach(([k, v]) => b.style.setProperty(k, v, 'important'));
      b.onclick = () => accountMenu();
      sel.before(b);
    };
    if (document.body) add(); else addEventListener('DOMContentLoaded', add, { once: true });
  }

  // ─── 把线上数据翻译成 Mac 版页面认识的样子 ───
  function students(c, all = false) {
    const list = c.d.students.filter(s => all || !s.removed);
    const sorted = [...list].sort((a, b) => String(a.name).trim().toLocaleLowerCase().localeCompare(String(b.name).trim().toLocaleLowerCase()));
    return sorted.map((s, i) => ({ number: String(i + 1), name: s.name, id: s.code, row: i + 3, joinDate: s.join_date || '', _id: s.id, removed: !!s.removed, note: s.note || '' }));
  }
  const sidOf = (c, code) => { const s = c.d.students.find(x => x.code === String(code)); return s && s.id; };
  const codeOf = (c, sid) => { const s = c.d.students.find(x => x.id === sid); return s && s.code; };
  const lessonOf = (c, i) => c.d.lessons.find(l => l.idx === i) || { idx: i };
  const recsOf = (c, i) => c.d.records.filter(r => r.lesson === i);
  const extraOf = r => { try { return r && r.extra ? JSON.parse(r.extra) : {}; } catch { return {}; } };
  function rec(c, i, sid) {
    let r = c.d.records.find(x => x.lesson === i && x.student === sid);
    if (!r) { r = { lesson: i, student: sid, status: '', stars: 0, level: '', warned: 0, warning_note: '', note: '', extra: '' }; c.d.records.push(r); }
    return r;
  }
  function termYear() { const y = new Date().getFullYear(), m = new Date().getMonth() + 1; return m >= 8 ? y : y - 1; }
  function lessonDate(L) {
    if (L.date) return L.date;
    const m = /(\d{1,2})月(\d{1,2})日/.exec(L.title || '');
    if (!m) return '';
    const mo = +m[1], y = mo >= 8 ? termYear() : termYear() + 1;
    return `${y}-${String(mo).padStart(2, '0')}-${String(+m[2]).padStart(2, '0')}`;
  }
  function header(L) {
    const w = L.week || Math.floor(L.idx / 2) + 1, s = L.slot || L.idx % 2 + 1;
    let h = `Week${w}_Lesson${s}`;
    const d = L.date;
    if (d) h += ` · ${+d.slice(5, 7)}月${+d.slice(8, 10)}日`;
    else if (L.title && !L.not_taught) h += ' · ' + L.title;
    if (L.not_taught) {
      const t = String(L.title || '');
      h += '（不计统计）【未授课】' + (t.includes('【未授课】') ? t.split('【未授课】').pop() : t);
    }
    return h;
  }
  function occupied(c, i) {
    const L = lessonOf(c, i);
    if (L.not_taught) return true;
    return recsOf(c, i).some(r => (r.status && r.status !== 'na') || r.stars || r.level || r.note || r.warning_note || r.warned || r.extra);
  }
  function entry(c, r, sid) {
    const x = extraOf(r), att = ATT_OF_STATUS[r ? r.status : ''] ?? 0;
    return { id: codeOf(c, sid), att, makeup: !!r && r.status === 'makeup', crownAward: !!x.crown && (att === 0 || att === 2), star: r ? r.stars || 0 : 0,
      warn: x.warn || (r && r.warned ? 1 : 0), notebookAward: !!x.notebook && (att === 0 || att === 2), warningNote: r ? r.warning_note || '' : '', note: r ? r.note || '' : '',
      level: r && ['excellent', 'normal', 'poor'].includes(r.level) ? r.level : '' };
  }
  function lessonRecord(c, i) {
    const L = lessonOf(c, i);
    if (i === undefined || i === null) {
      const list = [];
      for (let k = 0; k < LESSONS; k++) if (occupied(c, k)) { const Lk = lessonOf(c, k); list.push({ lesson: k, date: lessonDate(Lk), occupied: true, header: header(Lk) }); }
      return { class: c.name, lessons: list, revision: 'online' };
    }
    if (!occupied(c, i)) throw Error('所选课次还没有保存记录。');
    return { lesson: i, date: lessonDate(L), occupied: true, header: header(L), class: c.name, revision: 'online',
      students: students(c).map(s => entry(c, c.d.records.find(x => x.lesson === i && x.student === s._id), s._id)) };
  }

  // 计分（和后台同一套 scoring.js）
  function scored(c, config) {
    const d = c.d, settings = d.class.settings || {};
    const records = d.records.map(r => ({ ...r, warned: !!r.warned, starsForScore: r.level === 'poor' ? 0 : r.stars, raw: !!(r.stars || r.level || r.note || r.warned) }));
    const noAbs = new Set((settings.noAbsent || []).map(String));  // SEN「不记缺勤」的学号
    const cls = { lessons: d.lessons.map(l => ({ ...l, notTaught: !!l.not_taught })), students: d.students.map(s => ({ id: s.id, code: s.code, name: s.name, extraStars: s.extra_stars, noAbsent: noAbs.has(String(s.code)) })),
      records, assessments: d.assessments, scores: d.scores, finalQuizIncluded: !!settings.finalQuizIncluded };
    return { results: StarScoring.scoreClass(cls, config || d.scheme.config), stars: StarScoring.starTotals(cls) };
  }
  function gradeOf(c, total) { if (total === null) return ''; const g = c.d.scheme.config.grades; return g.find(([lim]) => lim === null || total < lim)[1]; }
  function leaderboard(c) {
    const { results } = scored(c), cfg = c.d.scheme.config;
    const maxima = [cfg.attendance.points, cfg.participation.points, cfg.units.items.ls, cfg.units.items.read, cfg.units.items.write, cfg.pbl.items.process, cfg.pbl.items.outcome];
    const res = new Map(results.map(r => [r.id, r]));
    const P = cfg.participation, PL = P.perLesson || {};
    const rule = { type: PL.type, base: PL.base, excellentStars: PL.excellentStars, warnedNoStars: PL.warnedNoStars, warnedWithStars: PL.warnedWithStars,
      levels: PL.levels, cap: P.cap, rounding: cfg.rounding, grades: cfg.grades, lessons: cfg.excelLessons, maxima };
    const perLesson = (r, stars) => PL.type === 'levels' ? (PL.levels[r.level || ''] ?? PL.levels[''])
      : r.warned ? (stars ? PL.warnedWithStars : PL.warnedNoStars) : PL.base + (r.level === 'excellent' ? PL.excellentStars : r.level === 'poor' ? 0 : stars);
    const rows = students(c).map(s => {
      const lessonStars = new Array(LESSONS).fill(0), lessonParticipation = new Array(LESSONS).fill(null);
      let total = 0;
      for (let i = 0; i < LESSONS; i++) {
        const L = lessonOf(c, i), r = c.d.records.find(x => x.lesson === i && x.student === s._id);
        if (!r || r.status === 'na' || L.not_taught) continue;
        lessonStars[i] = r.stars || 0; total += lessonStars[i];
        if (i < cfg.excelLessons && P.eligible.includes(r.status) && r.level !== 'pending') lessonParticipation[i] = perLesson(r, lessonStars[i]);
      }
      const st = c.d.students.find(x => x.id === s._id); total += (st && st.extra_stars) || 0;
      const x = res.get(s._id) || {};
      const categoryValues = [x.att, x.part, x.ls, x.read, x.write, x.process, x.outcome].map(v => v == null ? null : v);
      const done = categoryValues.map((v, k) => [v, maxima[k]]).filter(([v]) => typeof v === 'number');
      let grade = { grade: '', percent: null, completedMax: 0, final: false };
      if (done.length) {
        const earned = done.reduce((a, [v]) => a + v, 0), mx = done.reduce((a, [, m]) => a + m, 0);
        const percent = Math.round(Math.min(100, earned) * 10) / 10;
        grade = { grade: gradeOf(c, percent), percent, completedMax: mx, final: mx === 100 };
      }
      return { id: s.id, name: s.name, stars: total, lessonStars, lessonParticipation, categoryValues, ...grade, rule };
    });
    rows.sort((a, b) => b.stars - a.stars || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    let prev = null, rank = 0; rows.forEach((r, i) => { if (r.stars !== prev) rank = i + 1; r.rank = rank; prev = r.stars; });
    return { class: c.name, students: rows };
  }

  // ─── 保存一节课（Mac 版的 /api/sync） ───
  function sync(p) {
    const c = byName(p.class); if (!c) throw Error('未知班级');
    const i = p.lesson; if (!Number.isInteger(i) || i < 0 || i >= LESSONS) throw Error('请选择有效课次。');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ''))) throw Error('日期无效');
    const notTaught = p.notTaught === true, reason = String(p.lessonNote || '').trim();
    if (notTaught && (!reason || reason.length > 1000)) throw Error('请填写占课原因（最多1000字）。');
    const L = lessonOf(c, i);
    if (L.not_taught && !notTaught) throw Error('该课次已标记未授课，不能覆盖为普通考勤记录。请先核对课次。');
    const roster = students(c), byCode = new Map((p.students || []).map(x => [String(x.id), x]));
    const list = roster.filter(s => byCode.has(s.id));
    if (list.length !== roster.length) throw Error('名单与线上不一致，请刷新页面。');
    if (p.preview) return { occupied: occupied(c, i), revision: 'online', count: roster.length, file: '' };
    const stage = p.saveStage === 'attendance' && !notTaught ? 'attendance' : 'full';
    const out = [];
    for (const s of roster) {
      const e = byCode.get(s.id); let att = e.att, star = e.star || 0, warn = e.warn || 0;
      if (notTaught) { star = 0; warn = 0; }
      if (s.joinDate && p.date < s.joinDate) { att = 4; star = 0; warn = 0; }
      if (![0, 1, 2, 3, 4].includes(att) || !Number.isInteger(star) || star < 0 || !Number.isInteger(warn) || warn < 0) throw Error('星数和警告次数必须为非负整数。');
      const notebook = !notTaught && e.notebookAward === true, crown = !notTaught && e.crownAward === true;
      if (notebook && (star < 5 || ![0, 2].includes(att))) throw Error('作业奖励需要出勤或迟到，且总积分至少为5。');
      if (crown && (![0, 2].includes(att) || star < 5 + (notebook ? 5 : 0))) throw Error('皇冠奖励需要出勤或迟到，且积分包含对应的5分。');
      out.push({ studentId: s._id, status: STATUS_OF_ATT[att], stars: star, warn, warningNote: String(e.warningNote || '').slice(0, 1800), note: String(e.note || '').slice(0, 2000), notebook, crown,
        level: ['excellent', 'normal', 'poor'].includes(e.level) ? e.level : '' });
    }
    // 本机先改（和后台同样的规则）
    Object.assign(L, { date: p.date, not_taught: notTaught ? 1 : 0, title: notTaught ? reason : (L.not_taught ? '' : L.title) });
    if (!c.d.lessons.includes(L)) c.d.lessons.push(L);
    const joined = new Map(roster.map(s => [s._id, s.joinDate]));
    for (const x of out) {
      const r = rec(c, i, x.studentId); let status = x.status;
      if (r.status === 'makeup' && status === 'absent') status = 'makeup';
      if (stage === 'attendance') {
        r.status = status; r.level = r.level && r.level !== 'pending' ? r.level : (['present', 'late'].includes(status) ? 'pending' : '');
      } else {
        const counted = ['present', 'late'].includes(status), ex = {};
        if (x.warn) ex.warn = x.warn; if (x.notebook && counted) ex.notebook = true; if (x.crown && counted) ex.crown = true;
        Object.assign(r, { status, stars: counted ? x.stars : 0, level: counted && !notTaught ? x.level : '', warned: 0, warning_note: x.warningNote, note: x.note, extra: notTaught || !Object.keys(ex).length ? '' : JSON.stringify(ex) });
      }
      void joined;
    }
    saveModel();
    Q.add('POST', `/api/ketang/classes/${c.id}/lessons/${i}/save`, { opId: uid(), date: p.date, notTaught, reason, stage, students: out }, `${c.name} 第 ${Math.floor(i / 2) + 1} 周第 ${i % 2 + 1} 节${stage === 'attendance' ? '出勤' : '课堂记录'}`);
    return { ok: true };
  }

  function todayAttendance(date) {
    return { date, classes: M.classes.map(c => {
      const people = new Map(students(c).map(s => [s._id, s]));
      const lessons = [];
      for (let i = 0; i < LESSONS; i++) {
        const L = lessonOf(c, i);
        if (L.not_taught || lessonDate(L) !== date || !occupied(c, i)) continue;
        lessons.push({ lesson: i, students: recsOf(c, i).filter(r => people.has(r.student)).map(r => ({ id: people.get(r.student).id, att: ATT_OF_STATUS[r.status] ?? 0, makeup: r.status === 'makeup', name: people.get(r.student).name, number: people.get(r.student).number })) });
      }
      return { class: c.name, lessons };
    }) };
  }
  function absences(c) {
    const people = new Map(students(c).map(s => [s._id, s])), items = [];
    for (let i = 0; i < LESSONS; i++) {
      const L = lessonOf(c, i); if (L.not_taught || !occupied(c, i)) continue;
      for (const r of recsOf(c, i)) if ((r.status === 'absent' || r.status === 'makeup') && people.has(r.student)) {
        const s = people.get(r.student); items.push({ lesson: i, date: lessonDate(L), id: s.id, makeup: r.status === 'makeup', name: s.name, number: s.number });
      }
    }
    return { class: c.name, absences: items };
  }

  const TERM_NAMES = ['Term 1', 'Term 2', 'Term 3'], TL = { 'Term 1': '第一学期', 'Term 2': '第二学期', 'Term 3': '第三学期' };
  function termState() {
    const t = (M.boot && M.boot.term) || {}, y = termYear();
    const year = t.year || `${y}-${y + 1}`, current = t.name || 'Term 1', i = TERM_NAMES.indexOf(current);
    const saved = M.classes.reduce((n, c) => n + lessonRecord(c).lessons.length, 0);
    const archives = ((M.boot && M.boot.archives) || []).map(a => ({ id: a.id, year: a.year, term: a.term, label: `${a.year} ${TL[a.term] || a.term}`, files: Object.fromEntries(a.classes.map(c => [c.name, c.id])) }));
    return { year, current, archives, label: `${year} ${TL[current] || current}`, next: i >= 0 && i < 2 ? TERM_NAMES[i + 1] : '', savedLessons: saved };
  }
  // 存档学期（只读）：按需读取那个学期的班，页面带 &term=<学期 id> 来问
  const archiveCache = new Map();
  async function archivedClass(termId, name) {
    const a = ((M.boot && M.boot.archives) || []).find(x => x.id === termId); if (!a) throw Error('找不到这个学期的存档。');
    const k = a.classes.find(x => x.name === name); if (!k) throw Error(`该学期存档里没有 ${name} 班。`);
    if (!archiveCache.has(k.id)) {
      const r = await api('GET', '/api/ketang/classes/' + k.id);
      if (!r.ok) throw Error(r.data.error || '读取存档失败');
      archiveCache.set(k.id, { id: k.id, name, termName: a.term, archived: true, d: r.data });
    }
    return archiveCache.get(k.id);
  }
  const classFor = async q => { const term = q.get('term'); const c = term ? await archivedClass(term, q.get('class')) : byName(q.get('class')); if (!c) throw Error('未知班级'); return c; };

  async function manageStudent(p) {
    const c = byName(p.class); if (!c) throw Error('未知班级');
    if (p.action === 'add') {
      const name = String(p.name || '').trim(), code = String(p.id || '').trim();
      if (!name || !code) throw Error('请填写姓名和学号。');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ''))) throw Error('请填写转入日期。');
      const r = await api('POST', `/api/ketang/classes/${c.id}/students`, { students: [{ code, name, joinDate: p.date, number: c.d.students.length + 1 }] });
      if (!r.ok) throw Error(r.data.error || '添加失败');
      if (!r.data.added.length) throw Error((r.data.skipped[0] || {}).reason || '没有添加');
    } else if (p.action === 'remove' || p.action === 'restore') {
      const s = c.d.students.find(x => x.code === String(p.id)); if (!s) throw Error('学生不在名单中');
      if (p.action === 'remove' && s.removed) throw Error('该学生已经移出');
      if (p.action === 'remove' && p.current) sync({ ...p.current, class: c.name, preview: false });
      const r = await api('PUT', `/api/ketang/classes/${c.id}/students/${encodeURIComponent(s.id)}`, { removed: p.action === 'remove' });
      if (!r.ok) throw Error(r.data.error || '操作失败');
    } else throw Error('无效操作');
    await reloadClass(c);
    return { ok: true, students: students(c) };
  }
  async function reloadClass(c) {
    await Q.flush();
    const r = await api('GET', '/api/ketang/classes/' + c.id);
    if (r.ok) { c.d = r.data; saveModel(); }
  }

  async function createClass(p) {
    const name = String(p.name || '').trim(); if (!name) throw Error('请填写班级名称。');
    if (byName(name)) throw Error('同名班级已存在，不会覆盖。');
    const list = Array.isArray(p.students) ? p.students : [];
    if (!list.length || list.length > 80) throw Error('请导入 1 至 80 名学生。');
    const own = (M.boot.schemes || []).filter(s => s.mine).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))[0];
    const picked = document.getElementById('kt-new-scheme-sel')?.value;
    const r = await api('POST', '/api/ketang/classes', { name, schemeId: picked || (own ? own.id : 'standard') });
    if (!r.ok) throw Error(r.data.error || '建班失败');
    let n = 1; const used = new Set();
    const studs = list.map((s, i) => { let code = String(s.id || '').trim(); if (!code) { while (used.has('LOCAL' + String(n).padStart(6, '0'))) n++; code = 'LOCAL' + String(n++).padStart(6, '0'); } used.add(code); return { code, name: String(s.name).trim(), number: i + 1 }; });
    const a = await api('POST', `/api/ketang/classes/${r.data.id}/students`, { students: studs });
    if (!a.ok) throw Error(a.data.error || '添加学生失败');
    const g = await api('GET', '/api/ketang/classes/' + r.data.id);
    const c = { id: r.data.id, name, d: g.data }; M.classes.push(c); saveModel();
    return { ok: true, name, file: '', students: students(c) };
  }

  function makeup(p) {
    const c = byName(p.class); if (!c) throw Error('班级未关联。');
    const sid = sidOf(c, p.id); if (!sid) throw Error('找不到该学生。');
    const r = c.d.records.find(x => x.lesson === p.lesson && x.student === sid);
    if (p.done && (!r || r.status !== 'absent')) throw Error('该课次不是缺勤，不能登记补课。');
    if (!p.done && (!r || r.status !== 'makeup')) throw Error('该课次没有补课登记。');
    r.status = p.done ? 'makeup' : 'absent'; saveModel();
    Q.add('PUT', `/api/ketang/classes/${c.id}/lessons/${p.lesson}/records/${encodeURIComponent(sid)}`, { opId: uid(), status: r.status }, `${c.name} 补课登记`);
    return { ok: true };
  }


  // ─── 总表（学期记录）：按 Mac 版 Excel 的格子位置，把线上数据摆成一个「虚拟工作簿」 ───
  const R = '学生名单 Roster', C = '课堂记录 Class Record', U = 'Unit Tests 单元测评', P = 'PBL Projects 项目评分', REP = '学生报告 Student Report';
  const ATT_LABEL = { present: '✓ Present', absent: '✖ Absent', late: '⏰ Late', outside: '🚫 outside', na: 'N/A', makeup: '📝 Makeup' };
  const STATUS_OF_LABEL = { '✓ Present': 'present', '✖ Absent': 'absent', '❌ Absent': 'absent', '⏰ Late': 'late', '🚫 outside': 'outside', '🚫 未进班': 'outside', '🚫 N/A 未进班': 'outside', '⬜ N/A 未进班': 'outside', 'N/A': 'na', '📝 Makeup': 'makeup', '': '' };
  const INSTRUCTIONS = ["阿联酋中文课程 课堂记录与成绩跟踪表", "UAE Chinese Curriculum - Class Record & Grade Tracker  |  AY 2026-2027", "【工作流程 Workflow】", "学期开始: 在「学生名单」填学校/教师/班级/学期/创建日期 + 录入学生(只填一次)", "每节课(2-3分钟): 在「课堂记录」找到本节课列(W3 L1=第3周第1节), 下拉勾选异常学生", "参与：无星无警告5分；有星无警告5+星数（最高10分）；无星有警告3分；有星有警告4分。", "    备注: 记录具体事件作为证据(可选但建议)", "每Unit末: 在「Unit Tests」填单元测评(听说/认读/书写), 在「PBL Projects」填项目分", "学期末: 「期末汇总」自动算总分等级; 「学生报告」选学生姓名打印个人报告", "【评分构成 Scoring】", "Attendance 出勤(10) = 出勤率×10 | Participation 参与(10) = 课堂表现平均", "听说(20)/认读(15)/书写(15) = 各项取已填测评中的最高分——Unit 1–4 和期末小测分别比较, 空白不计入", "PBL过程(15)/成果(15) = 已填项目的平均——做几次算几次, 空白不计入 (4栏为预留上限)  |  总分100 → 等级按 MOE 16档 (A+≥97 … E-≥50 F<50), 表内等级仅供参考, 上报以分数为准", "【评分标准 Rubrics】", "出勤 Attendance (10):", "出勤率：出勤和迟到算出勤，缺勤和未进班算未出勤；缺勤后完成补课任务、在「📝 补课登记」标记后（📝 Makeup）算出勤。未记录课次及N/A（尚未转入）不计入平均。", "参与 Participation (10):", "Normal=5分；Excellent>5分；Poor<5分。星数、警告次数独立完整记录，不抵消、不封顶；参与栏显示星数，警告次数及内容保存于备注。", "听说 Listening & Speaking (20):", "  17-20: 听懂课堂指令, 发音清晰能回答  |  13-16: 提示下能听懂关键词并说出短语  |  0-12: 理解表达有限", "认读 Reading (15):", "  13-15: 认读≥80%已学字词, 能朗读句子  |  10-12: 认读50-79%  |  0-9: 认读<50%", "书写 Writing (15):", "  13-15: 笔顺正确书写整洁  |  10-12: 字形可辨偶有错误  |  0-9: 笔顺错误多书写困难", "PBL过程 Process (15):", "  13-15: 积极贡献协作, 尝试用中文  |  10-12: 完成分配任务能配合  |  0-9: 参与很少", "PBL成果 Outcome (15):", "  13-15: 作品用心, 使用目标语言  |  10-12: 完成且达基本要求  |  0-9: 未完成或不达标", "【颜色规则 Colors】", "🔓 浅黄/粉色 = 老师填写区   🔒 浅蓝色 = 自动计算(锁定, 保证公正)", "【删除学生 Removing a Student】", "在「学生名单」删除姓名后: 所有自动统计立即清空", "但老师手动勾选的出勤/参与记录不会自动消失, 会变成红色高亮提示", "→ 看到红色单元格 = 孤儿数据, 请选中后按Delete键清除", "【导出PDF报告 Export PDF】", "单个学生报告:", "  1. 打开「学生报告」, 在顶部下拉框选择学生", "  2. 文件 → 导出 → 创建PDF/XPS → 保存 (或: 文件 → 打印 → 打印机选 Microsoft Print to PDF)", "  3. 自动输出一页A4报告(含分数+评语+签名行)", "  Mac用户: 文件 → 打印 → 左下角PDF → 存储为PDF", "全班批量导出:", "  1. 打开「全班报告」sheet (每个学生自动占一页, 已设好分页)", "  2. 文件 → 导出 → 创建PDF/XPS → 一次得到全班报告册(每生一页)", "  3. 班级不足40人时, 多余空白页可在打印时指定页码范围跳过", "【常见问题 FAQ】", "学生中途转入：在名单空行添加学生并填写转入日期。日期前自动标N/A，不计入出勤率和参与分；日期当天起正常考核。", "学生请假一节课: 出勤栏标「✖ Absent」，该课次计未出勤，参与分不计入(人不在无法参与)。完成补课任务后在「📝 补课登记」标记，改为「📝 Makeup」并按出勤计算；参与分仍不计入。", "期末小测: 和 Unit 1–4 一起参与「各项取最高」, 不用另外设置", "一个老师多个班: 每班一个文件, 文件名加班级编号", "修改锁定区: 审阅 → 撤销工作表保护(无密码)"];
  const colName = n => { let o = ''; while (n) { const k = (n - 1) % 26; o = String.fromCharCode(65 + k) + o; n = Math.floor((n - 1) / 26); } return o; };
  const colNum = a => { let n = 0; for (const ch of a.match(/^[A-Z]+/)[0]) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
  const rowNum = a => Number(a.match(/\d+$/)[0]);
  let SPECS = null;
  function inputSpecs() {
    if (SPECS) return SPECS;
    const sp = { [R]: {}, [C]: {}, [U]: {}, [P]: {}, [REP]: {} };
    for (const a of ['C1', 'G1', 'E2']) sp[R][a] = { type: 'text' };
    sp[R].H2 = { type: 'date' }; sp[R].C2 = { type: 'select', options: ['Term 1', 'Term 2', 'Term 3'] };
    for (let r = 5; r < 45; r++) { for (const c of 'BCD') sp[R][c + r] = { type: 'text' }; sp[R]['E' + r] = { type: 'date' }; }
    const ATT = ['', '✓ Present', '✖ Absent', '⏰ Late', '🚫 outside', 'N/A', '📝 Makeup'];
    for (let L = 0; L < LESSONS; L++) for (let r = 3; r < 43; r++) for (let j = 0; j < 3; j++) sp[C][colName(5 + L * 3 + j) + r] = j === 0 ? { type: 'select', options: ATT } : j === 1 ? { type: 'stars' } : { type: 'text' };
    for (const a of ['C3', 'F3', 'I3', 'L3']) sp[U][a] = { type: 'text' };
    for (let r = 5; r < 45; r++) for (let c = 3; c < 18; c++) sp[U][colName(c) + r] = { type: 'number', min: 0, max: (c - 3) % 3 === 0 ? 20 : 15 };
    for (const a of ['C2', 'E2', 'G2', 'I2']) sp[P][a] = { type: 'text' };
    for (let r = 4; r < 44; r++) for (let c = 3; c < 11; c++) sp[P][colName(c) + r] = { type: 'number', min: 0, max: 15 };
    sp[REP].C3 = { type: 'student' };
    return (SPECS = sp);
  }
  // 总表里的学生顺序：全部学生（含已移出）按姓名排，第 5 行起
  function bookRows(c) {
    return [...c.d.students].sort((a, b) => String(a.name).trim().toLocaleLowerCase().localeCompare(String(b.name).trim().toLocaleLowerCase())).slice(0, 40)
      .map((s, i) => ({ s, row: 5 + i }));
  }
  const aid = (c, kind, idx) => `${c.id}-${kind}${idx}`;
  const unitAid = (c, u) => u === 4 ? aid(c, 'final_quiz', 0) : aid(c, 'unit', u);
  const scoreVal = (c, a, sid, item) => { const x = c.d.scores.find(v => v.assessment === a && v.student === sid && v.item === item); return x ? x.value : null; };
  const lsOf = (c, a, sid) => { const l = scoreVal(c, a, sid, 'listen'), s = scoreVal(c, a, sid, 'speak'); return l != null && s != null ? l + s : scoreVal(c, a, sid, 'ls'); };
  function partText(r, L) {
    if (!r) return null;
    if (L && L.not_taught) return r.status ? '—' : null;
    if (r.level === 'pending') return '待录入';
    if (r.level === 'excellent') return '⭐ Excellent';
    if (r.level === 'normal') return '➖ Normal';
    if (r.level === 'poor') return r.stars ? `⭐×${r.stars} · Poor` : '⚠️ Poor';
    if (['present', 'late'].includes(r.status) || r.stars) return '⭐×' + (r.stars || 0);
    return null;
  }
  function noteText(c, L, r) {
    if (!r) return null;
    if (r.warned) return '警告：' + (r.warning_note || '');
    return r.note || null;
  }
  function reportComment(name, v) {
    const [att, part, ls, rd, wr, pr, ou, total, grade] = v, N = x => typeof x === 'number' ? x : 0, g = String(grade || '')[0];
    if (!name) return '';
    if (total === '' || total == null) return 'No assessment data recorded yet. 暂无评估数据。';
    const head = g === 'A' ? ' has achieved an outstanding result in Chinese this term' : g === 'B' ? ' has achieved a very good result in Chinese this term' : g === 'C' ? ' has achieved a satisfactory result in Chinese this term' : g === 'D' ? ' has passed Chinese this term' : ' has not yet reached the passing standard this term';
    return name + head + `, with a total score of ${total}/100 (Grade ${grade}).` +
      (N(att) >= 9 ? ' Attendance was excellent' : N(att) >= 7 ? ' Attendance was generally good' : ' Attendance needs improvement') +
      (N(part) >= 9 ? ', and participation in class was active and enthusiastic.' : N(part) >= 6 ? ', and participation in class was steady.' : ', and more active participation in class is encouraged.') +
      (N(ls) + N(rd) + N(wr) >= 42 ? ' Language skills across listening, speaking, reading and writing are strong for this level.' : N(ls) + N(rd) + N(wr) >= 30 ? ' Language skills are developing steadily across listening, speaking, reading and writing.' : ' Language skills would benefit from more practice and support.') +
      (N(pr) + N(ou) >= 26 ? ' Project-based learning showed great effort and creativity.' : N(pr) + N(ou) >= 20 ? ' Project tasks were completed to a good standard.' : ' Greater engagement in project work is encouraged.') +
      (g === 'A' ? ' Keep up the excellent work!' : g === 'B' || g === 'C' ? ' With continued effort, further progress is expected next term.' : ' Regular review at home is recommended to build confidence.');
  }
  const revision = c => 'online-' + (c.rev || 0);
  function workbook(c) {
    const rows = bookRows(c), meta = (c.d.class.settings || {}).meta || {}, term = termState();
    const inputs = { [R]: {}, [C]: {}, [U]: {}, [P]: {}, [REP]: {} };
    for (const a of Object.keys(inputSpecs()[R])) inputs[R][a] = null;
    Object.assign(inputs[R], { C1: c.d.class.school || null, G1: meta.G1 || (me && me.name) || null, E2: c.name, H2: meta.H2 || null, C2: meta.C2 || c.termName || (M.boot && M.boot.term && M.boot.term.name) || 'Term 1' });
    for (const { s, row } of rows) Object.assign(inputs[R], { ['B' + row]: s.removed ? s.name + '【已移出】' : s.name, ['C' + row]: s.code, ['D' + row]: s.removed && !String(s.note || '').startsWith('【已移出】') ? '【已移出】' + (s.note ? '；' + s.note : '') : (s.note || null), ['E' + row]: s.join_date || null });
    for (const a of Object.keys(inputSpecs()[C])) inputs[C][a] = null;
    for (const { s, row } of rows) for (let L = 0; L < LESSONS; L++) {
      const r = c.d.records.find(x => x.lesson === L && x.student === s.id); if (!r) continue;
      const base = 5 + L * 3, rr = row - 2;
      inputs[C][colName(base) + rr] = ATT_LABEL[r.status] || null;
      inputs[C][colName(base + 1) + rr] = partText(r, lessonOf(c, L));
      inputs[C][colName(base + 2) + rr] = noteText(c, L, r);
    }
    for (const a of Object.keys(inputSpecs()[U])) inputs[U][a] = null;
    ['C3', 'F3', 'I3', 'L3'].forEach((a, u) => { const x = c.d.assessments.find(v => v.id === aid(c, 'unit', u)); inputs[U][a] = (x && x.title) || '(Topic 主题)'; });
    for (const { s, row } of rows) for (let u = 0; u < 5; u++) {
      const a = unitAid(c, u);
      inputs[U][colName(3 + u * 3) + row] = lsOf(c, a, s.id); inputs[U][colName(4 + u * 3) + row] = scoreVal(c, a, s.id, 'read'); inputs[U][colName(5 + u * 3) + row] = scoreVal(c, a, s.id, 'write');
    }
    for (const a of Object.keys(inputSpecs()[P])) inputs[P][a] = null;
    ['C2', 'E2', 'G2', 'I2'].forEach((a, k) => { const x = c.d.assessments.find(v => v.id === aid(c, 'pbl', k)); inputs[P][a] = (x && x.title) || '(Task 任务名称)'; });
    for (const { s, row } of rows) for (let k = 0; k < 4; k++) { inputs[P][colName(3 + k * 2) + (row - 1)] = scoreVal(c, aid(c, 'pbl', k), s.id, 'process'); inputs[P][colName(4 + k * 2) + (row - 1)] = scoreVal(c, aid(c, 'pbl', k), s.id, 'outcome'); }
    const active = rows.filter(x => !x.s.removed);
    inputs[REP].C3 = (c.d.class.settings || {}).reportStudent || (active[0] && active[0].s.name) || null;
    const { results } = scored(c), res = new Map(results.map(r => [r.id, r]));
    const students = [], summary = [], reports = [];
    for (let row = 5; row < 45; row++) {
      const x = rows.find(v => v.row === row), st = { row, name: x ? inputs[R]['B' + row] : '', id: x ? x.s.code : '' };
      students.push(st); if (!x) continue;
      const r = res.get(x.s.id) || {}, B = v => v == null ? '' : v;
      const values = [B(r.att), B(r.part), B(r.ls), B(r.read), B(r.write), B(r.process), B(r.outcome), B(r.total), r.total == null ? '' : r.grade];
      summary.push({ ...st, values, raw: values });
      reports.push({ ...st, values, comment: reportComment(st.name, values) });
    }
    return { class: c.name, revision: revision(c), inputs, specs: inputSpecs(), students, summary, reports,
      metadata: { C1: inputs[R].C1 || '', G1: inputs[R].G1 || '', C2: inputs[R].C2, E2: c.name, I1: 'AY ' + term.year }, instructions: INSTRUCTIONS };
  }

  // 总表里改了格子 → 翻译成线上操作
  async function editWorkbook(p) {
    const c = byName(p.class); if (!c) throw Error('未知班级');
    if (p.revision !== revision(c)) throw Error('数据已被其他页面修改。请保留草稿并重新读取后核对。');
    const edits = Array.isArray(p.edits) ? p.edits : []; if (edits.length > 4000) throw Error('修改数量无效');
    const sp = inputSpecs(), rows = bookRows(c), byRow = new Map(rows.map(x => [x.row, x.s]));
    const settings = { ...(c.d.class.settings || {}) }, meta = { ...(settings.meta || {}) };
    let changed = 0, classPatch = null, recordPatches = new Map(), rosterOps = [];
    for (const e of edits) {
      const { sheet, cell } = e; let value = e.value == null ? '' : e.value;
      if (!sp[sheet] || !sp[sheet][cell]) throw Error('禁止修改模板公式或非录入区域');
      const spec = sp[sheet][cell];
      if (spec.type === 'number' && value !== '' && !(Number.isInteger(value) && value >= spec.min && value <= spec.max)) throw Error(cell + ' 需要填写 0–' + spec.max + ' 的整数，未测评请留空');
      if (spec.type === 'select' && !spec.options.includes(value)) throw Error(cell + ' 选项无效');
      if (spec.type === 'stars' && value !== '' && !/^(?:⭐×\d+(?: · Poor)?|⭐ Excellent|➖ Normal|⚠️ Poor|待录入)$/.test(value)) throw Error('参与记录需要有效星数。');
      if ((spec.type === 'text' || spec.type === 'student') && (typeof value !== 'string' || value.length > 3000)) throw Error('文字内容无效或过长');
      changed++;
      if (sheet === R) {
        if (cell === 'C1') classPatch = { ...(classPatch || {}), school: value };
        else if (['G1', 'H2', 'C2'].includes(cell)) meta[cell] = value;
        else if (cell === 'E2') { if (value && value !== c.name) classPatch = { ...(classPatch || {}), name: value }; }
        else rosterOps.push({ row: rowNum(cell), col: cell[0], value });
      } else if (sheet === C) {
        const n = colNum(cell) - 5, L = Math.floor(n / 3), j = n % 3, s = byRow.get(rowNum(cell) + 2);
        if (!s) continue;
        const key = L + '|' + s.id, cur = recordPatches.get(key) || { L, s, patch: {} }; recordPatches.set(key, cur);
        if (j === 0) cur.patch.status = STATUS_OF_LABEL[value] ?? '';
        else if (j === 1) {
          const m = /^⭐×(\d+)( · Poor)?$/.exec(value);
          if (m) Object.assign(cur.patch, { stars: +m[1], level: m[2] ? 'poor' : '' });
          else Object.assign(cur.patch, { stars: 0, level: { '⭐ Excellent': 'excellent', '➖ Normal': 'normal', '⚠️ Poor': 'poor', '待录入': 'pending' }[value] || '' });
        } else {
          if (value.startsWith('警告：')) Object.assign(cur.patch, { warned: true, warningNote: value.slice(3), note: '' });
          else {
            const m = /^\d{4}-\d{2}-\d{2}；星 (\d+)；警告 (\d+)((?:；作业本 5)?)(?:；警告内容：([^；]*))?(?:；(.*))?$/.exec(value);
            if (m) { const rest = (m[5] || '').split('；').filter(x => x !== '皇冠奖励 5'); Object.assign(cur.patch, { warned: false, warningNote: m[4] || '', note: rest.join('；'), extra: { warn: +m[2], notebook: !!m[3], crown: (m[5] || '').includes('皇冠奖励 5') } }); }
            else Object.assign(cur.patch, { warned: false, note: value });
          }
        }
      } else if (sheet === U) {
        const r = rowNum(cell), col = colNum(cell);
        if (r === 3) { const u = (col - 3) / 3; Q.add('PUT', `/api/ketang/classes/${c.id}/assessments/${encodeURIComponent(aid(c, 'unit', u))}`, { title: value }, '单元主题'); const a = c.d.assessments.find(x => x.id === aid(c, 'unit', u)); if (a) a.title = value; continue; }
        const s = byRow.get(r); if (!s) continue;
        const u = Math.floor((col - 3) / 3), item = ['ls', 'read', 'write'][(col - 3) % 3], a = unitAid(c, u);
        if (item === 'ls') { // 直接改合计：清掉听、说分项
          for (const it of ['listen', 'speak']) if (scoreVal(c, a, s.id, it) != null) setScore(c, a, s.id, it, null);
        }
        setScore(c, a, s.id, item, value === '' ? null : value);
      } else if (sheet === P) {
        const r = rowNum(cell), col = colNum(cell);
        if (r === 2) { const k = (col - 3) / 2; Q.add('PUT', `/api/ketang/classes/${c.id}/assessments/${encodeURIComponent(aid(c, 'pbl', k))}`, { title: value }, 'PBL 任务名'); const a = c.d.assessments.find(x => x.id === aid(c, 'pbl', k)); if (a) a.title = value; continue; }
        const s = byRow.get(r + 1); if (!s) continue;
        const k = Math.floor((col - 3) / 2), item = (col - 3) % 2 ? 'outcome' : 'process';
        setScore(c, aid(c, 'pbl', k), s.id, item, value === '' ? null : value);
      } else if (sheet === REP) settings.reportStudent = value;
    }
    // 名单：改名、备注、转入日期、新增；学号不能直接改
    const newRows = new Map();
    for (const op of rosterOps) {
      const s = byRow.get(op.row);
      if (s) {
        if (op.col === 'B') { if (!op.value) throw Error('要移出学生，请在星星榜里用「移出」；不能直接清空姓名。'); Q.add('PUT', `/api/ketang/classes/${c.id}/students/${encodeURIComponent(s.id)}`, { name: op.value.replace(/\s*【已移出】\s*$/, '') }, '改名'); s.name = op.value.replace(/\s*【已移出】\s*$/, ''); }
        else if (op.col === 'C') { if (String(op.value) !== s.code) throw Error('第 ' + (op.row - 4) + ' 行：学号不能直接修改。请先移出该学生，再用新学号添加。'); }
        else if (op.col === 'D') { const v = op.value.replace(/^【已移出】；?/, ''); Q.add('PUT', `/api/ketang/classes/${c.id}/students/${encodeURIComponent(s.id)}`, { note: v }, '学生备注'); s.note = v; }
        else if (op.col === 'E') { Q.add('PUT', `/api/ketang/classes/${c.id}/students/${encodeURIComponent(s.id)}`, { joinDate: op.value || null }, '转入日期'); s.join_date = op.value || null; }
      } else { const x = newRows.get(op.row) || {}; x[op.col] = op.value; newRows.set(op.row, x); }
    }
    const adds = [...newRows.values()].filter(x => x.B);
    for (const x of adds) { if (!x.C) throw Error('新增学生请填写学号'); if (!x.E) throw Error('新增学生请填写转入日期；该日期之前不参加出勤率和参与分考核。'); }
    for (const [key, { L, s, patch }] of recordPatches) {
      const r = rec(c, L, s.id);
      if (patch.status !== undefined) r.status = patch.status;
      if (patch.stars !== undefined) r.stars = patch.stars;
      if (patch.level !== undefined) r.level = patch.level;
      if (patch.warned !== undefined) r.warned = patch.warned ? 1 : 0;
      if (patch.warningNote !== undefined) r.warning_note = patch.warningNote;
      if (patch.note !== undefined) r.note = patch.note;
      if (patch.extra !== undefined) r.extra = JSON.stringify(patch.extra);
      Q.add('PUT', `/api/ketang/classes/${c.id}/lessons/${L}/records/${encodeURIComponent(s.id)}`, { opId: uid(), ...patch }, `${c.name} 课堂记录`);
      void key;
    }
    if (JSON.stringify(meta) !== JSON.stringify(settings.meta || {}) || settings.reportStudent !== (c.d.class.settings || {}).reportStudent || classPatch) {
      settings.meta = meta; c.d.class.settings = settings;
      if (classPatch && classPatch.school !== undefined) c.d.class.school = classPatch.school;
      Q.add('PUT', `/api/ketang/classes/${c.id}`, { settings, ...(classPatch || {}) }, '班级信息');
      if (classPatch && classPatch.name) { c.d.class.name = classPatch.name; c.name = classPatch.name; }
    }
    if (adds.length) {
      await Q.flush();
      const r = await api('POST', `/api/ketang/classes/${c.id}/students`, { students: adds.map(x => ({ code: String(x.C), name: x.B, joinDate: x.E, note: x.D || '' })) });
      if (!r.ok) throw Error(r.data.error || '添加学生失败');
      if (r.data.skipped.length) throw Error('有学生没加上：' + r.data.skipped.map(x => x.reason).join('、'));
      await reloadClass(c);
    }
    c.rev = (c.rev || 0) + 1; saveModel();
    return { ok: true, changed, revision: revision(c) };
  }
  function setScore(c, a, sid, item, value) {
    c.d.scores = c.d.scores.filter(x => !(x.assessment === a && x.student === sid && x.item === item));
    if (value !== null) c.d.scores.push({ assessment: a, student: sid, item, value, source: 'manual' });
    Q.add('PUT', `/api/ketang/classes/${c.id}/scores`, { assessmentId: a, studentId: sid, item, value }, '测评分数');
  }
  function listenSpeak(c) {
    const out = {};
    for (let u = 0; u < 5; u++) {
      const a = unitAid(c, u), book = {};
      for (const s of c.d.students) { const l = scoreVal(c, a, s.id, 'listen'), sp = scoreVal(c, a, s.id, 'speak'); if (l != null || sp != null) book[s.code] = { listen: l, speak: sp }; }
      if (Object.keys(book).length) out[String(u)] = book;
    }
    return out;
  }
  function saveListenSpeak(p) {
    const c = byName(p.class); if (!c) throw Error('未知班级');
    for (const e of (p.entries || [])) {
      if (!Number.isInteger(e.unit) || e.unit < 0 || e.unit > 4) throw Error('听说分项格式错误');
      const code = String(e.key || '').replace(/^name:/, ''), s = c.d.students.find(x => x.code === code || ('name:' + x.name) === e.key); if (!s) continue;
      const a = unitAid(c, e.unit);
      for (const part of ['listen', 'speak']) { const v = e[part]; if (v != null && !(Number.isInteger(v) && v >= 0 && v <= 10)) throw Error('听、说需要填写 0–10 的整数，未测评请留空'); }
      setScore(c, a, s.id, 'listen', e.listen ?? null); setScore(c, a, s.id, 'speak', e.speak ?? null);
      if (e.listen != null && e.speak != null) setScore(c, a, s.id, 'ls', e.listen + e.speak);
    }
    c.rev = (c.rev || 0) + 1; saveModel();
    return listenSpeak(c);
  }


  // ─── 在线测试：测试草稿存线上（每份一个小文件），录音存在这台设备上，发布时上传到斑斓 ───
  const AUDIO_TYPES = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.webm': 'audio/webm' };
  const TEST_ID = /^t\d{8,14}-[a-z0-9]{4,12}$/;
  function idb(mode, fn) {
    return new Promise((ok, bad) => {
      const req = indexedDB.open('kt-audio', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onerror = () => bad(req.error);
      req.onsuccess = () => { const st = req.result.transaction('files', mode).objectStore('files'), r = fn(st); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); };
    });
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
  const testIndex = () => Array.isArray(M.docs.tests) ? M.docs.tests : [];
  async function loadTest(id) {
    if (!TEST_ID.test(String(id))) throw Error('测试编号无效');
    if (M.docs['test:' + id]) return M.docs['test:' + id];
    const r = await api('GET', '/api/ketang/docs?keys=' + encodeURIComponent('test:' + id));
    const v = r.ok && r.data.docs['test:' + id] && r.data.docs['test:' + id].value;
    if (!v) throw Error('找不到这份测试');
    M.docs['test:' + id] = v; return v;
  }
  function saveTest(t) {
    if (!t || !TEST_ID.test(String(t.id))) throw Error('测试编号无效');
    if (typeof t.title !== 'string' || t.title.length > 200) throw Error('测试标题无效');
    if (!Number.isInteger(t.unit) || t.unit < 0 || t.unit > 4) throw Error('请选择 Unit 1–4 或期末小测');
    for (const k of ['content', 'read', 'write', 'listen', 'speak']) if (!t[k] || typeof t[k] !== 'object') throw Error('测试内容不完整');
    t.updatedAt = new Date().toISOString().slice(0, 19);
    if (JSON.stringify(t).length > 1700000) throw Error('这份测试太大（超过 1.7MB），请减少图片后再保存');
    putDoc('test:' + t.id, t, '测试：' + t.title);
    const list = testIndex().filter(x => x.id !== t.id);
    list.push({ id: t.id, title: t.title || '', unit: t.unit || 0, updatedAt: t.updatedAt, published: t.published || {} });
    list.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    putDoc('tests', list, '测试列表');
    return { id: t.id, updatedAt: t.updatedAt };
  }
  async function deleteTest(p) {
    const id = String(p.id || ''); if (!TEST_ID.test(id)) throw Error('测试编号无效');
    delete M.docs['test:' + id]; saveModel();
    Q.add('PUT', '/api/ketang/docs/' + encodeURIComponent('test:' + id), { value: null }, '删除测试');
    putDoc('tests', testIndex().filter(x => x.id !== id), '测试列表');
    try { const keys = await idb('readonly', st => st.getAllKeys()); for (const k of keys) if (String(k).startsWith(id + '/')) await idb('readwrite', st => st.delete(k)); } catch { }
    try { await rawFetch(API + '/api/ketang/test-audio?id=' + encodeURIComponent(id), { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } }); } catch { }
    return { deleted: id };
  }
  async function saveTestAudio(q, body) {
    const id = q.get('id'), name = String(q.get('name') || '');
    if (!TEST_ID.test(String(id))) throw Error('测试编号无效');
    const ext = (name.match(/\.[^.]+$/) || [''])[0].toLowerCase();
    if (!AUDIO_TYPES[ext]) throw Error('线上版请上传录音文件（mp3、m4a、aac、wav、ogg、webm）。视频请先转成 m4a 或 mp3。');
    if (!name || name.includes('/') || name.startsWith('.') || name.length > 120) throw Error('录音文件名无效');
    const blob = body instanceof Blob ? body : new Blob([body]);
    if (!blob.size || blob.size > 15000000) throw Error('每个录音需在 15MB 以内');
    const file = new Blob([blob], { type: AUDIO_TYPES[ext] });
    await idb('readwrite', st => st.put(file, id + '/' + name));
    const up = await uploadAudio(id + '/' + name, file);  // ★ 同时存到后台：换设备也能播放、发布
    return { name, size: blob.size, uploaded: up };
  }
  // ─── 测试录音：本机一份（IndexedDB）+ 后台一份；本机没有就从后台取 ───
  const AUDIO_UP = 'kt_audio_up';
  const audioUp = () => new Set(LS.get(AUDIO_UP) || []);
  const markUp = key => { const s = audioUp(); s.add(key); LS.set(AUDIO_UP, [...s].slice(-2000)); };
  const audioURL = key => { const i = key.indexOf('/'); return API + '/api/ketang/test-audio?id=' + encodeURIComponent(key.slice(0, i)) + '&name=' + encodeURIComponent(key.slice(i + 1)); };
  async function uploadAudio(key, blob) {
    try {
      const r = await rawFetch(audioURL(key), { method: 'PUT', headers: { 'Content-Type': blob.type || 'audio/mpeg', Authorization: 'Bearer ' + token }, body: blob });
      if (r.ok) { markUp(key); return true; }
    } catch { }
    return false;  // 没传上去：留在本机，下次打开页面再补传
  }
  async function fetchAudio(key) {
    try {
      const r = await rawFetch(audioURL(key), { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) return null;
      const blob = await r.blob();
      try { await idb('readwrite', st => st.put(blob, key)); markUp(key); } catch { }
      return blob;
    } catch { return null; }
  }
  // 打开页面时：把只在本机的录音补传到后台；把登录口令交给 sw.js，让 <audio> 播放时也能从后台取
  async function syncAudio() {
    if (!token) return;
    try { await idb('readwrite', st => st.put(token, '__token')); } catch { }
    let keys = []; try { keys = (await idb('readonly', st => st.getAllKeys())).map(String).filter(k => TEST_ID.test(k.split('/')[0]) && k.includes('/')); } catch { return; }
    const done = audioUp(), todo = keys.filter(k => !done.has(k)); if (!todo.length) return;
    const onServer = new Map();
    for (const key of todo) {
      const id = key.split('/')[0];
      if (!onServer.has(id)) { try { const r = await rawFetch(API + '/api/ketang/test-audio?id=' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + token } }); onServer.set(id, new Set(r.ok ? (await r.json()).names : [])); } catch { return; } }
      if (onServer.get(id).has(key.slice(id.length + 1))) { markUp(key); continue; }
      const blob = await idb('readonly', st => st.get(key)).catch(() => null);
      if (blob) await uploadAudio(key, blob);
    }
  }
  setTimeout(() => { ready().then(syncAudio).catch(() => { }); }, 4000);
  // 没有 sw.js 接管时（Mac App 里、第一次打开）：<audio src="/test-audio?..."> 由页面自己取来再播放
  window.ktSay = text => {  // 设备自带中文语音
    if (!window.speechSynthesis) { popup('不能朗读', '这个浏览器不支持朗读。'); return; }
    const voices = speechSynthesis.getVoices(), zh = voices.find(v => /^zh[-_]CN/i.test(v.lang)) || voices.find(v => /^zh/i.test(v.lang));
    if (voices.length && !zh) { popup('没有中文语音', '这台设备没有中文语音，读不出来。学生答题时，没有中文语音的设备也会读不出来。'); return; }
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = 0.85; if (zh) u.voice = zh; speechSynthesis.speak(u);
  };
  const fixAudio = el => {
    const src = el.getAttribute('src'); if (!src || !src.startsWith('/test-audio')) return;
    const nm = new URL(src, location.origin).searchParams.get('name') || '';
    if (/\.tts$/.test(nm)) {  // 朗读项：换成「🔊 朗读」按钮
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '🔊 朗读'; b.title = '设备自带语音朗读：' + nm.slice(0, -4);
      b.style.cssText = 'padding:4px 12px;border-radius:8px;border:1px solid #9ab8a2;background:#fff;color:#28643d;cursor:pointer';
      b.onclick = () => window.ktSay(nm.slice(0, -4)); el.replaceWith(b); return;
    }
    if (navigator.serviceWorker && navigator.serviceWorker.controller) return;
    el.removeAttribute('src');
    testAudio(new URL(src, location.origin)).then(r => r.ok ? r.blob() : null).then(b => { if (b) el.src = URL.createObjectURL(b); }).catch(() => { });
  };
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'attributes') { if (m.target.tagName === 'AUDIO') fixAudio(m.target); continue; } for (const n of m.addedNodes) if (n.nodeType === 1) (n.tagName === 'AUDIO' ? [n] : n.querySelectorAll('audio')).forEach(fixAudio); } })
    .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  async function testAudio(loc) {
    const key = loc.searchParams.get('id') + '/' + loc.searchParams.get('name');
    const blob = await idb('readonly', st => st.get(key)).catch(() => null) || await fetchAudio(key);
    return blob ? new Response(blob, { headers: { 'Content-Type': blob.type || 'audio/mpeg' } }) : new Response(JSON.stringify({ error: '找不到该录音，请在听力部分重新上传。' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  }
  // 在线测试成绩写进单元测评（规则和 Mac 版一样：每项保留最高；老师改过的分不被覆盖）
  function examScores(p) {
    const c = byName(p.class); if (!c) throw Error('未知班级');
    const unit = p.unit; if (!Number.isInteger(unit) || unit < 0 || unit > 4) throw Error('单元无效');
    const rows = Array.isArray(p.rows) ? p.rows : []; if (rows.length > 60) throw Error('成绩格式错误');
    const force = new Set(p.overwrite || []), a = unitAid(c, unit), maxima = { listen: 10, speak: 10, read: 15, write: 15 };
    const autoAll = { ...(M.docs['auto:' + c.id] || {}) }, au = autoAll[unit] = { ...(autoAll[unit] || {}) };
    let written = 0; const skipped = [];
    const people = new Map(c.d.students.filter(s => !s.removed).map(s => [s.code, s]));
    if (p.clear === true) {
      for (const r of rows) {
        const s = people.get(String(r.id)); if (!s) continue;
        for (const it of ['ls', 'read', 'write', 'listen', 'speak']) if (scoreVal(c, a, s.id, it) != null) { setScore(c, a, s.id, it, null); if (['ls', 'read', 'write'].includes(it)) written++; }
        delete au[s.code];
      }
    } else for (const r of rows) {
      const s = people.get(String(r.id)); if (!s) continue;
      let touched = false;
      for (const f of ['listen', 'speak', 'read', 'write']) {
        const v = r[f]; if (typeof v !== 'number' || !isFinite(v)) continue;
        const nv = Math.max(0, Math.min(maxima[f], Math.ceil(Math.round(v * 10) / 10)));
        let old = scoreVal(c, a, s.id, f);
        if (old == null && (f === 'listen' || f === 'speak') && scoreVal(c, a, s.id, 'listen') == null && scoreVal(c, a, s.id, 'speak') == null && scoreVal(c, a, s.id, 'ls') != null) old = '听说合计 ' + scoreVal(c, a, s.id, 'ls');
        if (!force.has(s.code + '|' + f)) {
          const last = (au[s.code] || {})[f];
          if (old != null && last === nv) continue;
          au[s.code] = { ...(au[s.code] || {}), [f]: nv };
          if (old != null) {
            if (typeof old === 'string') { skipped.push({ id: s.code, name: s.name, field: f, old, new: nv }); continue; }
            if (last == null && (f === 'write' || f === 'speak') && old !== nv) continue;
            if (nv <= old) continue;
          }
        }
        if (old === nv) continue;
        written++; setScore(c, a, s.id, f, nv); if (f === 'listen' || f === 'speak') touched = true;
      }
      if (touched) { const l = scoreVal(c, a, s.id, 'listen'), sp = scoreVal(c, a, s.id, 'speak'); setScore(c, a, s.id, 'ls', l != null && sp != null ? l + sp : null); }
    }
    const topic = String(p.topic || '').trim().slice(0, 80);
    if (topic && unit < 4) {
      const x = c.d.assessments.find(v => v.id === aid(c, 'unit', unit)), tv = String((x && x.title) || '').replace(/\s/g, '');
      if (['', '(Topic主题)', '（Topic主题）', 'Topic主题', 'Topic', '主题'].includes(tv) && x && x.title !== topic) { x.title = topic; Q.add('PUT', `/api/ketang/classes/${c.id}/assessments/${encodeURIComponent(x.id)}`, { title: topic }, '单元主题'); }
    }
    putDoc('auto:' + c.id, autoAll, '在线成绩来源');
    c.rev = (c.rev || 0) + 1; saveModel();
    return { ok: true, written, skipped };
  }


  // ─── 评分方案（只在线上版）：各班用哪个方案（换之前先预览）、复制成测试班、编辑 / 复制方案 ───
  const esc = t => String(t ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const schemeList = () => (M.boot && M.boot.schemes) || [];
  const schemeById = id => schemeList().find(x => x.id === id);
  const canEdit = sc => sc && (sc.mine || (sc.owner_id == null && M.boot.teacher && M.boot.teacher.owner));
  const schemeLabel = sc => sc ? (sc.owner_id == null ? '【标准】' : '') + (sc.config.name || sc.name) : '（未知方案）';
  async function refreshBoot() { const b = await api('GET', '/api/ketang/bootstrap'); if (b.ok) { M.boot = b.data; saveModel(); } }
  function changesFor(c, config) {
    const before = new Map(scored(c).results.map(r => [r.id, r])), after = scored(c, config).results, out = [];
    for (const a of after) {
      const b = before.get(a.id) || {}, st = c.d.students.find(x => x.id === a.id); if (!st || st.removed) continue;
      if (a.total !== b.total || a.grade !== b.grade) out.push({ name: a.name, from: b.total == null ? '—' : `${b.total}（${b.grade}）`, to: a.total == null ? '—' : `${a.total}（${a.grade}）` });
    }
    return out;
  }
  const changeText = list => list.length ? `${list.length} 个学生的总分或等级会变：\n` + list.slice(0, 40).map(x => `· ${x.name}：${x.from} → ${x.to}`).join('\n') + (list.length > 40 ? `\n……还有 ${list.length - 40} 个` : '') : '所有学生的总分和等级都不变。';
  function schemeDialog() {
    document.getElementById('kt-schemes')?.remove();
    const shell = document.createElement('div'); shell.id = 'kt-schemes';
    shell.style.cssText = 'position:fixed;inset:0;z-index:3000;background:#0005;display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto';
    const box = document.createElement('div');
    box.style.cssText = 'width:min(980px,100%);background:#fff;border-radius:16px;border:2px solid #80a58a;padding:22px 26px;color:#244d32;font-size:15px;line-height:1.6;position:relative';
    shell.append(box); shell.onclick = e => { if (e.target === shell) shell.remove(); };
    const draw = () => {
      const classes = M.classes, list = schemeList();
      const used = id => classes.filter(c => c.d.class.schemeId === id).map(c => c.name);
      const opts = sel => list.map(sc => `<option value="${esc(sc.id)}"${sc.id === sel ? ' selected' : ''}>${esc(schemeLabel(sc))}</option>`).join('');
      box.innerHTML = `<button data-act="close" style="position:absolute;right:14px;top:12px;width:34px;height:34px;border-radius:50%;border:1px solid #ccc;background:#fff;font-size:18px;cursor:pointer">×</button>
        <h2 style="margin:0 0 4px;font-size:22px">评分方案</h2>
        <p style="margin:0 0 14px;color:#567">每个班按自己选的方案算出勤、参与、单元测试、PBL、总分和等级。换方案或改方案前会先列出哪些学生的分数会变。</p>
        <h3 style="margin:14px 0 6px;font-size:17px">各班用的方案</h3>
        <table style="width:100%;border-collapse:collapse">${classes.map(c => `<tr style="border-top:1px solid #e3ebe4">
          <td style="padding:7px 6px;font-weight:700;white-space:nowrap">${esc(c.name)}</td>
          <td style="padding:7px 6px;width:100%"><select data-class="${esc(c.id)}" style="width:100%;max-width:360px;height:34px">${opts(c.d.class.schemeId)}</select></td>
          <td style="padding:7px 4px;white-space:nowrap"><button data-act="switch" data-id="${esc(c.id)}">预览并更换</button>
            <button data-act="copy" data-id="${esc(c.id)}">复制成测试班…</button>
            <button data-act="delete" data-id="${esc(c.id)}" style="color:#a52b20">删除</button></td></tr>
          <tr><td></td><td colspan="2" data-slot="${esc(c.id)}"></td></tr>`).join('')}</table>
        <h3 style="margin:18px 0 6px;font-size:17px">方案</h3>
        <table style="width:100%;border-collapse:collapse">${list.map(sc => `<tr style="border-top:1px solid #e3ebe4">
          <td style="padding:7px 6px;width:100%"><b>${esc(schemeLabel(sc))}</b><br><small style="color:#678">${sc.owner_id == null ? '项目组标准版（所有老师都能用' + (canEdit(sc) ? '，只有你能改' : '，只能复制') + '）' : '我的方案'} · ${used(sc.id).length ? '正在用：' + esc(used(sc.id).join('、')) : '没有班在用'}</small></td>
          <td style="padding:7px 4px;white-space:nowrap">${canEdit(sc) ? `<button data-act="edit" data-id="${esc(sc.id)}">编辑</button> ` : ''}<button data-act="dup" data-id="${esc(sc.id)}">复制成新方案</button></td></tr>`).join('')}</table>
        <div data-slot="editor"></div>
        <p data-slot="msg" style="min-height:22px;margin:12px 0 0;color:#a52b20;white-space:pre-wrap"></p>`;
      box.querySelectorAll('button').forEach(b => { b.style.cssText += ';padding:5px 12px;border-radius:8px;border:1px solid #9ab;background:#fff;cursor:pointer;font-size:14px;margin:2px 0'; });
    };
    const msg = t => { const m = box.querySelector('[data-slot="msg"]'); if (m) m.textContent = t || ''; };
    const busy = async (fn) => { box.style.opacity = .6; box.style.pointerEvents = 'none'; try { await fn(); } catch (e) { msg(e.message || String(e)); } finally { box.style.opacity = 1; box.style.pointerEvents = ''; } };
    const offline = () => { if (Q.list.length) throw Error(`还有 ${Q.list.length} 条记录没上传，请等上传完成再操作。`); };
    box.onclick = e => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const act = b.dataset.act, c = M.classes.find(x => x.id === b.dataset.id), slot = c && box.querySelector(`[data-slot="${CSS.escape(c.id)}"]`);
      msg('');
      if (act === 'close') return shell.remove();
      if (act === 'switch') {
        const to = box.querySelector(`select[data-class="${CSS.escape(c.id)}"]`).value, sc = schemeById(to);
        if (to === c.d.class.schemeId) { slot.innerHTML = '<small style="color:#678">这个班已经在用这个方案。</small>'; return; }
        const list = changesFor(c, sc.config);
        slot.innerHTML = `<div style="background:#f3f7f2;border:1px solid #d5e2d5;border-radius:10px;padding:10px 12px;margin:4px 0 8px"><div style="white-space:pre-wrap;font-size:14px">${esc(c.name)} 改用「${esc(schemeLabel(sc))}」后，${esc(changeText(list))}</div>
          <button data-act="switch-go" data-id="${esc(c.id)}" data-to="${esc(to)}" style="margin-top:8px;padding:6px 16px;border-radius:8px;border:0;background:#28643d;color:#fff;cursor:pointer">确认更换</button>
          <button data-act="clear" data-id="${esc(c.id)}" style="margin-top:8px;padding:6px 12px;border-radius:8px;border:1px solid #9ab;background:#fff;cursor:pointer">取消</button></div>`;
        return;
      }
      if (act === 'clear') { slot.innerHTML = ''; return; }
      if (act === 'switch-go') return busy(async () => {
        offline(); await Q.flush();
        const r = await api('PUT', '/api/ketang/classes/' + c.id, { schemeId: b.dataset.to }); if (!r.ok) throw Error(r.data.error || '没有更换成');
        await reloadClass(c); draw(); msg('已更换。页面会重新载入，卡片和总表按新方案显示。'); setTimeout(() => location.reload(), 1200);
      });
      if (act === 'copy') {
        slot.innerHTML = `<div style="background:#f3f7f2;border:1px solid #d5e2d5;border-radius:10px;padding:10px 12px;margin:4px 0 8px;font-size:14px">
          把 ${esc(c.name)} 连同名单、全部课堂记录和分数复制成一个新班，改它不影响原班。用完点「删除」，会进回收站。<br>
          新班名 <input data-f="name" value="${esc(c.name + '·测试')}" style="height:32px;width:160px"> 用方案 <select data-f="scheme" style="height:32px">${schemeList().map(sc => `<option value="${esc(sc.id)}"${sc.id === c.d.class.schemeId ? ' selected' : ''}>${esc(schemeLabel(sc))}</option>`).join('')}</select>
          <button data-act="copy-go" data-id="${esc(c.id)}" style="padding:6px 16px;border-radius:8px;border:0;background:#28643d;color:#fff;cursor:pointer">复制</button></div>`;
        return;
      }
      if (act === 'copy-go') return busy(async () => {
        offline(); await Q.flush();
        const name = slot.querySelector('[data-f="name"]').value.trim(), schemeId = slot.querySelector('[data-f="scheme"]').value;
        if (!name) throw Error('请填写新班名'); if (byName(name)) throw Error('已经有同名的班');
        const r = await api('POST', `/api/ketang/classes/${c.id}/copy`, { name, schemeId }); if (!r.ok) throw Error(r.data.error || '没有复制成');
        await refreshBoot(); LS.del('kt_model'); msg(`已复制成「${name}」。页面会重新载入，在班级里选它就能测试。`); setTimeout(() => location.reload(), 1200);
      });
      if (act === 'delete') return busy(async () => {
        if (!confirm(`删除「${c.name}」？会进回收站，30 天内可以找回。`)) return;
        offline(); await Q.flush();
        const r = await api('DELETE', '/api/ketang/classes/' + c.id); if (!r.ok) throw Error(r.data.error || '没有删除');
        LS.del('kt_model'); msg('已删除，页面会重新载入。'); setTimeout(() => location.reload(), 1000);
      });
      if (act === 'edit' || act === 'dup') return editor(schemeById(b.dataset.id), act === 'dup');
      if (act === 'save') return saveScheme(b);
    };
    function editor(sc, asNew) {
      const cfg = JSON.parse(JSON.stringify(sc.config)), pl = cfg.participation.perLesson, slot = box.querySelector('[data-slot="editor"]');
      if (asNew) cfg.name = (cfg.name || sc.name) + '（我的）';
      const lv = pl.levels || { excellent: 10, normal: 7, poor: 3, '': 7 };
      const N = (f, v, w = 64) => `<input data-f="${f}" type="number" step="0.5" value="${esc(v ?? '')}" style="width:${w}px;height:30px">`;
      const S = (f, v, o) => `<select data-f="${f}" style="height:30px">${o.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
      const row = (t, h) => `<tr><td style="padding:6px 10px 6px 0;white-space:nowrap;color:#456;vertical-align:top">${t}</td><td style="padding:6px 0">${h}</td></tr>`;
      slot.innerHTML = `<div style="margin-top:16px;border:2px solid #80a58a;border-radius:12px;padding:14px 16px;background:#fbfdfb">
        <h3 style="margin:0 0 8px;font-size:17px">${asNew ? '新方案（从「' + esc(schemeLabel(sc)) + '」复制）' : '编辑「' + esc(schemeLabel(sc)) + '」'}</h3>
        <table style="border-collapse:collapse;font-size:14px">
        ${row('名称', `<input data-f="name" value="${esc(cfg.name || '')}" style="width:340px;height:30px">`)}
        ${row('出勤', `满分 ${N('att.points', cfg.attendance.points)}；这节课算不算：${S('att.when', cfg.attendance.lessonCountsWhen, [['this_lesson_has_records', '这节有出勤记录才算'], ['this_or_later_lesson_has_records', '这节或以后有任何记录就算（项目组模板）']])}；没点名的学生：${S('att.blank', cfg.attendance.statuses[''].attended ? '1' : '0', [['0', '算缺勤'], ['1', '算出勤']])}`)}
        ${row('参与分', `满分 ${N('part.points', cfg.participation.points)}；封顶 ${N('part.cap', cfg.participation.cap)}（空着 = 不封顶）；每节怎么算：${S('part.type', pl.type, [['stars', '星星'], ['levels', 'Excellent / Normal / Poor']])}`)}
        ${row('　星星方式', `基础分 ${N('st.base', pl.base ?? 5)} + 星星数；Excellent 算 ${N('st.ex', pl.excellentStars ?? 5)} 颗；警告且没星 ${N('st.w0', pl.warnedNoStars ?? 3)} 分，警告有星 ${N('st.w1', pl.warnedWithStars ?? 4)} 分`)}
        ${row('　等级方式', `Excellent ${N('lv.excellent', lv.excellent)}　Normal ${N('lv.normal', lv.normal)}　Poor ${N('lv.poor', lv.poor)}　没选 ${N('lv.blank', lv[''])} 分`)}
        ${row('单元测试', `听说满分 ${N('u.ls', cfg.units.items.ls)} 认读 ${N('u.read', cfg.units.items.read)} 书写 ${N('u.write', cfg.units.items.write)}；几次单元怎么合：${S('u.combine', cfg.units.combine, [['max', '各项取最高'], ['mean', '取平均']])}；期末小测：${S('u.fq', cfg.units.finalQuiz, [['always', '一律算进去'], ['switch', '按班级里的开关']])}`)}
        ${row('PBL', `过程满分 ${N('p.process', cfg.pbl.items.process)} 成果 ${N('p.outcome', cfg.pbl.items.outcome)}；几个项目怎么合：${S('p.combine', cfg.pbl.combine || 'mean', [['mean', '取平均'], ['max', '取最高']])}`)}
        ${row('取整', S('round', cfg.rounding, [['round1', '保留一位小数'], ['ceil_after_round1', '每项进一到整数（进一法）'], ['round0', '每项四舍五入到整数']]))}
        ${row('计分课次', `前 ${N('lessons', cfg.excelLessons)} 节算进出勤和参与分（第 12 周的课一般不算）`)}
        ${row('等级线', `<textarea data-f="grades" style="width:340px;height:120px;font-size:13px">${esc(cfg.grades.map(([l, g]) => (l === null ? '以上' : l) + ' ' + g).join('\n'))}</textarea><br><small style="color:#678">一行一档：「分数线 等级」，低于这个分数就是这个等级；从小到大写，最后一行写「以上 A+」</small>`)}
        </table>
        <p style="font-size:13px;color:#678;margin:8px 0 0">满分只用来显示和算卡片上的百分比，总分 = 七项相加；改了满分，录分时请按新满分录。</p>
        <button data-act="save" data-id="${esc(sc.id)}" data-new="${asNew ? 1 : 0}" style="margin-top:10px;padding:7px 18px;border-radius:8px;border:0;background:#28643d;color:#fff;cursor:pointer;font-size:15px">${asNew ? '预览并保存新方案' : '预览并保存'}</button>
        <div data-slot="save-msg" style="white-space:pre-wrap;font-size:14px;margin-top:8px"></div></div>`;
      slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
      slot._cfg = cfg;
    }
    function readEditor(slot) {
      const cfg = JSON.parse(JSON.stringify(slot._cfg)), v = f => slot.querySelector(`[data-f="${f}"]`).value, n = f => { const x = v(f).trim(); return x === '' ? null : Number(x); };
      cfg.name = v('name').trim(); if (!cfg.name) throw Error('请填写方案名称');
      cfg.attendance.points = n('att.points'); cfg.attendance.lessonCountsWhen = v('att.when'); cfg.attendance.statuses[''] = { counted: true, attended: v('att.blank') === '1' };
      cfg.participation.points = n('part.points'); cfg.participation.cap = n('part.cap');
      cfg.participation.perLesson = v('part.type') === 'levels' ? { type: 'levels', levels: { excellent: n('lv.excellent'), normal: n('lv.normal'), poor: n('lv.poor'), '': n('lv.blank') } }
        : { type: 'stars', base: n('st.base'), excellentStars: n('st.ex'), warnedNoStars: n('st.w0'), warnedWithStars: n('st.w1') };
      if (v('part.type') === 'levels' && !cfg.participation.eligible.includes('')) cfg.participation.eligible = [...new Set([...cfg.participation.eligible, 'makeup', 'outside', ''])];
      cfg.units.items = { ls: n('u.ls'), read: n('u.read'), write: n('u.write') }; cfg.units.combine = v('u.combine'); cfg.units.finalQuiz = v('u.fq');
      cfg.pbl.items = { process: n('p.process'), outcome: n('p.outcome') }; cfg.pbl.combine = v('p.combine');
      cfg.rounding = v('round'); cfg.excelLessons = n('lessons');
      cfg.grades = v('grades').split('\n').map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(\S+)\s+(.+)$/); if (!m) throw Error('等级线这一行看不懂：' + x); return [/^(以上|above|-)$/i.test(m[1]) ? null : Number(m[1]), m[2].trim()]; });
      const total = cfg.attendance.points + cfg.participation.points + cfg.units.items.ls + cfg.units.items.read + cfg.units.items.write + cfg.pbl.items.process + cfg.pbl.items.outcome;
      return { cfg, total };
    }
    async function saveScheme(b) {
      const slot = box.querySelector('[data-slot="editor"]'), out = slot.querySelector('[data-slot="save-msg"]'), asNew = b.dataset.new === '1';
      let cfg, total; try { ({ cfg, total } = readEditor(slot)); } catch (e) { out.style.color = '#a52b20'; out.textContent = e.message; return; }
      const affected = asNew ? [] : M.classes.filter(c => c.d.class.schemeId === b.dataset.id);
      const lines = affected.map(c => `【${c.name}】${changeText(changesFor(c, cfg))}`);
      const head = (total !== 100 ? `⚠️ 七项满分加起来是 ${total}，不是 100。\n` : '') + (asNew ? '保存成新方案，现在没有班在用；保存后在上面给班级选它。' : affected.length ? '用这个方案的班会按新规则重算：\n' + lines.join('\n\n') : '现在没有班在用这个方案。');
      if (!b.dataset.confirmed) { out.style.color = '#244d32'; out.textContent = head; b.dataset.confirmed = '1'; b.textContent = '确认保存'; return; }
      await busy(async () => {
        offline();
        const r = await api('POST', '/api/ketang/schemes', asNew ? { config: cfg } : { id: b.dataset.id, config: cfg });
        if (!r.ok) { delete b.dataset.confirmed; b.textContent = '预览并保存'; throw Error(r.data.error || '没有保存成'); }
        await refreshBoot(); for (const c of affected) await reloadClass(c);
        msg('已保存。' + (affected.length ? '页面会重新载入，用这个方案的班按新规则显示。' : '')); if (affected.length) setTimeout(() => location.reload(), 1200); else draw();
      });
    }
    draw(); document.body.append(shell);
  }


  // ─── 账号菜单：使用说明、反馈、（管理员）查看反馈、退出登录 ───
  function ktModal(title, build) {
    document.getElementById('kt-modal')?.remove();
    const shell = document.createElement('div'); shell.id = 'kt-modal';
    shell.style.cssText = 'position:fixed;inset:0;z-index:3000;background:#0005;display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px;overflow:auto';
    const box = document.createElement('div');
    box.style.cssText = 'width:min(720px,100%);background:#fff;border-radius:16px;border:2px solid #80a58a;padding:20px 24px;color:#244d32;font-size:15px;line-height:1.6;position:relative';
    box.innerHTML = `<button data-x style="position:absolute;right:14px;top:12px;width:34px;height:34px;border-radius:50%;border:1px solid #ccc;background:#fff;font-size:18px;cursor:pointer">×</button><h2 style="margin:0 0 10px;font-size:21px"></h2><div data-body></div>`;
    box.querySelector('h2').textContent = title;
    box.querySelector('[data-x]').onclick = () => shell.remove(); shell.onclick = e => { if (e.target === shell) shell.remove(); };
    shell.append(box); document.body.append(shell); build(box.querySelector('[data-body]'), () => shell.remove());
  }
  const btnCss = 'padding:8px 16px;border-radius:9px;border:1px solid #9ab;background:#fff;cursor:pointer;font-size:15px;margin:4px 6px 4px 0';
  const goCss = 'padding:8px 18px;border-radius:9px;border:0;background:#28643d;color:#fff;cursor:pointer;font-size:15px;margin:4px 6px 4px 0';
  // ─── ★ 免费用量（只给管理员）：Cloudflare 免费版 KV 每天 1000 次写、10 万次读，UTC 0 点（迪拜 4 点）清零 ───
  async function usagePanel() {
    const r = await api('GET', '/api/ketang/usage');
    if (!r.ok) return popup('免费用量', r.offline ? '需要联网。' : (r.data.error || '没有读到'));
    const { days, limits, today, teachers } = r.data;
    const bk = backupState(r.data.lastBackup);
    const bar = (n, max) => { const p = Math.min(100, Math.round(n / max * 100)); const col = p >= 80 ? '#a52b20' : p >= 50 ? '#c27b12' : '#28643d';
      return `<div style="display:flex;align-items:center;gap:8px"><div style="flex:1;height:10px;background:#eef2ee;border-radius:5px;overflow:hidden"><div style="width:${p}%;height:100%;background:${col}"></div></div><span style="min-width:110px;font-size:13px">${n} / ${max}（${p}%）</span></div>`; };
    const t = days.find(d => d.day === today) || { kv: 0, kvr: 0 };
    ktModal('📈 免费用量（只有你能看）', body => {
      body.innerHTML = `<p style="margin:0 0 10px;color:#567;font-size:14px">斑斓（练字、测评、斑斓课堂）共用一个 Cloudflare 免费账号。最紧的是 <b>KV 每天 1000 次写入</b>（学生进班、设密码、在线测试交卷、测试录音、换班都会用）。每天迪拜时间早上 4 点清零。用完以后当天斑斓的写入会失败，第二天恢复。${teachers ? `现在有 ${teachers} 位老师建了班。` : ''}</p>
        <div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;font-size:14px;background:${bk.late ? '#fbe9e7' : '#eef6ef'};color:${bk.late ? '#8a2318' : '#28643d'}">💾 ${esc(bk.text)}</div>
        <h3 style="margin:8px 0 4px;font-size:16px">今天（UTC ${today}）</h3>
        <div style="margin:4px 0">KV 写入 ${bar(t.kv, limits.kv)}</div>
        <div style="margin:4px 0">KV 读取 ${bar(t.kvr, limits.kvr)}</div>
        <h3 style="margin:14px 0 4px;font-size:16px">最近 30 天</h3>
        <table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="text-align:left;border-bottom:1px solid #cdd"><th style="padding:3px">日期</th><th>KV 写入</th><th>KV 读取</th></tr>
        ${days.map(d => `<tr style="border-bottom:1px solid #eef"><td style="padding:3px">${esc(d.day)}</td><td style="color:${d.kv >= limits.kv * .8 ? '#a52b20' : 'inherit'}">${d.kv}</td><td>${d.kvr}</td></tr>`).join('') || '<tr><td colspan="3" style="padding:6px;color:#789">从今天起开始统计。</td></tr>'}</table>
        <p style="color:#789;font-size:12px;margin-top:8px">从 2026-12-13 开始统计，只数斑斓后台自己的读写。D1（斑斓课堂的数据库）免费额度大得多（每天 10 万行写入），这里不列。</p>`;
    });
  }
  async function usageReminder() {  // 管理员登录后：今天 KV 写入超过 70% 时提醒一次
    if (!(M.boot && M.boot.teacher && M.boot.teacher.owner)) return;
    const r = await api('GET', '/api/ketang/usage'); if (!r.ok) return;
    const t = r.data.days.find(d => d.day === r.data.today); if (!t || t.kv < r.data.limits.kv * 0.7) return;
    if (LS.get('kt_usage_warned') === r.data.today) return; LS.set('kt_usage_warned', r.data.today);
    const v = await popup('免费用量快用完了', `今天 KV 已经写了 ${t.kv} 次（免费上限 ${r.data.limits.kv} 次）。\n用完以后当天学生进班、交卷、设密码会失败，迪拜时间明早 4 点恢复。`, [['知道了', null], ['查看', 'go']]);
    if (v === 'go') usagePanel();
  }
  // ─── ★ 自动备份提醒（只给管理员）：每周日迪拜 2:17 GitHub 自动备份，成功后后台记一笔；超过 8 天没成功就提醒 ───
  function backupState(last) {
    if (!last || !last.at) return { late: true, days: null, text: '还没有收到过自动备份成功的记录' };
    const days = Math.floor((Date.now() - Date.parse(last.at)) / 86400000);
    return { late: days >= 8, days, text: `上次自动备份成功：${new Date(last.at).toLocaleString()}（${days} 天前）` };
  }
  async function backupReminder() {
    if (!(M.boot && M.boot.teacher && M.boot.teacher.owner)) return;
    const r = await api('GET', '/api/ketang/usage'); if (!r.ok || !('lastBackup' in r.data)) return;
    const b = backupState(r.data.lastBackup); if (!b.late) return;
    const day = new Date().toISOString().slice(0, 10); if (LS.get('kt_backup_warned') === day) return; LS.set('kt_backup_warned', day);
    await popup('⚠️ 自动备份可能停了', `${b.text}。\n正常是每周日凌晨自动备份一次。请打开 GitHub 的 Banlan-Backup 仓库 → Actions，看最近一次是不是红叉；或者点 Run workflow 手动备份一次。`);
  }
  setTimeout(() => backupReminder().catch(() => { }), 12000);
  setTimeout(() => usageReminder().catch(() => { }), 8000);
  setInterval(() => usageReminder().catch(() => { }), 30 * 60000);
  // ─── ★ 新老师第一次用：还没有班时，「添加班级」页上方显示欢迎和三步；建好第一个班后自动弹一次「怎么用」 ───
  let ktHadClassesAtStart = null;
  setInterval(() => {
    if (!M.boot) return;
    if (ktHadClassesAtStart === null) { ktHadClassesAtStart = M.classes.length > 0; if (ktHadClassesAtStart) LS.set('kt_guide_seen', 1); }
    const setup = document.getElementById('setup'), panel = setup && setup.querySelector('.panel');
    const showing = setup && getComputedStyle(setup).display !== 'none';
    const w = document.getElementById('kt-welcome');
    if (!M.classes.length && showing && panel && !w) {
      const d = document.createElement('div'); d.id = 'kt-welcome';
      d.style.cssText = 'background:#f3f7f2;border:1px solid #cfe0d2;border-radius:14px;padding:14px 18px;margin:0 0 16px;color:#244d32;line-height:1.65;font-size:15px';
      d.innerHTML = `<div style="font-size:19px;font-weight:700;margin-bottom:6px">👋 欢迎使用斑斓课堂·星星榜</div>
        <div>三步就能开始上课：</div>
        <ol style="margin:6px 0 8px;padding-left:22px">
          <li><b>填班级名称</b>（比如 9A），选<b>评分方案</b>（一般选「项目组标准版」）</li>
          <li><b>放名单</b>：点「导入名单」选学校导出的 Excel、Word、PDF 或名单照片；也可以直接粘贴，一行一个名字。有学号的话会自动配上，<b>学号请和斑斓里的一致</b></li>
          <li>点<b>「保存，开始上课」</b>，就能点名、加星了</li>
        </ol>
        <div style="font-size:14px;color:#567">之后可以在顶部的班级菜单里再建别的班。详细用法看 <a href="/guide.html" target="_blank" style="color:#28643d">📖 使用说明</a>；有问题点左上角 👤 →「反馈问题 / 建议」。</div>`;
      panel.prepend(d);
    }
    if (w && M.classes.length) w.remove();
    // 第一个班建好、回到点名页：弹一次「怎么用」
    const board = document.getElementById('board'), guide = document.getElementById('guide');
    if (M.classes.length && !ktHadClassesAtStart && !LS.get('kt_guide_seen') && board && getComputedStyle(board).display !== 'none' && guide) {
      LS.set('kt_guide_seen', 1); guide.style.display = 'flex';
    }
  }, 1000);
  function accountMenu() {
    const owner = !!(M.boot && M.boot.teacher && M.boot.teacher.owner);
    ktModal('斑斓账号：' + (me && me.name || ''), (body, close) => {
      body.innerHTML = `<p style="margin:0 0 12px;color:#567">用户名：${esc(me && me.username)} · 线上数据：${M.classes.length} 个班${Q.list.length ? ` · <b style="color:#a52b20">还有 ${Q.list.length} 条没上传</b>` : ''}</p>
        <button data-a="guide" style="${btnCss}">📖 使用说明</button>${(NATIVE_EARLY || isStandalone()) ? '' : `<button data-a="install" style="${btnCss}">📲 装成 App</button>`}<button data-a="feedback" style="${btnCss}">💬 反馈问题 / 建议</button>${owner ? `<button data-a="list" style="${btnCss}">📋 查看老师反馈</button><button data-a="usage" style="${btnCss}">📈 免费用量</button>` : `<button data-a="mine" style="${btnCss}">📋 我提过的反馈</button>`}
        <div style="border-top:1px solid #e3ebe4;margin-top:14px;padding-top:12px"><button data-a="out" style="${btnCss};color:#a52b20">退出登录</button>
        <small style="color:#789">退出后，这台设备上的页面数据会清除；已经上传的记录不受影响。</small></div>`;
      body.onclick = async e => {
        const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
        if (a === 'guide') { window.open('/guide.html', '_blank'); return; }
        if (a === 'install') { close(); installApp(true); return; }
        if (a === 'feedback') return feedbackForm();
        if (a === 'list' || a === 'mine') return feedbackList();
        if (a === 'usage') return usagePanel();
        if (a === 'out') {
          close();
          if (Q.list.length && (await popup('还有记录没上传', `还有 ${Q.list.length} 条记录没上传，退出会丢失。确定退出吗？`, [['仍然退出', 'out'], ['取消', null]])) !== 'out') return;
          Object.keys(localStorage).filter(k => /^(starboard\.|classroom\.|records-|cls\.|kt_)/.test(k)).forEach(k => LS.del(k));
          try { await idb('readwrite', st => st.delete('__token')); } catch { }
          location.reload();
        }
      };
    });
  }
  function pageContext() {
    const sel = document.getElementById('classSel'), lesson = document.getElementById('lessonNumber'), rec = document.getElementById('recordsApp');
    const parts = [];
    try { parts.push('班级 ' + (sel ? sel.options[sel.selectedIndex].text : '')); } catch {}
    try { if (lesson && lesson.selectedIndex >= 0) parts.push(lesson.options[lesson.selectedIndex].text); } catch {}
    if (rec && !rec.hidden) parts.push('总表 · ' + (rec.querySelector('#recordsNav .active, #recordsNav [aria-current], #recordsNav button.selected')?.textContent || ''));
    parts.push('屏幕 ' + innerWidth + '×' + innerHeight, navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 160));
    if (Q.list.length) parts.push(`待上传 ${Q.list.length} 条`);
    return parts.join(' · ');
  }
  function feedbackForm() {
    const ctx = pageContext();
    ktModal('反馈问题 / 建议', (body, close) => {
      body.innerHTML = `<label style="margin-right:14px"><input type="radio" name="kt-fk" value="problem" checked> 遇到问题</label><label><input type="radio" name="kt-fk" value="idea"> 建议</label>
        <textarea data-t style="width:100%;height:150px;margin-top:10px;font-size:15px;padding:10px;border-radius:10px;border:1px solid #b7c8ba" placeholder="发生了什么？哪个班、哪一节课、点了什么按钮、看到什么提示……"></textarea>
        <small style="color:#789;display:block;margin:4px 0 10px">会一起发送：${esc(ctx)}</small>
        <button data-send style="${goCss}">发送</button><span data-msg style="margin-left:8px"></span>`;
      body.querySelector('textarea').focus();
      body.querySelector('[data-send]').onclick = async () => {
        const text = body.querySelector('[data-t]').value.trim(), msg = body.querySelector('[data-msg]');
        if (!text) { msg.style.color = '#a52b20'; msg.textContent = '请先写下内容'; return; }
        const r = await api('POST', '/api/ketang/feedback', { kind: body.querySelector('input[name="kt-fk"]:checked').value, text, context: ctx });
        if (!r.ok) { msg.style.color = '#a52b20'; msg.textContent = r.offline ? '现在连不上服务器，请联网后再发。' : (r.data.error || '没有发送成功'); return; }
        body.innerHTML = '<p style="font-size:16px">✅ 已发送，谢谢！管理员处理后，你可以在「我提过的反馈」里看到状态。</p>';
        setTimeout(close, 2200);
      };
    });
  }
  function feedbackList() {
    ktModal('反馈', async (body) => {
      body.innerHTML = '正在读取…';
      const draw = async () => {
        const r = await api('GET', '/api/ketang/feedback'); if (!r.ok) { body.textContent = r.data.error || '读取失败'; return; }
        const { owner, items } = r.data, open = items.filter(x => !x.done).length;
        body.innerHTML = items.length ? `<p style="margin:0 0 8px;color:#567">共 ${items.length} 条，未处理 ${open} 条</p>` + items.map(x => `<div style="border:1px solid ${x.done ? '#e3ebe4' : '#c9a35b'};border-radius:10px;padding:10px 12px;margin:8px 0;background:${x.done ? '#fafcfa' : '#fffaf0'}">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${x.kind === 'idea' ? '💡 建议' : '⚠️ 问题'}</b>${owner ? `<span>${esc(x.name || x.username)}（${esc(x.username)}）</span>` : ''}<small style="color:#789">${esc(String(x.at || '').replace('T', ' ').slice(0, 16))}</small>
            <span style="margin-left:auto;font-size:13px;color:${x.done ? '#28643d' : '#a36b00'}">${x.done ? '已处理' : '未处理'}</span>
            ${owner ? `<button data-done="${esc(x.key)}" data-t="${esc(x.teacher)}" data-v="${x.done ? 0 : 1}" style="${btnCss};padding:3px 10px;font-size:13px">${x.done ? '改回未处理' : '标记已处理'}</button>` : ''}</div>
            <div style="white-space:pre-wrap;margin-top:6px">${esc(x.text)}</div>${x.context ? `<small style="color:#789;display:block;margin-top:4px">${esc(x.context)}</small>` : ''}</div>`).join('') : '<p>还没有反馈。</p>';
        body.querySelectorAll('[data-done]').forEach(bt => bt.onclick = async () => {
          bt.disabled = true; const rr = await api('POST', '/api/ketang/feedback/done', { key: bt.dataset.done, teacher: bt.dataset.t, done: bt.dataset.v === '1' });
          if (!rr.ok) { bt.disabled = false; popup('没有标记成', rr.data.error || ''); return; } draw();
        });
      };
      draw();
    });
  }
  // ─── 装成 App（PWA）：Chrome / Edge 一键安装；iPhone、iPad、Mac Safari 给步骤。Mac App 里、已经装好时不提醒 ───
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
  window.addEventListener('appinstalled', () => { installEvt = null; LS.set('kt_installed', 1); });
  function installSteps() {
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const safari = /Safari/.test(ua) && !/Chrome|CriOS|Edg|Firefox|FxiOS/.test(ua);
    if (ios && safari) return '在 Safari 里点下方的「分享」按钮（方框加向上箭头）→「添加到主屏幕」→「添加」。\n之后从桌面上的斑斓课堂图标打开，就像 App 一样全屏使用。';
    if (ios) return '请先用 Safari 打开 banlan-ketang.vercel.app，再点「分享」→「添加到主屏幕」。';
    if (safari) return '点 Safari 右上角的「分享」按钮（方框加向上箭头），或菜单栏「文件」→「添加到程序坞」→「添加」。\n之后从程序坞里的斑斓课堂图标打开。';
    if (/Android/.test(ua)) return '在浏览器右上角菜单（⋮）里点「安装应用」或「添加到主屏幕」。';
    return '在 Chrome 或 Edge 地址栏右边点「安装」图标（电脑带向下箭头的图标），或在右上角菜单（⋮）→「投放、保存和分享」→「安装斑斓课堂」。';
  }
  async function installApp(fromMenu) {
    if (isStandalone() || NATIVE_EARLY) { if (fromMenu) popup('已经是 App', '你现在用的就是 App 版。'); return; }
    if (installEvt) {
      const v = await popup('📲 把斑斓课堂装成 App', '装好后桌面上会有斑斓课堂的图标，点开就是全屏的课堂星星榜，不用再打开浏览器、输网址。\n数据和网页版完全一样，自动同步。', [['以后再说', null], ['安装', 'go']]);
      if (v !== 'go') { LS.set('kt_install_later', Date.now()); return; }
      installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); installEvt = null;
      if (r && r.outcome === 'accepted') LS.set('kt_installed', 1); else LS.set('kt_install_later', Date.now());
      return;
    }
    const v = await popup('📲 把斑斓课堂装成 App', '装好后桌面上会有斑斓课堂的图标，点开就像 App 一样全屏使用。\n\n' + installSteps(), [['以后再说', null], ['知道了', 'ok']]);
    LS.set('kt_install_later', Date.now()); return v;
  }
  window.ktInstallApp = installApp;
  // 登录后过一会儿提醒一次；点「以后再说」7 天内不再提醒
  setTimeout(() => {
    if (NATIVE_EARLY || isStandalone() || LS.get('kt_installed')) return;
    const later = +LS.get('kt_install_later') || 0; if (Date.now() - later < 7 * 864e5) return;
    ready().then(() => setTimeout(() => { if (!document.getElementById('kt-modal') && !isStandalone()) installApp(false); }, 6000)).catch(() => { });
  }, 2000);

  // ─── 取文字：文字版 PDF 直接读；扫描件和照片在浏览器里识别（Tesseract，第一次用时下载识别工具，文件不上传） ───
  const IMG_EXT = /\.(png|jpe?g|webp|gif|bmp|heic|tiff?)$/i;
  let tessP = null;
  const tesseract = () => tessP || (tessP = new Promise((ok, bad) => { if (window.Tesseract) return ok(window.Tesseract); const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; sc.onload = () => ok(window.Tesseract); sc.onerror = () => { tessP = null; bad(Error('识别工具下载失败，请检查网络后再试')); }; document.head.append(sc); }));
  async function ocrImages(sources, langs, onPage) {
    const T = await tesseract(), worker = await T.createWorker(langs);
    try { let all = ''; for (let i = 0; i < sources.length; i++) { onPage && onPage(i + 1, sources.length); const r = await worker.recognize(sources[i]); all += r.data.text + '\n'; } return all; }
    finally { await worker.terminate(); }
  }
  async function pdfDoc(file) {
    const lib = window.pdfjsLib; if (!lib) throw Error('PDF 组件没有加载，请刷新页面');
    lib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
    return lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  }
  async function fileText(file, name, langs) {
    if (!(file instanceof Blob) || !file.size) throw Error('没有收到文件');
    if (file.size > 30000000) throw Error('请选择 30MB 以内的文件。');
    const toast = (t) => { let el = document.getElementById('kt-ocr-toast'); if (!el) { el = document.createElement('div'); el.id = 'kt-ocr-toast'; el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:6000;background:#244d32;color:#fff;padding:10px 18px;border-radius:12px;font-size:15px;box-shadow:0 6px 24px #0003'; document.body.append(el); } el.textContent = t; };
    const done = () => document.getElementById('kt-ocr-toast')?.remove();
    try {
      if (/\.pdf$/i.test(name) || file.type === 'application/pdf') {
        const doc = await pdfDoc(file); if (doc.numPages > 60) throw Error('PDF 超过 60 页，请拆开再导入。');
        let text = '';
        for (let p = 1; p <= doc.numPages; p++) {  // 按行拼：同一行的字连起来，离得远的用 Tab 隔开（名单表格能分列）
          const tc = await (await doc.getPage(p)).getTextContent(), lines = new Map();
          for (const it of tc.items) { if (!it.str) continue; const y = Math.round(it.transform[5] / 3); (lines.get(y) || lines.set(y, []).get(y)).push(it); }
          for (const y of [...lines.keys()].sort((a, b) => b - a)) {
            const row = lines.get(y).sort((a, b) => a.transform[4] - b.transform[4]); let line = '', end = null;
            for (const it of row) { const x = it.transform[4]; if (end !== null) line += x - end > 12 ? '\t' : (x - end > 1.5 ? ' ' : ''); line += it.str; end = x + (it.width || 0); }
            text += line + '\n';
          }
        }
        if (text.replace(/\s/g, '').length >= 20) return text;  // 文字版 PDF
        const pages = [];  // 扫描件：每页画成图片再识别
        for (let p = 1; p <= doc.numPages; p++) { const pg = await doc.getPage(p), vp = pg.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; pages.push(c); }
        return await ocrImages(pages, langs, (i, n) => toast(`正在识别扫描件 第 ${i}/${n} 页…（第一次要下载识别工具，稍等）`));
      }
      if (IMG_EXT.test(name) || /^image\//.test(file.type)) {
        if (/heic$/i.test(name)) throw Error('HEIC 照片请先在手机上导出为 JPG，或直接截图后再导入。');
        toast('正在识别照片里的文字…（第一次要下载识别工具，稍等）');
        return await ocrImages([file], langs);
      }
      throw Error('请选择 PDF 或照片。');
    } finally { done(); }
  }

  // ─── 课堂歌曲（浏览器里）：老师选一次电脑上的「歌曲」文件夹，Chrome 记住；视频不上传 ───
  const SONG_EXT = /\.(mp4|m4v|webm|mov)$/i;
  let songFiles = null;  // 不能记住文件夹的浏览器（Safari）：这次选的文件
  function songDB(mode, fn) {
    return new Promise((ok, bad) => { const req = indexedDB.open('kt-songs', 1); req.onupgradeneeded = () => req.result.createObjectStore('h'); req.onerror = () => bad(req.error);
      req.onsuccess = () => { const r = fn(req.result.transaction('h', mode).objectStore('h')); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); }; });
  }
  async function songFolder(ask) {
    const h = await songDB('readonly', st => st.get('folder')).catch(() => null); if (!h) return null;
    let p = await h.queryPermission({ mode: 'read' }).catch(() => 'denied');
    if (p !== 'granted' && ask) p = await h.requestPermission({ mode: 'read' }).catch(() => 'denied');
    return p === 'granted' ? h : null;
  }
  async function browserSongs() {
    if (songFiles) return { songs: [...songFiles.values()].map(f => ({ name: f.name, title: f.name.replace(/\.[^.]+$/, ''), size: f.size })).sort((a, b) => a.title.localeCompare(b.title, 'zh')), folder: '', pick: true };
    const h = await songFolder(true);
    if (!h) return { songs: [], folder: '', pick: true };
    const songs = [];
    for await (const [name, e] of h.entries()) if (e.kind === 'file' && SONG_EXT.test(name)) { const f = await e.getFile(); songs.push({ name, title: name.replace(/\.[^.]+$/, ''), size: f.size }); }
    songs.sort((a, b) => a.title.localeCompare(b.title, 'zh'));
    return { songs, folder: h.name, pick: true };
  }
  window.ktPickSongs = async () => {
    if (window.showDirectoryPicker) {
      const h = await window.showDirectoryPicker({ id: 'kt-songs', mode: 'read' });
      await songDB('readwrite', st => st.put(h, 'folder')); songFiles = null; return true;
    }
    return new Promise(ok => {  // Safari 等：选视频文件（这次有效）
      const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'video/*';
      inp.onchange = () => { songFiles = new Map([...inp.files].filter(f => SONG_EXT.test(f.name)).map(f => [f.name, f])); ok(true); }; inp.click();
    });
  };
  if (!NATIVE_EARLY) {
    const urls = new Map();
    window.ktSongSrc = async song => {
      if (urls.has(song.name)) return urls.get(song.name);
      let file = songFiles && songFiles.get(song.name);
      if (!file) { const h = await songFolder(true); if (!h) throw Error('请先选择歌曲文件夹'); file = await (await h.getFileHandle(song.name)).getFile(); }
      const u = URL.createObjectURL(file); urls.set(song.name, u); return u;
    };
  }

  // ─── 自动识别人脸 + 白底头像（浏览器里做，照片不上传）：和 Mac 版 FaceCrop 一样返回 {face:[x,y,w,h]（0~1，左上为原点）, image: 白底图} ───
  const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  let mpTools = null;
  function mediapipe() {
    if (!mpTools) mpTools = (async () => {
      const V = await import(MP + '/vision_bundle.mjs');
      const files = await V.FilesetResolver.forVisionTasks(MP + '/wasm');
      const face = await V.FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' }, runningMode: 'IMAGE', minDetectionConfidence: 0.4 });
      let seg = null;
      try { seg = await V.ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false }); } catch { }
      return { face, seg };
    })().catch(e => { mpTools = null; throw e; });
    return mpTools;
  }
  async function detectFace(b) {
    const data = String(b && b.photo || ''); if (!data.startsWith('data:image/')) throw Error('照片格式不正确');
    const img = new Image(); img.src = data; await img.decode();
    let tools; try { tools = await mediapipe(); } catch { return { face: [] }; }  // 识别工具下载不了（没网）：当作没找到，老师手动调
    const W = img.naturalWidth, H = img.naturalHeight, out = { face: [] };
    try {
      const dets = tools.face.detect(img).detections || [];
      let best = null; for (const d of dets) { const r = d.boundingBox; if (r && (!best || r.width * r.height > best.width * best.height)) best = r; }
      if (best) {
        // MediaPipe 的框只到眉毛、比 Mac 的小一圈：往上、往两边放大一点，和 Mac 版裁出来的大小接近
        const w = best.width * 1.15, h = best.height * 1.3, x = best.originX - (w - best.width) / 2, y = best.originY - (h - best.height) * 0.75;
        out.face = [Math.max(0, x / W), Math.max(0, y / H), Math.min(1, w / W), Math.min(1, h / H)];
      }
    } catch { }
    if (tools.seg && out.face.length) {
      try {
        const res = tools.seg.segment(img), mask = res.confidenceMasks && res.confidenceMasks[0];
        if (mask) {
          const m = mask.getAsFloat32Array(), c = document.createElement('canvas'); c.width = W; c.height = H;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, W, H), d = px.data;
          const mw = mask.width, mh = mask.height;
          for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
            const a = Math.min(1, Math.max(0, (m[Math.floor(yy * mh / H) * mw + Math.floor(xx * mw / W)] - 0.25) / 0.5)), i = (yy * W + xx) * 4;  // 柔和边缘
            d[i] = d[i] * a + 255 * (1 - a); d[i + 1] = d[i + 1] * a + 255 * (1 - a); d[i + 2] = d[i + 2] * a + 255 * (1 - a);
          }
          g.putImageData(px, 0, 0); out.image = c.toDataURL('image/jpeg', 0.9);
          res.confidenceMasks.forEach(k => k.close && k.close());
        }
      } catch { }
    }
    return out;
  }

  // ─── 全班扫码自拍：一个二维码，学生点自己名字 + 斑斓密码 + 自拍 → 老师在这里过目后保存 ───
  function shrinkPhoto(data, size = 320) {
    return new Promise((ok, bad) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(i, 0, 0, size, size); ok(c.toDataURL('image/jpeg', 0.85)); }; i.onerror = () => bad(Error('照片读不了')); i.src = data; });
  }
  async function classPhotoPanel() {
    const sel = document.getElementById('classSel'), cname = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text.trim() : '';
    const c = byName(cname); if (!c) { popup('全班自拍', '请先在左上角选好班级。'); return; }
    let sess = LS.get('kt_cphoto'); if (sess && sess.classId !== c.id) sess = null;
    if (!sess) {
      const r = await api('POST', '/api/ketang/class-photo/start', { classId: c.id });
      if (!r.ok) { popup('全班自拍', r.offline ? '全班自拍需要联网。' : (r.data.error || '没有打开')); return; }
      sess = { s: r.data.session, classId: c.id }; LS.set('kt_cphoto', sess);
    }
    const url = location.origin + '/cphoto.html?s=' + sess.s;
    ktModal('📸 全班扫码自拍 · ' + c.name, (body, close) => {
      let timer = null, alive = true, busy = false;
      const qr = (() => { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag(6, 12); } catch { return ''; } })();
      body.innerHTML = `<div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap">
          <div data-qr style="width:230px;cursor:zoom-in" title="点一下放大，方便投屏">${qr}</div>
          <div style="flex:1;min-width:240px"><p style="margin:0 0 6px">学生用手机或电脑扫码 → 点自己的名字 → 输<b>斑斓密码</b>（没设密码的学生不用输）→ 自拍。照片先到这里，你确认后才放到卡片上。</p>
            <p style="margin:0 0 6px;color:#567;font-size:13px">一个名字拍过就锁住；一台设备只能拍一个名字。「不是他」= 名字重开、冒名那台设备不能再拍；「重拍」= 让他再拍一次。</p>
            <input readonly value="${esc(url)}" style="width:100%;font-size:12px;padding:6px;border:1px solid #ccd;border-radius:8px" onclick="this.select()">
            <p data-stat style="font-weight:700;margin:8px 0 4px"></p>
            <button data-all style="${goCss}">全部保存</button><button data-stop style="${btnCss};color:#a52b20">结束拍照</button></div></div>
        <div data-grid style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:14px"></div>
        <div data-rest style="margin-top:10px;font-size:14px;color:#567"></div>`;
      body.querySelector('[data-qr] svg')?.setAttribute('style', 'width:100%;height:auto');
      body.querySelector('[data-qr]').onclick = () => { const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;z-index:4000;background:#fff;display:flex;align-items:center;justify-content:center;cursor:zoom-out'; w.innerHTML = qr; const sv = w.querySelector('svg'); if (sv) sv.setAttribute('style', 'height:86vh;width:auto'); w.onclick = () => w.remove(); document.body.append(w); };
      let items = [];
      const decide = async (idx, action) => { const r = await api('POST', '/api/ketang/class-photo/decide', { session: sess.s, idx, action }); if (!r.ok) throw Error(r.data.error || '没有完成'); };
      async function save(it) {
        const photo = await shrinkPhoto(it.photo);
        await routes['POST /api/photo']({ id: it.id, photo });
        await decide(it.idx, 'save');
      }
      async function draw() {
        const r = await api('GET', '/api/ketang/class-photo/list?s=' + encodeURIComponent(sess.s));
        if (!alive) return;
        if (r.ok && r.data.expired) { LS.del('kt_cphoto'); body.querySelector('[data-stat]').textContent = '这次拍照已经结束（超过 40 分钟或已关闭）。关掉窗口后可以重新开始。'; clearInterval(timer); return; }
        if (!r.ok) return;
        items = r.data.items;
        const pend = items.filter(x => x.status === 'pending'), saved = items.filter(x => x.status === 'saved');
        body.querySelector('[data-stat]').textContent = `已交 ${items.length} / ${r.data.total} 人 · 待确认 ${pend.length} · 已保存 ${saved.length} · 还剩 ${Math.max(0, Math.round(r.data.expiresIn / 60))} 分钟`;
        body.querySelector('[data-all]').disabled = !pend.length;
        const grid = body.querySelector('[data-grid]');
        grid.innerHTML = pend.map(x => `<div style="border:1px solid #c9d8cd;border-radius:12px;padding:8px;text-align:center;background:#fbfdfb">
            <img src="${x.photo}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:50%">
            <div style="font-weight:700;font-size:14px;margin:4px 0">${esc(x.name)}</div>${x.nopwd ? '<div style="font-size:12px;color:#a36b00;margin-bottom:4px">⚠️ 未设斑斓密码，请看清是不是本人</div>' : ''}
            <button data-a="save" data-i="${x.idx}" style="${btnCss};padding:3px 8px;font-size:13px;margin:2px">保存</button><button data-a="retake" data-i="${x.idx}" style="${btnCss};padding:3px 8px;font-size:13px;margin:2px">重拍</button><button data-a="impostor" data-i="${x.idx}" style="${btnCss};padding:3px 8px;font-size:13px;margin:2px;color:#a52b20">不是他</button></div>`).join('');
        body.querySelector('[data-rest]').innerHTML = (saved.length ? '✅ 已保存：' + saved.map(x => esc(x.name)).join('、') : '') +
          (r.data.locked.length ? '<br>🔒 密码输错 5 次被锁：' + r.data.locked.map(x => `${esc(x.name)} <button data-a="unlock" data-i="${x.idx}" style="${btnCss};padding:2px 8px;font-size:12px">解锁</button>`).join(' ') : '');
      }
      body.onclick = async e => {
        const b = e.target.closest('[data-a]'); if (!b || busy) return;
        busy = true; b.disabled = true;
        try { const idx = +b.dataset.i, a = b.dataset.a; if (a === 'save') await save(items.find(x => x.idx === idx)); else await decide(idx, a); }
        catch (err) { popup('没有完成', err.message || String(err)); }
        busy = false; await draw(); window.ktReloadPhotos && window.ktReloadPhotos();
      };
      body.querySelector('[data-all]').onclick = async () => {
        if (busy) return; busy = true; const bt = body.querySelector('[data-all]'); bt.disabled = true;
        let n = 0; for (const it of items.filter(x => x.status === 'pending')) { try { await save(it); n++; bt.textContent = `正在保存 ${n}…`; } catch { } }
        bt.textContent = '全部保存'; busy = false; await draw(); window.ktReloadPhotos && window.ktReloadPhotos();
      };
      body.querySelector('[data-stop]').onclick = async () => {
        const pend = items.filter(x => x.status === 'pending').length;
        if (pend && (await popup('结束拍照', `还有 ${pend} 张照片没保存，结束后会丢掉。确定结束吗？`, [['结束', 'y'], ['取消', null]])) !== 'y') return;
        await api('POST', '/api/ketang/class-photo/stop', {}); LS.del('kt_cphoto'); alive = false; clearInterval(timer); close();
      };
      const shell = document.getElementById('kt-modal'), obs = new MutationObserver(() => { if (!shell.isConnected) { alive = false; clearInterval(timer); obs.disconnect(); } });
      obs.observe(document.body, { childList: true });
      draw(); timer = setInterval(draw, 3000);
    });
  }
  // 放进「课堂工具」菜单（歌曲下面）
  setTimeout(function addCPhoto() {
    const song = [...document.querySelectorAll('.ct-bar button')].find(b => /🎵/.test(b.textContent));
    if (!song) { setTimeout(addCPhoto, 800); return; }
    if (document.getElementById('kt-cphoto-btn')) return;
    const b = document.createElement('button'); b.id = 'kt-cphoto-btn'; b.type = 'button'; b.className = song.className; b.textContent = '📸 全班扫码自拍';
    b.onclick = () => { song.closest('[hidden], .ct-menu, div')?.setAttribute('hidden', ''); document.body.classList.remove('ct-menu-open'); classPhotoPanel(); };
    song.after(b);
  }, 1500);

  // ★ 新建班级：先选评分方案（放在班级名称下面）；粘贴的名单也走线上建班
  setInterval(() => {
    const nameInput = document.getElementById('clsName'), del = document.getElementById('delCls');
    if (!nameInput || !M.boot) return;
    let w = document.getElementById('kt-new-scheme');
    if (!w) {
      w = document.createElement('div'); w.id = 'kt-new-scheme'; w.style.cssText = 'margin:14px 0 4px';
      w.innerHTML = '<label for="kt-new-scheme-sel">评分方案（建班后也能在「总表 → 评分方案…」里更换）</label><select id="kt-new-scheme-sel" style="width:100%;height:44px;font-size:16px;border-radius:10px;border:1px solid #b7c8ba;padding:0 10px;margin-top:6px;background:#fff"></select>';
      nameInput.after(w);
    }
    w.style.display = del && del.style.display === 'none' ? '' : 'none';
    const sel = w.querySelector('select'), list = (M.boot.schemes || []), sig = list.map(x => x.id + x.updated_at).join();
    if (sel.dataset.sig !== sig) {
      const own = list.filter(x => x.mine).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))[0], keep = sel.value || (own ? own.id : 'standard');
      sel.innerHTML = list.map(x => `<option value="${esc(x.id)}">${esc(schemeLabel(x))}</option>`).join(''); sel.value = list.some(x => x.id === keep) ? keep : 'standard'; sel.dataset.sig = sig;
    }
  }, 700);
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('#save')) return;
    const del = document.getElementById('delCls'); if (!del || del.style.display !== 'none' || window.importedRoster) return;
    try { const names = parseNames(document.getElementById('names').value).names; if (names.length) window.importedRoster = names.map(name => ({ name, id: '' })); } catch {}
  }, true);
  // 「评分方案」按钮放在总表顶部（「新学期…」旁边）
  setInterval(() => {
    const anchor = document.getElementById('recordsNewTerm');
    if (!anchor || document.getElementById('kt-schemes-btn') || !M.boot) return;
    const b = document.createElement('button'); b.id = 'kt-schemes-btn'; b.type = 'button'; b.textContent = '评分方案…';
    b.onclick = () => { if (window.classroomTermView) return popup('正在查看存档学期', '请先切回当前学期。'); schemeDialog(); };
    anchor.after(b);
  }, 1500);

  // ─── 下载 Excel：项目组「课堂记录与成绩跟踪表」空白模板 + 线上数据（名单、课堂记录、单元测评、PBL） ───
  //     标准版班级：期末汇总用模板公式自己算；个人方案：期末汇总写入线上算好的分数（和线上看到的一样）
  const NSX = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const colL = n => { let s = ''; while (n) { const k = (n - 1) % 26; s = String.fromCharCode(65 + k) + s; n = Math.floor((n - 1) / 26); } return s; };
  const colN = L => [...L].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  function setCell(doc, ref, val, opts = {}) {
    const m = /^([A-Z]+)(\d+)$/.exec(ref), rowN = +m[2], data = doc.getElementsByTagNameNS(NSX, 'sheetData')[0];
    let row = [...data.children].find(r => +r.getAttribute('r') === rowN);
    if (row) row.removeAttribute('spans');  // 行里加了格子：去掉旧的范围提示，免得 Excel 报错
    if (!row) { row = doc.createElementNS(NSX, 'row'); row.setAttribute('r', rowN); const after = [...data.children].find(r => +r.getAttribute('r') > rowN); data.insertBefore(row, after || null); }
    let c = [...row.children].find(x => x.getAttribute('r') === ref);
    if (!c) { c = doc.createElementNS(NSX, 'c'); c.setAttribute('r', ref); const after = [...row.children].find(x => colN(/^[A-Z]+/.exec(x.getAttribute('r'))[0]) > colN(m[1])); row.insertBefore(c, after || null); }
    if (c.getElementsByTagNameNS(NSX, 'f').length && !opts.force) return;  // 公式格不动（除非指定）
    while (c.firstChild) c.removeChild(c.firstChild); c.removeAttribute('t');
    if (val === null || val === undefined || val === '') return;
    if (typeof val === 'number' && isFinite(val)) { const v = doc.createElementNS(NSX, 'v'); v.textContent = String(val); c.append(v); return; }
    c.setAttribute('t', 'inlineStr'); const is = doc.createElementNS(NSX, 'is'), t = doc.createElementNS(NSX, 't'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = String(val); is.append(t); c.append(is);
  }
  const ATT_TEXT = { present: '✓ Present', absent: '✖ Absent', late: '⏰ Late', outside: '🚫 outside', na: 'N/A', makeup: '📝 Makeup' };
  const LEVEL_TEXT = { excellent: '⭐ Excellent', normal: '➖ Normal', poor: '⚠️ Poor', pending: '待录入' };
  let zipLib = null;
  const jszip = () => zipLib || (zipLib = new Promise((ok, bad) => { if (window.JSZip) return ok(window.JSZip); const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'; sc.onload = () => ok(window.JSZip); sc.onerror = () => { zipLib = null; bad(Error('下载 Excel 需要联网（读取工具下载失败）')); }; document.head.append(sc); }));
  async function exportExcel(c) {
    const JSZip = await jszip(), d = c.d;
    const tpl = await rawFetch('/kt-template.xlsx'); if (!tpl.ok) throw Error('读取 Excel 模板失败');
    const zip = await JSZip.loadAsync(await tpl.arrayBuffer(), { createFolders: false }),  // ★ 不要文件夹条目：Excel 会把它当成坏掉的部分
      P = new DOMParser(), S = new XMLSerializer(), docs = {};
    const sheet = async n => docs[n] || (docs[n] = P.parseFromString(await zip.file(`xl/worksheets/sheet${n}.xml`).async('string'), 'application/xml'));
    const [R, C, U, PB, F] = [await sheet(2), await sheet(3), await sheet(4), await sheet(5), await sheet(6)];
    const studs = d.students.slice().sort((a, b) => (a.number || 999) - (b.number || 999) || a.name.localeCompare(b.name)).slice(0, 40);
    const term = (M.boot && M.boot.term && M.boot.term.name) || 'Term 1';
    setCell(R, 'C1', d.class.school || ''); setCell(R, 'G1', (me && me.name) || ''); setCell(R, 'C2', term); setCell(R, 'E2', d.class.name);
    const rowOf = new Map();
    studs.forEach((st, i) => {
      const r = 5 + i; rowOf.set(st.id, r);
      const note = st.removed && !/^【已移出】/.test(st.note || '') ? '【已移出】' + (st.note || '') : (st.note || '');
      setCell(R, 'A' + r, st.number || i + 1); setCell(R, 'B' + r, st.name); setCell(R, 'C' + r, st.code); setCell(R, 'D' + r, note); setCell(R, 'E' + r, st.join_date || '');
    });
    // 课堂记录：模板 22 节（第 23–24 节只在线上，和 Mac 版一样不写 Excel）
    const byKey = new Map(d.records.map(r => [r.lesson + '|' + r.student, r]));
    const noAbsent = new Set(((d.class.settings || {}).noAbsent || []).map(String));
    for (const L of d.lessons) {
      if (L.idx >= 22) continue;
      const base = 5 + L.idx * 3, nt = L.notTaught || L.not_taught;
      setCell(C, colL(base) + '1', `Week${L.week || Math.floor(L.idx / 2) + 1}_Lesson${L.slot || L.idx % 2 + 1}` + (L.title ? ' · ' + L.title : '') + (nt ? '（不计统计）【未授课】' : ''));
      for (const st of studs) {
        const rec = byKey.get(L.idx + '|' + st.id); if (!rec) continue;
        const sen = rec.status === 'absent' && noAbsent.has(String(st.code));  // SEN「不记缺勤」：Excel 里写出勤，备注说明
        const r = rowOf.get(st.id) - 2, att = sen ? ATT_TEXT.present : ATT_TEXT[rec.status] || rec.status || '';
        const part = nt ? '—' : rec.level ? LEVEL_TEXT[rec.level] || '' : ['absent', 'outside', 'na'].includes(rec.status) ? '' : '⭐×' + (rec.stars || 0);
        const note = [sen ? '不记缺勤（实际缺勤）' : '', rec.warned ? '警告' + (rec.warning_note ? '内容：' + rec.warning_note : '') : '', rec.note || ''].filter(Boolean).join('；');
        setCell(C, colL(base) + r, att); setCell(C, colL(base + 1) + r, rec.status ? part : ''); setCell(C, colL(base + 2) + r, note);
      }
    }
    // 单元测评（Unit 1–4 + 期末小测）、PBL 1–4
    const sc = new Map(); for (const x of d.scores) { const k = x.assessment + '|' + x.student; (sc.get(k) || sc.set(k, {}).get(k))[x.item] = x.value; }
    const asm = (kind, idx) => d.assessments.find(a => a.kind === kind && a.idx === idx);
    for (let u = 0; u < 5; u++) {
      const a = u < 4 ? asm('unit', u) : asm('final_quiz', 0); if (!a) continue;
      const c0 = 3 + u * 3; if (a.title) setCell(U, colL(c0) + '3', a.title);
      for (const st of studs) { const v = sc.get(a.id + '|' + st.id) || {}, r = rowOf.get(st.id);
        const ls = v.listen != null && v.speak != null ? v.listen + v.speak : v.ls;
        setCell(U, colL(c0) + r, ls ?? ''); setCell(U, colL(c0 + 1) + r, v.read ?? ''); setCell(U, colL(c0 + 2) + r, v.write ?? ''); }
    }
    if ((d.class.settings || {}).finalQuizIncluded) setCell(U, 'E1', 'Yes');
    for (let p = 0; p < 4; p++) {
      const a = asm('pbl', p); if (!a) continue; const c0 = 3 + p * 2;
      if (a.title) setCell(PB, colL(c0) + '2', a.title);
      for (const st of studs) { const v = sc.get(a.id + '|' + st.id) || {}, r = rowOf.get(st.id) - 1; setCell(PB, colL(c0) + r, v.process ?? ''); setCell(PB, colL(c0 + 1) + r, v.outcome ?? ''); }
    }
    // 个人方案：期末汇总写入线上算好的分数（标准版用模板公式）
    const custom = d.scheme && d.scheme.id !== 'standard';
    if (custom) {
      const { results } = scored(c), res = new Map(results.map(x => [x.id, x]));
      for (const st of studs) { const x = res.get(st.id), r = rowOf.get(st.id) + 1; if (!x) continue;
        ['att', 'part', 'ls', 'read', 'write', 'process', 'outcome'].forEach((k, j) => setCell(F, colL(3 + j) + r, x[k] ?? '', { force: true }));
        setCell(F, 'J' + r, x.total ?? '', { force: true }); setCell(F, 'K' + r, x.grade || '', { force: true }); }
    }
    for (const n of [2, 3, 4, 5, 6]) zip.file(`xl/worksheets/sheet${n}.xml`, S.serializeToString(docs[n]), { createFolders: false });
    for (const path of Object.keys(zip.files)) if (zip.files[path].dir) delete zip.files[path];  // 只删文件夹条目本身（zip.remove 会连里面的文件一起删）
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    return { blob, name: `${d.class.name}_课堂记录与成绩跟踪表_${new Date().toISOString().slice(0, 10)}.xlsx`, custom, schemeName: d.scheme && d.scheme.name };
  }
  async function saveBlob(blob, name) {
    if (NATIVE_EARLY && window.webkit.messageHandlers.local) {  // Mac App：交给 App 弹出「存储」窗口
      const r = await window.webkit.messageHandlers.local.postMessage({ saveFile: name, b64: await b64of(blob) });
      if (r && r.error) throw Error(r.error); return r && r.path;
    }
    if (window.showSaveFilePicker) {  // Chrome / Edge：先选存到哪个文件夹（记住上次的位置）
      let h;
      try { h = await window.showSaveFilePicker({ id: 'kt-excel', suggestedName: name, types: [{ description: 'Excel', accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] } }] }); }
      catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; h = null; }
      if (h) { const w = await h.createWritable(); await w.write(blob); await w.close(); return h.name; }
    }
    const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  window.ktDownloadExcel = async name => {
    const term = window.classroomTermView && window.classroomTermView.id;  // 正在看存档学期时导出那个学期
    const c = await classFor(new URLSearchParams(term ? { class: name, term } : { class: name }));
    if (!c || !c.d) throw Error('这个班的数据还没读完，请稍等再试');
    const out = await exportExcel(c);
    out.saved = await saveBlob(out.blob, out.name); return out;
  };
  setInterval(() => {
    const anchor = document.getElementById('kt-schemes-btn');
    if (!anchor || document.getElementById('kt-excel-btn')) return;
    const b = document.createElement('button'); b.id = 'kt-excel-btn'; b.type = 'button'; b.textContent = '⬇️ 下载 Excel';
    b.onclick = async () => {
      const name = (document.getElementById('recordsClass') || {}).value; if (!name) return;
      b.disabled = true; const old = b.textContent; b.textContent = '正在生成…';
      try { const out = await window.ktDownloadExcel(name); if (out && out.saved === 'cancelled') { b.disabled = false; b.textContent = old; return; } if (out && out.custom) popup('已保存', `「${out.name}」已经保存。\n这个班用的是「${out.schemeName}」，期末汇总里的分数已经按线上算好写进去了，和线上看到的一样。\n名单、课堂记录、单元测评、PBL 都在，第 23–24 节只在线上（Excel 模板只有 22 节）。`); }
      catch (e) { popup('没有下载成', e.message || String(e)); }
      b.disabled = false; b.textContent = old;
    };
    anchor.after(b);
  }, 1500);

  // ─── 学生斑斓密码：在总表「班级与名单」里看谁设了密码，给没设的人生成初始密码（2 个小写字母 + 4 个数字），当场打印密码条 ───
  function pwdSlipsHTML(cls, list) {
    return `<div class="kt-pwd-sheet">${list.map(p => `<div class="kt-pwd-slip"><b>斑斓 · 学生登录</b><div>班级码：<code>${esc(cls)}</code></div><div>姓名：${esc(p.name)}</div><div>学号：<code>${esc(p.code)}</code></div><div>密码：<code class="kt-pwd-big">${esc(p.password)}</code></div><small>登录后可以改成自己记得住的密码。请收好，不要给别人看。</small></div>`).join('')}</div>`;
  }
  function printSlips(cls, list) {
    if (!list.length) return popup('打印密码条', '没有可以打印的初始密码。');
    const st = document.createElement('style'); st.id = 'kt-pwd-print-css';
    st.textContent = `#kt-pwd-print{display:none}
      .kt-pwd-sheet{display:grid;grid-template-columns:repeat(3,1fr);font-family:-apple-system,"PingFang SC",sans-serif;color:#000}
      .kt-pwd-slip{border:1px dashed #777;padding:9px 11px;font-size:13px;line-height:1.55;break-inside:avoid}
      .kt-pwd-slip b{display:block;font-size:14px;margin-bottom:2px}.kt-pwd-slip small{display:block;color:#444;font-size:10.5px;margin-top:3px}
      .kt-pwd-big{font-size:20px;font-weight:700;letter-spacing:2px}
      @media print{body.kt-pwd-printing>*:not(#kt-pwd-print){display:none!important}body.kt-pwd-printing>#kt-pwd-print{display:block!important;padding:10mm}@page{size:A4;margin:0}}`;
    document.getElementById('kt-pwd-print-css')?.remove(); document.head.append(st);
    let box = document.getElementById('kt-pwd-print');
    if (!box) { box = document.createElement('div'); box.id = 'kt-pwd-print'; document.body.append(box); }
    box.innerHTML = `<div style="font:13px sans-serif;margin-bottom:6px">${esc(cls)} 班 · 斑斓初始密码 · ${new Date().toLocaleDateString()}（沿虚线剪开）</div>` + pwdSlipsHTML(cls, list);
    document.body.classList.add('kt-pwd-printing');
    const done = () => { box.innerHTML = ''; st.remove(); document.body.classList.remove('kt-pwd-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  }
  const pwdCache = {};  // 班名 → { at, banlan, students }
  async function pwdList(c, force) {
    const hit = pwdCache[c.name];
    if (hit && !force && Date.now() - hit.at < 60000) return hit;
    const r = await api('GET', '/api/ketang/passwords?classId=' + encodeURIComponent(c.id));
    if (!r.ok) return { error: r.offline ? '查看密码需要联网。' : (r.data.error || '没有读到') };
    return (pwdCache[c.name] = { at: Date.now(), banlan: r.data.banlan, students: r.data.students });
  }
  let pwdShowAll = false, ktShowMoved = false;
  const smallBtn = 'border:1px solid #b7c8ba;background:#fff;border-radius:6px;cursor:pointer;padding:1px 7px;font-size:13px;margin:0;white-space:nowrap';
  async function pwdGenerate(c, payload, confirmText) {
    if (!await popup('学生斑斓密码', confirmText, [['取消', false], ['确定', true]])) return;
    const g = await api('POST', '/api/ketang/passwords/generate', payload);
    if (!g.ok) return popup('没有生成', g.offline ? '需要联网。' : (g.data.error || '出错了'));
    pwdShowAll = true;  // 生成完直接显示出来，方便核对、打印
    await markRoster(true);
    popup('已生成', `${g.data.passwords.length} 个学生有了新的初始密码，已经显示在「初始密码」列。\n可以点「🖨️ 打印密码条」打出来发给学生。`);
  }
  // SEN「不记缺勤」：名单备注格右边一个小开关；打开后这个学生缺勤的课当出勤算（存在班级设置 settings.noAbsent = [学号]）
  function senToggle(row, c, code, name) {
    const cell = row.cells[4]; if (!cell || !c) return;
    let b = cell.querySelector('[data-senbtn]');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.dataset.senbtn = '1';
      cell.style.whiteSpace = 'nowrap';
      const inp = cell.querySelector('input'); if (inp) inp.style.width = 'calc(100% - 96px)';
      cell.append(b);
    }
    const list = () => ((c.d.class.settings || {}).noAbsent || []).map(String);
    const paint = () => {
      const on = list().includes(code);
      b.textContent = on ? '🛡 不记缺勤' : '不记缺勤';
      b.title = on ? `${name}：缺勤的课当出勤算（SEN）。点一下取消` : `SEN 学生：打开后 ${name} 缺勤的课当出勤算，出勤分不扣`;
      b.style.cssText = 'margin-left:6px;padding:3px 8px;border-radius:99px;font-size:12px;cursor:pointer;white-space:nowrap;vertical-align:middle;'
        + (on ? 'border:1px solid #2e7d4f;background:#e3f3e8;color:#1f5e3a;font-weight:600' : 'border:1px dashed #c9c9c4;background:none;color:#9a9a94');
    };
    paint();
    b.disabled = !!window.classroomTermView;
    b.onclick = async () => {
      const on = list().includes(code);
      const ok = await window.niceConfirm(on ? `取消 ${name} 的「不记缺勤」？\n他缺勤的课会重新按缺勤算出勤分。` : `给 ${name} 打开「不记缺勤」（SEN）？\n他缺勤的课都当出勤算，出勤分不扣；下载的 Excel 里也写成出勤，备注写「不记缺勤（实际缺勤）」。`);
      if (!ok) return;
      const settings = { ...(c.d.class.settings || {}) };
      settings.noAbsent = on ? list().filter(x => x !== code) : [...list(), code];
      c.d.class.settings = settings; saveModel();
      Q.add('PUT', `/api/ketang/classes/${c.id}`, { settings }, '不记缺勤');
      paint();
    };
  }
  // 「班级与名单」名单：学号右边一列「初始密码」（默认遮住；表头可一键全部显示、打印、生成）
  async function markRoster(force) {
    const t = document.querySelector('.records-roster-table'); if (!t || !M.boot) return;
    if (t.dataset.pwdcol && !force) return;
    t.dataset.pwdcol = '1';
    t.classList.add('kt-pwdcols');
    if (!document.getElementById('kt-pwdcols-css')) {  // 多了一列：原来按第几列定的宽度往后挪一列
      const st = document.createElement('style'); st.id = 'kt-pwdcols-css';
      st.textContent = `.records-roster-table.kt-pwdcols td:nth-child(4){width:auto;padding-right:14px}
        .records-roster-table.kt-pwdcols td:nth-child(5){width:320px}
        .records-roster-table.kt-pwdcols td:nth-child(5) input{width:100%}
        .records-roster-table.kt-pwdcols td:nth-child(6) input{width:150px;min-width:0}`;
      document.head.append(st);
    }
    const name = (document.getElementById('recordsClass') || {}).value, c = byName(name);
    const hr = t.querySelector('thead tr') || t.rows[0]; if (!hr) return;
    let th = hr.querySelector('[data-pwdth]');
    if (!th) { th = document.createElement('th'); th.dataset.pwdth = '1'; hr.cells[2].after(th); }
    th.innerHTML = '<div style="display:flex;align-items:center;gap:6px"><span style="white-space:nowrap">初始密码</span><span data-pwdbtns style="display:inline-flex;align-items:center;gap:2px;font-weight:400"></span></div>';
    const body = t.tBodies[0] || t;
    const rows = [...body.rows].filter(r => r !== hr && r.cells.length >= 3);
    rows.forEach(r => { if (!r.querySelector('[data-pwdtd]')) { const td = document.createElement('td'); td.dataset.pwdtd = '1'; td.style.cssText = 'white-space:nowrap;font-size:14px;color:#999'; r.cells[2].after(td); } });
    const l = c && !window.classroomTermView ? await pwdList(c, force) : { error: '存档学期' };
    const shown = [];  // 名单里出现、有初始密码的学生
    let movedN = 0;
    const none = [], unknown = [];
    rows.forEach(r => {
      const td = r.querySelector('[data-pwdtd]'); if (!td) return;
      const inp = r.cells[2].querySelector('input'), code = String((inp && inp.value) || '').trim();
      const nm = String((r.cells[1].querySelector('input') || {}).value || '').trim();
      td.innerHTML = ''; td.style.color = '#999'; td.title = '';
      const moved = [...r.querySelectorAll('input')].some(x => String(x.value || '').includes('【已移出】'));
      r.style.display = moved && !ktShowMoved ? 'none' : '';  // 已移出这个班的学生：名单里先藏起来
      if (moved) movedN++;
      if (!code || !nm || moved) return;
      senToggle(r, c, code, nm);
      const box = document.createElement('div');  // 方框，和旁边的输入框一样
      box.style.cssText = 'display:inline-flex;align-items:center;gap:4px;min-width:150px;padding:0 8px;box-sizing:border-box';
      if (inp) {  // 和学号输入框一样高、一样的框
        const cs = getComputedStyle(inp);
        Object.assign(box.style, { height: inp.offsetHeight + 'px', border: cs.border, borderRadius: cs.borderRadius, background: cs.backgroundColor });
      }
      td.append(box);
      const put = (...n) => box.append(...n);
      if (l.error) { box.textContent = '—'; td.title = l.error; return; }
      const s = l.students.find(x => x.code === code);
      if (!s || !s.inBanlan) { box.textContent = '斑斓里没有'; td.title = '学号和斑斓名单对不上，或者还没导入斑斓'; return; }
      const again = document.createElement('button'); again.type = 'button'; again.textContent = '↻'; again.title = '给他换一个新的初始密码';
      again.style.cssText = smallBtn + ';opacity:.45';
      again.onclick = () => pwdGenerate(c, { classId: c.id, codes: [s.code] }, `给 ${s.name} 换一个新的初始密码？旧密码马上失效。`);
      if (!s.hasPassword) { none.push(s); box.textContent = '没设'; td.style.color = '#a52b20'; return; }
      if (!s.initial) { unknown.push(s); box.append('看不到 '); td.title = '学生自己设或改过密码。忘了的话点 ↻ 换一个新的'; put(again); return; }
      shown.push(s);
      td.style.color = '#244d32';
      const v = document.createElement('code'); v.dataset.pw = s.initial;
      v.style.cssText = 'font-size:15px;letter-spacing:1px;margin-right:2px;display:inline-block;min-width:62px';
      const set = on => { v.textContent = on ? s.initial : '••••••'; v.style.fontWeight = on ? '700' : ''; };
      set(pwdShowAll);
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '👁'; b.title = '显示 / 遮住';
      b.style.cssText = smallBtn;
      b.onclick = () => set(v.textContent.startsWith('•'));
      put(v, b, again);
    });
    // 已移出的学生藏起来了：名单下面一行小字，可以打开看（要「撤回移出」时用）
    let mb = t.parentElement.querySelector('[data-movedbar]');
    if (!mb) { mb = document.createElement('div'); mb.dataset.movedbar = '1'; mb.style.cssText = 'margin:8px 0;font-size:13px;color:#789'; t.after(mb); }
    mb.innerHTML = '';
    if (movedN) {
      const a = document.createElement('a'); a.href = '#'; a.style.color = '#567';
      a.textContent = ktShowMoved ? `收起已移出的 ${movedN} 个学生` : `已移出这个班的学生 ${movedN} 人（点这里显示，可以撤回移出）`;
      a.onclick = e => { e.preventDefault(); ktShowMoved = !ktShowMoved; t.dataset.pwdcol = ''; markRoster(false); };
      mb.append(a);
    }
    if (l.error) return;
    // 表头的按钮
    const wrap = th.querySelector('[data-pwdbtns]');
    const add = (label, fn, title) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title || ''; b.setAttribute('aria-label', title || label);
      b.style.cssText = 'border:0;background:none;cursor:pointer;padding:2px 4px;font-size:17px;line-height:1'; b.onclick = fn; wrap.append(b); };
    if (shown.length) add(pwdShowAll ? '🙈' : '👁', () => { pwdShowAll = !pwdShowAll; t.dataset.pwdcol = ''; markRoster(false); }, pwdShowAll ? '全部遮住' : '全部显示');
    if (shown.length) add('🖨️', () => printSlips(l.banlan, shown.map(s => ({ name: s.name, code: s.code, password: s.initial }))), '打印密码条（每人一条，沿虚线剪开发给学生）');
    if (none.length) add('🎲', () => pwdGenerate(c, { classId: c.id }, `给 ${c.name} 班没设密码的 ${none.length} 个学生生成初始密码？\n生成后马上生效：学生登录斑斓（练字、在线测试）、全班扫码自拍都要输这个密码。`), `给还没设密码的 ${none.length} 个学生生成初始密码`);
  }
  setInterval(() => { const t = document.querySelector('.records-roster-table'); if (t && !t.dataset.pwdcol) markRoster(false).catch(() => { }); }, 1000);

  // ─── 接住页面的请求 ───
  const routes = {
    'GET /api/session': () => ({ token: 'online' }),
    'GET /api/health': () => ({ app: 'classroom-starboard', build: 'online', importVersion: 2, online: true }),
    'GET /api/classes': () => ({ token: 'online', warnings: [], classes: M.classes.map(c => ({ name: c.name, students: students(c).map(({ number, name, id, row, joinDate }) => ({ number, name, id, row, joinDate })),
      fixedGroups: M.docs['groups:' + c.id] || [], tiers: M.docs['tiers:' + c.id] || [], managerId: M.docs['manager:' + c.id] || '',
      levels: ((c.d.scheme.config.participation || {}).perLesson || {}).type === 'levels' })) }),
    'GET /api/term': () => termState(),
    'GET /api/lessons': async q => { const c = await classFor(q); const l = q.get('lesson'); return lessonRecord(c, l === null ? null : Number(l)); },
    'POST /api/sync': b => sync(b),
    'GET /api/leaderboard': async q => leaderboard(await classFor(q)),
    'GET /api/today': q => todayAttendance(q.get('date') || new Date().toISOString().slice(0, 10)),
    'GET /api/absences': q => { const c = byName(q.get('class')); if (!c) throw Error('未知班级'); return absences(c); },
    'POST /api/makeup': b => makeup(b),
    'GET /api/progress': () => M.docs.progress || {},
    'POST /api/progress': b => {
      const all = { ...(M.docs.progress || {}) };
      for (const e of (b.records || [])) {
        if (!e || typeof e.className !== 'string' || !Number.isInteger(e.lesson)) throw Error('进度格式错误');
        const k = JSON.stringify([e.className, e.date, e.lesson]); if ((all[k] || {}).updatedAt > (e.updatedAt || '')) continue; all[k] = e;
      }
      putDoc('progress', all, '课程进度'); return all;
    },
    'GET /api/exit-card': () => M.docs.exitcard || { active: null, history: [] },
    'POST /api/exit-card': b => { const v = { active: b.active || null, history: (b.history || []).slice(0, 100) }; putDoc('exitcard', v, '外出卡'); return v; },
    'GET /api/photos': () => Object.fromEntries(Object.entries(M.docs).filter(([k]) => k.startsWith('photo:')).map(([k, v]) => [k.slice(6), v])),
    'POST /api/photo': b => {
      const key = String(b.id || '').trim(); if (!key) throw Error('缺少学号');
      const data = b.photo || '';
      if (data && (!String(data).startsWith('data:image/jpeg;base64,') || data.length > 180000)) throw Error('照片格式或大小不正确');
      if (data) putDoc('photo:' + key, data, '学生照片'); else { delete M.docs['photo:' + key]; saveModel(); Q.add('PUT', '/api/ketang/docs/' + encodeURIComponent('photo:' + key), { value: null }, '删除照片'); }
      return { ok: true };
    },
    'POST /api/face': b => detectFace(b),
    'POST /api/phone-photo': async b => {  // ★ 手机拍照：经后台中转，手机扫码即可，不用连同一个 Wi-Fi
      if (b && b.session) {
        if (b.cancel) { await api('POST', '/api/ketang/phone/cancel', { session: b.session }); return { ok: true }; }
        const r = await api('GET', '/api/ketang/phone/poll?session=' + encodeURIComponent(b.session));
        if (!r.ok) { if (r.offline) return {}; throw Error(r.data.error || '取照片失败'); }
        return r.data;
      }
      const r = await api('POST', '/api/ketang/phone/start', {});
      if (!r.ok) throw Error(r.offline ? '手机拍照需要联网。' : (r.data.error || '没有开成拍照'));
      return { session: r.data.session, url: location.origin + '/phone.html?s=' + r.data.session, online: true };
    },
    'POST /api/manager': b => { const c = byName(b.class); if (!c) throw Error('未知班级'); putDoc('manager:' + c.id, String(b.id || ''), '小班长'); return { ok: true }; },
    'POST /api/tiers': b => { const c = byName(b.class); if (!c) throw Error('未知班级'); if (!Array.isArray(b.tiers)) throw Error('分层无效'); putDoc('tiers:' + c.id, b.tiers, '课堂分层'); return { ok: true }; },
    'POST /api/groups': b => { const c = byName(b.class); if (!c) throw Error('未知班级'); putDoc('groups:' + c.id, b.groups || [], '固定分组'); return { ok: true }; },
    'POST /api/student': b => manageStudent(b),
    'POST /api/create-class': b => createClass(b),
    'GET /api/songs': () => browserSongs(),
    'GET /api/banlan-link': () => ({ username: me ? me.username : '', token: token || '', classes: (M.docs.banlanlink || {}).classes || {} }),
    'POST /api/banlan-link': b => { putDoc('banlanlink', { classes: b.classes || {} }, '斑斓班级码'); return { saved: true }; },
    'GET /api/strokes': async q => {  // ★ 笔顺数据：和 Mac 版同一份 hsk.json（第一次用时下载，之后浏览器缓存）
      if (!window.__ktStrokes) window.__ktStrokes = rawFetch('/hsk.json').then(r => { if (!r.ok) throw Error('读取笔顺数据失败'); return r.json(); }).catch(e => { window.__ktStrokes = null; throw e; });
      const all = await window.__ktStrokes, out = {};
      for (const c of [...new Set([...String(q.get('c') || '').slice(0, 60)])]) if (all[c]) out[c] = all[c];
      return out;
    },
    'GET /api/workbook': async q => workbook(await classFor(q)),
    'POST /api/edit': b => editWorkbook(b),
    'GET /api/listen-speak': async q => listenSpeak(await classFor(q)),
    'POST /api/listen-speak': b => saveListenSpeak(b),
    'GET /api/tests': () => testIndex(),
    'GET /api/test': q => loadTest(q.get('id')),
    'POST /api/test': b => saveTest(b),
    'POST /api/test-delete': b => deleteTest(b),
    'POST /api/test-audio': (q, b) => saveTestAudio(q, b),
    'POST /api/test-tts': () => { throw Error('线上版不能自动合成朗读录音。请用手机录好真人录音后上传（mp3、m4a 都可以）。'); },
    'POST /api/pdf-text': async (q, file) => ({ text: await fileText(file, (file && file.name) || 'x.' + ((q && q.get && q.get('ext')) || 'pdf'), ['chi_sim', 'eng']) }),
    'POST /api/test-tts': b => {  // ★ 浏览器里：不生成录音文件，标成「朗读」项（名字 = 文字 + .tts），播放时由设备自带语音当场读
      const texts = (Array.isArray(b && b.texts) ? b.texts : []).map(t => String(t).trim()).filter(t => t && t.length <= 100).slice(0, 40);
      if (!texts.length) throw Error('朗读内容无效');
      return { voice: '设备自带语音', browser: true, saved: texts.map(t => ({ text: t, name: t.replace(/[\\/:*"<>|\x00-\x1f]/g, '') + '.tts' })) };
    },
    'POST /api/exam-scores': b => examScores(b),
    'POST /api/open-url': b => { window.open(b.url, '_blank', 'noopener'); return { ok: true }; },
  };
  const later = [];
  // ★ 从文件导入名单（在浏览器里读，不上传文件）：xlsx / docx / csv / tsv / txt；和 Mac 版一样给出候选列，有「学号」列时姓名和学号配对
  const RHEAD = new Set(['姓名', '名字', '学生姓名', 'name', 'student name', 'full name', 'student full name', 'اسم الطالب', 'الاسم']);
  const IDHEAD = /^(学号|学生号|id|student id|student no\.?|student number|esis( id| number)?|sis( id)?|رقم الطالب|الرقم)$/i;
  const isHead = v => String(v).split(/[\n/|]/).some(p => RHEAD.has(p.trim().toLowerCase()));
  const cleanName = v => { v = String(v).replace(/^\s*[\d٠-٩]+[.、)\-\s]*/, '').replace(/\s+[\d٠-٩]+\s*$/, '').trim(); return v && /\p{L}/u.test(v) && !RHEAD.has(v.toLowerCase()) ? v : ''; };
  function rosterColumns(rows, label) {
    const width = Math.min(Math.max(0, ...rows.map(r => r.length)), 100), out = [];
    for (let col = 0; col < width; col++) {
      const values = rows.map(r => String(r[col] ?? '').trim());
      const h = values.slice(0, 30).findIndex(isHead), start = h >= 0 ? h + 1 : 0;
      let idCol = -1;
      if (h >= 0) idCol = rows[h].findIndex(v => IDHEAD.test(String(v ?? '').trim()));
      const students = [];
      for (let r = start; r < rows.length; r++) {
        const name = cleanName(values[r]); if (!name) continue;
        const id = idCol >= 0 ? String(rows[r][idCol] ?? '').trim().replace(/\.0$/, '') : '';
        students.push({ name, id: /^[A-Za-z0-9٠-٩]{1,30}$/.test(id) ? id : '' });
      }
      if (!students.length) continue;
      const paired = students.every(x => x.id);
      out.push({ label: `${label} · 第${col + 1}列` + (h >= 0 ? '（姓名）' : ''), names: students.map(x => x.name), ...(paired ? { students } : {}),
        score: (paired ? 1000000 : 0) + (h >= 0 ? 100000 : 0) + (/roster|名单/i.test(label) ? 10000 : 0) + students.length });
    }
    return out;
  }
  async function unzip(buf) {  // 只读 xlsx / docx 用到的几个文件
    const v = new DataView(buf), u8 = new Uint8Array(buf), files = {};
    let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Error('文件已损坏或不是 xlsx / docx。');
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
    for (let i = 0; i < n; i++) {
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      files[name] = { method, size, off }; p += 46 + nl + xl + cl;
    }
    const read = async name => {
      const f = files[name]; if (!f) return null;
      const start = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true), data = u8.slice(start, start + f.size);
      if (f.method === 0) return new TextDecoder().decode(data);
      const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(data); w.close();
      const rd = ds.readable.getReader(), parts = []; let total = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); total += value.length; if (total > 80000000) throw Error('文件解压后过大，请拆分后导入。'); }
      const all = new Uint8Array(total); let o = 0; for (const x of parts) { all.set(x, o); o += x.length; }
      return new TextDecoder().decode(all);
    };
    return { names: Object.keys(files), read };
  }
  const xmlDoc = t => new DOMParser().parseFromString(t, 'application/xml');
  const byTag = (node, tag) => [...node.getElementsByTagNameNS('*', tag)];
  async function parseRosterFile(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (file.size > 20000000) throw Error('文件太大（上限 20MB）。');
    let choices = [];
    if (ext === 'xlsx') {
      const z = await unzip(await file.arrayBuffer());
      const ss = await z.read('xl/sharedStrings.xml'), strings = ss ? byTag(xmlDoc(ss), 'si').map(n => n.textContent) : [];
      const wb = xmlDoc(await z.read('xl/workbook.xml')), rels = xmlDoc(await z.read('xl/_rels/workbook.xml.rels'));
      const target = Object.fromEntries(byTag(rels, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
      for (const sh of byTag(wb, 'sheet')) {
        const t = target[sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] || '';
        const xml = await z.read(t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '')); if (!xml) continue;
        const rows = byTag(xmlDoc(xml), 'row').map(row => {
          const vals = [];
          for (const c of byTag(row, 'c')) {
            const ref = (c.getAttribute('r') || 'A').match(/[A-Z]+/)[0]; let idx = 0; for (const ch of ref) idx = idx * 26 + ch.charCodeAt(0) - 64;
            if (idx > 100) continue;
            const type = c.getAttribute('t'), vnode = byTag(c, 'v')[0];
            vals[idx - 1] = type === 's' ? strings[+(vnode && vnode.textContent)] || '' : type === 'inlineStr' ? (byTag(c, 'is')[0] || {}).textContent || '' : vnode ? vnode.textContent : '';
          }
          return Array.from(vals, x => x ?? '');
        });
        choices.push(...rosterColumns(rows, sh.getAttribute('name') || '工作表'));
      }
    } else if (ext === 'docx') {
      const z = await unzip(await file.arrayBuffer()), doc = xmlDoc(await z.read('word/document.xml'));
      byTag(doc, 'tbl').forEach((tb, i) => choices.push(...rosterColumns(byTag(tb, 'tr').map(tr => byTag(tr, 'tc').map(tc => tc.textContent)), `表格${i + 1}`)));
      choices.push(...rosterColumns(byTag(doc, 'p').map(p => [p.textContent]), '文档文字'));
    } else if (['csv', 'tsv', 'txt'].includes(ext)) {
      const buf = await file.arrayBuffer();
      let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); } catch { text = new TextDecoder('gb18030').decode(buf); }
      const delim = text.includes('\t') ? '\t' : ext === 'csv' ? ',' : null;
      const splitCsv = line => { const out = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === delim && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
      choices = rosterColumns(text.split(/\r?\n/).map(l => delim ? splitCsv(l) : [l]), '文本');
    } else if (ext === 'pdf' || IMG_EXT.test('.' + ext)) {  // ★ PDF、照片、扫描件：先取文字（扫描件在浏览器里识别），再按文本找姓名
      const text = await fileText(file, file.name, ['eng', 'ara']);
      // 识别出来的文字没有表格分列：自己拆成 序号 / 姓名 / 学号；标题行换成能认出的「序号 姓名 学号」
      const rows = text.split(/\r?\n/).filter(l => l.trim()).map(l => {
        if (l.includes('\t')) return l.split('\t');
        if (/(name|姓名|الاسم)/i.test(l) && /(id|学号|no\.?|number|رقم)/i.test(l) && !/\d{5,}/.test(l)) return ['序号', '姓名', '学号'];
        let m = /^\s*(\d{1,3})[.)、．]?\s+(.+?)\s+(\d{5,})\s*$/.exec(l); if (m) return [m[1], m[2], m[3]];
        m = /^\s*(.+?)\s+(\d{5,})\s*$/.exec(l); if (m) return ['', m[1], m[2]];
        m = /^\s*(\d{1,3})[.)、．]?\s+(.+)$/.exec(l); if (m) return [m[1], m[2], ''];
        return ['', l.trim(), ''];
      });
      choices = rosterColumns(rows, ext === 'pdf' ? 'PDF' : '照片');
    } else throw Error('线上版支持 xlsx、Word（docx）、CSV、文本、PDF 和照片；旧版 xls 请先另存为 xlsx，或直接粘贴名单。');
    if (!choices.length) throw Error('没有识别到可用姓名，请换用别的文件或直接粘贴名单。');
    choices.sort((a, b) => b.score - a.score);
    return { choices: choices.slice(0, 100), warning: '请核对姓名、顺序以及标题行；识别结果不会自动保存。' };
  }
  routes['POST /api/import-roster'] = (_q, file) => { if (!(file instanceof Blob)) throw Error('没有收到文件'); return parseRosterFile(file); };
  // ★ 开始新学期 / 撤销新学期（页面完成后会自动重新载入）
  routes['POST /api/new-term'] = async b => {
    await Q.flush();
    if (Q.list.length) throw Error(`还有 ${Q.list.length} 条记录没上传，请等上传完成（或检查网络）再操作。`);
    const r = b.action === 'undo' ? await api('POST', '/api/ketang/new-term/undo', {}) : await api('POST', '/api/ketang/new-term', { next: b.next });
    if (!r.ok) throw Error(r.data.error || (r.offline ? '连不上服务器，开始新学期需要联网。' : '没有完成'));
    LS.del('kt_model'); archiveCache.clear();
    return { ok: true, ...r.data };
  };
  routes['GET /api/term-roster'] = async q => { const c = await classFor(q); return { students: students(c).map(({ number, name, id, row, joinDate }) => ({ number, name, id, row, joinDate })) }; };
  // ★ 一键换班（和 Mac 版一样：同年级、按第几次上课对应、原班标【已移出】、可撤销）
  routes['POST /api/transfer'] = async b => {
    await Q.flush();
    if (Q.list.length) throw Error(`还有 ${Q.list.length} 条记录没上传，请等上传完成（或检查网络）再换班。`);
    const roster = c => students(c).map(({ number, name, id, row, joinDate }) => ({ number, name, id, row, joinDate }));
    const reloadDocs = async c => {
      const keys = ['tiers:' + c.id, 'groups:' + c.id, 'manager:' + c.id];
      const r = await api('GET', '/api/ketang/docs?keys=' + encodeURIComponent(keys.join(',')));
      if (r.ok) for (const k of keys) { if (r.data.docs[k]) M.docs[k] = r.data.docs[k].value; else delete M.docs[k]; }
    };
    const refresh = async (src, dst) => { await Promise.all([reloadClass(src), reloadClass(dst), reloadDocs(src)]); saveModel(); };
    if (b.action === 'undo') {
      const r = await api('POST', '/api/ketang/student-transfer/undo', { undo: b.undo });
      if (!r.ok) throw Error(r.data.error || '撤销失败');
      const src = M.classes.find(c => c.id === r.data.sourceId), dst = M.classes.find(c => c.id === r.data.targetId);
      await refresh(src, dst);
      return { ok: true, source: src.name, target: dst.name, students: roster(src), targetStudents: roster(dst) };
    }
    const src = byName(b.class), dst = byName(b.target); if (!src || !dst) throw Error('未知班级');
    const r = await api('POST', '/api/ketang/student-transfer', { sourceId: src.id, targetId: dst.id, code: String(b.id || '') });
    if (!r.ok) throw Error(r.data.error || (r.offline ? '连不上服务器，换班需要联网。' : '换班失败'));
    await refresh(src, dst);
    return { ...r.data, students: roster(src), targetStudents: roster(dst) };
  };

  // ─── 在 Mac App 里打开时：本机才能做的事交给 App（人脸、文字识别、名单导入、自动朗读、歌曲、笔顺、打开考试链接）；手机拍照 App 里也走后台中转（有二维码、不用同一 Wi-Fi） ───
  const NATIVE = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.local;
  const NATIVE_ROUTES = new Set(['POST /api/face', 'POST /api/pdf-text', 'POST /api/import-roster', 'GET /api/songs', 'GET /api/strokes', 'POST /api/open-url']);
  const b64of = async blob => { const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return btoa(s); };
  const bytesOf = b64 => { const bin = atob(b64 || ''), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
  async function nativeCall(method, path, headers, body) {
    const msg = { method, path, headers: {} };
    for (const [k, v] of Object.entries(headers || {})) if (/^x-import-|^content-type$|^range$/i.test(k)) msg.headers[k] = String(v);
    if (body instanceof Blob) msg.b64 = await b64of(body); else if (typeof body === 'string') msg.text = body; else if (body != null) msg.text = JSON.stringify(body);
    const r = await NATIVE.postMessage(msg);
    return { status: r.status, type: r.type || '', bytes: bytesOf(r.b64) };
  }
  const nativeResponse = r => new Response(r.bytes, { status: r.status, headers: { 'Content-Type': r.type || 'application/json' } });
  const nativeJSON = r => { let d = {}; try { d = JSON.parse(new TextDecoder().decode(r.bytes)); } catch {} if (r.status >= 400) throw Error(d.error || '本机处理失败'); return d; };
  if (NATIVE) {
    window.ktNative = true;
    // 自动朗读：Mac 系统语音生成录音（先存在本机），再取回来存进这份线上测试
    routes['POST /api/test-tts'] = async b => {
      const made = nativeJSON(await nativeCall('POST', '/api/test-tts', { 'Content-Type': 'application/json' }, b));
      for (const it of made.saved || []) {
        const a = await nativeCall('GET', '/test-audio?id=' + encodeURIComponent(b.id) + '&name=' + encodeURIComponent(it.name));
        if (a.status >= 400) throw Error('取回「' + it.text + '」的录音失败');
        await saveTestAudio(new URLSearchParams({ id: b.id, name: it.name }), new Blob([a.bytes], { type: 'audio/mp4' }));
      }
      return made;
    };
    // 歌曲：视频在本机「歌曲」文件夹，播放时从 App 取出来
    const songCache = new Map();
    window.ktSongSrc = async song => {
      if (songCache.has(song.name)) return songCache.get(song.name);
      const r = await nativeCall('GET', '/song?name=' + encodeURIComponent(song.name));
      if (r.status >= 400) throw Error('找不到该视频');
      const url = URL.createObjectURL(new Blob([r.bytes], { type: 'video/mp4' })); songCache.set(song.name, url); return url;
    };
  }

  window.fetch = async function (url, opts = {}) {
    const u = typeof url === 'string' ? url : url && url.url;
    if (u && u.startsWith('/test-audio')) return testAudio(new URL(u, location.origin));
    if (!u || !u.startsWith('/api/')) return rawFetch(url, opts);
    const loc = new URL(u, location.origin), method = String(opts.method || 'GET').toUpperCase();
    if (NATIVE && NATIVE_ROUTES.has(method + ' ' + loc.pathname)) {
      try { return nativeResponse(await nativeCall(method, loc.pathname + loc.search, opts.headers, opts.body)); }
      catch (e) { return fail('本机处理失败：' + (e && e.message || e)); }
    }
    try {
      await ready();
      const h = routes[method + ' ' + loc.pathname];
      if (!h) {
        if (later.includes(loc.pathname)) return fail('这个功能正在搬到线上版，下一版就能用。');
        return fail('没有这个功能：' + loc.pathname, 404);
      }
      let body = opts.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
      const result = method === 'GET' ? await h(loc.searchParams) : await h(body && typeof body === 'object' && !(body instanceof Blob) ? body : (loc.search ? loc.searchParams : {}), body);
      return result instanceof Response ? result : json(result);
    } catch (e) { return fail(e && e.message || String(e)); }
  };
  window.kt = { M, Q, ready, api, leaderboard: n => leaderboard(byName(n)) };  // 调试用
})();
