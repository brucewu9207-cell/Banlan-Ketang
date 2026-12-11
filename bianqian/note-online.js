/* 斑斓便签 · 线上转接层
 * 页面（app.html）还是原来的便签，数据照旧写进本机 localStorage；
 * 这里把 work-note-* 这些键同步到斑斓后台（每位老师自己的数据，/api/ketang/docs，键名前缀 note:）。
 * 原则：先存本机（页面立刻有反应），再排队上传；断网时留在本机，恢复后自动补传。
 */
(function () {
  'use strict';
  var API = new URLSearchParams(location.search).get('api') || localStorage.getItem('note_api') || 'https://banlan-api.bruce-wu9207.workers.dev';
  if (new URLSearchParams(location.search).get('api')) localStorage.setItem('note_api', API);
  var IS_LOGIN = !!window.NOTE_LOGIN_PAGE;
  var PREFIX = 'note:';
  var SYNC = /^work-note-/;
  var proto = Storage.prototype, rawSet = proto.setItem, rawRemove = proto.removeItem, rawGet = proto.getItem;
  var LS = {
    get: function (k, d) { try { var v = rawGet.call(localStorage, k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { rawSet.call(localStorage, k, JSON.stringify(v)); } catch (e) { } },
    del: function (k) { try { rawRemove.call(localStorage, k); } catch (e) { } },
  };
  var token = LS.get('note_token', null), me = LS.get('note_me', null);
  var blocked = false;

  function api(method, path, body) {
    return fetch(API + path, {
      method: method,
      headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
      body: body === undefined ? undefined : JSON.stringify(body),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (r.status === 401 && token && !IS_LOGIN) expired();
        return { ok: r.ok, status: r.status, data: data };
      });
    }, function () { return { ok: false, status: 0, offline: true, data: { error: '连不上服务器，请检查网络' } }; });
  }
  function dataKeys() { var out = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (SYNC.test(k)) out.push(k); } return out; }
  function clearLocalData() { dataKeys().forEach(function (k) { LS.del(k); }); LS.del('note_dirty'); LS.del('note_synced'); }

  // ─── 读取线上全部数据 ───
  function pullAll() {
    return api('GET', '/api/ketang/docs?prefix=' + encodeURIComponent(PREFIX)).then(function (r) {
      if (!r.ok) return { ok: false, r: r };
      var docs = {};
      Object.keys(r.data.docs || {}).forEach(function (k) { if (k.indexOf(PREFIX) === 0) docs[k.slice(PREFIX.length)] = r.data.docs[k].value; });
      return { ok: true, docs: docs };
    });
  }

  // ═══ 登录页（index.html）═══
  if (IS_LOGIN) {
    window.NoteLogin = {
      start: function (ui) {
        function enter() {
          ui.status('正在读取你的便签……');
          return pullAll().then(function (res) {
            if (!res.ok) {
              if (res.r.status === 401) { LS.del('note_token'); token = null; ui.showForm('登录已过期，请重新登录。'); return; }
              if (LS.get('note_synced', null) === (me && me.id)) { location.replace('app.html'); return; }
              ui.status((res.r.data && res.r.data.error) || '读取失败，请稍后再试', true); return;
            }
            var dirty = LS.get('note_dirty', {});
            Object.keys(res.docs).forEach(function (k) { if (!dirty[k] && SYNC.test(k) && typeof res.docs[k] === 'string') rawSet.call(localStorage, k, res.docs[k]); });
            LS.set('note_synced', me.id);
            location.replace('app.html');
          });
        }
        ui.onSubmit = function (username, password) {
          return api('POST', '/api/teacher/login', { username: username, password: password }).then(function (r) {
            if (!r.ok) return r.data.error || (r.offline ? '连不上服务器，请检查网络' : '登录失败');
            var t = r.data.teacher || {};
            if (!me || me.id !== t.id) clearLocalData(); // 换了老师：清掉这台设备上上一位老师的便签
            token = r.data.token; me = { id: t.id, username: t.username, name: t.displayName || t.username };
            LS.set('note_token', token); LS.set('note_me', me);
            enter();
            return '';
          });
        };
        if (token && me) enter(); else ui.showForm('');
      },
    };
    return;
  }

  // ═══ 便签页（app.html）═══
  if (!token || !me || LS.get('note_synced', null) !== me.id) {
    blocked = true;
    try { window.stop(); } catch (e) { }
    location.replace('./' + location.search);
  }

  // 本机写入 → 记成「待上传」
  var dirty = LS.get('note_dirty', {}), writeAt = {}, timers = {};
  proto.setItem = function (k, v) {
    if (this === localStorage && SYNC.test(k)) {
      if (blocked) return;
      var old = rawGet.call(this, k);
      rawSet.call(this, k, v);
      if (old !== String(v)) markDirty(k);
      return;
    }
    return rawSet.call(this, k, v);
  };
  proto.removeItem = function (k) {
    if (this === localStorage && SYNC.test(k)) { if (blocked) return; var had = rawGet.call(this, k) != null; rawRemove.call(this, k); if (had) markDirty(k); return; }
    return rawRemove.call(this, k);
  };
  function markDirty(k) {
    dirty[k] = 1; writeAt[k] = Date.now(); LS.set('note_dirty', dirty); badge();
    clearTimeout(timers[k]); timers[k] = setTimeout(flush, 900);
  }

  var flushing = false, lastError = '', sizeWarned = {};
  function flush() {
    if (flushing || !token || blocked) return;
    var keys = Object.keys(dirty); if (!keys.length) { badge(); return; }
    flushing = true;
    var k = keys[0], startedAt = Date.now(), v = rawGet.call(localStorage, k);
    api('PUT', '/api/ketang/docs/' + encodeURIComponent(PREFIX + k), { value: v == null ? null : v }).then(function (r) {
      flushing = false;
      if (r.ok) {
        lastError = '';
        if (!(writeAt[k] > startedAt)) { delete dirty[k]; LS.set('note_dirty', dirty); }
        badge(); if (Object.keys(dirty).length) setTimeout(flush, 50);
        return;
      }
      lastError = r.data.error || '上传失败';
      if (r.status === 400 && /太大/.test(lastError) && !sizeWarned[k]) { sizeWarned[k] = 1; popup('内容太大，没能上传', '这一部分的内容超过了线上上限（约 1.8MB），通常是图片太多。请删掉一些带图片的任务后再试。'); }
      badge();
    });
  }
  setInterval(flush, 20000);
  addEventListener('online', flush);
  addEventListener('beforeunload', function (e) { if (Object.keys(dirty).length) { flush(); e.preventDefault(); e.returnValue = ''; } });

  // 其他设备改过 → 拉下来，没有正在编辑时刷新页面
  var pulling = false, pendingReload = false, lastPull = 0;
  function pull() {
    if (pulling || blocked || !token) return;
    pulling = true; lastPull = Date.now();
    var startedAt = Date.now();
    pullAll().then(function (res) {
      pulling = false;
      if (!res.ok) return;
      var changed = false, server = res.docs;
      Object.keys(server).forEach(function (k) {
        if (!SYNC.test(k) || dirty[k] || writeAt[k] >= startedAt || typeof server[k] !== 'string') return;
        if (rawGet.call(localStorage, k) !== server[k]) { rawSet.call(localStorage, k, server[k]); changed = true; }
      });
      // 本机有、线上没有的（从没上传过）→ 补传
      dataKeys().forEach(function (k) { if (!(k in server) && !dirty[k]) markDirty(k); });
      if (changed) { pendingReload = true; tryReload(); }
    });
  }
  function busy() {
    var a = document.activeElement;
    return !!document.querySelector('.modal:not(.hidden),.focus-modal:not(.hidden),dialog[open]') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function tryReload() { if (!pendingReload) return; if (busy() || Object.keys(dirty).length) { setTimeout(tryReload, 2000); return; } location.reload(); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - lastPull > 15000) pull(); else if (document.visibilityState === 'hidden') flush(); });
  setInterval(function () { if (document.visibilityState === 'visible') pull(); }, 120000);

  function expired() {
    LS.del('note_token'); token = null;
    popup('登录已过期', '请重新登录斑斓账号。没上传的内容还保存在这台设备上，登录后会自动补传。').then(function () { location.replace('./'); });
  }

  // ─── 提示弹窗 ───
  function popup(title, text, buttons) {
    buttons = buttons || [['知道了', null]];
    return new Promise(function (resolve) {
      var shell = document.createElement('div');
      shell.style.cssText = 'position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:#1a2d25aa;padding:20px';
      var panel = document.createElement('div');
      panel.style.cssText = 'width:min(440px,92vw);padding:24px;background:#fbfaf5;border-radius:12px;color:#26332d;font-family:inherit';
      panel.innerHTML = '<h2 style="margin:0 0 10px;font:600 22px Georgia,\'Songti SC\',serif"></h2><p style="font-size:14px;line-height:1.7;margin:0 0 18px;white-space:pre-wrap;color:#56635b"></p><div style="display:flex;gap:9px;justify-content:flex-end"></div>';
      panel.querySelector('h2').textContent = title; panel.querySelector('p').textContent = text;
      buttons.forEach(function (b, i) {
        var el = document.createElement('button'); el.textContent = b[0];
        el.style.cssText = 'padding:9px 16px;border-radius:7px;cursor:pointer;font:inherit;border:1px solid ' + (i === buttons.length - 1 ? '#f3c668;background:#f3c668;color:#29362f;font-weight:700' : '#cad2cc;background:#fff;color:#44534b');
        el.onclick = function () { shell.remove(); resolve(b[1]); }; panel.lastChild.append(el);
      });
      shell.append(panel); document.body.append(shell);
    });
  }
  window.notePopup = popup;

  // ─── 待上传提示 ───
  function badge() {
    if (!document.body) return;
    var el = document.getElementById('note-queue'), n = Object.keys(dirty).length;
    if (!n || (!lastError && flushing)) { if (el && !n) el.remove(); if (!n) return; }
    if (!el) { el = document.createElement('button'); el.id = 'note-queue'; document.body.append(el); el.onclick = function () { popup(n + ' 项待上传', (lastError ? lastError + '。\n\n' : '') + '这些内容已经保存在这台设备上，网络恢复后会自动上传。', [['现在重试', 1], ['关闭', null]]).then(function (v) { if (v) flush(); }); }; }
    el.style.cssText = 'position:fixed;left:10px;bottom:8px;z-index:20;padding:5px 11px;border-radius:99px;border:0;font-size:12px;cursor:pointer;box-shadow:0 3px 10px #0002;' + (lastError ? 'background:#f4b4ae;color:#5a0d08' : 'background:#fff2cc;color:#6b5210');
    el.textContent = (lastError ? '⚠ ' : '⏳ ') + n + ' 项待上传';
  }

  // ─── 桌面版专属功能的线上替代 ───
  var preview = null;
  function hidePreview() { if (preview) { preview.remove(); preview = null; } }
  window.webkit = window.webkit || {};
  window.webkit.messageHandlers = window.webkit.messageHandlers || {};
  window.webkit.messageHandlers.windowControl = window.webkit.messageHandlers.windowControl || {
    postMessage: function (msg) {
      var action = typeof msg === 'string' ? msg : msg && msg.action;
      if (action === 'recognizeSchedule') { setTimeout(function () { if (window.receiveScheduleOCR) receiveScheduleOCR({ error: '线上版暂时不能识别课表照片，请关闭后点「✎」手动填写。' }); }, 0); return; }
      if (action === 'show' && msg.kind === 'image') {
        hidePreview();
        preview = document.createElement('div');
        preview.style.cssText = 'position:fixed;inset:0;z-index:2500;display:grid;place-items:center;pointer-events:none;background:#1a2d2533;padding:30px';
        preview.innerHTML = msg.html.replace('<img ', '<img style="max-width:min(900px,92vw);max-height:86vh;border-radius:10px;box-shadow:0 10px 40px #0005;background:#fff" ');
        document.body.append(preview); return;
      }
      if (action === 'show') {
        var fc = document.getElementById('focusContent'), fm = document.getElementById('focusModal');
        if (fc && fm) { fc.innerHTML = msg.html; fm.classList.remove('hidden'); }
        return;
      }
      if (action === 'close' || action === 'restore') hidePreview();
      // togglePin / enlarge / reminder：网页里没有对应功能，忽略
    },
  };
  document.addEventListener('mouseout', function (e) { var t = e.target.closest && e.target.closest('.task-image'); if (t && !t.contains(e.relatedTarget)) hidePreview(); });

  // 「复制并打开工作邮箱」：复制地址，再在 Outlook 网页版里新建一封写给对方的邮件
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="worknote-mailto:"]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    var email = decodeURIComponent(a.getAttribute('href').slice('worknote-mailto:'.length));
    try { navigator.clipboard && navigator.clipboard.writeText(email); } catch (err) { }
    window.open('https://outlook.office.com/mail/deeplink/compose?to=' + encodeURIComponent(email), '_blank', 'noopener');
  }, true);

  // ─── 账号按钮、网页样式微调 ───
  function setup() {
    var css = document.createElement('style');
    css.textContent = '.pin-button,.schedule-tools .schedule-edit[title="上传照片更新"]{display:none!important}' +
      '.note-account{border:1px solid #cadbd3;background:transparent;color:#fff;border-radius:8px;padding:7px 11px;cursor:pointer;font:inherit;font-size:13px;white-space:nowrap}.note-account:hover{background:#ffffff1a}' +
      '@media(display-mode:standalone){header{padding-top:max(env(safe-area-inset-top),20px)}}';
    document.head.append(css);
    var actions = document.querySelector('.header-actions');
    if (actions && me) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'note-account'; b.title = '斑斓账号'; b.textContent = '👤 ' + (me.name || me.username);
      b.onclick = function () {
        var n = Object.keys(dirty).length;
        popup('斑斓账号：' + (me.name || me.username), n ? '还有 ' + n + ' 项没上传，退出前请先联网等它上传完。' : '退出后，这台设备上的便签会清掉；重新登录就会再读回来。', [['取消', null], ['退出登录', 1]]).then(function (v) {
          if (!v) return;
          if (Object.keys(dirty).length) { popup('还没上传完', '请联网后稍等，等左下角的「待上传」消失再退出。'); flush(); return; }
          LS.del('note_token'); LS.del('note_me'); clearLocalData(); location.replace('./');
        });
      };
      actions.prepend(b);
    }
    badge();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
    setTimeout(function () { flush(); pull(); }, 1500);
  }
  if (!blocked) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup(); }
})();
