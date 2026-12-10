/* ★ 原卷 PDF → 试卷草稿（项目组 Performance Task / Pop Quiz 模板）
 * 浏览器（星星榜）和 Node（测试）共用。只依赖 pdf.js；不猜答案（答案由老师在校对时点选）。
 * 文字按坐标解析：拼音按位置配到下面的汉字上；图片记下位置，由调用方从渲染好的页面里裁出来。
 */
(function (root) {
  const HAN = /[㐀-鿿]/;
  const TONE = { 'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a', 'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e', 'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i', 'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o', 'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u', 'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v', 'ü': 'v' };
  const SYL = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(iang|iong|uang|ueng|ang|eng|ing|ong|ian|iao|uai|uan|van|ai|ei|ao|ou|an|en|er|ia|ie|in|iu|ua|uo|ui|un|vn|ve|ue|a|o|e|i|u|v|ng|n)$/;
  const plain = s => s.toLowerCase().replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g, c => TONE[c]);
  const isSyl = s => SYL.test(plain(s)) && !/^(n|ng)$/.test(plain(s));
  const hasTone = s => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(s);
  // 一段拉丁文字是不是拼音：每个词都是合法音节（"buy milk"、"teacher" 不是）
  const isPinyin = s => { const w = s.trim().split(/\s+/).filter(Boolean); return w.length > 0 && w.every(isSyl) && (w.some(hasTone) || w.length >= 1); };

  // 有的 PDF 用部首兼容字（⼀ ⾳ ⾥ ⻅）代替普通汉字：统一换回来
  const RAD = { '⻅': '见', '⻓': '长', '⻔': '门', '⻜': '飞', '⻢': '马', '⻥': '鱼', '⻛': '风', '⻋': '车', '⻉': '贝', '⻚': '页', '⻙': '韦', '⻘': '青', '⻬': '齐', '⻮': '齿', '⻰': '龙', '⻳': '龟', '⻝': '食', '⻆': '角', '⻨': '麦', '⻩': '黄', '⻄': '西', '⻓': '长', '⺠': '民', '⻚': '页' };
  const norm = s => s.replace(/[\u2F00-\u2FDF]/g, c => c.normalize('NFKC')).replace(/[⺀-⻿]/g, c => RAD[c] || c);
  // ---------- 1. 抽取：每页文字（带坐标）+ 图片位置 ----------
  async function extract(pdfjsLib, data) {
    const doc = await pdfjsLib.getDocument({ data }).promise, pages = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent();
      const texts = tc.items.filter(i => i.str && i.str.trim()).map(i => ({ s: norm(i.str), x: i.transform[4], y: vp.height - i.transform[5], h: Math.abs(i.transform[3]) || Math.abs(i.transform[0]), w: i.width }));
      const ops = await pg.getOperatorList(), O = pdfjsLib.OPS, st = [[1, 0, 0, 1, 0, 0]], images = [];
      const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
      ops.fnArray.forEach((f, k) => {
        const a = ops.argsArray[k];
        if (f === O.save) st.push(st[st.length - 1].slice()); else if (f === O.restore) st.length > 1 && st.pop();
        else if (f === O.transform) st[st.length - 1] = mul(st[st.length - 1], a);
        else if (f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintJpegXObject) {
          const m = st[st.length - 1], w = Math.abs(m[0]), h = Math.abs(m[3]);
          if (w > 8 && h > 8) images.push({ p: p - 1, x: m[4], y: vp.height - m[5] - h, w, h });
        }
      });
      pages.push({ w: vp.width, h: vp.height, texts, images });
    }
    return pages;
  }

  // ---------- 2. 版面整理 ----------
  const PAGE = 2000;  // 多页串成一条长卷：第 p 页的 y 加 p*PAGE
  function layout(pages) {
    const T = [], I = [];
    pages.forEach((pg, p) => {
      pg.texts.forEach(t => T.push({ ...t, p, Y: t.y + p * PAGE }));
      pg.images.forEach(im => I.push({ ...im, p, Y: im.y + p * PAGE }));
    });
    // 图片背后的说明文字（「图：…」「插图：…」）和图上的小字：不当题目内容，记成图片说明
    const inImg = t => I.find(im => t.p === im.p && t.x >= im.x - 2 && t.x <= im.x + im.w + 2 && t.y >= im.y - 2 && t.y <= im.y + im.h + 4);
    const alts = [];
    const rest = [];
    for (const t of T) {
      if (/^(插)?图：/.test(t.s.trim()) || (t.h <= 8.5 && inImg(t))) { const im = inImg(t) || nearestImg(I, t); if (im) im.alt = ((im.alt || '') + t.s).trim(); alts.push(t); continue; }
      if (inImg(t) && t.h <= 10.5 && !HAN.test(t.s)) { const im = inImg(t); im.alt = ((im.alt || '') + ' ' + t.s).trim(); im.w = Math.max(im.w, t.x + t.w - im.x + 2); const top = t.y - t.h * 0.95; if (top < im.y) { im.h += im.y - top; im.Y -= im.y - top; im.y = top; } continue; }  // 图上的小字（如 teacher）超出图框：裁图时一起包进去
      rest.push(t);
    }
    // 「图：数字」「9」这样被拆开的说明：紧跟着的同一行小字也算进去
    for (const t of rest.slice()) if (t.h <= 8.5 && alts.some(a => a.p === t.p && Math.abs(a.y - t.y) < 1 && t.x - (a.x + a.w) < 3)) { rest.splice(rest.indexOf(t), 1); const im = nearestImg(I, t); if (im) im.alt = (im.alt || '') + ' ' + t.s.trim(); }
    // 拼音碎片合并（"jià"+"o"、"shé"+"n"）：同一行、首尾相接
    const lat = rest.filter(t => !HAN.test(t.s) && /[a-zA-Züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(t.s) && t.h <= 16.5 && !/^\s*[A-D]\s*$/.test(t.s)).sort((a, b) => a.Y - b.Y || a.x - b.x);
    const merged = [];
    for (const t of lat) {
      const m = merged[merged.length - 1];
      if (m && Math.abs(m.Y - t.Y) < 0.8 && t.x - (m.x + m.w) < 0.9 && !/\s$/.test(m.s) && !/^\s/.test(t.s)) { m.s += t.s; m.w = t.x + t.w - m.x; m.frags++; }
      else merged.push({ ...t, frags: 1 });
    }
    const pinyin = [], other = rest.filter(t => !lat.includes(t));
    for (const m of merged) {
      if (m.frags > 1 && !isPinyin(m.s) && /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/i.test(m.s.trim())) { const seg = fixPy(m.s); if (seg.includes(' ') && isPinyin(seg)) m.s = seg; }  // 挤在一起的「xuéxiào」→「xué xiào」
      (isPinyin(m.s) ? pinyin : other).push(m);
    }
    // 拼音按音节拆开，每个音节估算位置
    const syls = [];
    for (const m of pinyin) {
      const parts = m.s.split(/(\s+)/), total = m.s.length || 1; let off = 0;
      for (const part of parts) { if (part.trim()) syls.push({ s: part.trim(), p: m.p, Y: m.Y, x: m.x + m.w * off / total, w: m.w * part.length / total }); off += part.length; }
    }
    // 汉字逐字拆开（有的文字块是「这是」两个字一起）
    const chars = [];
    for (const t of other) {
      const s = t.s, n = [...s].length;
      if (HAN.test(s) && n > 1 && !/\s/.test(s)) [...s].forEach((c, i) => chars.push({ ...t, s: c, x: t.x + t.w * i / n, w: t.w / n }));
      else chars.push(t);
    }
    // 音节配到正下方的汉字上
    for (const sy of syls) {
      const cx = sy.x + sy.w / 2;
      let best = null, bd = 1e9;
      for (const c of chars) {
        if (!HAN.test(c.s) || c.p !== sy.p || c.py) continue;
        const dy = c.Y - sy.Y; if (dy < 6 || dy > 36) continue;
        const d = Math.abs(c.x + c.w / 2 - cx) + Math.abs(dy - 20) * 0.3;
        if (Math.abs(c.x + c.w / 2 - cx) < Math.max(10, c.w * 0.75) && d < bd) { bd = d; best = c; }
      }
      if (best) best.py = sy.s; else sy.orphan = true;
    }
    // 第二轮：连写的拼音（"xué xiào shí táng"）位置是估算的，没配上的字到上方剩下的音节里放宽距离再找
    for (const c of chars) {
      if (!HAN.test(c.s) || c.py) continue;
      let best = null, bd = 1e9;
      for (const sy of syls) { if (!sy.orphan || sy.p !== c.p) continue; const dy = c.Y - sy.Y; if (dy < 6 || dy > 36) continue; const d = Math.abs(c.x + c.w / 2 - (sy.x + sy.w / 2)); if (d < 26 && d < bd) { bd = d; best = sy; } }
      if (best) { c.py = best.s; best.orphan = false; }
    }
    return { chars: chars.sort((a, b) => a.Y - b.Y || a.x - b.x), syls, images: I };
  }
  function nearestImg(I, t) { let b = null, d = 1e9; for (const im of I) { if (im.p !== t.p) continue; const dd = Math.hypot(im.x + im.w / 2 - t.x, im.y + im.h / 2 - t.y); if (dd < d) { d = dd; b = im; } } return d < 120 ? b : null; }

  // 按行聚类（基线差 4 以内算一行）
  function lines(items) {
    const out = [];
    for (const t of items.slice().sort((a, b) => a.Y - b.Y || a.x - b.x)) {
      const l = out.find(l => Math.abs(l.Y - t.Y) < 4 && Math.abs(l.h - t.h) < 6);
      if (l) { l.items.push(t); l.Y = Math.min(l.Y, t.Y); } else out.push({ Y: t.Y, h: t.h, items: [t] });
    }
    out.forEach(l => l.items.sort((a, b) => a.x - b.x));
    return out.sort((a, b) => a.Y - b.Y);
  }
  // 一串文字 → 带拼音的片段 [[字, 拼音], ...]；空白括号（ ）→ { blank }
  function rich(items, blanks) {
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const t = items[i], s = t.s;
      if (/^[（(]$/.test(s.trim())) {  // 括号：中间空着就是填空
        const j = items.findIndex((u, k) => k > i && /^[）)]/.test(u.s.trim()));
        if (j > i && (j === i + 1 || items.slice(i + 1, j).every(u => !u.s.trim()))) {
          if (blanks) { out.push({ blank: blanks.next() }); out.push(...rich([{ ...items[j], s: items[j].s.trim().slice(1) }].filter(u => u.s), null)); i = j; continue; }
        }
      }
      if (HAN.test(s) && [...s].length === 1) out.push(t.py ? [s, t.py] : [s]);
      else out.push([s]);
    }
    // 相邻的纯文字片段合并（标点、数字、英文）
    const merged = [];
    for (const x of out) { const m = merged[merged.length - 1]; if (Array.isArray(x) && x.length === 1 && m && Array.isArray(m) && m.length === 1 && !HAN.test(m[0] + x[0])) m[0] += x[0]; else merged.push(x); }
    return merged;
  }
  const txt = rt => rt.map(x => Array.isArray(x) ? x[0] : '（　）').join('');
  const gapSplit = (items, gap) => { const segs = []; let cur = []; for (const t of items) { const p = cur[cur.length - 1]; if (p && t.x - (p.x + p.w) > gap) { segs.push(cur); cur = []; } cur.push(t); } if (cur.length) segs.push(cur); return segs; };
  const isLabel = s => /^\s*[（(]\s*\d+\s*[）)]\s*$|^\s*\d+\s*[.．]\s*$/.test(s);
  const labelNum = s => +(s.match(/\d+/) || [0])[0];

  // ---------- 3. 解析 ----------
  function parse(pages) {
    const { chars, syls, images } = layout(pages);
    const warn = [];
    const all = lines(chars);
    const textOf = l => l.items.map(t => t.s).join('');
    // 标题信息
    const head = all.slice(0, 3).map(textOf).join(' ');
    const level = (head.match(/Level\s*(\d+)/i) || [])[1], term = (head.match(/Term\s*(\d+)/i) || [])[1];
    const kind = /Performance Task/i.test(head) ? 'Performance Task' : /quiz/i.test(head) ? 'Pop Quiz' : '';
    // Part 1–4
    const parts = [];
    for (const l of all) { const s = textOf(l); const m = s.match(/Part\s*(\d)\s*([A-Za-z]+)/); if (m && l.h >= 14) parts.push({ n: +m[1], name: m[2].toLowerCase(), Y: l.Y, pts: +((s.match(/(\d+)\s*分/) || [])[1] || 0) }); }
    parts.forEach((p, i) => p.end = parts[i + 1] ? parts[i + 1].Y : 1e9);
    const key = n => /listen/.test(n) ? 'listen' : /speak/.test(n) ? 'speak' : /read/.test(n) ? 'read' : /writ/.test(n) ? 'write' : null;
    const out = { title: [kind, level ? 'Level ' + level : '', term ? 'Term ' + term : ''].filter(Boolean).join(' · '), level: level ? +level : null, srcPoints: {}, listen: { items: [] }, speak: { items: [] }, read: { parts: [] }, write: { parts: [] }, warnings: warn };
    let id = 0; const nid = p => p + (++id);
    const inPart = (p, Y) => Y > p.Y + 5 && Y < p.end - 2;
    for (const p of parts) {
      const k = key(p.name); if (!k) continue;
      out.srcPoints[k] = p.pts;
      const L = all.filter(l => inPart(p, l.Y)), IM = images.filter(im => inPart(p, im.Y + im.h / 2));
      // ★ 听力、口语：原卷的题目说明（「听录音，选择正确答案。Listen and choose…」，去掉分值）
      if (k === 'listen' || k === 'speak') { const ins = L.find(l => /[\u3400-\u9fff]/.test(l.items.map(t => t.s).join('')) && !l.items.some(t => isLabel(t.s)) && l.h < 14); if (ins) out[k].head = joinText(ins.items).replace(/[（(][^）)]*分[^）)]*[）)]\s*$/, '').trim(); }
      if (k === 'listen') parseListen(L, IM, out, nid, warn);
      if (k === 'speak') parseSpeak(L, IM, out, nid, warn);
      if (k === 'read' || k === 'write') parseSubs(k, L, IM, syls.filter(s => inPart(p, s.Y)), out, nid, warn);
    }
    if (!parts.length) {
      const secs = all.filter(l => /^[一二三四五六七八九十]+、/.test(textOf(l)) && l.items[0].x < 80);
      if (secs.length) { out.title = textOf(all[0]).trim(); parseWorksheet(all, secs, syls, images, out, nid, warn); return out; }
      warn.push('没找到「Part 1 Listening」或「一、二、三」这样的大题标题。');
    }
    return out;
  }

  function parseListen(L, IM, out, nid, warn) {
    const labels = L.flatMap(l => l.items.filter(t => isLabel(t.s))).sort((a, b) => a.x - b.x);
    const ab = L.flatMap(l => l.items.filter(t => /^[AB]$/.test(t.s.trim())));
    const rowY = c => { const ys = ab.filter(t => t.s.trim() === c).map(t => t.Y); return ys.length ? ys.reduce((a, b) => a + b) / ys.length : null; };
    const yA = rowY('A'), yB = rowY('B');
    const cols = labels.map(lb => ({ n: labelNum(lb.s), cx: lb.x + lb.w / 2, opts: {} }));
    for (const im of IM) {
      if (!cols.length) break;
      const cx = im.x + im.w / 2, cy = im.Y + im.h / 2;
      const col = cols.reduce((b, c) => Math.abs(c.cx - cx) < Math.abs(b.cx - cx) ? c : b);
      const row = yA != null && yB != null ? (Math.abs(cy - yA) <= Math.abs(cy - yB) ? 'A' : 'B') : (Object.keys(col.opts).length ? 'B' : 'A');
      col.opts[row] = im;
    }
    for (const c of cols.sort((a, b) => a.n - b.n)) {
      const opts = ['A', 'B', 'C', 'D'].filter(x => c.opts[x]).map(x => ({ k: x, img: ref(c.opts[x]), alt: c.opts[x].alt || '' }));
      if (opts.length < 2) warn.push(`听力第 ${c.n} 题只找到 ${opts.length} 张图。`);
      out.listen.items.push({ id: nid('L'), n: c.n, opts, answer: null });
    }
    if (!cols.length) warn.push('听力部分没找到 (1)(2)… 题号。');
  }
  const ref = im => ({ p: im.p, x: im.x, y: im.y, w: im.w, h: im.h });

  function parseSpeak(L, IM, out, nid, warn) {
    const big = IM.slice().sort((a, b) => b.w * b.h - a.w * a.h)[0];
    const head = L.find(l => /Sentence Patterns/i.test(l.items.map(t => t.s).join('')));
    const left = big ? big.x + big.w : 0;
    const patterns = L.filter(l => (!head || l.Y > head.Y + 2) && l.items.some(t => t.x > left - 5) && !/[看说].*图|Look at/i.test(l.items.map(t => t.s).join('')))
      .map(l => rich(l.items.filter(t => t.x > left - 5), null)).filter(rt => txt(rt).trim());
    out.speak.items.push({ id: nid('K'), img: big ? ref(big) : null, alt: big && big.alt || '', patterns });
    if (!big) warn.push('口语部分没找到图片。');
  }

  // 阅读 / 书写：按「1. 2. 3.」小题说明分块（同一行左右两栏的也分开）
  function parseSubs(k, L, IM, S, out, nid, warn) {
    const heads = [];
    for (const l of L) {
      const segs = []; let cur = null;
      for (const t of l.items) { if (/^\d\.$/.test(t.s.trim()) && t.h < 13) { cur = { x: t.x, items: [] }; segs.push(cur); } else if (cur) cur.items.push(t); }
      for (const s of segs) { let text = joinText(s.items); const nx = L.find(o => o.Y > l.Y + 4 && o.Y < l.Y + 18 && o.items.some(t => Math.abs(t.x - s.items[0].x) < 20) && /分/.test(joinText(o.items))); if (nx && !/分）/.test(text)) text += ' ' + joinText(nx.items.filter(t => Math.abs(t.x - s.items[0].x) < 200)); heads.push({ Y: l.Y, x: s.x, text, pts: +((text.match(/共\s*(\d+)\s*分|（\s*(\d+)\s*分）/) || []).slice(1).find(Boolean) || 0) }); }
    }
    // 说明换行的（「strokes.（2分）」）把分数补上
    heads.forEach((hd, i) => { hd.x1 = heads.filter(o => Math.abs(o.Y - hd.Y) < 4 && o.x > hd.x).reduce((m, o) => Math.min(m, o.x), 1e9); const nxt = heads.filter(o => o.Y > hd.Y + 4 && Math.abs(o.x - hd.x) < 30 || (o.Y > hd.Y + 4 && hd.x1 === 1e9)); hd.end = nxt.length ? Math.min(...nxt.map(o => o.Y)) : 1e9; });
    for (const hd of heads) {
      const within = t => t.Y >= hd.Y - 1 && t.Y < hd.end - 1 && t.x >= hd.x - 25 && t.x < hd.x1 - 5;
      const Ls = L.map(l => ({ ...l, items: l.items.filter(within) })).filter(l => l.items.length && !(Math.abs(l.Y - hd.Y) < 4));
      const Is = IM.filter(im => within({ Y: im.Y, x: im.x + im.w / 2 }));
      const Ss = S.filter(within);
      const t = hd.text;
      const sub = { kind: '', title: t.replace(/（[^）]*分）.*$/, '').trim(), srcPoints: hd.pts || null, items: [] };
      if (/判断|True or False/i.test(t)) parseTF(sub, Ls, nid);
      else if (/句子|sentence/i.test(t) && /选/.test(t)) parseChoice(sub, Ls, Is, nid, warn);
      else if (/填空|fill/i.test(t)) parseFill(sub, Ls, nid, warn);
      else if (/笔画|stroke/i.test(t)) parseStrokes(sub, Ls, nid);
      else if (/写汉字|Write Chinese/i.test(t)) parseWrite(sub, Ls, Ss, nid, warn);
      else { warn.push(`不认识的小题：「${t.slice(0, 30)}」，没有导入。`); continue; }
      if (!sub.items.length) { warn.push(`「${sub.title}」没有找到题目。`); continue; }
      (k === 'read' ? out.read : out.write).parts.push(sub);
    }
  }

  function parseFill(sub, Ls, nid, warn) {
    sub.kind = 'fill';
    let bank = [];
    for (const l of Ls) {
      const s = l.items.map(t => t.s).join('');
      if (/[（(]\s*[）)]|（\s*$/.test(s) || l.items.some(t => /^[（(]$/.test(t.s.trim()))) {
        // 一行可能有两题：在题号处切开；没有题号（A：…B：…对话）就整行一题
        const segs = []; let cur = [];
        for (const t of l.items) { const pv = cur[cur.length - 1]; if ((isLabel(t.s) && cur.length) || (pv && /[。？！?!]\s*$/.test(pv.s) && t.x - (pv.x + pv.w) > 20)) { segs.push(cur); cur = []; } cur.push(t); }
        if (cur.length) segs.push(cur);
        for (const seg of segs) {
          const lab = seg[0] && isLabel(seg[0].s) ? seg.shift() : null;
          let b = 0; const gen = { next: () => 'b' + (++b) };
          const rt = rich(seg, gen);
          if (!rt.some(x => x.blank)) continue;
          sub.items.push({ id: nid('R'), n: lab ? labelNum(lab.s) : sub.items.length + 1, rt, answer: {} });
        }
      } else if (l.items.every(t => HAN.test(t.s) || !t.s.trim())) {
        // 词库：相邻的字（间距小）拼成一个词
        for (const seg of gapSplit(l.items, 12)) bank.push(rich(seg, null));
      }
    }
    sub.items.sort((a, b) => a.n - b.n);
    sub.bank = bank;
    if (!bank.length) warn.push(`「${sub.title}」没找到词库。`);
  }

  function parseChoice(sub, Ls, Is, nid, warn) {
    sub.kind = 'choice';
    const all = Ls.flatMap(l => l.items);
    const labels = all.filter(t => isLabel(t.s) && /\(|（/.test(t.s)).sort((a, b) => a.Y - b.Y);
    const As = all.filter(t => /^[A-D]$/.test(t.s.trim()) && t.h >= 12);
    const near = y => labels.reduce((b, l) => Math.abs(l.Y - y) < Math.abs(b.Y - y) ? l : b, labels[0]);
    labels.forEach((lb, i) => {
      const inRow = y => near(y) === lb;
      const marks = As.filter(t => inRow(t.Y)).sort((a, b) => a.Y - b.Y || a.x - b.x);
      if (!marks.length) { warn.push(`选句子第 ${labelNum(lb.s)} 题没找到 A/B 选项。`); return; }
      const optX = Math.min(...marks.map(m => m.x));
      const opts = marks.map(m => {
        const same = marks.filter(o => Math.abs(o.Y - m.Y) < 4 && o.x > m.x);
        const xEnd = same.length ? Math.min(...same.map(o => o.x)) : 1e9;
        const its = all.filter(t => Math.abs(t.Y - m.Y) < 4 && t.x > m.x + 2 && t.x < xEnd - 2 && !isLabel(t.s));
        return { k: m.s.trim(), rt: rich(its, null) };
      });
      const img = Is.find(im => inRow(im.Y + im.h / 2));
      const ask = all.filter(t => inRow(t.Y) && t.x < optX - 4 && !isLabel(t.s) && t.h >= 12);
      const prompt = img ? { img: ref(img), alt: img.alt || '' } : ask.length ? { rt: rich(ask, null) } : {};
      sub.items.push({ id: nid('R'), n: labelNum(lb.s), prompt, opts, answer: null });
    });
  }

  function parseTF(sub, Ls, nid) {
    sub.kind = 'tf';
    const passage = [];
    for (const l of Ls) {
      const first = l.items[0], s = l.items.map(t => t.s).join('');
      if (/True/.test(s) && /False/.test(s)) {
        const lab = l.items.findIndex(t => /^[（(]$/.test(t.s.trim()));
        let start = 0, n = sub.items.length + 1;
        const m = s.match(/^\s*[（(]\s*(\d+)\s*[）)]/);
        if (m) { n = +m[1]; let seen = ''; for (let i = 0; i < l.items.length; i++) { seen += l.items[i].s; if (/[）)]\s*$/.test(seen)) { start = i + 1; break; } } }
        const end = l.items.findIndex(t => /□|True/.test(t.s));
        sub.items.push({ id: nid('R'), n, rt: rich(l.items.slice(start, end < 0 ? undefined : end), null), answer: null });
      } else if (HAN.test(s) && !/^\s*(Part|\d\.)/.test(s)) passage.push(rich(l.items, null));
    }
    sub.items.sort((a, b) => a.n - b.n);
    sub.passage = passage;
  }

  function parseStrokes(sub, Ls, nid) {
    sub.kind = 'strokes';
    const big = Ls.flatMap(l => l.items).filter(t => HAN.test(t.s) && t.h >= 30);
    for (const c of big) sub.items.push({ id: nid('W'), char: c.s.trim(), answer: null });
    const ex = Ls.map(l => l.items.map(t => t.s).join('')).find(s => /Example/i.test(s));
    if (ex) sub.example = ex.replace(/\s+/g, ' ').trim();
  }

  function parseWrite(sub, Ls, Ss, nid, warn) {
    sub.kind = 'write';
    const orphans = Ss.filter(y => y.orphan);  // 下面没有汉字的拼音 = 要写的字的拼音
    const enItems = Ls.flatMap(l => l.items).filter(t => !HAN.test(t.s) && /[a-z]{2,}/i.test(t.s) && !isPinyin(t.s) && t.h <= 15 && !/^\s*Example/i.test(t.s));
    const enLines = lines(enItems);
    const used = new Set();
    for (const el of enLines) {
      if (el.items.length > 1) {  // 田字格：一行几个英文提示，音节分给最近的那个
        const groups = el.items.map(e => ({ cx: e.x + e.w / 2, en: e.s.trim(), syl: [] }));
        for (const y of orphans) if (!used.has(y) && y.Y < el.Y && y.Y > el.Y - 170) { const g = groups.reduce((b, c) => Math.abs(c.cx - (y.x + y.w / 2)) < Math.abs(b.cx - (y.x + y.w / 2)) ? c : b); g.syl.push(y); used.add(y); }
        for (const g of groups) if (g.syl.length) sub.items.push({ id: nid('W'), py: fixPy(g.syl.sort((a, b) => a.x - b.x).map(y => y.s).join(' ')), en: g.en, before: [], after: [], word: '' });
        continue;
      }
      const en = el.items[0].s.replace(/\s+/g, ' ').trim();
      const ctx = Ls.filter(l => l.Y < el.Y - 2 && l.Y > el.Y - 40 && l.items.some(t => HAN.test(t.s) || /_{3,}/.test(t.s))).pop();
      const items = ctx ? ctx.items : [];
      const ul = items.map(t => /_{3,}/.test(t.s));
      let before = [], after = [], py = '';
      if (ul.includes(true)) {  // 横线是文字：她 ____（bú shì）老师。
        const i = ul.indexOf(true), j = ul.lastIndexOf(true);
        before = rich(items.slice(0, i), null);
        // 横线后面的「（拼音）」逐项取出，括号后面的才是句子
        const rest = items.slice(j + 1); let k = 0;
        if (rest.length && /^\s*[（(]/.test(rest[0].s)) {
          for (; k < rest.length; k++) { const c = rest[k].s; const inner = c.replace(/^\s*[（(]/, '').replace(/[）)].*$/, ''); if (!HAN.test(inner)) py += inner + ' '; if (/[）)]/.test(c)) { const tail = c.replace(/^.*?[）)]/, ''); if (tail.trim()) rest[k] = { ...rest[k], s: tail }; else k++; break; } }
        }
        after = rich(rest.slice(k), null);
      } else {  // 横线是画的：拼音写在横线上方，横线在句子哪边看拼音在哪边
        const ys = orphans.filter(y => !used.has(y) && y.Y < (ctx ? ctx.Y : el.Y) && y.Y > (ctx ? ctx.Y : el.Y) - 45);
        ys.forEach(y => used.add(y));
        py = ys.sort((a, b) => a.x - b.x).map(y => y.s).join(' ');
        const bx = ys.length ? ys[0].x : 0;
        before = rich(items.filter(t => t.x < bx), null); after = rich(items.filter(t => t.x >= bx), null);
      }
      if (!py.trim()) { warn.push(`默写「${en}」没找到拼音。`); continue; }
      sub.items.push({ id: nid('W'), py: fixPy(py), en, before, after, word: '' });
    }
    if (!sub.items.length && orphans.length) sub.items.push({ id: nid('W'), py: fixPy(orphans.sort((a, b) => a.Y - b.Y || a.x - b.x).map(y => y.s).join(' ')), en: '', before: [], after: [], word: '' });
  }

  // ---------- 3b. 练习卷模板（测试题生成器导出的 PDF：一、听录音·选字词 / 二、拼音汉字连线 / 三、看拼音写汉字 / 四、连词成句 / 五、阅读理解）----------
  function parseWorksheet(all, secs, syls, images, out, nid, warn) {
    const textOf = l => l.items.map(t => t.s).join('');
    const isIns = l => l.h < 10.8 && HAN.test(textOf(l)) && /[A-Za-z]{3,}/.test(textOf(l));  // 「听录音，选出…。Listen and…」这种中英说明
    secs.forEach((sec, i) => {
      const end = secs[i + 1] ? secs[i + 1].Y : 1e9, title = textOf(sec).replace(/^[一二三四五六七八九十]+、/, '').trim();
      const L = all.filter(l => l.Y > sec.Y + 2 && l.Y < end - 2), S = syls.filter(y => y.Y > sec.Y + 2 && y.Y < end - 2);
      const ins = L.find(isIns), head = ins ? joinText(ins.items) : title, body = L.filter(l => l !== ins);
      if (/听/.test(title)) return wsListen(body, head, out, nid, warn);
      if (/连线|配对/.test(title)) return out.read.parts.push(wsMatch(body, S, head, nid, warn));
      if (/写汉字|写字/.test(title)) return out.write.parts.push(wsWrite(S, head, nid, warn));
      if (/连词成句|排序|组句/.test(title)) return out.read.parts.push(wsOrder(body, head, nid, warn));
      if (/阅读/.test(title)) return wsReading(body, head, out, nid, warn);
      warn.push(`不认识的大题：「${title}」，没有导入。`);
    });
    for (const k of ['read', 'write']) out[k].parts = out[k].parts.filter(p => p && p.items.length);
    if (out.listen.items.length) out.srcPoints.listen = out.listen.items.length;
  }
  const letterAt = l => l.items.filter(t => /^[A-D]$/.test(t.s.trim()));
  // 听录音选字词：每题一行 A B C D，选项文字在字母右边（拼音在字上面）
  function wsListen(L, head, out, nid, warn) {
    out.listen.head = head;
    const labels = L.filter(l => isLabel(l.items[0].s)).map(l => ({ n: labelNum(l.items[0].s), Y: l.Y }));
    labels.forEach((lb, i) => {
      const nextY = labels[i + 1] ? labels[i + 1].Y : 1e9;
      const zone = L.filter(l => l.Y > lb.Y + 2 && l.Y < nextY - 2), marks = zone.flatMap(letterAt).sort((a, b) => a.x - b.x);
      const opts = marks.map((m, j) => { const x1 = marks[j + 1] ? marks[j + 1].x : 1e9; const its = zone.flatMap(l => l.items).filter(t => t !== m && t.x > m.x + 2 && t.x < x1 - 2 && Math.abs(t.Y - m.Y) < 8 && !/^[A-D]$/.test(t.s.trim())); return { k: m.s.trim(), rt: rich(its, null) }; });
      if (opts.length < 2) warn.push(`听力第 ${lb.n} 题只找到 ${opts.length} 个选项。`);
      out.listen.items.push({ id: nid('L'), n: lb.n, opts, answer: null });
    });
  }
  // 连线：左边「1 谢谢」，右边「A shì」
  function wsMatch(L, S, head, nid, warn) {
    const left = [], right = [];
    for (const l of L) {
      const its = l.items, num = its.find(t => /^\d+$/.test(t.s.trim()));
      const let_ = its.find(t => /^[A-H]$/.test(t.s.trim()));
      if (num) left.push({ k: 'l' + num.s.trim(), n: +num.s.trim(), rt: rich(its.filter(t => t.x > num.x && (!let_ || t.x < let_.x - 10) && t !== num), null) });
      if (let_) { const sy = S.filter(y => Math.abs(y.Y - let_.Y) < 5 && y.x > let_.x).sort((a, b) => a.x - b.x).map(y => y.s); const tx = its.filter(t => t.x > let_.x + 2).map(t => t.s).join(''); right.push({ k: let_.s.trim(), text: (sy.join(' ') || tx).trim() }); }
    }
    if (!left.length || !right.length) warn.push(`连线题没认全（左 ${left.length}，右 ${right.length}）。`);
    return { kind: 'match', title: head, items: left.length ? [{ id: nid('R'), n: 1, left, right, answer: {} }] : [] };
  }
  function wsWrite(S, head, nid, warn) {
    const rows = [];
    for (const y of S.filter(y => y.orphan).sort((a, b) => a.Y - b.Y || a.x - b.x)) { const r = rows.find(r => Math.abs(r.Y - y.Y) < 4); if (r) r.s.push(y); else rows.push({ Y: y.Y, s: [y] }); }
    const items = rows.map(r => ({ id: nid('W'), py: fixPy(r.s.map(y => y.s).join(' ')), en: '', before: [], after: [], word: '' }));
    if (!items.length) warn.push('「看拼音写汉字」没找到拼音。');
    return { kind: 'write', title: head, items };
  }
  // 连词成句：每题一行方块，一个方块一个词
  function wsOrder(L, head, nid, warn) {
    const items = [];
    for (const l of L) {
      const lab = l.items.find(t => isLabel(t.s)); if (!lab) continue;
      const row = L.filter(o => Math.abs(o.Y - l.Y) < 6).flatMap(o => o.items).filter(t => t !== lab && HAN.test(t.s)).sort((a, b) => a.x - b.x);
      const tokens = gapSplit(row, 6).map(seg => rich(seg, null));
      if (tokens.length >= 2) items.push({ id: nid('R'), n: labelNum(lab.s), tokens, answer: '' });
    }
    if (!items.length) warn.push('「连词成句」没找到题目。');
    return { kind: 'order', title: head, items };
  }
  // 阅读理解：短文 + 选择题（A B C 竖排）+ 判断对错
  function wsReading(L, head, out, nid, warn) {
    const subs = L.filter(l => HAN.test(l.items.map(t => t.s).join('')) && /[A-Za-z]{3,}/.test(l.items.map(t => t.s).join('')) && !isLabel(l.items[0].s) && l.h < 11);
    const firstSub = subs.length ? subs[0].Y : 1e9;
    // 短文：按「A:」「B:」切成一句一行
    const passage = [];
    for (const l of L.filter(l => l.Y < firstSub - 2)) {
      let cur = [];
      l.items.forEach((t, i) => { const nx = l.items[i + 1]; if (/^[A-Z]$/.test(t.s.trim()) && nx && /^[:：]/.test(nx.s.trim()) && cur.length) { passage.push(rich(cur, null)); cur = []; } cur.push(t); });
      if (cur.length) passage.push(rich(cur, null));
    }
    let first = true;
    subs.forEach((sb, i) => {
      const end = subs[i + 1] ? subs[i + 1].Y : 1e9, Z = L.filter(l => l.Y > sb.Y + 2 && l.Y < end - 2), title = joinText(sb.items);
      const labs = Z.filter(l => isLabel(l.items[0].s));
      const part = /判断|true or false/i.test(title) ? { kind: 'tf', title, items: [], passage: [] } : { kind: 'choice', title, items: [] };
      labs.forEach((lb, j) => {
        const nextY = labs[j + 1] ? labs[j + 1].Y : end;
        const q = lb.items.slice(1).filter(t => !/^[（(]\s*$|^\s*[）)]$|^[（(]\s*[）)]$/.test(t.s.trim()));
        if (part.kind === 'tf') { part.items.push({ id: nid('R'), n: labelNum(lb.items[0].s), rt: rich(q, null), answer: null }); return; }
        const opts = Z.filter(l => l.Y > lb.Y + 2 && l.Y < nextY - 2).map(l => { const m = letterAt(l)[0]; return m ? { k: m.s.trim(), rt: rich(L.filter(o => Math.abs(o.Y - l.Y) < 4).flatMap(o => o.items).filter(t => t.x > m.x + 2).sort((a, b) => a.x - b.x), null) } : null; }).filter(Boolean);
        part.items.push({ id: nid('R'), n: labelNum(lb.items[0].s), prompt: { rt: rich(q, null) }, opts, answer: null });
      });
      if (first && passage.length) { part.passage = passage; first = false; }
      out.read.parts.push(part);
    });
    if (!subs.length) warn.push('阅读理解没找到题目。');
  }
  // "búshì"、"shé n me" → "bú shì"、"shén me"：去掉空格后重新切成音节（每个音节最多一个声调，切得越少越好）
  function fixPy(py) {
    const s = py.replace(/\s+/g, ''), n = s.length; if (!n) return '';
    const best = Array(n + 1).fill(null); best[0] = [];
    for (let i = 0; i < n; i++) {
      if (!best[i]) continue;
      for (let j = i + 1; j <= Math.min(n, i + 6); j++) {
        const w = s.slice(i, j); if (!isSyl(w) || (w.match(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g) || []).length > 1) continue;
        const cand = [...best[i], w]; if (!best[j] || cand.length < best[j].length) best[j] = cand;
      }
    }
    return best[n] ? best[n].join(' ') : py.replace(/\s+/g, ' ').trim();
  }
  const joinText = items => items.reduce((a, t) => a + (a && /[A-Za-z.,)]$/.test(a) && /^[A-Za-z(]/.test(t.s) ? ' ' : '') + t.s, '').replace(/\s+/g, ' ').trim();

  // ---------- 4. 草稿（老师点好答案）→ 发给斑斓的试卷 ----------
  // img 字段此时应已换成图片地址（data:image/jpeg…）。返回 { exam: { paper, key }, missing: [还没定答案的题] }
  function toExam(d) {
    const key = {}, missing = [], sections = [];
    const toParts = rt => { const parts = []; let run = []; for (const x of rt) { if (x && x.blank) { if (run.length) parts.push({ rt: run }); run = []; parts.push({ blank: x.blank }); } else run.push(x); } if (run.length) parts.push({ rt: run }); return parts; };
    const need = (cond, where) => { if (!cond) missing.push(where); return cond; };
    // 听
    const L = d.listen.items.map((it, i) => { need(it.answer, `听 第${it.n}题`); key[it.id] = it.answer; return { id: it.id, ...(i === 0 && d.listen.head ? { head: d.listen.head } : {}), type: 'choice', fixedOrder: true, prompt: {}, options: it.opts.map(o => o.img ? { k: o.k, img: o.img } : { k: o.k, rt: o.rt, text: txt(o.rt || []) }) }; });  // ★ 练习卷：文字选项
    sections.push({ key: 'listen', ...(d.listen.audio ? { audio: d.listen.audio } : {}), items: L });
    // 说
    sections.push({ key: 'speak', items: d.speak.items.map((it, i) => ({ id: it.id, ...(i === 0 && d.speak.head ? { head: d.speak.head } : {}), type: 'speak', mode: 'free', text: '', img: it.img || '', patterns: it.patterns || [] })) });
    // 认读
    const R = [];
    for (const p of d.read.parts) p.items.forEach((it, i) => {
      const head = i === 0 ? p.title : undefined, where = `认读「${p.title.replace(/[A-Za-z].*$/, '')}」第${it.n}题`;
      if (p.kind === 'fill') {
        const bank = p.bank.map((b, bi) => ({ k: 'w' + bi, text: txt(b), rt: b }));
        const blanks = it.rt.filter(x => x && x.blank).map(x => x.blank);
        need(blanks.every(b => it.answer && it.answer[b]), where);
        key[it.id] = Object.fromEntries(blanks.map(b => [b, (it.answer || {})[b] || '']));
        R.push({ id: it.id, head, type: 'fill', shareBank: 'g' + d.read.parts.indexOf(p), parts: toParts(it.rt), bank });  // ★ 一组题共用一个词库：一个词用了，别的题就不能再选
      } else if (p.kind === 'choice') {
        need(it.answer, where); key[it.id] = it.answer;
        R.push({ id: it.id, head, ...(i === 0 && p.passage && p.passage.length ? { lead: p.passage } : {}), type: 'choice', fixedOrder: true, prompt: it.prompt.img ? { img: it.prompt.img } : { rt: it.prompt.rt || [] }, options: it.opts.map(o => ({ k: o.k, rt: o.rt })) });
      } else if (p.kind === 'match') {  // ★ 练习卷：连线（答案 = 左边编号 → 右边字母）
        need(it.left.every(l => it.answer && it.answer[l.k]), where);
        key[it.id] = Object.fromEntries(it.left.map(l => [l.k, (it.answer || {})[l.k] || '']));
        R.push({ id: it.id, head, type: 'match', left: it.left.map(l => ({ k: l.k, rt: l.rt, text: txt(l.rt) })), right: it.right.map(r => ({ k: r.k, text: r.text })) });
      } else if (p.kind === 'order') {  // ★ 练习卷：连词成句（答案 = 排好的整句，不含标点）
        const toks = it.tokens.map(txt), ans = String(it.answer || '').replace(/[\s，。！？,.!?、]/g, '');
        need(ans && [...ans].sort().join('') === [...toks.join('')].sort().join(''), where);
        key[it.id] = ans;
        R.push({ id: it.id, head, type: 'order', tokens: it.tokens.map((t, ti) => ({ k: 't' + ti, text: txt(t) })), end: '' });
      } else if (p.kind === 'tf') {
        need(it.answer, where); key[it.id] = it.answer;
        R.push({ id: it.id, head, ...(i === 0 && p.passage.length ? { lead: p.passage } : {}), type: 'choice', fixedOrder: true, prompt: { rt: it.rt }, options: [{ k: 'T', text: '✓ True 对' }, { k: 'F', text: '✗ False 错' }] });
      }
    });
    sections.push({ key: 'read', items: R });
    // 书写
    const W = [];
    for (const p of d.write.parts) p.items.forEach((it, i) => {
      const head = i === 0 ? p.title : undefined;
      if (p.kind === 'write') { need(it.word && [...it.word].every(c => HAN.test(c)), `书写「${it.py}」`); W.push({ id: it.id, head, type: 'write', word: it.word || '', py: it.py, en: it.en || '', before: it.before || [], after: it.after || [], strokes: it.strokes || {} }); }
      else if (p.kind === 'strokes') { need(Number.isInteger(it.answer) && it.answer > 0, `数笔画「${it.char}」`); key[it.id] = it.answer; W.push({ id: it.id, head, type: 'num', char: it.char, example: p.example || '' }); }
    });
    sections.push({ key: 'write', items: W });
    return { exam: { paper: { sections: sections.filter(s => s.items.length) }, key }, missing };
  }

  const api = { extract, parse, layout, isPinyin, txt, toExam, PAGE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PdfPaper = api;
})(typeof window !== 'undefined' ? window : globalThis);
