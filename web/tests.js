// ★ 在线测试（第 1 期）：导入「测试题生成器」JSON → 按听/说/认读/书写分区校对 → 保存到本机「在线测试」文件夹
(() => {
  const SECTIONS = [['listen', '听', 10], ['speak', '说', 10], ['read', '认读', 15], ['write', '书写', 15]];
  const UNITS = ['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4', '期末小测'];
  // 题型：名称、所需数据、是否按"组/题数"取量
  const READ_TYPES = {
    match_pinyin: ['拼音汉字连线', 'words', true], match_word_img: ['词语图片连线', 'wordImgs', true],
    match_trans: ['中外翻译连线', 'trans', true], match_sent_img: ['句子图片连线', 'sentImgs', true],
    match_qa: ['问答连线', 'qa', true], img2word: ['看图片选词语', 'wordImgs', true], word2img: ['看词语选图片', 'wordImgs', true],
    unscramble: ['连词成句', 'unscramble', false], fill: ['选词填空', 'fill', false], place: ['词语归位', 'place', false],
    read_choice: ['读短文·选择答案', 'readChoice', false], read_tf: ['读短文·判断对错', 'readTF', false],
    py2word: ['看拼音选词语', 'words', true], match_meaning: ['词语释义连线（英文）', 'meanings', true]
  };
  const FROM_CTRL = [['match_pinyin', 'tMatchPinyin', 'nMatchPinyin'], ['match_word_img', 'tMatchWordImg', 'nMatchWordImg'], ['match_trans', 'tMatchTrans', 'nMatchTrans'],
    ['match_sent_img', 'tMatchSentImg', 'nMatchSentImg'], ['match_qa', 'tMatchQA', 'nMatchQA'], ['img2word', 'cImg2Word', 'nImg2Word'], ['word2img', 'cWord2Img', 'nWord2Img'],
    ['unscramble', 'tUnscramble'], ['fill', 'tFill'], ['place', 'tPlace'], ['read_choice', 'tReadChoice'], ['read_tf', 'tReadTF']];
  const PAIRS_PER_GROUP = 5;
  // ★ 听力题型：照生成器的开关出题（原卷没勾就不出）
  const LISTEN_TYPES = { word: '听录音·选词语', qa: '听问题·选回答', img: '听录音·选图片', sent: '听录音·选句子' };
  const LISTEN_CTRL = [['word', 'tListenWord', 'nListenWord'], ['qa', 'tListenQA', 'nListenQA'], ['img', 'tListenImg', 'nListenImg']];
  const kindOf = x => x.kind || ({ w: 'word', s: 'sent', q: 'qa' })[String(x.ref || '')[0]] || '';
  const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|webm)$/i;
  const VIDEO_EXT = /\.(mov|mp4|m4v|3gp|caf|aiff?|amr)$/i, UPLOAD_EXT = /\.(mp3|m4a|aac|wav|ogg|webm|mov|mp4|m4v|3gp|caf|aiff?|amr)$/i;

  let host = null, list = [], cur = null, dirty = false, message = '', messageError = false, busy = false;
  const token = () => window.classroomConnection?.token || '';
  const norm = s => String(s || '').replace(/[\s\p{P}\p{S}]/gu, '').toLowerCase();
  const isPunct = s => /^[\s\p{P}\p{S}]+$/u.test(s);
  function h(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'value') e.value = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) e.append(kid instanceof Node ? kid : String(kid));
    return e;
  }
  async function api(path, opts = {}) {
    const r = await fetch(path, { ...opts, headers: { 'X-Classroom-Token': token(), ...(opts.headers || {}) } });
    const body = await r.json(); if (!r.ok) throw Error(body.error || '请求失败'); return body;
  }

  // ---------- 适配器：测试题生成器 JSON（tool=worksheet-generator, v=1）→ 星星榜测试 ----------
  // ★ 多音字：只有词里真有容易读错的多音字时才提醒（初级常用、几乎总读默认音的字不算）
  const SAFE_POLY = new Set([...'好的了一不么个子们那哪什看见上下家中大吗呢吧啊']);
  function polyChars(text) {
    try { if (!window.pinyinPro || !window.pinyinPro.polyphonic) return [];
      const r = window.pinyinPro.polyphonic(text, { type: 'array' }); return [...text].filter((ch, i) => (r[i] || []).length > 1 && !SAFE_POLY.has(ch)); } catch { return []; }
  }
  function autoPinyin(text) {
    try { return window.pinyinPro ? window.pinyinPro.pinyin(text, { type: 'array', nonZh: 'consecutive' }).join('') : ''; } catch { return ''; }
  }
  function segment(sentence) {
    const text = String(sentence).trim(); let parts;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) parts = [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)].map(x => x.segment);
    else parts = [...text];
    const tokens = parts.filter(p => p.trim() && !isPunct(p));
    const end = (text.match(/[\p{P}]+$/u) || [''])[0];
    return { text, tokens, end };
  }
  function parseMarked(line) {  // 「你叫什么（名字）？」→ 片段 + 问题词
    const parts = [], keys = []; let last = 0; const re = /（([^（）]+)）/g; let m;
    while ((m = re.exec(line))) { if (m.index > last) parts.push({ t: line.slice(last, m.index) }); parts.push({ b: m[1].trim() }); keys.push(m[1].trim()); last = re.lastIndex; }
    if (last < line.length) parts.push({ t: line.slice(last) });
    return { text: line.replace(/[（）]/g, ''), parts, keys };
  }
  const lines = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
  function newId() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return `t${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${Math.random().toString(36).slice(2, 8).padEnd(4, '0')}`;
  }
  // ★ 说：默认固定 5 题 —— 朗读 3（句子表前 3 句）+ 回答 2（问答表前 2 问）；一种不够由另一种补，都不够就有几题出几题。校对页仍可手动勾选增减
  function speakDefault(sents, qa) {
    const nRead = Math.min(sents.length, 3 + Math.max(0, 2 - qa.length)), nAns = Math.min(qa.length, 5 - nRead);
    return { items: [...sents.map((x, i) => ({ id: 'k' + x.id, ref: x.id, mode: 'read', on: i < nRead })), ...qa.map((x, i) => ({ id: 'k' + x.id, ref: x.id, mode: 'answer', on: i < nAns }))] };
  }
  function adaptWorksheet(src, fileName) {
    if (!src || typeof src !== 'object' || !['worksheet-generator', 'mission-generator'].includes(src.tool)) throw Error('这不是「测试题生成器」导出的 JSON 文件。');  // ★ 新版生成器标记为 mission-generator
    const c = src.ctrls || {}, on = k => c[k] === true || c[k] === 'true', n = (k, d) => { const v = parseInt(c[k], 10); return Number.isFinite(v) && v > 0 ? v : d; };
    const rawWords = (src.words || []).filter(w => String(w.han || '').trim() && w.use !== false);  // ★ 新版：use=false 的词不用
    const words = rawWords.map((w, i) => {
      const han = String(w.han).trim(), given = String(w.py || '').trim();
      return { id: 'w' + i, han, py: given || autoPinyin(han), pyAuto: !given && polyChars(han).length > 0, img: w.img || '', en: String(w.en || '').trim() };
    });
    const sents = (src.sents || []).filter(x => String(x.zh || '').trim()).map((x, i) => ({ id: 's' + i, zh: String(x.zh).trim(), en: String(x.en || '').trim(), ar: String(x.ar || '').trim(), img: x.img || '' }));
    const qa = (src.qa || []).filter(x => String(x.q || '').trim() && String(x.a || '').trim()).map((x, i) => ({ id: 'q' + i, q: x.q.trim(), a: x.a.trim() }));
    const readChoice = (src.readChoice || []).filter(x => String(x.q || '').trim() || String(x.opts || '').trim()).map((x, i) => {
      const options = String(x.opts || '').split(/[｜|]/).map(s => s.trim()).filter(Boolean), answer = parseInt(x.ans, 10) - 1;  // 原表「正确第几项」从 1 开始
      return { id: 'c' + i, q: String(x.q || '').trim(), options, answer: Number.isFinite(answer) ? answer : 0 };
    });
    const readTF = (src.readTF || []).filter(x => String(x.s || '').trim()).map((x, i) => ({ id: 'f' + i, s: x.s.trim(), correct: x.correct !== false }));
    const content = {
      words, sents, qa, readChoice, readTF, passage: String(c.readPassage || '').trim(), transLang: c.transLang === 'ar' ? 'ar' : 'en',
      unscramble: lines(c.unscrSents).map((s, i) => ({ id: 'u' + i, ...segment(s) })),
      fill: lines(c.fillSents).map((s, i) => ({ id: 'b' + i, ...parseMarked(s) })),
      place: lines(c.placeSents).map((s, i) => ({ id: 'p' + i, ...parseMarked(s) })),
      fillExtra: String(c.fillExtra || c.fillDistractors || c.fillDistract || '').split(/\s+/).filter(Boolean)
    };
    const parts = FROM_CTRL.map(([type, t, k]) => ({ type, enabled: on(t), count: k ? n(k, 1) : null }));
    const writeWords = String(c.writeWords || '').split(/\s+/).filter(Boolean);
    if (!writeWords.length && rawWords.some(w => w.write === true)) writeWords.push(...rawWords.filter(w => w.write === true).map(w => String(w.han).trim()));  // ★ 新版：按词表里勾选的“写”
    return {
      id: newId(), title: [c.cfgTitle, c.cfgSub].filter(Boolean).join(' · ') || '未命名测试', unit: Number.isInteger(newUnit) ? newUnit : (Number.isInteger(ctx?.unit) ? ctx.unit : 0),
      source: { tool: src.tool, v: src.v, savedAt: src.savedAt || '', file: fileName || '' }, lang: c.cfgLang || 'en',
      content, read: { parts }, write: { enabled: on('tWrite'), words: writeWords.length ? writeWords : words.map(w => w.han), trace: on('writeTrace') },
      listen: { items: [], optN: Math.max(2, Math.min(6, n('cfgOptN', 4))), plan: LISTEN_CTRL.filter(([, t]) => on(t)).flatMap(([kind, , k]) => {
        const pool = kind === 'qa' ? qa : kind === 'img' ? words.filter(w => w.img) : words;
        return pool.slice(0, n(k, 4)).map(x => ({ kind, ref: x.id }));
      }), want: Object.fromEntries(LISTEN_CTRL.filter(([, t]) => on(t)).map(([kind, , k]) => [kind, n(k, 4)])) },
      speak: speakDefault(sents, qa)
    };
  }

  // ---------- 计数、分值与校对提示 ----------
  function available(t) {
    const c = t.content, lang = c.transLang;
    return {
      words: c.words.length, wordImgs: c.words.filter(w => w.img).length, trans: c.sents.filter(s => s[lang]).length,
      sentImgs: c.sents.filter(s => s.img).length, qa: c.qa.length, unscramble: c.unscramble.length,
      fill: c.fill.reduce((a, x) => a + x.keys.length, 0), place: c.place.reduce((a, x) => a + x.keys.length, 0),
      readChoice: c.readChoice.filter(validChoice).length, readTF: c.readTF.length, meanings: c.words.filter(w => w.en).length
    };
  }
  const validChoice = x => x.q && x.options.length >= 2 && x.answer >= 0 && x.answer < x.options.length;
  function partItems(part, avail) {
    const [, need, scaled] = READ_TYPES[part.type], have = avail[need] || 0;
    if (!part.enabled) return 0;
    if (!scaled) return have;
    return part.type.startsWith('match_') ? Math.min(have, (part.count || 1) * PAIRS_PER_GROUP) : Math.min(have, part.count || 1);
  }
  function counts(t) {
    if (t.kind === 'paper') return paperCounts(t);  // ★ 原卷 PDF
    const avail = available(t);
    return {
      listen: t.listen.items.filter(x => x.ref).length,
      speak: t.speak.items.filter(x => x.on).length,
      read: t.read.parts.reduce((a, p) => a + partItems(p, avail), 0),
      write: t.write.enabled ? t.write.words.length : 0, avail
    };
  }
  function check(t) {
    if (t.kind === 'paper') return paperCheck(t);  // ★ 原卷 PDF
    const out = [], c = t.content, cnt = counts(t), warn = (level, text) => out.push({ level, text });
    const autoPy = c.words.filter(w => w.pyAuto);
    if (autoPy.length) warn('info', `有 ${autoPy.length} 个词语含多音字（浅黄色），拼音是自动标的，请核对：${autoPy.map(w => w.han + '（' + polyChars(w.han).join('、') + '）').join('，')}`);
    c.readChoice.forEach((x, i) => { if (!validChoice(x)) warn('error', `阅读选择第 ${i + 1} 题${!x.q ? '缺少问题' : x.options.length < 2 ? `只有 ${x.options.length} 个选项（选项用「｜」分隔，至少 2 个）` : '的正确答案超出选项范围'}，这题不会出现在测试里。`); });
    if (t.read.parts.find(p => p.type === 'read_tf')?.enabled && c.readTF.length >= 2 && c.readTF.every(x => x.correct === c.readTF[0].correct)) warn('warn', `判断题的答案全部是「${c.readTF[0].correct ? '对' : '错'}」，请确认是否正确。`);
    if (/（[^（）]*）/.test(c.passage)) warn('warn', '阅读短文里带有（）标记，可能是从选词填空复制过来的，学生会看到括号。');
    c.fill.forEach((x, i) => { if (!x.keys.length) warn('warn', `选词填空第 ${i + 1} 句没有用（）标出问题词，不会出题。`); });
    c.place.forEach((x, i) => { if (!x.keys.length) warn('warn', `词语归位第 ${i + 1} 句没有用（）标出归位词，不会出题。`); });
    c.unscramble.forEach((x, i) => { if (x.tokens.length < 2) warn('warn', `连词成句第 ${i + 1} 句只有 ${x.tokens.length} 个词块，请在下方用空格分开词块。`); });
    t.read.parts.forEach(p => {
      if (!p.enabled) return; const [label, need] = READ_TYPES[p.type];
      if (!cnt.avail[need] && !(p.type === 'read_choice' && c.readChoice.length)) warn('warn', `已勾选「${label}」，但没有可用内容${need.endsWith('Imgs') ? '（需要图片）' : need === 'trans' ? `（句子缺少${c.transLang === 'ar' ? '阿拉伯语' : '英语'}翻译）` : ''}。`);
    });
    const missingWrite = t.write.words.filter(w => !/^[㐀-鿿]+$/.test(w));
    if (t.write.enabled && missingWrite.length) warn('warn', `书写词语「${missingWrite.join('、')}」含有非汉字字符，笔顺测验无法使用。`);
    const plan = t.listen.plan;
    if (Array.isArray(plan) && t.listen.want) for (const [kind, need] of Object.entries(t.listen.want)) {
      const got = plan.filter(p => p.kind === kind).length;
      if (got < need) warn('warn', `原卷「${LISTEN_TYPES[kind]}」要 ${need} 题，但只有 ${got} 题可用${kind === 'img' ? '（词语需要带图片）' : kind === 'qa' ? '（问答不够）' : ''}。`);
    }
    for (const [key, name] of SECTIONS) if (!cnt[key]) {
      if (key !== 'listen') warn('warn', `「${name}」部分目前没有题目，这一项将不计分。`);
      else if (Array.isArray(plan) && !plan.length) warn('info', '原卷没有勾选听力题，听力部分不出题，这一项不计分。');
      else warn('info', '听力部分还没有录音：点「🔊 自动生成录音」，或上传按内容命名的录音。');
    }
    t.listen.items.filter(x => !x.ref).forEach(x => warn('warn', `录音「${x.audio}」没有配对到词语或句子，请在听力部分手动选择。`));
    const size = new Blob([JSON.stringify(t)]).size;
    if (size > 6_000_000) warn('warn', `测试文件约 ${(size / 1e6).toFixed(1)}MB，图片较多，接近 8MB 上限。`);
    return out;
  }

  // ---------- 界面 ----------
  function setMessage(text, error = false) { message = text; messageError = error; }
  function changed() { dirty = true; paint(); }
  const refText = ref => { const c = cur.content; const w = c.words.find(x => x.id === ref); if (w) return w.han; const s = c.sents.find(x => x.id === ref); if (s) return s.zh; const q = c.qa.find(x => x.id === ref); return q ? q.q : ''; };
  function matchAudio(name) {
    const stem = norm(name.replace(AUDIO_EXT, '')); if (!stem) return '';
    const c = cur.content;
    return (c.words.find(w => norm(w.han) === stem) || c.sents.find(s => norm(s.zh) === stem) || c.qa.find(q => norm(q.q) === stem) || c.words.find(w => norm(w.py) === stem) || {}).id || '';
  }
  async function refreshList() { try { list = await api('/api/tests'); } catch (e) { setMessage(e.message, true); } }
  function confirmLeave() { return !dirty || confirm('当前测试有未保存的修改，确定放弃吗？'); }
  async function openTest(id) {
    if (!confirmLeave()) return paint();
    busy = true; paint();
    try { cur = id ? await api('/api/test?id=' + encodeURIComponent(id)) : null; dirty = false; results = null; speakGrades = {}; step = null; pre = null; setMessage(''); } catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  // ★ 拖拽：把文件从访达直接拖进来
  function dropTarget(el, accept, onFiles, wrong) {
    let depth = 0;
    el.addEventListener('dragenter', e => { e.preventDefault(); depth++; el.classList.add('ot-drag'); });
    el.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    el.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; el.classList.remove('ot-drag'); } });
    el.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); depth = 0; el.classList.remove('ot-drag');
      const files = [...(e.dataTransfer.files || [])].filter(accept);
      if (files.length) onFiles(files); else { setMessage(wrong, true); paint(); } });
    return el;
  }
  const isJson = f => /\.json$/i.test(f.name) || f.type === 'application/json';
  const isAudio = f => /^(audio|video)\//.test(f.type) || /\.(mp3|m4a|aac|wav|ogg|webm|mov|mp4|m4v)$/i.test(f.name);
  async function importFile(file) {
    if (!file || !confirmLeave()) return;
    try { cur = adaptWorksheet(JSON.parse(await file.text()), file.name); dirty = true; pdfDraft = null; step = 1; pre = null; results = null; setMessage(`已导入「${file.name}」。请按下面的提示校对，确认后点右上角「保存」。`); }
    catch (e) { setMessage(e instanceof SyntaxError ? '文件不是有效的 JSON。' : e.message, true); return paint(); }
    paint(); await autoListen(false);  // ★ 导入后自动生成听力录音
  }
  async function saveTest() {
    busy = true; paint();
    try { await api('/api/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cur) }); dirty = false; await refreshList(); setMessage(`已保存「${cur.title}」。`); }
    catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  // ★ 撤回某个班的发布：斑斓上删掉这份试卷（学生不能再进入；该班已交的成绩一并删除）
  async function unpublish(name) {
    const code = codeFor(name); if (!code || !cur) return;
    if (!await window.niceConfirm(`从 ${name} 撤回《${cur.title}》？\n\n学生将不能再进入这份测试，斑斓上这个班的作答记录也会一并删除。已经写进成绩表 的分数不受影响。`)) return;
    busy = true; setMessage(`正在从 ${name} 撤回…`); paint();
    try { await worker('DELETE', `/exams/${code}/${cur.id}`); const p = { ...(cur.published || {}) }; delete p[code]; cur.published = p; await quietSave(); results = null; setMessage(`已从 ${name} 撤回。`); }
    catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  async function deleteTest(target) {
    const tg = target && typeof target.id === 'string' ? target : cur, isCur = !!cur && cur.id === tg.id;
    const codes = Object.keys(tg.published || {});
    if (!await window.niceConfirm(`删除测试「${tg.title}」（${UNITS[tg.unit] || ''}）？${codes.length ? `\n\n它已发布到 ${codes.map(classOfCode).join('、')}，会同时从斑斓撤回，学生不能再进入，斑斓上的作答记录也会删除。已经写进成绩表 的分数，下一步会问你要不要一起清掉。` : ''}\n\n本机文件会移到「在线测试/已删除」文件夹，需要时可以找回。`)) return;
    busy = true; paint();
    // ★ 删测试前：问要不要把这份测试写进成绩表 的分数一起清掉（重考时不会再跟旧分数冲突）
    const toClear = [];
    if (codes.length) {
      try { if (!link) await loadLink();
        for (const code of codes) { const r = await worker('GET', `/exams/${code}/${tg.id}/results`); const ids = (r.students || []).filter(x => x.attempts.length || (x.recordings || []).length).map(x => x.studentCode); if (ids.length) toClear.push({ cls: classOfCode(code), ids }); } }
      catch (e) { /* 拿不到成绩就不清，照常删 */ }
    }
    let clearIt = false;
    if (toClear.length && Number.isInteger(tg.unit)) {
      busy = false; paint();
      clearIt = await window.niceConfirm(`同时清掉 Excel 里这份测试的分数吗？\n\n${toClear.map(x => `• ${x.cls}：${x.ids.length} 名学生`).join('\n')}\n\n会清空他们在 ${UNITS[tg.unit]} 的听、说、认读、书写分数。清之前会自动备份 Excel。`, { ok: '清掉分数', cancel: '不清，保留分数', danger: true });
      busy = true; paint();
    }
    if (clearIt) {
      try { for (const x of toClear) await api('/api/exam-scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ class: x.cls, unit: tg.unit, rows: x.ids.map(id => ({ id })), clear: true }) }); }
      catch (e) { setMessage('清分数失败，测试没有删除：' + e.message, true); busy = false; return paint(); }
    }
    if (codes.length) {
      try { if (!link) await loadLink(); for (const code of codes) await worker('DELETE', `/exams/${code}/${tg.id}`); }
      catch (e) { setMessage('从斑斓撤回失败，测试没有删除：' + e.message, true); busy = false; return paint(); }
    }
    try { await api('/api/test-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: tg.id }) }); if (isCur) { cur = null; dirty = false; step = null; pre = null; results = null; newUnit = tg.unit; } browseUnit = tg.unit; await refreshList(); strayExams = null; setMessage(`已删除「${tg.title}」。${clearIt ? 'Excel 里的分数也已清掉。' : ''}`); }
    catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  // ★ 听力自动朗读：照原卷的听力题生成录音（导入时记下的 plan）；旧测试没有 plan 时仍按 6 词 + 4 句
  async function autoListen(manual) {
    if (!cur) return;
    const c = cur.content, plan = cur.listen.plan, keyOf = x => kindOf(x) + '|' + x.ref, has = new Set(cur.listen.items.filter(x => x.ref).map(keyOf));
    let picks;
    if (Array.isArray(plan)) {
      if (!plan.length) { if (manual) { setMessage('原卷没有听力题，不需要录音。'); paint(); } return; }
      picks = plan.filter(p => !has.has(keyOf(p))).map(p => ({ ...p, text: refText(p.ref) })).filter(p => p.text);
      if (!picks.length) { if (manual) { setMessage('原卷的听力题都已经有录音了。'); paint(); } return; }
    } else {
      picks = [...c.words.filter(w => !has.has('word|' + w.id)).slice(0, 6), ...c.sents.filter(s => !has.has('sent|' + s.id)).slice(0, 4)].map(x => ({ ref: x.id, text: x.han || x.zh }));
      if (!picks.length) { if (manual) { setMessage('词语和句子都已经有录音了。'); paint(); } return; }
    }
    busy = true; setMessage(`正在生成 ${picks.length} 段朗读录音…`); paint();
    try {
      const r = await api('/api/test-tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: cur.id, texts: [...new Set(picks.map(p => p.text))] }) });
      let n = 0;
      picks.forEach((p, i) => { const x = r.saved.find(y => y.text === p.text); if (!x) return; n++;
        cur.listen.items.push({ id: 'a' + Date.now().toString(36) + i, audio: x.name, ref: p.ref, ...(p.kind ? { kind: p.kind } : {}), tts: true }); });
      dirty = true; setMessage(r.browser ? `已标好 ${n} 个朗读项：学生答题时，由他的手机或电脑自带的中文语音朗读。可以点「🔊 朗读」试听，不要的点「移除」。` : `已用「${r.voice}」生成 ${n} 段录音并自动配对。请试听，不要的点「移除」。`);  // ★ 线上版：浏览器自带语音
    } catch (e) { setMessage('自动朗读：' + e.message, true); }
    busy = false; paint();
  }
  async function uploadAudio(files) {
    busy = true; const done = [], failed = [];
    for (const file of files) {
      setMessage(`正在上传录音 ${done.length + failed.length + 1}/${files.length}…`); paint();
      try {
        if (!UPLOAD_EXT.test(file.name)) throw Error('格式不支持');
        if (VIDEO_EXT.test(file.name)) { setMessage(`正在从视频里取出声音：${file.name}（可能要几十秒）…`); paint(); }  // ★ MOV 等视频自动转成 m4a
        const saved = await api(`/api/test-audio?id=${encodeURIComponent(cur.id)}&name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
        const name = saved.name || file.name;
        const existing = cur.listen.items.find(x => x.audio === name);
        if (existing) existing.ref = existing.ref || matchAudio(name);
        else cur.listen.items.push({ id: 'a' + Date.now().toString(36) + done.length, audio: name, ref: matchAudio(name) });
        done.push(name);
      } catch (e) { failed.push(`${file.name}（${e.message}）`); }
    }
    busy = false; dirty = true;
    const matched = cur.listen.items.filter(x => done.includes(x.audio) && x.ref).length;
    setMessage(`已上传 ${done.length} 个录音，自动配对 ${matched} 个。${failed.length ? '未上传：' + failed.join('、') : ''}`, !!failed.length); paint();
  }

  // ═════════ ★ 原卷 PDF（项目组 Performance Task / Pop Quiz）：照原卷出题，老师只点答案 ═════════
  const isPdf = f => /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
  const HANRE = /[㐀-鿿]/;
  const isRt = o => Array.isArray(o) && o.length > 0 && o.some(x => Array.isArray(x)) && o.every(x => (Array.isArray(x) && typeof x[0] === 'string') || (x && x.blank));  // ★ 一句话：[字, 拼音] 的数组（词库、句型这种「一组句子」不算）
  const rtText = rt => (rt || []).map(x => Array.isArray(x) ? x[0] : '（　）').join('');
  const RT = rt => h('span', { class: 'pp-rt' }, (rt || []).map(x => Array.isArray(x) ? (x[1] ? h('ruby', {}, x[0], h('rt', {}, x[1])) : x[0]) : h('span', { class: 'pp-blank' }, '（　）')));
  // 原卷没标拼音的字（极少数），用拼音库按整句补上
  function fillPinyin(d) {
    const walk = o => {
      if (isRt(o)) {
        const miss = o.filter(x => Array.isArray(x) && HANRE.test(x[0]) && !x[1]); if (!miss.length || !window.pinyinPro) return;
        const chars = o.filter(x => Array.isArray(x) && HANRE.test(x[0]));
        try { const py = window.pinyinPro.pinyin(chars.map(x => x[0]).join(''), { type: 'array' }); chars.forEach((x, i) => { if (!x[1] && py[i]) x[1] = py[i]; }); } catch {}
        return;
      }
      if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') Object.values(o).forEach(walk);
    };
    walk(d);
  }
  // 默写答案推荐：按拼音（+英文意思）在 HSK 词表里找，整词优先，找不到就逐字
  let pyIndex = null;
  function suggestWord(py, en) {
    try {
      if (!pyIndex) {
        pyIndex = { exact: {}, bare: {} };
        const add = (w, p, e, l) => { const k = String(p || '').replace(/\s+/g, '').toLowerCase(); if (!k) return; const x = { w, e: e || '', l: +l || 9 }; (pyIndex.exact[k] ||= []).push(x); const b = k.normalize('NFD').replace(/[̀-ͯ]/g, ''); (pyIndex.bare[b] ||= []).push(x); };
        if (typeof VOCAB_DICT !== 'undefined') for (const [w, v] of Object.entries(VOCAB_DICT)) add(w, v.p, v.e, v.l);
        if (typeof HSK_DICT !== 'undefined') for (const [w, v] of Object.entries(HSK_DICT)) add(w, v.p, '', v.l);
      }
      const syl = String(py || '').trim().split(/\s+/).filter(Boolean); if (!syl.length) return '';
      const words = String(en || '').toLowerCase().match(/[a-z]+/g) || [];
      const fit = x => words.filter(wd => wd.length > 2 && x.e.toLowerCase().includes(wd)).length;  // 英文意思对得上几个词
      const FREQ = '的一是不了在人有我他这个们中来上大为和国地到以说时要就出会可也你对生能而子那得于着下自之年过发后作里用道行所然家种事成方多经么去法学如都同现当没动面起看定天分还进好小部其些主样理心她本前开但因只从想实';  // 最常用的字排前面
      const freq = x => { const i = FREQ.indexOf(x.w[0]); return i < 0 ? 999 : i; };
      const pick = list => list.slice().sort((a, b) => fit(b) - fit(a) || a.l - b.l || a.w.length - b.w.length || freq(a) - freq(b))[0];
      let out = '', i = 0;
      while (i < syl.length) {
        let hit = null;
        for (let j = syl.length; j > i && !hit; j--) {
          const k = syl.slice(i, j).join('').toLowerCase(), b = k.normalize('NFD').replace(/[̀-ͯ]/g, '');
          const list = (pyIndex.exact[k] || []).filter(x => [...x.w].length === j - i);
          const loose = j - i === 1 ? (pyIndex.bare[b] || []).filter(x => [...x.w].length === 1) : [];  // 声调变了（不 bú）的单字
          const best = list.length ? pick(list) : null;
          if (best && (j - i === 1 || fit(best) > 0 || best.l <= 3)) hit = { w: best.w, n: j - i }; else if (loose.length) hit = { w: pick(loose).w, n: 1 };  // 整词意思对不上又很生僻（不适）：拆开逐字找
        }
        if (!hit) return '';
        out += hit.w; i += hit.n;
      }
      return out;
    } catch { return ''; }
  }
  function paperTest(d, file) {
    const ab = (String(file).match(/^([AB])[_\s-]/) || [])[1];
    return { id: newId(), kind: 'paper', title: (d.title || String(file).replace(/\.pdf$/i, '')) + (ab ? ` · ${ab} 卷` : ''),
      unit: Number.isInteger(newUnit) ? newUnit : (Number.isInteger(ctx?.unit) ? ctx.unit : 0), source: { tool: 'pdf-paper', file }, lang: 'en', paper: d,
      // 下面是生成器测试的空壳字段，让通用代码不出错
      content: { words: [], sents: [], qa: [], readChoice: [], readTF: [], passage: '', transLang: 'en', unscramble: [], fill: [], place: [], fillExtra: [] },
      read: { parts: [] }, write: { enabled: false, words: [], trace: false }, listen: { items: [], optN: 2, plan: [], want: {} }, speak: { items: [] } };
  }
  async function importPaper(file) {
    if (!file || !confirmLeave()) return;
    busy = true; setMessage(`正在读取「${file.name}」…`); paint();
    try {
      const lib = window.pdfjsLib; if (!lib || !window.PdfPaper) throw Error('PDF 组件没有加载，请完全退出星星榜后重新打开。');
      lib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
      const buf = new Uint8Array(await file.arrayBuffer());
      const d = PdfPaper.parse(await PdfPaper.extract(lib, buf.slice()));
      if (!d.listen.items.length && !d.read.parts.length && !d.write.parts.length) throw Error('没有认出试卷结构。目前认识两种 PDF：项目组 Performance Task（Part 1 Listening … Part 4 Writing）和测试题生成器导出的练习卷（一、听录音… 二、… ）。别的格式请把 PDF 发给 Claude 加上。');
      setMessage('正在裁剪图片…'); paint();
      const doc = await lib.getDocument({ data: buf.slice() }).promise, S = 4, pages = [];  // ★ 4 倍分辨率裁图，图片更清楚
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i), vp = pg.getViewport({ scale: S }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: g, viewport: vp }).promise; pages.push(c);
      }
      const crop = r => { const c = document.createElement('canvas'); c.width = Math.max(8, Math.round(r.w * S) - 2); c.height = Math.max(8, Math.round(r.h * S) - 2); c.getContext('2d').drawImage(pages[r.p], r.x * S + 1, r.y * S + 1, c.width, c.height, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.9); };
      const walk = o => { if (Array.isArray(o)) return o.forEach(walk); if (o && typeof o === 'object') for (const k of Object.keys(o)) { const v = o[k]; if (k === 'img' && v && typeof v === 'object') o[k] = crop(v); else walk(v); } };
      walk(d); fillPinyin(d);
      // ★ 练习卷连线：左边汉字的拼音和右边拼音对得上，就先帮老师连好（黄色提示确认）
      const bare = x => String(x || '').toLowerCase().replace(/\s+/g, '');
      for (const p of d.read.parts) if (p.kind === 'match') for (const it of p.items) for (const l of it.left) {
        let py = ''; try { py = window.pinyinPro ? window.pinyinPro.pinyin(rtText(l.rt), { type: 'array' }).join('') : ''; } catch {}
        const r = it.right.find(r => bare(r.text) === bare(py)); if (r) { it.answer[l.k] = r.k; it.suggested = true; }
      }
      setMessage('正在准备书写题（推荐答案、数笔画）…'); paint();
      for (const p of d.write.parts) for (const it of p.items) {
        if (p.kind === 'write') { it.word = suggestWord(it.py, it.en); it.suggested = !!it.word; }
        if (p.kind === 'strokes') { const sd = await strokeData(it.char); const n = sd[it.char] && sd[it.char].strokes ? sd[it.char].strokes.length : 0; if (n) { it.answer = n; it.suggested = true; } }
      }
      cur = paperTest(d, file.name); dirty = true; pdfDraft = null; step = 1; pre = null; results = null; speakGrades = {};
      const warn = d.warnings.length ? ` 注意：${d.warnings.join('；')}` : '';
      setMessage(`已导入「${file.name}」。点出下面黄色题目的答案，上传听力录音，再保存。${warn}`, !!warn);
    } catch (e) { setMessage('读取 PDF 失败：' + e.message, true); }
    busy = false; paint();
  }
  async function uploadPaperAudio(file) {
    if (!file) return;
    busy = true; setMessage(VIDEO_EXT.test(file.name) ? `正在从视频里取出声音：${file.name}（可能要几十秒）…` : `正在上传录音：${file.name}…`); paint();
    try {
      if (!UPLOAD_EXT.test(file.name)) throw Error('格式不支持');
      const saved = await api(`/api/test-audio?id=${encodeURIComponent(cur.id)}&name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
      cur.paper.listen.audio = saved.name || file.name; dirty = true; setMessage(`听力录音已上传：${cur.paper.listen.audio}。学生在听力部分最上面可以反复播放。`);
    } catch (e) { setMessage('录音上传失败：' + e.message, true); }
    busy = false; paint();
  }
  const paperItems = d => ({ listen: d.listen.items, speak: d.speak.items, read: d.read.parts.flatMap(p => p.items), write: d.write.parts.flatMap(p => p.items) });
  function paperCounts(t) { const it = paperItems(t.paper); return { listen: it.listen.length, speak: it.speak.length, read: it.read.length, write: it.write.length, avail: {} }; }
  function paperCheck(t) {
    const out = [], warn = (level, text) => out.push({ level, text });
    const { missing } = PdfPaper.toExam(JSON.parse(JSON.stringify(t.paper)));
    if (missing.length) warn('error', `还有 ${missing.length} 题没点答案（下面黄色的题）。`);
    if (t.paper.listen.items.length && !t.paper.listen.audio) warn('warn', '听力还没上传录音。');
    const sug = paperItems(t.paper).write.filter(x => x.suggested);
    if (sug.length) warn('info', '书写答案是自动推荐的，看一眼对不对。');
    if ((t.paper.warnings || []).length) warn('warn', '导入提醒：' + t.paper.warnings.join('；'));
    return out;
  }
  // 校对页：每道题点出正确答案（绿色＝已定）
  let paperOpened = null;
  function paperReview(t) {
    const d = t.paper, nodes = [], sp = d.srcPoints || {}, cnt = paperCounts(t);
    const pick = (cur, k, set, label) => h('button', { type: 'button', class: 'pp-opt' + (cur === k ? ' on' : ''), onclick: () => { set(k); changed(); } }, label);
    const row = (done, ...kids) => h('div', { class: 'pp-row' + (done ? '' : ' need') }, ...kids);
    const thumb = src => src ? h('img', { class: 'pp-img', src }) : null;
    if (paperOpened !== t.id) { paperOpened = t.id; ['listen', 'read', 'write'].forEach(k => collapsed.delete(k)); }  // ★ 导入后直接展开要点答案的部分
    nodes.push(h('p', { class: 'records-note' }, `📄 ${t.source.file} · 原卷 听${sp.listen || '?'} 说${sp.speak || '?'} 读${sp.read || '?'} 写${sp.write || '?'} → 按 Excel 换算 听10 说10 认读15 书写15`));
    const issues = paperCheck(t);
    if (issues.length) nodes.push(h('ul', { class: 'ot-issues' }, issues.map(x => h('li', { class: 'ot-' + x.level }, x.text))));
    // 听
    const audioIn = h('input', { type: 'file', accept: 'audio/*,video/*,.mp3,.m4a,.aac,.wav,.ogg,.webm,.mov,.mp4,.m4v', hidden: true, onchange: e => { uploadPaperAudio(e.target.files[0]); e.target.value = ''; } });
    nodes.push(section('listen', '听', 10, cnt.listen,
      h('div', { class: 'pp-audio' }, dropTarget(h('label', { class: 'ot-button', title: '也可以把录音文件直接拖到这个按钮上' }, d.listen.audio ? '🎧 换一个录音…（可拖入）' : '🎧 上传听力录音…（可拖入，.MOV 也行）', audioIn), isAudio, f => uploadPaperAudio(f[0]), '请拖入录音或视频文件。'),
        d.listen.audio ? h('audio', { controls: true, preload: 'none', src: `/test-audio?id=${encodeURIComponent(t.id)}&name=${encodeURIComponent(d.listen.audio)}` }) : h('span', { class: 'ot-error' }, '还没有录音')),
      h('p', { class: 'records-note' }, '整段录音放在听力部分最上面，学生可以反复听。听一遍，点出每题的正确答案。'),
      d.listen.items.map(it => row(!!it.answer, h('span', { class: 'pp-n' }, `(${it.n})`), it.opts.map(o => pick(it.answer, o.k, v => it.answer = v, [h('b', {}, o.k + ' '), o.img ? thumb(o.img) : RT(o.rt)]))))));
    // 说
    nodes.push(section('speak', '说', 10, cnt.speak,
      h('p', { class: 'records-note' }, d.speak.items.length ? '学生看图、照句型录一段话（最长 2 分钟）；你在「成绩」里听录音给档位。' : '这份卷子没有口语题，「说」不计分。'),
      d.speak.items.map(it => h('div', { class: 'pp-row' }, thumb(it.img), h('div', {}, h('b', {}, 'Sentence Patterns'), it.patterns.map(p => h('div', {}, RT(p))))))));
    // 认读
    nodes.push(section('read', '认读', 15, cnt.read, d.read.parts.map(p => h('div', { class: 'pp-part' },
      h('h4', {}, p.title, p.srcPoints ? h('small', {}, `（原卷 ${p.srcPoints} 分）`) : null),
      p.kind === 'fill' ? h('div', { class: 'pp-bank' }, '词库：', p.bank.map(b => h('span', { class: 'ot-chip' }, RT(b)))) : null,
      (p.kind === 'tf' || p.kind === 'choice') && p.passage && p.passage.length ? h('div', { class: 'pp-passage' }, p.passage.map(l => h('div', {}, RT(l)))) : null,
      p.items.map(it => {
        if (p.kind === 'fill') {
          const blanks = it.rt.filter(x => x && x.blank).map(x => x.blank); it.answer = it.answer || {};
          return row(blanks.every(b => it.answer[b]), h('span', { class: 'pp-n' }, it.n + '.'), h('span', { class: 'pp-sent' }, it.rt.map(x => x && x.blank
            ? h('select', { class: 'pp-sel' + (it.answer[x.blank] ? ' on' : ''), onchange: e => { it.answer[x.blank] = e.target.value; changed(); } }, h('option', { value: '' }, '选词'), p.bank.map(b => { const w = rtText(b); return h('option', { value: w, selected: it.answer[x.blank] === w }, w); }))
            : Array.isArray(x) ? (x[1] ? h('ruby', {}, x[0], h('rt', {}, x[1])) : x[0]) : '')));
        }
        if (p.kind === 'choice') return row(!!it.answer, h('span', { class: 'pp-n' }, `(${it.n})`), it.prompt.img ? thumb(it.prompt.img) : h('span', { class: 'pp-sent' }, RT(it.prompt.rt)), it.opts.map(o => pick(it.answer, o.k, v => it.answer = v, [h('b', {}, o.k + ' '), RT(o.rt)])));
        if (p.kind === 'match') return h('div', {}, it.left.map(l => row(!!(it.answer || {})[l.k], h('span', { class: 'pp-sent' }, RT(l.rt)), ' → ', it.right.map(r => pick((it.answer || {})[l.k], r.k, v => { it.answer = { ...(it.answer || {}), [l.k]: v }; it.suggested = false; }, [h('b', {}, r.k + ' '), r.text])))), it.suggested ? h('small', {}, '（按拼音自动连好的，看一眼对不对）') : null);
        if (p.kind === 'order') { const toks = it.tokens.map(rtText), ok = it.answer && [...String(it.answer).replace(/[\s，。！？,.!?、]/g, '')].sort().join('') === [...toks.join('')].sort().join('');
          return row(ok, h('span', { class: 'pp-n' }, it.n + '.'), it.tokens.map(t => h('span', { class: 'ot-chip' }, RT(t))), ' 正确句子：', h('input', { type: 'text', class: 'pp-word', value: it.answer || '', placeholder: '按顺序打出整句', onchange: e => { it.answer = e.target.value.trim(); changed(); } }), it.answer && !ok ? h('small', { class: 'ot-error' }, '要用到上面所有的词，每个一次') : null); }
        if (p.kind === 'tf') return row(!!it.answer, h('span', { class: 'pp-n' }, `(${it.n})`), h('span', { class: 'pp-sent' }, RT(it.rt)), pick(it.answer, 'T', v => it.answer = v, '✓ True'), pick(it.answer, 'F', v => it.answer = v, '✗ False'));
        return null;
      })))));
    // 书写
    nodes.push(section('write', '书写', 15, cnt.write, d.write.parts.map(p => h('div', { class: 'pp-part' },
      h('h4', {}, p.title, p.srcPoints ? h('small', {}, `（原卷 ${p.srcPoints} 分）`) : null),
      p.items.map(it => p.kind === 'strokes'
        ? row(Number.isInteger(it.answer) && it.answer > 0, h('span', { class: 'pp-big' }, it.char), '笔画数：', h('input', { type: 'number', min: 1, max: 30, class: 'pp-num' + (it.suggested ? ' pp-sug' : ''), value: it.answer || '', onchange: e => { const v = parseInt(e.target.value, 10); it.answer = v > 0 ? v : null; it.suggested = false; changed(); } }), it.suggested ? h('small', {}, '（按笔顺数据自动算的）') : null)
        : row(!!it.word && [...it.word].every(c => HANRE.test(c)), h('span', { class: 'pp-sent' }, RT(it.before), h('span', { class: 'pp-wpy' }, it.py), RT(it.after)), it.en ? h('small', { class: 'pp-en' }, it.en) : null,
          '答案：', h('input', { type: 'text', class: 'pp-word' + (it.suggested ? ' pp-sug' : ''), value: it.word || '', placeholder: '要写的汉字', onchange: e => { it.word = e.target.value.replace(/\s+/g, ''); it.suggested = false; changed(); } }),
          it.suggested ? h('small', {}, '（推荐，请确认）') : null))))));
    return nodes;
  }

  // ═════════ ★ 第 2 期：发布到斑斓 · 二维码 · 拉取成绩 · 口语评分 ═════════
  const WORKER = () => (window.BANLAN_API_BASE || 'https://banlan-api.bruce-wu9207.workers.dev');
  const SPEAK_LEVELS = [[10, '流利准确'], [8, '基本正确'], [6, '需要提示'], [3, '只说出一部分'], [0, '没有作答']];
  let ctx = { className: '', students: [] }, typedUser = '', link = null, banlanClasses = null, results = null, speakGrades = {}, recUrls = {};
  async function loadLink() { try { link = await api('/api/banlan-link'); } catch { link = { username: '', token: '', classes: {} }; } }
  async function saveLink() { await api('/api/banlan-link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(link) }); }
  async function worker(method, path, body, raw) {
    const headers = { Authorization: 'Bearer ' + link.token };
    if (body !== undefined && !raw) headers['Content-Type'] = 'application/json';
    // ★ 等待上限：普通请求 20 秒，上传/发布 90 秒；没回音（网络断一下）自动再试一次
    const limit = raw || method === 'PUT' ? 90000 : 20000;
    let r;
    for (let tries = 0; ; tries++) {
      const ac = new AbortController(), timer = setTimeout(() => ac.abort(), limit);
      try { r = await fetch(WORKER() + '/api' + path, { method, headers, body: body === undefined ? undefined : raw ? body : JSON.stringify(body), signal: ac.signal }); break; }
      catch (e) { if (tries >= 1) throw Error(e.name === 'AbortError' ? `斑斓服务器 ${limit / 1000} 秒没有回应，请稍后再试。` : '连不上斑斓服务器，请检查网络。'); }
      finally { clearTimeout(timer); }
    }
    if (r.status === 429) throw Error('斑斓服务器正忙（同一网络请求太多），请等一分钟再试。');
    if (r.status === 401) { link.token = ''; await saveLink(); throw Error('斑斓登录已过期，请重新登录。'); }
    const type = r.headers.get('content-type') || '';
    if (!type.includes('json')) { if (!r.ok) throw Error('斑斓服务器错误 ' + r.status); return r.blob(); }
    const data = await r.json(); if (!r.ok) throw Error(data.error || '斑斓服务器错误 ' + r.status); return data;
  }
  async function banlanLogin(username, password) {
    let r; try { r = await fetch(WORKER() + '/api/teacher/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }); }
    catch { throw Error('连不上斑斓服务器，请检查网络。'); }
    const d = await r.json(); if (!r.ok) throw Error(d.error || '登录失败');
    link = { ...link, username, token: d.token }; await saveLink(); banlanClasses = null;
  }

  async function loadBanlanClasses() { banlanClasses = (await worker('GET', '/classes')).classes || []; }

  // ─── 生成试卷：题目给学生，答案只给 Worker ───
  const rk = () => Math.random().toString(36).slice(2, 8);
  const shuffled = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const others = (pool, self, n) => shuffled([...new Set(pool)].filter(x => x !== self)).slice(0, n);
  // ★ 听力选项：读音一样的不能同时出现（不看声调，比如 他/她 tā），否则学生听了也分不出来
  const soundOf = text => { try { return window.pinyinPro ? window.pinyinPro.pinyin(String(text).replace(/[^\u4e00-\u9fff]/g, ''), { toneType: 'none', type: 'array' }).join('') : String(text); } catch { return String(text); } };
  const othersBySound = (pool, self, n) => { const me = soundOf(self), seen = new Set([me]);
    return shuffled([...new Set(pool)].filter(x => x !== self)).filter(x => { const k = soundOf(x); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, n); };
  const chunk = (list, size, max) => { const out = []; for (let i = 0; i < list.length && out.length < max; i += size) out.push(list.slice(i, i + size)); return out; };
  async function strokeData(chars) {
    const out = {};
    try { Object.assign(out, await api('/api/strokes?c=' + encodeURIComponent([...new Set(chars)].join('')))); } catch {}
    for (const ch of new Set(chars)) {
      if (out[ch]) continue;
      try { const r = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(ch)}.json`); if (r.ok) out[ch] = await r.json(); } catch {}
    }
    return out;
  }
  async function buildExam(t) {
    if (t.kind === 'paper') {  // ★ 原卷 PDF：照原卷出题，答案是老师在校对里点的
      const { exam, missing } = PdfPaper.toExam(JSON.parse(JSON.stringify(t.paper)));
      if (missing.length) throw Error(`还有 ${missing.length} 题没定答案：${missing.slice(0, 6).join('、')}${missing.length > 6 ? ' 等' : ''}。请回到「② 校对」点出正确答案。`);
      const ws = exam.paper.sections.find(s => s.key === 'write');
      if (ws) { const sd = await strokeData(ws.items.filter(i => i.type === 'write').map(i => i.word).join('')); for (const i of ws.items) if (i.type === 'write') i.strokes = Object.fromEntries([...i.word].filter(c => sd[c]).map(c => [c, sd[c]])); }
      exam.paper.title = t.title;
      return { title: t.title, unit: t.unit, maxAttempts: 2, ...exam };
    }
    const c = t.content, key = {}, sec = { listen: [], speak: [], read: [], write: [] }; let n = 0;
    const add = (s, item, answer) => { item.id = ({ listen: 'L', speak: 'K', read: 'R', write: 'W' })[s] + (++n); sec[s].push(item); if (answer !== undefined) key[item.id] = answer; };
    const opt = text => ({ k: rk(), text }), optImg = img => ({ k: rk(), img });
    const nWrong = Math.max(1, (t.listen.optN || 4) - 1);
    for (const x of t.listen.items.filter(x => x.ref)) {
      const kind = kindOf(x), w = c.words.find(v => v.id === x.ref), s = c.sents.find(v => v.id === x.ref), q = c.qa.find(v => v.id === x.ref);
      // ★ 选项照原卷：听问题选回答，选项按问答表的先后固定排列
      let pool, rightVal, make;
      if (kind === 'img' && w && w.img) { pool = c.words.filter(v => v.img).map(v => v.img); rightVal = w.img; make = optImg; }
      else if (kind === 'qa' && q) { pool = c.qa.map(v => v.a); rightVal = q.a; make = opt; }  // 听问题，选正确的回答
      else if (w) { pool = c.words.map(v => v.han); rightVal = w.han; make = opt; }
      else if (s) { pool = c.sents.map(v => v.zh); rightVal = s.zh; make = opt; }
      else continue;
      const picked = [rightVal, ...(make === optImg ? others(pool, rightVal, nWrong) : othersBySound(pool, rightVal, nWrong))];
      const keep = kind === 'qa';  // 问答：跟原卷一样固定顺序；词语、图片：正确项总在前面会被猜出，所以仍打乱
      const ordered = keep ? picked.slice().sort((a, b) => pool.indexOf(a) - pool.indexOf(b)) : shuffled(picked);
      const options = ordered.map(make), right = options[ordered.indexOf(rightVal)];
      add('listen', { type: 'choice', ...(keep ? { fixedOrder: true } : {}), prompt: { audio: x.audio }, options }, right.k);
    }
    for (const x of t.speak.items.filter(x => x.on)) { const s = c.sents.find(v => v.id === x.ref);
      add('speak', { type: 'speak', mode: x.mode, text: refText(x.ref), ...(s && s.en ? { en: s.en } : {}), ...(s && s.ar ? { ar: s.ar } : {}) }); }
    const avail = available(t), lang = c.transLang;
    const matchPairs = (pairs, count) => chunk(pairs, PAIRS_PER_GROUP, count || 1).forEach(g => {
      const left = [], right = [], ans = {};
      g.forEach(([a, b]) => { const l = { k: rk(), ...a }, r = { k: rk(), ...b }; left.push(l); right.push(r); ans[l.k] = r.k; });
      add('read', { type: 'match', left, right }, ans);
    });
    for (const p of t.read.parts.filter(p => p.enabled && partItems(p, avail) > 0)) {
      const before = sec.read.length;  // ★ 题型等权：本题型新增的题目都标上 group
      if (p.type === 'match_pinyin') matchPairs(c.words.map(w => [{ text: w.han }, { text: w.py }]), p.count);
      if (p.type === 'match_word_img') matchPairs(c.words.filter(w => w.img).map(w => [{ text: w.han }, { img: w.img }]), p.count);
      if (p.type === 'match_trans') matchPairs(c.sents.filter(s => s[lang]).map(s => [{ text: s.zh }, { text: s[lang] }]), p.count);
      if (p.type === 'match_sent_img') matchPairs(c.sents.filter(s => s.img).map(s => [{ text: s.zh }, { img: s.img }]), p.count);
      if (p.type === 'match_meaning') matchPairs(c.words.filter(w => w.en).map(w => [{ text: w.han }, { text: w.en }]), p.count);
      if (p.type === 'py2word') shuffled(c.words).slice(0, p.count).forEach(w => { const same = c.words.filter(v => v.han.length === w.han.length).map(v => v.han); const right = opt(w.han);
        add('read', { type: 'choice', prompt: { text: w.py }, options: [right, ...others(same.length >= 4 ? same : c.words.map(v => v.han), w.han, 3).map(opt)] }, right.k); });
      if (p.type === 'match_qa') matchPairs(c.qa.map(q => [{ text: q.q }, { text: q.a }]), p.count);
      if (p.type === 'img2word') shuffled(c.words.filter(w => w.img)).slice(0, p.count).forEach(w => { const right = opt(w.han); add('read', { type: 'choice', prompt: { img: w.img }, options: [right, ...others(c.words.map(v => v.han), w.han, 3).map(opt)] }, right.k); });
      if (p.type === 'word2img') shuffled(c.words.filter(w => w.img)).slice(0, p.count).forEach(w => { const right = optImg(w.img); add('read', { type: 'choice', prompt: { text: w.han }, options: [right, ...others(c.words.filter(v => v.img).map(v => v.img), w.img, 3).map(optImg)] }, right.k); });
      if (p.type === 'unscramble') c.unscramble.filter(u => u.tokens.length >= 2).forEach(u => add('read', { type: 'order', tokens: u.tokens.map(opt), end: u.end }, u.tokens.join('')));
      if (p.type === 'fill') { const allKeys = c.fill.flatMap(f => f.keys); c.fill.filter(f => f.keys.length).forEach(f => {
        const ans = {}, parts = f.parts.map(x => { if (!x.b) return { t: x.t }; const k = rk(); ans[k] = x.b; return { blank: k }; });
        const words = [...new Set([...f.keys, ...c.fillExtra, ...others(allKeys, null, 2)])];
        add('read', { type: 'fill', parts, bank: shuffled(words).map(opt) }, ans); }); }
      if (p.type === 'place') c.place.forEach(f => f.parts.forEach((x, i) => { if (!x.b) return;
        const before = f.parts.slice(0, i).map(y => y.t || y.b).join(''), after = f.parts.slice(i + 1).map(y => y.t || y.b).join('');
        add('read', { type: 'place', word: x.b, chars: [...(before + after)] }, [...before].length); }));
      if (p.type === 'read_choice') c.readChoice.filter(validChoice).forEach(x => { const os = x.options.map(opt); add('read', { type: 'choice', passage: true, prompt: { ask: x.q }, options: os }, os[x.answer].k); });
      if (p.type === 'read_tf') c.readTF.forEach(x => add('read', { type: 'choice', fixedOrder: true, passage: true, prompt: { ask: x.s }, options: [{ k: 'T', text: '✓ 对' }, { k: 'F', text: '✗ 错' }] }, x.correct ? 'T' : 'F'));
      sec.read.slice(before).forEach(item => { item.group = p.type; });
    }
    if (t.write.enabled && t.write.words.length) {
      const strokes = await strokeData(t.write.words.join(''));
      for (const w of t.write.words) {
        const known = c.words.find(v => v.han === w);
        add('write', { type: 'write', word: w, py: known ? known.py : autoPinyin(w), trace: !!t.write.trace, strokes: Object.fromEntries([...w].filter(ch => strokes[ch]).map(ch => [ch, strokes[ch]])) });
      }
    }
    return { title: t.title, unit: t.unit, maxAttempts: 2, paper: { title: t.title, passage: c.passage.replace(/[（）]/g, ''), transLang: lang, sections: ['listen', 'speak', 'read', 'write'].map(k => ({ key: k, items: sec[k] })) }, key };
  }

  // ─── 发布 / 开关 / 拉取 / 写入 ───
  const classCode = () => link && link.classes ? link.classes[ctx.className] : '';
  async function quietSave() { await api('/api/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cur) }); dirty = false; await refreshList(); }
  const codeFor = name => link && link.classes ? link.classes[name] : '';
  // ★ 朗读项（名字 = 文字 + .tts）发给学生前把文字加密成 .ttsx，学生页面里看不到原文，点播放时才解出来
  function encTts(name) {
    const k = new TextEncoder().encode('banlan-ketang-tts'), b = new TextEncoder().encode(name.slice(0, -4));
    let bin = ''; b.forEach((x, i) => { bin += String.fromCharCode(x ^ k[i % k.length]); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.ttsx';
  }
  function hideTts(o) {
    if (Array.isArray(o)) o.forEach((v, i) => { if (typeof v === 'string' && /\.tts$/.test(v)) o[i] = encTts(v); else if (v && typeof v === 'object') hideTts(v); });
    else if (o && typeof o === 'object') for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string' && /\.tts$/.test(v)) o[k] = encTts(v); else if (v && typeof v === 'object') hideTts(v); }
  }
  async function publish(name = ctx.className) {
    const code = codeFor(name); if (!code) return;
    if (dirty || !list.some(x => x.id === cur.id)) { setMessage('请先点右上角「保存」，再发布。', true); return paint(); }
    busy = true;
    try {
      setMessage('正在生成试卷（书写题会下载笔顺数据）…'); paint();
      const exam = await buildExam(cur);
      if (!exam.paper.sections.some(s => s.items.length)) throw Error('试卷没有题目。');
      const missing = (exam.paper.sections.find(s => s.key === 'write') || { items: [] }).items.filter(i => i.type === 'write' && [...i.word].some(ch => !i.strokes[ch]));
      const names = cur.kind === 'paper' ? (cur.paper.listen.audio ? [cur.paper.listen.audio] : []) : [...new Set(cur.listen.items.filter(x => x.ref).map(x => x.audio))];  // ★ 原卷 PDF：一段整的听力录音
      for (const [i, name] of names.filter(n => !/\.tts$/.test(n)).entries()) {  // ★ 朗读项（.tts）没有录音文件，不用传
        setMessage(`正在上传听力录音 ${i + 1}/${names.length}…`); paint();
        const r = await fetch(`/test-audio?id=${encodeURIComponent(cur.id)}&name=${encodeURIComponent(name)}`);
        if (!r.ok) throw Error(`找不到录音「${name}」，请在听力部分重新上传。`);
        await worker('PUT', `/exams/${code}/${cur.id}/audio/${encodeURIComponent(name)}`, await r.blob(), true);
      }
      setMessage('正在发布…'); paint();
      hideTts(exam);
      const d = await worker('PUT', `/exams/${code}/${cur.id}`, exam);
      cur.published = { ...(cur.published || {}), [code]: { url: d.url, at: d.updatedAt, open: true } };
      await quietSave();
      try { await api('/api/exam-scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ class: name, unit: cur.unit, rows: [], overwrite: [], topic: topicOf(cur) }) }); } catch {}  // ★ 发布时就把主题填进 Excel
      setMessage(`已发布到 ${name}（斑斓班级码 ${code}）。学生扫二维码即可答题。${missing.length ? `注意：「${missing.map(i => i.word).join('、')}」的笔顺数据没下载到，学生端会再尝试加载。` : ''}`, !!missing.length);
    } catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  async function setOpen(open, name = ctx.className) {
    const code = codeFor(name); busy = true; setMessage(open ? '正在重新开放…' : '正在关闭…'); paint();
    try { await worker('POST', `/exams/${code}/${cur.id}/open`, { open }); cur.published[code].open = open; await quietSave(); setMessage(open ? '已重新开放，学生可以答题。' : '已关闭，学生暂时不能答题（成绩保留）。'); }
    catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  async function pullResults() {
    const code = classCode(); busy = true; setMessage('正在拉取成绩…'); paint();
    const id = cur.id;  // ★ 只接收当前这份测试的成绩（避免切换测试时串成绩）
    try { const r = await worker('GET', `/exams/${code}/${id}/results`); if (!cur || cur.id !== id) { busy = false; return paint(); } results = r; results.examId = id; await writeScores(bestRows(), [], `已拉取 ${results.students.length} 名学生的作答。`); }
    catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  async function playRecording(studentCode, itemId, button) {
    const k = studentCode + '/' + itemId;
    try {
      if (!recUrls[k]) { button.textContent = '…'; recUrls[k] = URL.createObjectURL(await worker('GET', `/exams/${classCode()}/${cur.id}/recording/${encodeURIComponent(studentCode)}/${itemId}`)); }
      const a = new Audio(recUrls[k]); await a.play(); button.textContent = '▶ ' + itemId;
    } catch (e) { button.textContent = '✗'; setMessage('录音播放失败：' + e.message, true); paint(); }
  }
  // ★ 口语评分：把一个学生的所有录音按顺序连续播放（中间停顿 0.6 秒），当作一个整体来听
  let playing = null;
  async function playAll(studentCode, recs, button) {
    if (playing) { playing.stop = true; playing.audio?.pause(); const was = playing.button; playing = null; was.textContent = was.dataset.label; if (was === button) return; }
    const me = { stop: false, button, audio: null }; playing = me; button.dataset.label = button.textContent;
    try {
      for (const [i, r] of recs.entries()) {
        if (me.stop) return;
        button.textContent = `■ 停止（${i + 1}/${recs.length}）`;
        const k = studentCode + '/' + r.itemId;
        if (!recUrls[k]) recUrls[k] = URL.createObjectURL(await worker('GET', `/exams/${classCode()}/${cur.id}/recording/${encodeURIComponent(studentCode)}/${r.itemId}`));
        me.audio = new Audio(recUrls[k]);
        await new Promise((ok, bad) => { me.audio.onended = ok; me.audio.onerror = () => bad(Error('播放失败')); me.audio.play().catch(bad); const t = setInterval(() => { if (me.stop) { clearInterval(t); ok(); } }, 200); me.audio.addEventListener('ended', () => clearInterval(t)); });
        if (!me.stop && i < recs.length - 1) await new Promise(ok => setTimeout(ok, 600));
      }
    } catch (e) { setMessage('录音播放失败：' + e.message, true); paint(); }
    finally { if (playing === me) { playing = null; button.textContent = button.dataset.label; } }
  }
  async function resetStudent(studentCode, name) {
    if (!await window.niceConfirm(`给 ${name || studentCode} 再一次机会？\n\n已用的作答次数清零（原成绩保留在记录里）。`)) return;
    try { await worker('POST', `/exams/${classCode()}/${cur.id}/reset/${encodeURIComponent(studentCode)}`); await pullResults(); }
    catch (e) { setMessage(e.message, true); paint(); }
  }
  // ★ 拉回的成绩直接写进成绩表（各项分别取最高；格里已有更高的分就保留）
  let skippedCells = [];
  // ★ 口语参考档位：斑斓把录音转成文字（heard），和标准句子比读音（不看声调、不管简繁），按读对的比例给档
  const sylls = t => { try { return window.pinyinPro.pinyin(String(t || '').replace(/[^\u3400-\u9fff]/g, ''), { toneType: 'none', type: 'array' }); } catch { return []; } };
  function lcs(a, b) { const d = Array(b.length + 1).fill(0); for (const x of a) { let prev = 0; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = x === b[j - 1] ? prev + 1 : Math.max(d[j], d[j - 1]); prev = t; } } return d[b.length]; }
  function speakRef(s) {
    const recs = (s.recordings || []).filter(r => typeof r.heard === 'string' && r.target);
    if (!recs.length) return null;
    const total = Math.max(results.speakTotal || 0, (s.recordings || []).length);
    // ★ PDF 看图说话（free）：没有标准句子，用原卷句型 —— 句型骨架说到多少（60%）+「……」处自己补说的内容（40%，每个空约 2 个字算满）
    const simOf = r => { const got = sylls(r.heard);
      if (!r.free) { const want = sylls(r.target); return want.length ? Math.min(1, lcs(want, got) / want.length) : 0; }
      const blanks = (r.target.match(/…+|\.{3,}/g) || []).length, want = sylls(r.target.replace(/…+|\.{3,}/g, '')), m = lcs(want, got);
      const skel = want.length ? m / want.length : (got.length ? 1 : 0), fill = blanks ? Math.min(1, (got.length - m) / (2 * blanks)) : skel;
      return Math.min(1, 0.6 * skel + 0.4 * fill); };
    const sim = recs.map(simOf);
    const avg = sim.reduce((a, b) => a + b, 0) / (total || recs.length);
    const level = avg >= 0.9 ? 10 : avg >= 0.7 ? 8 : avg >= 0.5 ? 6 : avg >= 0.2 ? 3 : 0;
    return { level, pct: Math.round(avg * 100), detail: recs.map((r, i) => `${r.itemId}：${r.target} → 听到「${r.heard || '（没听清）'}」 ${Math.round(sim[i] * 100)}%`) };
  }
  const bestRows = () => results.students.filter(s => s.best || speakRef(s)).map(s => { const r = { id: s.studentCode }, ref = speakRef(s);
    if (s.best) Object.assign(r, { listen: s.best.scores.listen, read: s.best.scores.read, write: s.best.scores.write });
    if (ref) r.speak = ref.level; return r; });
  const FIELD = { listen: '听', speak: '说', read: '认读', write: '书写' };
  // ★ 主题：在线测试标题去掉「Unit Test 2：」「unit 2:」之类的前缀
  const topicOf = t => String((t && t.title) || '').replace(/^\s*unit\s*(test)?\s*\d+\s*[:：_\-·.、]?\s*/i, '').trim();
  async function writeScores(rows, overwrite, prefix = '') {
    if (!rows.length) { setMessage(prefix || '没有可写入的成绩。'); return; }
    try {
      const r = await api('/api/exam-scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ class: ctx.className, unit: cur.unit, rows, overwrite, topic: topicOf(cur) }) });
      const keyOf = x => x.id + '|' + x.field, done = new Set(overwrite);
      const fresh = r.skipped.filter(y => y.field !== 'write' && y.field !== 'speak');  // 说、写可能是老师自己定过的分  // ★ 书写格已有分数（多半是老师看字迹改过的）就保留，不再提醒
      skippedCells = [...skippedCells.filter(x => !done.has(keyOf(x)) && !fresh.some(y => keyOf(y) === keyOf(x))), ...fresh];
      const noSpeak = rows.filter(x => typeof x.listen === 'number' && typeof x.speak !== 'number').length;  // ★ 听已记下、说还没评分：听说合计要等说评分后才进 Excel
      setMessage(`${prefix}${prefix ? ' ' : ''}${r.written ? `已写入成绩表（${UNITS[cur.unit]}）${r.written} 格。` : '分数都已是最新，没有要更新的。'}${noSpeak ? `听力分已记下；还有 ${noSpeak} 人「说」没评分，Excel 的「听说」合计要等说评完才会写进去。` : ''}${skippedCells.length ? `有 ${skippedCells.length} 格原来已有不同分数，没有覆盖，见下方提醒。` : ''}`, false);
    } catch (e) { setMessage('写入成绩表 失败：' + e.message, true); }
  }
  function applyResults() {
    const rows = results.students.map(s => ({ id: s.studentCode, listen: s.best ? s.best.scores.listen : null, read: s.best ? s.best.scores.read : null, write: s.best ? s.best.scores.write : null, speak: speakGrades[s.studentCode] ?? null }));
    if (!window.recordsApplyExamScores) { setMessage('请从「学期记录」里打开在线测试再写入。', true); return paint(); }
    window.recordsApplyExamScores(cur.unit, rows);
  }
  // ★ 书写：看学生写的字（原样）+ 程序参考分，老师可以改分，改完直接写进成绩表
  const writeOverride = {};
  function strokeSvg(strokes) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 1024 1024'); svg.setAttribute('class', 'ot-hand');
    for (const s of strokes || []) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); p.setAttribute('points', (s.length === 1 ? [s[0], [s[0][0] + 1, s[0][1] + 1]] : s).map(q => q.join(',')).join(' ')); svg.append(p); }
    return svg;
  }
  function writingDialog(s, st) {
    const name = st ? st.name : (s.name || s.studentCode), max = (cur.points && cur.points.write) || 15, b = s.best ? s.best.scores : {};
    const shell = h('div', { class: 'nice-confirm-back' }), close = () => shell.remove();
    const input = h('input', { type: 'number', min: 0, max, step: 1, value: writeOverride[s.studentCode] ?? Math.round(b.write ?? 0), class: 'ot-write-input' });
    const pct = v => typeof v === 'number' ? Math.round(v * 100) : null;
    const box = h('div', { class: 'nice-confirm ot-write-dialog' },
      h('div', { class: 'ot-wd-head' }, h('h2', {}, `✍️ ${name}`), h('span', { class: 'ot-wd-sub' }, '书写 · 学生写的原样')),
      h('div', { class: 'ot-write-list' }, (s.writing || []).map((w, i) => h('section', { class: 'ot-write-item' },
        h('div', { class: 'ot-write-q' }, h('span', { class: 'ot-wq-n' }, i + 1), h('span', { class: 'ot-wq-py' }, w.py || ''), h('span', { class: 'ot-wq-ans' }, `答案 ${w.word}`)),
        h('div', { class: 'ot-write-chars' }, [...(w.word || '')].map((c, k) => { const p = pct(w.match && w.match[k]), empty = !(w.strokes && w.strokes[k] && w.strokes[k].length);
          return h('figure', { class: 'ot-write-char' }, strokeSvg(w.strokes && w.strokes[k]),
            h('figcaption', { class: 'ot-pct ' + (empty ? 'none' : p == null ? '' : p >= 80 ? 'good' : p >= 50 ? 'mid' : 'low') }, empty ? '没写' : p == null ? '—' : `${p}%`)); }))))),
      h('div', { class: 'ot-wd-foot' },
        h('label', { class: 'ot-wd-score' }, '书写得分', input, h('span', {}, `/ ${max}`)),
        h('span', { class: 'ot-wd-ref' }, `程序参考 ${b.write == null ? '—' : Math.round(b.write * 10) / 10}`),
        h('span', { class: 'ot-wd-gap' }),
        h('button', { type: 'button', onclick: close }, '关闭'),
        h('button', { type: 'button', class: 'primary', onclick: async () => {
          const v = Number(input.value); if (input.value === '' || !(v >= 0 && v <= max)) { input.reportValidity(); return; }
          close(); writeOverride[s.studentCode] = v; busy = true; paint();
          await writeScores([{ id: s.studentCode, write: v }], [s.studentCode + '|write'], `「书写」改为 ${v} 分`); busy = false; paint(); } }, '保存分数')));
    shell.append(box); shell.onclick = e => { if (e.target === shell) close(); }; document.body.append(shell); input.focus(); input.select();
  }
  function showBigQR(url) {
    const box = h('div', { class: 'ot-qr-big', onclick: () => box.remove() }, h('div', { class: 'ot-qr-svg' }), h('p', {}, url), h('p', {}, '点击任意处关闭'));
    box.querySelector('.ot-qr-svg').innerHTML = qrSvg(url, 12); document.body.append(box);
  }
  function qrSvg(url, cell) {
    if (typeof qrcode === 'undefined') return '';
    const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag(cell, cell * 2);
  }
  // ═════════ ★ 三步式：① 出题与校对 → ② 发布到班级（可多班） → ③ 成绩 ═════════
  const app = (el, ...kids) => el.append(...kids.filter(x => x !== null && x !== undefined && x !== false));
  const gradeOf = n => (String(n).match(/^\s*(\d+)/) || [])[1] || '';
  function gradeClasses() {
    const all = ((typeof data !== 'undefined' && data.classes) || []).map(c => c.excelClass).filter(Boolean);
    return [...new Set([ctx.className, ...all])].filter(Boolean);  // ★ 所有班级（当前班在最前）
  }
  function copyText(url, b) { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).catch(() => { const ta = h('textarea', {}, url); document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }); b.textContent = '✓ 已复制'; setTimeout(() => { b.textContent = '📋 复制链接'; }, 1500); }
  function openExternal(url) { api('/api/open-url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) }).catch(err => { setMessage(err.message, true); paint(); }); }
  function needLogin(wrapEl) {
    if (!link) { loadLink().then(paint); app(wrapEl, h('p', { class: 'records-note' }, '正在读取斑斓连接…')); return true; }
    if (!link.token) {
      const u = h('input', { type: 'text', value: typedUser || link.username || '', placeholder: '斑斓老师用户名', autocomplete: 'username', oninput: e => { typedUser = e.target.value; } }), p = h('input', { type: 'password', placeholder: '密码', autocomplete: 'current-password' });
      app(wrapEl, h('p', { class: 'records-note' }, '用斑斓汉字的老师账号登录一次，之后就能发布测试、拉取成绩。'),
        h('div', { class: 'ot-checks' }, u, p, h('button', { class: 'primary', disabled: busy, onclick: async () => {
          busy = true; paint();
          try { await banlanLogin(u.value.trim(), p.value); setMessage('已连接斑斓。'); } catch (e) { setMessage(e.message, true); }
          busy = false; paint();
        } }, '登录斑斓')));
      return wrapEl;
    }
    return false;
  }
  function publishPanel() {
    const wrapEl = h('div', { class: 'ot-pane' });
    if (needLogin(wrapEl)) return wrapEl;
    if (!banlanClasses) loadBanlanClasses().then(paint, e => { setMessage(e.message, true); paint(); });
    const unsaved = dirty || !list.some(x => x.id === cur.id);
    app(wrapEl, h('p', { class: 'records-note' }, `已连接斑斓：${link.username}　`, h('button', { class: 'ot-mini', onclick: async () => { link.token = ''; await saveLink(); results = null; paint(); } }, '退出登录')),
      unsaved ? h('p', { class: 'ot-message ot-error' }, '这份测试还有未保存的修改：先回到「② 校对」点右上角「保存」，再来发布。') : null,
      h('p', { class: 'records-note' }, '同一份测试可以发布到同年级的多个班。每个班第一次发布前，先选好它对应的斑斓班级。学生用斑斓的学号和密码登录，每人最多做 2 次，取最高分。'));
    const rows = gradeClasses().map(name => {
      const code = codeFor(name), pub = code ? (cur.published || {})[code] : null;
      const pick = h('select', { disabled: !banlanClasses || busy, onchange: async e => { link.classes = { ...(link.classes || {}), [name]: e.target.value }; await saveLink(); if (name === ctx.className) results = null; paint(); } },
        h('option', { value: '' }, banlanClasses ? '— 选择 —' : '读取中…'),
        (banlanClasses || []).map(c => { const taken = Object.entries(link.classes || {}).find(([n, v]) => v === c.classCode && n !== name); return h('option', { value: c.classCode, selected: c.classCode === code, disabled: !!taken }, `${c.name}（${c.classCode} · ${c.studentCount || 0} 人）${taken ? ' · 已对应 ' + taken[0] : ''}`); }));  // ★ 一个斑斓班级只能对应一个星星榜班级
      const qr = pub ? h('div', { class: 'ot-qr ot-qr-small', title: '点击放大投屏', onclick: () => showBigQR(pub.url) }) : null; if (qr) qr.innerHTML = qrSvg(pub.url, 2);
      return h('tr', { class: '' },
        h('td', {}, h('strong', {}, name)),
        h('td', {}, pick),
        h('td', {}, h('span', { class: 'ot-pill ' + (!pub ? 'ot-pill-none' : pub.open ? 'ot-pill-open' : 'ot-pill-closed') }, !pub ? '未发布' : pub.open ? '● 开放中' : '⏸ 已关闭')),
        h('td', {}, h('div', { class: 'ot-manage-actions' },
          h('button', { class: pub ? 'ot-mini' : 'ot-mini primary', disabled: busy || unsaved || !code, onclick: () => publish(name) }, pub ? '更新试卷' : '发布'),
          pub && h('button', { class: 'ot-mini', disabled: busy, onclick: () => setOpen(!pub.open, name) }, pub.open ? '关闭' : '重新开放'),
          pub && h('button', { class: 'ot-mini', onclick: e => copyText(pub.url, e.currentTarget) }, '📋 复制链接'),
          pub && h('button', { class: 'ot-mini', onclick: () => openExternal(pub.url) }, '🔗 打开'),
          pub && h('button', { class: 'ot-mini ot-danger', disabled: busy, onclick: () => unpublish(name) }, '撤回发布'))),
        h('td', { class: 'ot-qr-cell' }, qr || h('span', { class: 'ot-muted' }, '—')));
    });
    app(wrapEl, h('table', { class: 'records-table ot-table ot-publish-table' }, h('thead', {}, h('tr', {}, ['班级', '对应的斑斓班级', '状态', '操作', '二维码'].map(x => h('th', {}, x)))), h('tbody', {}, rows)));
    app(wrapEl, strayBox());
    return wrapEl;
  }
  // ★ 斑斓上还挂着、但星星榜里已经没有的测试（学生仍能看到）→ 一键撤回
  async function loadStray() {
    const known = new Set(list.map(x => x.id)), out = [];
    for (const [name, code] of Object.entries(link.classes || {})) {
      if (!code) continue;
      try { const r = await worker('GET', `/exams/${code}`); for (const e of r.exams || []) if (!known.has(e.examId)) out.push({ name, code, ...e }); }
      catch (e) { out.err = e.message; }
    }
    strayExams = out; paint();
  }
  function strayBox() {
    if (!link || !link.token) return null;
    if (strayExams === null) { strayExams = []; strayExams.loading = true; loadStray(); }
    if (strayExams.loading) return h('p', { class: 'records-note' }, '正在检查斑斓上有没有多余的测试…');
    if (!strayExams.length) return h('p', { class: 'records-note ot-stray-ok' }, '✓ 斑斓上没有多余的测试，学生只会看到这里发布的测试。', strayExams.err ? `（有的班检查失败：${strayExams.err}）` : '');
    return h('div', { class: 'ot-stray' }, h('p', {}, h('b', {}, `⚠️ 斑斓上还有 ${strayExams.length} 份测试，星星榜里已经没有了，但学生仍能看到：`)),
      h('table', { class: 'records-table ot-table' }, h('tbody', {}, strayExams.map(e => h('tr', {},
        h('td', {}, e.name), h('td', {}, e.title || e.examId), h('td', {}, e.open === false ? '已关闭' : '开放中'),
        h('td', {}, h('button', { class: 'ot-mini ot-danger', disabled: busy, onclick: async () => {
          if (!await window.niceConfirm(`从斑斓撤回「${e.title || e.examId}」（${e.name}）？学生将看不到它，斑斓上的作答记录也会删除。`)) return;
          busy = true; setMessage('正在撤回…'); paint();
          try { await worker('DELETE', `/exams/${e.code}/${e.examId}`); strayExams = null; setMessage(`已撤回「${e.title || e.examId}」。`); }
          catch (err) { setMessage('撤回失败：' + err.message, true); }
          busy = false; paint(); } }, '撤回')))))),
      h('button', { class: 'ot-mini', onclick: () => { strayExams = null; paint(); } }, '重新检查'));
  }
  function resultsPanel() {
    const code = classCode(), pub = code ? (cur.published || {})[code] : null, t = cur;
    const wrapEl = h('div', { class: 'ot-pane' });
    if (needLogin(wrapEl)) return wrapEl;
    if (!pub) { app(wrapEl, h('p', { class: 'records-note' }, `这份测试还没有发布到 ${ctx.className}。到「③ 发布」先发布。`)); return wrapEl; }
    app(wrapEl, h('div', { class: 'ot-res-bar' }, h('button', { class: 'primary', disabled: busy, onclick: pullResults }, results ? '🔄 重新拉取成绩' : '⬇ 拉取成绩'),
      h('span', { class: 'ot-res-state' + (pub.open ? ' on' : '') }, pub.open ? '● 测试开放中，学生还可以交卷' : '测试已关闭')));
    if (results && results.examId !== cur.id) results = null;
    if (results) {
      const byId = new Map(ctx.students.map(s => [String(s.id), s]));
      const fmt = v => v == null ? '—' : String(Math.round(v * 10) / 10);
      const rows = results.students.slice().sort((a, b) => ((byId.get(a.studentCode) || {}).row || 99) - ((byId.get(b.studentCode) || {}).row || 99));
      const P = cur.points || { listen: 10, speak: 10, read: 15, write: 15 };
      // ★ 列按 听 → 说 → 读 → 写 排；说 = 播放录音 + 选档位放在同一格
      app(wrapEl, h('table', { class: 'records-table ot-table ot-results' },
        h('thead', {}, h('tr', {}, [['学生', 'ot-c-name'], ['次数', 'ot-c-num'], [`听 /${P.listen}`, 'ot-c-num'], [`说 /${P.speak}`, 'ot-c-speak'], [`认读 /${P.read}`, 'ot-c-num'], [`书写 /${P.write}`, 'ot-c-write'], ['', 'ot-c-act']].map(([x, c]) => h('th', { class: c }, x)))),
        h('tbody', {}, rows.map(s => { const st = byId.get(s.studentCode), b = s.best ? s.best.scores : {};
          const ref = speakRef(s), chosen = speakGrades[s.studentCode] ?? (ref ? ref.level : undefined);
          const speakSel = s.recordings.length ? h('select', { class: 'ot-speak-sel', title: ref ? '机器参考：\n' + ref.detail.join('\n') : '', onchange: async e => { const v = e.target.value === '' ? null : Number(e.target.value); speakGrades[s.studentCode] = v; if (v !== null) { busy = true; paint(); await writeScores([{ id: s.studentCode, speak: v }], [s.studentCode + '|speak'], `「说」${v} 分`); busy = false; paint(); } } },
              h('option', { value: '' }, '评分…'), SPEAK_LEVELS.map(([v, label]) => h('option', { value: v, selected: chosen === v }, `${v} · ${label}${ref && ref.level === v ? '（参考）' : ''}`))) : null;
          return h('tr', { class: st ? '' : 'ot-row-warn' },
            h('td', { class: 'ot-c-name' }, st ? `${st.row - 4}. ${st.name}` : `${s.name || ''}（学号 ${s.studentCode} 不在本班名单）`),
            h('td', { class: 'ot-c-num' }, `${s.attempts.length}/2`),
            h('td', { class: 'ot-c-num' }, fmt(b.listen)),
            h('td', { class: 'ot-c-speak' }, s.recordings.length ? h('div', { class: 'ot-speak-cell' }, h('button', { class: 'ot-mini ot-playall', title: `连续播放 ${s.recordings.length} 段录音`, onclick: e => playAll(s.studentCode, s.recordings, e.currentTarget) }, `▶ 听录音`), speakSel, ref && speakGrades[s.studentCode] == null ? h('span', { class: 'ot-ref-chip', title: ref.detail.join('\n') }, `🤖 ${ref.pct}%`) : null) : h('span', { class: 'ot-dim' }, '没有录音')),
            h('td', { class: 'ot-c-num' }, fmt(b.read)),
            h('td', { class: 'ot-c-write' }, (s.writing || []).some(w => w.strokes) ? h('button', { class: 'ot-mini ot-write-btn', title: '看字迹、改书写分', onclick: () => writingDialog(s, st) }, `✍️ ${writeOverride[s.studentCode] ?? fmt(b.write)}`) : fmt(b.write)),
            h('td', { class: 'ot-c-act' }, s.attempts.length ? h('button', { class: 'ot-link-btn', title: '作答次数清零，让他重新做（原成绩保留）', onclick: () => resetStudent(s.studentCode, st && st.name) }, '重置次数') : ''));
        }))),
        skippedCells.length ? h('div', { class: 'ot-skipped' }, h('div', { class: 'ot-skipped-head' }, h('strong', {}, `⚠️ ${skippedCells.length} 格原来已有分数，和在线成绩不同，没有覆盖`),
            h('div', { class: 'ot-skipped-btns' }, h('button', { class: 'primary', disabled: busy, onclick: async () => { if (!await window.niceConfirm(`用在线成绩覆盖这 ${skippedCells.length} 格？`)) return; busy = true; paint(); const rows = skippedCells.map(x => ({ id: x.id, [x.field]: x.new })); await writeScores(rows, skippedCells.map(x => x.id + '|' + x.field)); busy = false; paint(); } }, '用在线成绩覆盖'),
              h('button', { onclick: () => { skippedCells = []; paint(); } }, '保留原来的'))),
          h('ul', {}, skippedCells.map(x => h('li', {}, `${x.name} · ${FIELD[x.field]}：原来 ${x.old} → 在线 ${x.new}`)))) : null,
        h('p', { class: 'ot-res-foot' }, `听、认读、书写各自取历次作答的最高分，拉取后自动写进成绩表（${UNITS[t.unit]}）；重考后再拉取，只有比格里更高的分才会写进去（保留各项最高）。说、书写先写进机器参考分（🤖 鼠标停上去看识别出的文字）；说听录音后改档位，书写点 ✍️ 看字迹改分 —— 改了马上写进成绩表，重新拉取不会覆盖，除非学生重考后机器分更高（这时请再听一听 / 看一看）。`));
    }
    return wrapEl;
  }

  // ═════════ ★ 从斑斓任务自动出题 ═════════
  let newPick = false, newUnit = null, openMenu = false, browseUnit = null, foldFor = null, strayExams = null; const collapsed = new Set();
  let genOpen = false, genTasks = null, genPick = new Set(), genArchived = false;
  // ═════════ ★ 全部测试管理：所有班级、所有单元已发布的测试，一处开关、复制链接、打开 ═════════
  let manageOpen = false;
  const pubRows = () => list.flatMap(t => Object.entries(t.published || {}).map(([code, p]) => ({ t, code, p })));
  const openCount = () => pubRows().filter(r => r.p.open).length;
  const classOfCode = code => Object.entries((link && link.classes) || {}).find(([, v]) => v === code)?.[0] || code;
  async function setOpenFor(row, open) {
    if (!link) await loadLink();
    if (!link.token) { setMessage('请先在「发布与成绩」里登录斑斓。', true); return paint(); }
    busy = true; setMessage(open ? '正在重新开放…' : '正在关闭…'); paint();
    try {
      await worker('POST', `/exams/${row.code}/${row.t.id}/open`, { open });
      const full = cur && cur.id === row.t.id ? cur : await api('/api/test?id=' + encodeURIComponent(row.t.id));
      full.published = { ...(full.published || {}), [row.code]: { ...(full.published || {})[row.code], open } };
      await api('/api/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(full) });
      if (cur && cur.id === row.t.id) { cur.published = full.published; dirty = false; }
      await refreshList(); setMessage(`「${row.t.title}」（${classOfCode(row.code)}）已${open ? '重新开放' : '关闭'}。`);
    } catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  async function closeAllOthers(keep) {
    for (const row of pubRows().filter(r => r.p.open && !(r.t.id === keep.t.id && r.code === keep.code))) await setOpenFor(row, false);
  }
  function managePanel() {
    if (!link) loadLink().then(paint);
    const rows = pubRows().sort((a, b) => (b.p.open - a.p.open) || String(b.p.at || '').localeCompare(String(a.p.at || '')));
    const copy = async (url, b) => { try { await navigator.clipboard.writeText(url); } catch { const ta = h('textarea', {}, url); document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); } b.textContent = '✓ 已复制'; setTimeout(() => { b.textContent = '📋 复制链接'; }, 1500); };
    const box = h('section', { class: 'ot-section ot-manage' }, h('header', {}, h('h3', {}, '🗂 全部测试管理'), h('span', { class: 'ot-count' }, `已发布 ${rows.length} 份 · 开放中 ${openCount()} 份`)));
    if (!rows.length) { box.append(h('p', { class: 'records-note' }, '还没有发布过的测试。')); return box; }
    box.append(h('p', { class: 'records-note' }, '这里列出所有班级、所有单元已经发布的测试。关闭后学生暂时不能答题，已交的成绩保留；需要时可以重新开放。'),
      h('table', { class: 'records-table ot-table' },
        h('thead', {}, h('tr', {}, ['状态', '测试', '计入', '班级', '发布时间', ''].map(x => h('th', {}, x)))),
        h('tbody', {}, rows.map(r => h('tr', { class: r.p.open ? 'ot-row-open' : '' },
          h('td', {}, h('span', { class: 'ot-pill ' + (r.p.open ? 'ot-pill-open' : 'ot-pill-closed') }, r.p.open ? '● 开放中' : '⏸ 已关闭')),
          h('td', {}, r.t.title),
          h('td', {}, UNITS[r.t.unit] || ''),
          h('td', {}, classOfCode(r.code)),
          h('td', {}, String(r.p.at || '').slice(0, 16).replace('T', ' ')),
          h('td', { class: 'ot-manage-actions' },
            h('button', { class: 'ot-mini', disabled: busy, onclick: () => setOpenFor(r, !r.p.open) }, r.p.open ? '关闭' : '重新开放'),
            r.p.open && openCount() > 1 ? h('button', { class: 'ot-mini', disabled: busy, title: '关闭其他所有测试，只留这一份开放', onclick: async () => { if (await window.niceConfirm(`只保留「${r.t.title}」（${classOfCode(r.code)}）开放，关闭其他 ${openCount() - 1} 份？`)) closeAllOthers(r); } }, '只留这份') : null,
            h('button', { class: 'ot-mini', onclick: e => copy(r.p.url, e.currentTarget) }, '📋 复制链接'),
            h('button', { class: 'ot-mini', disabled: busy || dirty, onclick: () => { manageOpen = false; openTest(r.t.id); } }, '打开')))))));
    return box;
  }
  const DICT_V = () => (typeof VOCAB_DICT !== 'undefined' ? VOCAB_DICT : {});
  const DICT_H = () => (typeof HSK_DICT !== 'undefined' ? HSK_DICT : {});
  const shortMeaning = e => String(e || '').split(/[;；]/)[0].replace(/\([^)]*\)/g, '').trim().slice(0, 40);
  function parseTaskText(text) {
    const chars = [], words = [], sents = [], seen = new Set();
    const addSent = s => { s = s.trim(); if (s && !seen.has(s)) { seen.add(s); sents.push(s); } };
    for (const line of String(text || '').split(/\n+/)) {
      const zh = (line.match(/[㐀-鿿]/g) || []).length;
      if (!zh) continue;
      if (/[。！？!?]/.test(line) || (zh > 6 && !/[\s,，、;；/|]/.test(line.trim()))) {
        (line.match(/[^。！？!?]+[。！？!?]?/g) || []).forEach(addSent); continue;
      }
      for (const tok of line.split(/[\s,，、;；/|]+/)) {
        const w = (tok.match(/[㐀-鿿]+/g) || []).join('');
        if (!w || seen.has(w)) continue;
        seen.add(w);
        if (w.length === 1) chars.push(w); else if (w.length <= 4 || DICT_V()[w]) words.push(w); else addSent(w);
      }
    }
    return { chars, words, sents };
  }
  function blankWord(sentence, pool) {  // 在句子里挑一个出现过的词作为填空
    const hit = pool.filter(w => w.length > 1 && sentence.includes(w)).sort((a, b) => b.length - a.length)[0]
      || pool.filter(w => sentence.includes(w))[0];
    return hit || null;
  }
  function generateFromTasks(tasks) {
    const all = { chars: [], words: [], sents: [] };
    for (const t of tasks) { const p = parseTaskText(t.content); for (const k of Object.keys(all)) for (const x of p[k]) if (!all[k].includes(x)) all[k].push(x); }
    // 句子里的已知生词也收进来，方便连线和填空
    const items = [...all.words, ...all.chars];
    const V = DICT_V(), H = DICT_H();
    const words = items.map((han, i) => {
      const v = V[han], hc = han.length === 1 ? H[han] : null, py = (v && v.p) || (hc && hc.p) || '';
      return { id: 'w' + i, han, py: py || autoPinyin(han), pyAuto: !py && polyChars(han).length > 0, img: '', en: v ? shortMeaning(v.e) : '' };
    });
    const sents = all.sents.map((zh, i) => ({ id: 's' + i, zh, en: '', ar: '', img: '' }));
    const pool = items.slice();
    const fill = [];
    sents.forEach((s, i) => { const w = blankWord(s.zh, pool); if (!w) return; const k = s.zh.indexOf(w);
      fill.push({ id: 'b' + i, text: s.zh, keys: [w], parts: [{ t: s.zh.slice(0, k) }, { b: w }, { t: s.zh.slice(k + w.length) }].filter(p => p.b || p.t) }); });
    const content = { words, sents, qa: [], readChoice: [], readTF: [], passage: '', transLang: 'en',
      unscramble: sents.map((s, i) => ({ id: 'u' + i, ...segment(s.zh) })), fill, place: [], fillExtra: [] };
    const n = words.length, withEn = words.filter(w => w.en).length;
    const parts = [
      { type: 'match_pinyin', enabled: n >= 2, count: Math.max(1, Math.ceil(Math.min(n, 15) / PAIRS_PER_GROUP)) },
      { type: 'py2word', enabled: n >= 2, count: Math.min(n, 6) },
      { type: 'match_meaning', enabled: withEn >= 2, count: Math.max(1, Math.ceil(Math.min(withEn, 10) / PAIRS_PER_GROUP)) },
      { type: 'unscramble', enabled: content.unscramble.some(u => u.tokens.length >= 2), count: null },
      { type: 'fill', enabled: fill.length > 0, count: null },
      ...['match_word_img', 'match_trans', 'match_sent_img', 'match_qa', 'img2word', 'word2img', 'place', 'read_choice', 'read_tf'].map(type => ({ type, enabled: false, count: 1 }))
    ];
    const writable = all.chars.concat(...all.words.map(w => [...w])).filter((ch, i, a) => a.indexOf(ch) === i);
    const writeWords = (writable.filter(ch => /书写/.test((H[ch] || {}).r || '')).length ? writable.filter(ch => /书写/.test((H[ch] || {}).r || '')) : writable).slice(0, 8);
    const speakRefs = sents.length ? sents.map(s => s.id) : words.filter(w => w.han.length > 1).map(w => w.id).concat(words.map(w => w.id)).filter((x, i, a) => a.indexOf(x) === i);
    return {
      id: newId(), title: tasks.map(t => t.title).join(' + ').slice(0, 120) || '斑斓任务测试', unit: Number.isInteger(newUnit) ? newUnit : (Number.isInteger(ctx?.unit) ? ctx.unit : 0),
      source: { tool: 'banlan-tasks', classCode: classCode(), tasks: tasks.map(t => t.taskId), file: '斑斓任务：' + tasks.map(t => t.title).join('、'), savedAt: new Date().toISOString() },
      lang: 'en', content, read: { parts },
      write: { enabled: writeWords.length > 0, words: writeWords, trace: false },  // ★ 默认看拼音默写
      listen: { items: [] },
      speak: { items: speakRefs.slice(0, 6).map((ref, i) => ({ id: 'k' + ref, ref, mode: 'read', on: i < 3 })) }
    };
  }
  async function loadGenTasks() {
    genTasks = null; paint();
    try { genTasks = (await worker('GET', `/classes/${classCode()}/tasks${genArchived ? '?includeArchived=true' : ''}`)).tasks || []; }
    catch (e) { genTasks = []; setMessage(e.message, true); }
    paint();
  }
  // ═════════ ★ PDF 导入：取出词语和句子 → 勾选 → 自动出题（原卷题目不照搬） ═════════
  let pdfDraft = null;
  const HAN = '一-鿿', NOISE = new Set(['姓名', '班级', '日期', '学号', '分数', '得分', '连线', '选择', '判断', '填空', '写一写', '读一读', '听一听', '说一说', '看图', '汉字', '拼音', '题目', '答案', '第', '题', '页', '对', '错', '名字：', '老师']);
  function pdfCandidates(text) {
    const sents = new Map(), words = new Map(), sentRe = new RegExp(`[${HAN}][${HAN}，、：:“”"（）()]*[。？！?!]`, 'g'), single = new RegExp(`^[${HAN}，。？！、?!]$`);
    for (const raw of String(text).split(/\n+/)) {
      // 逐字分开的「你 叫 什 么」合并；词与词之间的空格保留
      const tokens = raw.replace(/^\s*[一二三四五六七八九十\d]+\s*[、.．)）]\s*/, '').trim().split(/\s+/).filter(Boolean), merged = [];
      for (const t of tokens) { if (single.test(t) && merged.length && /\u0001$/.test(merged[merged.length - 1])) merged[merged.length - 1] = merged[merged.length - 1].slice(0, -1) + t + '\u0001'; else merged.push(single.test(t) ? t + '\u0001' : t); }
      const line = merged.map(t => t.replace(/\u0001$/, '')).join(' '); if (!line) continue;
      for (const m of line.matchAll(sentRe)) { const s = m[0].replace(/[（）()\s]/g, '').replace(/\?/g, '？').replace(/!/g, '！'); if ((s.match(new RegExp(`[${HAN}]`, 'g')) || []).length >= 3) sents.set(s, (sents.get(s) || 0) + 1); }
      for (const m of line.replace(sentRe, ' ').matchAll(new RegExp(`[${HAN}]+`, 'g'))) if (m[0].length <= 4) words.set(m[0], (words.get(m[0]) || 0) + 1);
    }
    return { words: [...words.keys()].map(w => ({ han: w, on: w.length >= 2 && !NOISE.has(w) })), sents: [...sents.keys()].map(s => ({ zh: s, on: true })) };
  }
  async function importPdf(file) {
    if (!file || !confirmLeave()) return;
    busy = true; setMessage(`正在读取「${file.name}」…（扫描件需要识别，可能要几十秒）`); paint();
    try {
      const ext = (file.name.split('.').pop() || 'pdf').toLowerCase();
      const r = await api('/api/pdf-text', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Import-Extension': ext }, body: file });
      const found = pdfCandidates(r.text || '');
      if (!found.words.length && !found.sents.length) throw Error('没有在文件里找到中文。如果是扫描件，请换一份更清晰的。');
      cur = null; dirty = false; genOpen = false; pdfDraft = { name: file.name, title: file.name.replace(/\.[^.]+$/, ''), ...found, extraWords: '', extraSents: '' };
      setMessage(`从「${file.name}」里找到 ${found.words.length} 个词语、${found.sents.length} 个句子。勾选要考的内容，再点「生成测试」。`);
    } catch (e) { setMessage(e.message, true); }
    busy = false; paint();
  }
  function pdfPanel() {
    const d = pdfDraft, box = h('section', { class: 'ot-section ot-publish' }, h('header', {}, h('h3', {}, '📄 从 PDF 出题'), h('span', { class: 'ot-count' }, d.name)));
    const chip = (item, label) => h('label', { class: 'ot-chip' + (item.on ? ' ot-chip-on' : '') }, h('input', { type: 'checkbox', checked: item.on, onchange: e => { item.on = e.target.checked; paint(); } }), ' ' + label);
    const pickAll = (arr, on) => h('button', { class: 'ot-mini', onclick: () => { arr.forEach(x => x.on = on); paint(); } }, on ? '全选' : '全不选');
    box.append(
      h('p', { class: 'records-note' }, '程序只取出 PDF 里的词语和句子，再按这些内容重新出题（拼音配对、读句子、书写）。原卷的选择题、判断题和图片题不会照搬，需要的话生成后在下面补。'),
      h('label', { class: 'ot-block' }, '标题 ', h('input', { type: 'text', class: 'ot-wide', value: d.title, oninput: e => { d.title = e.target.value; } })),
      h('h4', {}, `词语（已选 ${d.words.filter(x => x.on).length}/${d.words.length}） `, pickAll(d.words, true), ' ', pickAll(d.words, false)),
      h('div', { class: 'ot-chips' }, d.words.map(w => chip(w, w.han))),
      h('label', { class: 'ot-block' }, '补充词语（空格分隔）', h('input', { type: 'text', class: 'ot-wide', value: d.extraWords, oninput: e => { d.extraWords = e.target.value; } })),
      h('h4', {}, `句子（已选 ${d.sents.filter(x => x.on).length}/${d.sents.length}） `, pickAll(d.sents, true), ' ', pickAll(d.sents, false)),
      h('div', { class: 'ot-chips' }, d.sents.map(s => chip(s, s.zh))),
      h('label', { class: 'ot-block' }, '补充句子（每行一句）', h('textarea', { rows: 3, class: 'ot-wide', oninput: e => { d.extraSents = e.target.value; } }, d.extraSents)));
    const words = [...new Set([...d.words.filter(x => x.on).map(x => x.han), ...d.extraWords.split(/\s+/).filter(Boolean)])];
    const sents = [...new Set([...d.sents.filter(x => x.on).map(x => x.zh), ...d.extraSents.split(/\n+/).map(s => s.trim()).filter(Boolean)])];
    box.append(h('div', { class: 'ot-checks' }, h('button', { class: 'primary', disabled: busy || (!words.length && !sents.length), onclick: () => {
      const src = { tool: 'worksheet-generator', v: 1, savedAt: new Date().toISOString(),
        ctrls: { cfgTitle: d.title || d.name, cfgLang: 'en', tMatchPinyin: words.length >= 2, nMatchPinyin: String(Math.min(5, words.length)), tWrite: words.length > 0, writeWords: words.filter(w => w.length <= 3).slice(0, 4).join(' '), writeTrace: false },
        words: words.map(han => ({ han })), sents: sents.map(zh => ({ zh })), qa: [], readChoice: [], readTF: [] };
      cur = adaptWorksheet(src, d.name); cur.source = { ...cur.source, tool: 'pdf' }; dirty = true; pdfDraft = null; results = null; speakGrades = {};
      setMessage(`已从 PDF 生成测试：${words.length} 个词语、${sents.length} 个句子。请校对拼音，补上需要的题目，再点右上角「保存」。`); paint();
    } }, `生成测试（${words.length} 词 · ${sents.length} 句）`), h('button', { onclick: () => { pdfDraft = null; setMessage(''); paint(); } }, '取消')));
    return box;
  }
  function genPanel() {
    const box = h('section', { class: 'ot-section ot-publish' }, h('header', {}, h('h3', {}, '🪄 从斑斓任务自动出题'), h('span', { class: 'ot-count' }, ctx.className ? `当前班级：${ctx.className}` : '')));
    if (!link) { loadLink().then(paint); box.append(h('p', { class: 'records-note' }, '正在读取斑斓连接…')); return box; }
    if (!link.token) {
      const u = h('input', { type: 'text', value: typedUser || link.username || '', placeholder: '斑斓老师用户名', autocomplete: 'username', oninput: e => { typedUser = e.target.value; } }), p = h('input', { type: 'password', placeholder: '密码', autocomplete: 'current-password' });
      box.append(h('p', { class: 'records-note' }, '用斑斓汉字的老师账号登录一次。'), h('div', { class: 'ot-checks' }, u, p, h('button', { class: 'primary', disabled: busy, onclick: async () => {
        busy = true; paint(); try { await banlanLogin(u.value.trim(), p.value); setMessage('已连接斑斓。'); } catch (e) { setMessage(e.message, true); } busy = false; paint(); } }, '登录斑斓')));
      return box;
    }
    if (!banlanClasses) loadBanlanClasses().then(paint, e => { setMessage(e.message, true); paint(); });
    const code = classCode();
    box.append(h('div', { class: 'ot-checks' }, h('label', {}, `${ctx.className} 对应的斑斓班级 `,
      h('select', { disabled: !banlanClasses, onchange: async e => { link.classes = { ...(link.classes || {}), [ctx.className]: e.target.value }; await saveLink(); genTasks = null; genPick = new Set(); paint(); } },
        h('option', { value: '' }, banlanClasses ? '— 选择 —' : '读取中…'),
        (banlanClasses || []).map(c => h('option', { value: c.classCode, selected: c.classCode === code }, `${c.name}（${c.classCode}）`)))),
      code && h('label', {}, check_(genArchived, v => { genArchived = v; genTasks = null; }), ' 包括已归档任务')));
    if (!code) return box;
    if (genTasks === null) { loadGenTasks(); box.append(h('p', { class: 'records-note' }, '正在读取斑斓任务…')); return box; }
    if (!genTasks.length) { box.append(h('p', { class: 'records-note' }, '这个斑斓班级还没有任务。先在斑斓汉字里给这个班布置任务（字、词或句子），再回来出题。')); return box; }
    box.append(h('p', { class: 'records-note' }, '勾选这个单元布置过的任务。系统会按斑斓词库补全拼音和英文释义，自动生成认读、书写和说的题目；生成后可以照常校对、补录音、修改。'),
      h('table', { class: 'records-table ot-table' }, h('thead', {}, h('tr', {}, ['选', '任务', '内容', '布置时间'].map(x => h('th', {}, x)))),
        h('tbody', {}, genTasks.map(t => h('tr', {},
          h('td', {}, h('input', { type: 'checkbox', checked: genPick.has(t.taskId), onchange: e => { e.target.checked ? genPick.add(t.taskId) : genPick.delete(t.taskId); paint(); } })),
          h('td', {}, t.title, t.archived ? h('small', {}, '（已归档）') : null),
          h('td', { class: 'ot-task-content' }, String(t.content || '').slice(0, 80) + (String(t.content || '').length > 80 ? '…' : '')),
          h('td', {}, String(t.createdAt || '').slice(0, 10)))))));
    const picked = genTasks.filter(t => genPick.has(t.taskId)), preview = picked.length ? generateFromTasks(picked) : null;
    if (preview) { const c = preview.content; box.append(h('p', { class: 'records-note' }, `将得到：字词 ${c.words.length} 个（${c.words.filter(w => !w.pyAuto).length} 个在斑斓词库里）、句子 ${c.sents.length} 句、书写 ${preview.write.words.length} 字。`)); }
    box.append(h('div', { class: 'ot-checks' }, h('button', { class: 'primary', disabled: !picked.length || busy, onclick: () => {
      if (!confirmLeave()) return;
      cur = generateFromTasks(picked); dirty = true; step = 1; pre = null; results = null; genOpen = false; results = null; speakGrades = {};
      setMessage(`已从 ${picked.length} 个斑斓任务生成测试。请校对（尤其是浅黄色的自动拼音），选好「计入」的 Unit 后点右上角「保存」。`); paint(); autoListen(false);
    } }, `生成测试（${picked.length} 个任务）`), h('button', { onclick: () => { genOpen = false; paint(); } }, '取消')));
    return box;
  }

  function section(key, title, points, cnt, ...body) {
    const per = cnt ? Math.round(points / cnt * 100) / 100 : 0;
    const shut = collapsed.has(key);
    return h('section', { class: 'ot-section' + (shut ? ' ot-shut' : ''), 'data-section': key },
      h('header', { class: 'ot-fold', title: shut ? '点击展开' : '点击收起', onclick: () => { shut ? collapsed.delete(key) : collapsed.add(key); paint(); } },
        h('span', { class: 'ot-caret' }, shut ? '▸' : '▾'), h('h3', {}, `${title} /${points}`), h('span', { class: 'ot-count' + (cnt ? '' : ' ot-empty') }, cnt ? `${cnt} 题 · 每题约 ${per} 分` : '暂无题目')),
      shut ? null : h('div', { class: 'ot-sec-body' }, ...body));
  }
  function check_(checked, onchange) { return h('input', { type: 'checkbox', checked, onchange: e => { onchange(e.target.checked); changed(); } }); }

  function shownList() { return Number.isInteger(ctx?.unit) ? list.filter(t => t.unit === ctx.unit) : list; }  // ★ 只显示当前单元的测试
  // ★ 醒目版：状态标签 + 步骤条
  function testStatus() {
    if (!cur) return shownList().length ? { text: `已有 ${shownList().length} 份测试 · 请选择`, cls: 'idle' } : { text: '未出题', cls: 'idle' };
    const saved = list.some(x => x.id === cur.id) && !dirty, pub = (cur.published || {})[classCode()];
    if (!saved) return { text: '未保存', cls: 'warn' };
    if (!pub) return { text: '已保存 · 未发布', cls: 'warn' };
    if (!pub.open) return { text: '已关闭', cls: 'idle' };
    return { text: '开放中' + (results ? ` · ${results.students.filter(s => s.attempts.length).length}/${ctx.students.length} 人已交` : ''), cls: 'live' };
  }
  function updateBadge() {
    const box = host?.closest('details'); if (!box) return;
    let badge = box.querySelector(':scope > summary .ot-status'); if (!badge) { badge = h('span', { class: 'ot-status' }); box.querySelector(':scope > summary')?.append(badge); }
    const s = testStatus(); badge.textContent = s.text; badge.className = 'ot-status ot-status-' + s.cls;
  }
  let step = null, pre = null;  // pre：在已有测试上回看 ① 单元 / ② 出题
  function stepsNav() {
    const saved = cur && list.some(x => x.id === cur.id) && !dirty, pub = cur && (cur.published || {})[classCode()];
    const items = [['① 出题与校对', saved], ['② 发布到班级', !!pub], ['③ 成绩', !!results]];
    return h('div', { class: 'ot-stepnav' }, items.map(([label, done], i) => h('button', { class: (step === i + 1 ? 'on ' : '') + (done ? 'done' : ''), disabled: !cur && i > 0, onclick: () => { step = i + 1; paint(); } }, (done ? '✓ ' : '') + label)));
  }
  function statusSteps() {
    const saved = cur && list.some(x => x.id === cur.id) && !dirty, pub = cur && (cur.published || {})[classCode()];
    const done = [!!cur, !!saved, !!pub, !!results], current = done.indexOf(false);
    return h('ol', { class: 'ot-steps' }, ['出题', '校对保存', '发布', '拉取成绩'].map((label, i) =>
      h('li', { class: done[i] ? 'done' : i === current ? 'current' : '' }, h('b', {}, done[i] ? '✓' : String(i + 1)), label)));
  }
  // ★ 左右两栏：左边试卷列表（按单元），右边选中试卷的「试卷内容 / 发布 / 成绩」
  const createdOf = t => { const m = String(t.id || '').match(/^t\d{4}(\d{2})(\d{2})(\d{2})(\d{2})/); return m ? `${m[1]}-${m[2]} ${m[3]}:${m[4]}` : ''; };
  const pubPills = t => { const e = Object.entries(t.published || {}); return e.length ? e.map(([code, p]) => h('span', { class: 'ot-pill ' + (p.open ? 'ot-pill-open' : 'ot-pill-closed') }, `${classOfCode(code)} ${p.open ? '●开放' : '⏸关闭'}`)) : [h('span', { class: 'ot-pill ot-pill-none' }, '未发布')]; };
  function sidePanel() {
    const items = shownList(), groups = UNITS.map((u, i) => [u, items.filter(t => t.unit === i)]).filter(([, a]) => a.length);
    const out = [h('button', { class: 'primary ot-new', disabled: busy, onclick: () => { if (!confirmLeave()) return; cur = null; dirty = false; genOpen = false; pdfDraft = null; results = null; step = null; setMessage(''); paint(); } }, '＋ 新建测试')];
    if (!groups.length) out.push(h('p', { class: 'records-note' }, '还没有测试。'));
    for (const [u, arr] of groups) {
      out.push(h('div', { class: 'ot-side-unit' }, u));
      for (const t of arr) out.push(h('button', { class: 'ot-side-item' + (cur && cur.id === t.id ? ' on' : ''), disabled: busy, onclick: () => { if (!cur || cur.id !== t.id) openTest(t.id); } },
        h('strong', {}, t.title), h('small', {}, '创建于 ' + createdOf(t)), h('span', { class: 'ot-side-pills' }, pubPills(t))));
    }
    return h('aside', { class: 'ot-side' }, out);
  }
  // ★ 顶部：切换试卷（按单元分组）+ 新建；标题只在下方出现一次
  const statusText = t => { const e = Object.entries(t.published || {}); return e.length ? e.map(([code, p]) => `${classOfCode(code)}${p.open ? '开放' : '关闭'}`).join('、') : '未发布'; };
  function switcher() {  // ★ 只显示「打开其他测试 ▾」，不重复显示当前测试名字
    const items = shownList().filter(t => !cur || t.id !== cur.id).sort((a, b) => a.unit - b.unit);
    return h('select', { class: 'ot-switch', disabled: busy || !items.length, title: '打开其他测试', onchange: e => { const v = e.target.value; e.target.value = ''; if (v) openTest(v); } },
      h('option', { value: '', selected: true }, items.length ? '📂 打开其他测试' : '📂 没有其他测试'),
      items.map(t => h('option', { value: t.id }, `${UNITS[t.unit]} · ${t.title}`)));
  }
  function topBar() {
    return null;  // ★ 已不用：新建页和测试页各自在页面里放切换入口
    const items = shownList();
    const pick = h('select', { class: 'ot-picker', disabled: busy, onchange: e => { if (e.target.value) openTest(e.target.value); } },
      h('option', { value: '', selected: !cur }, items.length ? (cur ? '— 切换到其他测试 —' : '— 选择已有测试 —') : '（还没有测试）'),
      items.slice().sort((a, b) => a.unit - b.unit).map(t => h('option', { value: t.id, selected: cur && cur.id === t.id }, t.title)));
    return h('div', { class: 'ot-topbar' }, h('label', {}, '测试 ', pick),
      cur ? null : h('button', { class: 'primary', disabled: busy, onclick: () => { genOpen = false; pdfDraft = null; setMessage(''); paint(); } }, '＋ 新建测试'),
      cur ? h('span', { class: 'ot-topbar-gap' }) : null,
      cur ? h('button', { class: (dirty || !list.some(x => x.id === cur.id)) ? 'primary' : '', disabled: busy || (!dirty && list.some(x => x.id === cur.id)), onclick: saveTest }, (!dirty && list.some(x => x.id === cur.id)) ? '✓ 已保存' : '保存 •') : null,
      cur && list.some(x => x.id === cur.id) ? h('button', { class: 'ot-danger', disabled: busy, onclick: deleteTest }, '删除') : null);
  }
  // ★ 一个「测试 ▾」菜单：新建 / 打开其他测试 / 删除
  function testMenu(t) {
    const others = shownList().filter(x => !t || x.id !== t.id).sort((a, b) => a.unit - b.unit), inList = !!t && list.some(x => x.id === t.id);
    const close = () => { openMenu = false; paint(); };
    const item = (label, fn, cls) => h('button', { class: 'ot-menu-item' + (cls ? ' ' + cls : ''), disabled: busy, onclick: e => { e.stopPropagation(); openMenu = false; fn(); } }, label);
    const menu = !openMenu ? null : h('div', { class: 'ot-menu', onclick: e => e.stopPropagation() },
      t ? item('＋ 新建测试', () => { if (!confirmLeave()) return paint(); cur = null; dirty = false; genOpen = false; pdfDraft = null; results = null; step = null; newUnit = null; pre = null; setMessage(''); paint(); }) : null,
      others.length ? h('div', { class: 'ot-menu-label' }, '打开已有测试') : h('div', { class: 'ot-menu-label' }, '还没有其他测试'),
      others.map(x => item(`${UNITS[x.unit]} · ${x.title}`, () => openTest(x.id))),
      inList ? h('div', { class: 'ot-menu-sep' }) : null,
      inList ? item('🗑 删除这份测试', () => deleteTest(), 'ot-menu-danger') : null);
    if (openMenu) setTimeout(() => document.addEventListener('click', function f() { document.removeEventListener('click', f); if (openMenu) close(); }), 0);
    return h('div', { class: 'ot-menu-wrap' }, h('button', { class: 'ot-hbtn', disabled: busy, onclick: e => { e.stopPropagation(); openMenu = !openMenu; paint(); } }, '📂 测试 ▾'), menu);
  }
  function classCtx(name) {
    const c = ((typeof data !== 'undefined' && data.classes) || []).find(x => x.excelClass === name);
    return { className: name, unit: ctx.unit, students: c ? (c.ids || []).map((id, i) => ({ id: String(id), name: (c.roster || [])[i] || '', row: i + 5 })).filter(x => x.name) : [] };
  }
  // ★ 顶部单元条：五个步骤都显示；下面一行列出这个单元的所有测试
  function unitBar(t, isNew, unitNow, hasUnit) {
    const startNew = u => { if (!confirmLeave()) return; cur = null; dirty = false; results = null; step = null; pre = null; genOpen = false; pdfDraft = null; newUnit = u; setMessage(''); paint(); };
    const pickUnit = async i => {
      if (t && isNew) { if (t.unit !== i) { t.unit = i; newUnit = i; changed(); } setMessage(''); return paint(); }  // 还没保存的新测试：改它计入的单元
      if (hasUnit && unitNow === i) return;
      const latest = list.filter(x => x.unit === i).sort((a, b) => a.id < b.id ? 1 : -1)[0];
      if (!latest) return startNew(i);  // 没有测试的单元：直接开始出题
      if (!confirmLeave()) return; dirty = false; pre = null; await openTest(latest.id);
    };
    const inUnit = hasUnit ? list.filter(x => x.unit === unitNow).sort((a, b) => a.id < b.id ? 1 : -1) : [];
    return h('div', { class: 'ot-unitbar' },
      h('div', { class: 'ot-unitbar-row' },
        h('div', { class: 'ot-unit-pick ot-unit-top' }, UNITS.map((u, i) => { const has = list.some(x => x.unit === i);
          return h('button', { class: (hasUnit && unitNow === i ? 'on ' : '') + (has ? 'ot-unit-lit' : 'ot-unit-dim ot-unit-open'), disabled: busy, title: has ? '打开这个单元的测试' : '这个单元还没有测试，点了开始出题', onclick: () => pickUnit(i) }, u); })),
        h('button', { class: 'ot-btn ot-unit-add', disabled: busy || (t && isNew), title: '在当前单元再新建一份测试', onclick: () => startNew(hasUnit ? unitNow : 0) }, '＋ 新建测试')),
      hasUnit && (inUnit.length + (t && isNew ? 1 : 0)) > 1 ? h('div', { class: 'ot-unit-tests' }, h('span', { class: 'ot-unit-tests-label' }, `${UNITS[unitNow]} 的测试：`),
        inUnit.map(x => { const isCur = t && x.id === t.id;
          return h('span', { class: 'ot-test-chip' + (isCur ? ' on' : '') },
            h('button', { class: 'ot-test-chip-main', disabled: busy || isCur, onclick: () => { if (!confirmLeave()) return; dirty = false; pre = null; openTest(x.id); } }, x.title, h('span', { class: 'ot-unit-pills' }, pubPills(x))),
            null); }),
        t && isNew ? h('span', { class: 'ot-test-chip on' }, h('span', { class: 'ot-test-chip-main' }, '新建测试（未保存）')) : null) : null);
  }
  function paint() {
    if (!host) return;
    const nodes = [];
    const done = () => host.replaceChildren(h('section', { class: 'ot-main ot-single' }, topBar(), nodes));
    updateBadge();
    const msg = message ? h('p', { class: 'ot-message' + (messageError ? ' ot-error' : '') }, message) : null;
    // ★ 一条进度条：① 单元 —— ② 出题 —— ③ 校对 —— ④ 发布 —— ⑤ 成绩；下面只显示当前这一步
    const t = cur, saved = !!t && list.some(x => x.id === t.id) && !dirty, isNew = !!t && !list.some(x => x.id === t.id);
    const unitNow = t ? t.unit : newUnit, hasUnit = Number.isInteger(unitNow);
    if (t && foldFor !== t.id) { foldFor = t.id; collapsed.clear(); ['listen', 'speak', 'read', 'write'].forEach(k => collapsed.add(k)); browseUnit = null; }  // ★ 听说读写默认收起
    if (t && isNew && step !== 1) step = 1;
    if (t && step === null) step = Object.keys(t.published || {}).length ? 3 : 1;
    const active = !t ? (hasUnit ? 2 : 1) : pre === 'source' ? 2 : step + 2;  // ★ 单元改在顶部单元条选，步骤只剩 出题/校对/发布/成绩
    const pubN = t ? Object.keys(t.published || {}).length : 0;
    const src = t ? (t.source || {}) : {}, srcName = !t ? '' : src.tool === 'banlan-tasks' ? '斑斓任务' : (src.file || 'JSON');
    const go = n => { setMessage(''); if (n <= 2) { pre = n === 1 ? 'unit' : 'source'; if (!t && n === 2) pre = null; } else { pre = null; step = n - 2; } paint(); };
    // ★ 在「① 单元」里切到别的单元浏览时，步骤条跟着这个单元走，不再显示当前测试的进度
    const away = false;
    const stepDef = away ? [
      ['单元', UNITS[browseUnit], true, false],
      ['出题', '未出题', false, true],
      ['校对', '', false, true],
      ['发布', '', false, true],
      ['成绩', '', false, true]] : [
      ['单元', hasUnit ? UNITS[unitNow] : '未选', hasUnit, false],
      ['出题', t ? (src.tool === 'banlan-tasks' ? '斑斓任务' : '已导入') : '未出题', !!t, !hasUnit],
      ['校对', !t ? '' : saved ? '已保存' : '未保存', saved, !t],
      ['发布', !t || isNew ? '' : pubN ? `${pubN} 个班` : '未发布', pubN > 0, !t || isNew],
      ['成绩', '', !!results, !t || isNew]];
    // ★ 测试名只在单元条的测试那一行出现一次；保存按钮放在那一行右边
    nodes.push(unitBar(t, isNew, unitNow, hasUnit));
    // ★ 大标题：单元 + 测试名（测试名只在这里大字显示；单元有好几份测试时，单元条下面才列出来供切换）
    nodes.push(h('div', { class: 'ot-page-top' }, h('h2', { class: 'ot-main-title ot-new-title' + (hasUnit ? ' ot-unit-title-big' : '') },
        hasUnit ? [UNITS[unitNow], h('small', { class: 'ot-title-sub' }, t && !isNew ? `《${t.title}》` : '新建测试')] : '在线测试'),
      h('div', { class: 'ot-page-actions' },
        t && !isNew ? h('button', { class: 'ot-hbtn ot-del-top', disabled: busy, title: '删除这份测试', onclick: () => deleteTest(t) }, '删除') : null,
        t ? h('button', { class: 'ot-hbtn' + (saved ? ' ot-hbtn-ok' : ' ot-hbtn-main'), disabled: busy || saved, onclick: saveTest }, saved ? '✓ 已保存' : '保存') : null)));
    nodes.push(h('ol', { class: 'ot-stepper ot-stepper4' }, stepDef.slice(1).map(([label, sub, ok, off], i) =>
      h('li', { class: (active === i + 2 ? 'on ' : '') + (ok ? 'ok ' : '') + (off ? 'off' : '') },
        h('button', { disabled: off || busy, onclick: () => go(i + 2) },
          h('span', { class: 'ot-dot' }, ok && active !== i + 2 ? '✓' : String(i + 1)),
          h('span', { class: 'ot-st-text' }, h('b', {}, label), sub ? h('small', {}, sub) : null))))));
    if (msg) nodes.push(msg);
    if (active === 1) {  // 还没选单元
      nodes.push(h('div', { class: 'ot-pane' }, h('p', { class: 'ot-pane-q' }, '👆 先在上面选一个单元。'), h('p', { class: 'records-note' }, '有测试的单元会打开最新的一份；还没有测试的单元，点了直接开始出题。')));
      return done();
    }
    if (active === 2) {
      if (t) {
        nodes.push(h('div', { class: 'ot-pane' }, h('div', { class: 'ot-src-done' }, h('span', {}, src.tool === 'banlan-tasks' ? '🪄 来源：斑斓任务' : `📂 来源文件：${src.file || 'JSON'}`),
          isNew ? h('button', { class: 'ot-btn', disabled: busy, onclick: () => { if (!confirmLeave()) return; cur = null; dirty = false; results = null; step = null; pre = null; setMessage(''); paint(); } }, '换一个') : null),
          h('p', { class: 'records-note' }, isNew ? '想换别的文件或任务，点「换一个」。' : '已保存的测试不能更换来源；想用别的题，点顶部「＋ 新建测试」再出一份。'),
          h('div', { class: 'ot-next' }, h('button', { class: 'primary', onclick: () => go(3) }, '下一步：② 校对 →'))));
        return done();
      }
      if (pdfDraft) { nodes.push(pdfPanel()); return done(); }
      if (genOpen) { nodes.push(h('div', { class: 'ot-back-row' }, h('button', { class: 'ot-btn', onclick: () => { genOpen = false; setMessage(''); paint(); } }, '← 返回')), genPanel()); return done(); }
      const pick = f => isPdf(f) ? importPaper(f) : importFile(f);  // ★ 原卷 PDF
      const fileInput = h('input', { type: 'file', accept: '.json,application/json,.pdf,application/pdf', hidden: true, onchange: e => { pick(e.target.files[0]); e.target.value = ''; } });
      const drop = dropTarget(h('div', { class: 'ot-drop', onclick: () => fileInput.click() },
        h('strong', {}, '⬇️ 把 JSON 或 PDF 文件拖到这里'), h('span', {}, '测试题生成器导出的 .json，或项目组的原卷 PDF（照原卷出题，你只点答案）；也可以点这里选择文件')),
        f => isJson(f) || isPdf(f), f => pick(f[0]), '请拖入 .json 或 .pdf 文件。');
      nodes.push(dropTarget(h('div', { class: 'ot-pane' }, h('p', { class: 'ot-pane-q' }, `用什么为 ${UNITS[unitNow]} 出题？`), drop,
        fileInput, h('p', { class: 'records-note ot-tiles-note' }, '试卷分 听 /10、说 /10、认读 /15、书写 /15 四部分。原卷 PDF 的分值会自动按这个比例换算。')), f => isJson(f) || isPdf(f), f => pick(f[0]), '请拖入 .json 或 .pdf 文件。'));
      return done();
    }
    const c = t.content, cnt = counts(t);
    if (step === 2) { nodes.push(publishPanel()); return done(); }
    if (step === 3) {
      const names = Object.keys(t.published || {}).map(classOfCode);
      if (names.length && !names.includes(ctx.className)) { ctx = classCtx(names[0]); results = null; skippedCells = []; }
      if (names.length > 1) nodes.push(h('div', { class: 'ot-classchips' }, h('span', {}, '查看班级：'), names.map(n => h('button', { class: n === ctx.className ? 'on' : '', disabled: busy, onclick: () => { ctx = classCtx(n); results = null; skippedCells = []; pullResults(); } }, n))));
      nodes.push(resultsPanel()); return done();
    }
    if (t.kind === 'paper') {  // ★ 原卷 PDF：自己的校对页
      nodes.push(...paperReview(t));
      nodes.push(h('div', { class: 'ot-next' }, h('button', { class: 'primary', disabled: busy, onclick: async () => { if (!saved) await saveTest(); if (!dirty) { step = 2; paint(); } } }, saved ? '下一步：③ 发布 →' : '保存，下一步：③ 发布 →')));
      return done();
    }
    const issues = check(t);
    if (issues.length) nodes.push(h('details', { class: 'ot-issue-box' }, h('summary', {}, `⚠️ 出题检查：有 ${issues.length} 条提醒（点开查看）`), h('ul', { class: 'ot-issues' }, issues.map(x => h('li', { class: 'ot-' + x.level }, x.text)))));

    // 听
    const refOptions = sel => [h('option', { value: '', selected: !sel }, '— 未配对 —'),
      h('optgroup', { label: '词语' }, c.words.map(w => h('option', { value: w.id, selected: sel === w.id }, w.han))),
      h('optgroup', { label: '句子' }, c.sents.map(s => h('option', { value: s.id, selected: sel === s.id }, s.zh))),
      c.qa.length ? h('optgroup', { label: '问答（听问题选回答）' }, c.qa.map(q => h('option', { value: q.id, selected: sel === q.id }, q.q))) : null];
    const plan = t.listen.plan, planNote = !Array.isArray(plan) ? '' : !plan.length ? '原卷没有勾选听力题，这一部分不出题。'
      : '照原卷出题：' + Object.entries(t.listen.want || {}).map(([k, v]) => `${LISTEN_TYPES[k]} ${v} 题`).join('，') + `，每题 ${t.listen.optN || 4} 个选项。`;
    nodes.push(section('listen', '听', 10, cnt.listen,
      planNote ? h('p', { class: 'records-note' }, h('b', {}, planNote)) : null,
      h('p', { class: 'records-note' }, Array.isArray(plan) ? '点「🔊 自动生成录音」用标准普通话朗读原卷要听的内容，试听后可移除不要的；想用真人声音，上传按内容命名的录音（如「你叫什么名字？.mp3」），会自动配对。' : '学生听录音后从选项里选出听到的词语或句子。点「🔊 自动生成录音」用标准普通话朗读（默认最多 6 个词语 + 4 个句子），试听后可移除不要的；想用真人声音，上传按内容命名的录音（如「学校.mp3」），会自动配对。'),
      h('button', { class: 'ot-button', disabled: busy, onclick: () => autoListen(true) }, '🔊 自动生成录音'),
      dropTarget(h('label', { class: 'ot-button', title: '也可以把录音文件直接拖到这个按钮上' }, '🎧 上传真人录音…（可拖入）', h('input', { type: 'file', accept: 'audio/*,video/*,.mp3,.m4a,.aac,.wav,.ogg,.webm,.mov,.mp4,.m4v', multiple: true, hidden: true, onchange: e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) uploadAudio(f); } })), isAudio, f => uploadAudio(f), '请拖入录音或视频文件（mp3、m4a、wav、mov 等）。'),
      t.listen.items.length ? h('table', { class: 'records-table ot-table' }, h('thead', {}, h('tr', {}, h('th', {}, '题型'), h('th', {}, '录音'), h('th', {}, '对应内容'), h('th', {}, '试听'), h('th', {}, ''))),
        h('tbody', {}, t.listen.items.map(x => h('tr', { class: x.ref ? '' : 'ot-row-warn' },
          h('td', {}, x.ref ? (LISTEN_TYPES[kindOf(x)] || '') : '—'),
          h('td', {}, x.audio),
          h('td', {}, h('select', { onchange: e => { const v = e.target.value; x.kind = x.kind === 'img' && v.startsWith('w') ? 'img' : undefined; if (!x.kind) delete x.kind; x.ref = v; changed(); } }, refOptions(x.ref))),
          h('td', {}, h('audio', { controls: true, preload: 'none', src: `/test-audio?id=${encodeURIComponent(t.id)}&name=${encodeURIComponent(x.audio)}` })),
          h('td', {}, h('button', { onclick: () => { t.listen.items = t.listen.items.filter(y => y !== x); changed(); } }, '移除')))))) : null));

    // 说
    nodes.push(section('speak', '说', 10, cnt.speak,
      h('p', { class: 'records-note' }, '学生在线录音，你在星星榜里逐条试听、点档位评分。勾选要出的题：朗读句子，或听问题后口头回答。'),
      h('table', { class: 'records-table ot-table' }, h('thead', {}, h('tr', {}, h('th', {}, '出题'), h('th', {}, '方式'), h('th', {}, '内容'))),
        h('tbody', {}, t.speak.items.map(x => h('tr', {},
          h('td', {}, check_(x.on, v => x.on = v)),
          h('td', {}, x.mode === 'read' ? '朗读' : '回答问题'),
          h('td', {}, refText(x.ref), x.mode === 'answer' ? h('small', {}, `　参考答案：${(c.qa.find(q => q.id === x.ref) || {}).a || ''}`) : null)))))));

    // 认读
    const avail = cnt.avail;
    nodes.push(section('read', '认读', 15, cnt.read,
      h('table', { class: 'records-table ot-table' }, h('thead', {}, h('tr', {}, h('th', {}, '出题'), h('th', {}, '题型'), h('th', {}, '组数 / 题数'), h('th', {}, '可用内容'), h('th', {}, '计分项'))),
        h('tbody', {}, t.read.parts.map(p => { const [label, need, scaled] = READ_TYPES[p.type]; return h('tr', { class: p.enabled && !avail[need] ? 'ot-row-warn' : '' },
          h('td', {}, check_(p.enabled, v => p.enabled = v)), h('td', {}, label),
          h('td', {}, scaled ? h('input', { type: 'number', min: 1, max: 20, step: 1, value: p.count || 1, onchange: e => { p.count = Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1)); changed(); } }) : '全部'),
          h('td', {}, String(avail[need] || 0)), h('td', {}, String(partItems(p, avail)))); }))),
      c.words.length ? h('details', { open: c.words.some(w => w.pyAuto) }, h('summary', {}, `词语表（${c.words.length}）`),
        h('table', { class: 'records-table ot-table' }, h('thead', {}, h('tr', {}, h('th', {}, '汉字'), h('th', {}, '拼音'), h('th', {}, '英文释义'), h('th', {}, '图片'))),
          h('tbody', {}, c.words.map(w => h('tr', {}, h('td', { class: 'ot-han' }, w.han),
            h('td', {}, h('input', { type: 'text', value: w.py, class: 'ot-py' + (w.pyAuto ? ' ot-auto' : ''), onchange: e => { w.py = e.target.value.trim(); w.pyAuto = false; changed(); } })),
            h('td', {}, h('input', { type: 'text', value: w.en || '', placeholder: '（可选）', onchange: e => { w.en = e.target.value.trim(); changed(); } })),
            h('td', {}, w.img ? h('img', { src: w.img, class: 'ot-thumb', alt: w.han }) : '—')))))) : null,
      (c.readChoice.length || c.readTF.length || c.passage) ? h('details', { open: issues.some(x => /阅读|判断/.test(x.text)) }, h('summary', {}, '阅读短文与题目'),
        h('label', { class: 'ot-block' }, '短文', h('textarea', { rows: 4, class: 'ot-passage', value: c.passage, onchange: e => { c.passage = e.target.value; changed(); } })),
        c.readChoice.map((x, i) => h('div', { class: 'ot-choice' + (validChoice(x) ? '' : ' ot-row-warn') }, h('b', {}, `选择 ${i + 1}`),
          h('input', { type: 'text', class: 'ot-wide', value: x.q, placeholder: '问题', onchange: e => { x.q = e.target.value.trim(); changed(); } }),
          h('input', { type: 'text', class: 'ot-wide', value: x.options.join('｜'), placeholder: '选项，用「｜」分隔，如：阿里｜哈桑｜我', onchange: e => { x.options = e.target.value.split(/[｜|]/).map(v => v.trim()).filter(Boolean); if (x.answer >= x.options.length) x.answer = 0; changed(); } }),
          h('label', {}, '正确答案 ', x.options.length ? h('select', { onchange: e => { x.answer = Number(e.target.value); changed(); } }, x.options.map((o, j) => h('option', { value: j, selected: x.answer === j }, `${'ABCDEF'[j] || j + 1}. ${o}`))) : h('em', {}, '先填选项')))),
        c.readTF.map((x, i) => h('div', { class: 'ot-q' }, h('b', {}, `判断 ${i + 1}. `), x.s, ' ',
          h('select', { onchange: e => { x.correct = e.target.value === '1'; changed(); } }, h('option', { value: '1', selected: x.correct }, '✓ 对'), h('option', { value: '0', selected: !x.correct }, '✗ 错'))))) : null,
      c.unscramble.length ? h('details', {}, h('summary', {}, `连词成句（${c.unscramble.length}）`), h('p', { class: 'records-note' }, '学生把打乱的词块排回原句。词块之间用空格分开，可以修改；判分时只看排出的句子是否与原句一致。'),
        c.unscramble.map(x => h('div', { class: 'ot-q' }, h('input', { type: 'text', class: 'ot-wide', value: x.tokens.join(' '), onchange: e => { x.tokens = e.target.value.split(/\s+/).filter(Boolean); changed(); } }), h('small', {}, `　原句：${x.text}`)))) : null,
      (c.fill.length || c.place.length) ? h('details', {}, h('summary', {}, '选词填空 / 词语归位'),
        c.fill.map((x, i) => h('div', { class: 'ot-q' }, h('b', {}, `填空 ${i + 1}. `), x.parts.map(p => p.b ? h('mark', {}, p.b) : p.t))),
        c.fill.length ? h('p', { class: 'records-note' }, '干扰词：', h('input', { type: 'text', class: 'ot-wide', value: c.fillExtra.join(' '), placeholder: '可选，空格分隔', onchange: e => { c.fillExtra = e.target.value.split(/\s+/).filter(Boolean); changed(); } })) : null,
        c.place.map((x, i) => h('div', { class: 'ot-q' }, h('b', {}, `归位 ${i + 1}. `), x.parts.map(p => p.b ? h('mark', {}, p.b) : p.t)))) : null));

    // 书写
    nodes.push(section('write', '书写', 15, cnt.write,
      h('p', { class: 'records-note' }, '学生在手机或平板上按笔顺书写，系统逐笔判断并按错误次数计分。用电脑答题的学生会被提示换到手机或平板完成这一部分。'),
      h('div', { class: 'ot-checks' },
        h('label', {}, check_(t.write.enabled, v => t.write.enabled = v), ' 出书写题'),
        h('label', {}, check_(t.write.trace, v => t.write.trace = v), ' 显示描红字（不勾＝看拼音默写）')),
      h('label', { class: 'ot-block' }, '要写的词语（空格分隔）', h('input', { type: 'text', class: 'ot-wide', value: t.write.words.join(' '), onchange: e => { t.write.words = e.target.value.split(/\s+/).filter(Boolean); changed(); } }))));
    nodes.push(h('div', { class: 'ot-next' }, h('button', { class: 'primary', disabled: busy, onclick: async () => { if (!saved) await saveTest(); if (!dirty) { step = 2; paint(); } } }, saved ? '下一步：③ 发布 →' : '保存，下一步：③ 发布 →')));
    done();
  }

  window.renderOnlineTests = async (container, context) => {
    host = container; if (context) { if (context.className !== ctx.className) results = null; if (cur && Number.isInteger(context.unit) && cur.unit !== context.unit && !dirty) cur = null; ctx = context; } paint();
    await refreshList(); if (host === container) paint();
    // ★ 进入页面时自动打开本单元最新的测试；已发布的自动拉取成绩
    if (host === container && !cur && !dirty && !genOpen && !pdfDraft && shownList().length) {
      if (!link) await loadLink();
      const code = classCode(), pick = shownList().find(x => (x.published || {})[code]?.open) || shownList().find(x => (x.published || {})[code]) || shownList()[0];
      await openTest(pick.id);
      if (cur && classCode() && (cur.published || {})[classCode()] && link?.token) await pullResults();
    }
  };
  window.onlineTestsDirty = () => dirty;
  window.onlineTestsAdapter = { adaptWorksheet, check, counts, pdfCandidates, buildExam };  // 供测试使用

  // ═════════ ★ 独立入口：主界面「📝 在线测试」全屏页（总表里只保留分数） ═════════
  let ota = null, otaUnit = null, otaClass = null;
  function otaClasses() { return ((typeof data !== 'undefined' && data.classes) || []).filter(c => c.excelClass); }
  function otaCtx() {
    const c = otaClasses().find(x => x.excelClass === otaClass) || otaClasses()[0]; if (!c) return null; otaClass = c.excelClass;
    return { className: c.excelClass, unit: otaUnit, students: (c.ids || []).map((id, i) => ({ id: String(id), name: (c.roster || [])[i] || '', row: i + 5 })).filter(s => s.name) };
  }
  function otaRender() {
    const ctx2 = otaCtx(); if (ctx2) window.renderOnlineTests(ota.querySelector('#otaHost'), ctx2);
  }
  window.openOnlineTests = () => {
    if (!ota) {
      ota = h('div', { id: 'onlineTestApp', class: 'ota' },
        h('header', { class: 'ota-head' }, h('h1', {}, '📝 在线测试'),
          h('button', { class: 'ota-close', onclick: () => { if (dirty && !confirm('当前测试有未保存的修改，确定离开吗？')) return; ota.hidden = true; } }, '返回星星榜')),
        h('main', { class: 'ota-body' }, h('div', { id: 'otaHost', class: 'ota-host' })));
      document.body.append(ota);
      ['dragover', 'drop'].forEach(t => ota.addEventListener(t, e => e.preventDefault()));  // ★ 拖到别处不会打开文件
    }
    otaClass = (typeof data !== 'undefined' && data.classes[data.active] && data.classes[data.active].excelClass) || otaClass || (otaClasses()[0] || {}).excelClass;  // 默认用主界面当前的班
    if (!dirty && !pdfDraft && !genOpen) { pre = null; browseUnit = null; setMessage(''); }  // ★ 打开就是当前测试；顶部单元条可切换
    ota.hidden = false; otaRender();
  };
  function otaButton() {
    if (document.getElementById('onlineTestLaunch')) return;
    const bar = document.querySelector('.bar'); if (!bar) return;
    const b = h('button', { id: 'onlineTestLaunch', onclick: () => window.openOnlineTests() }, '📝 在线测试');
    const before = document.getElementById('recordsLaunch') || document.getElementById('finish');
    bar.insertBefore(b, before || null);
  }
  if (window.classroomConnection) setTimeout(otaButton, 0); else window.addEventListener('classroom-ready', () => setTimeout(otaButton, 0), { once: true });
})();
