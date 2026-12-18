/* 星星榜线上版 · 计分引擎
 * 输入：一个班的数据 + 评分方案（scheme-*.json）；输出：每个学生的 7 项分数、总分、等级。
 * 纯函数：浏览器、Worker、Node 共用；不读写数据库。
 * 规则来源见「星星榜计分规则清单」：Bruce 方案 = 现在 Excel 的公式；标准版 = 项目组 2026-2027 模板的公式。
 */
(function (root) {
  // Excel 的 ROUND / ROUNDUP（先按 15 位有效数字去掉浮点误差，再按十进制取舍，和 Excel 一致）
  const clean = x => Number(Number(x).toPrecision(15));
  const round = (x, d) => { const f = 10 ** d, v = clean(Math.abs(x) * f); return Math.sign(x) * Math.round(clean(v + 1e-9) ) / f; };
  const roundUp = (x, d) => { const f = 10 ** d, v = clean(Math.abs(x) * f); return Math.sign(x) * Math.ceil(v) / f; };
  const num = v => typeof v === 'number' && Number.isFinite(v);
  const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  // 取整：round1 = 保留一位小数；ceil_after_round1 = 每项进一到整数；round0 = 每项四舍五入到整数
  const finish = (x, scheme) => x === null ? null : scheme.rounding === 'ceil_after_round1' ? roundUp(round(x, 1), 0) : scheme.rounding === 'round0' ? round(round(x, 1), 0) : round(x, 1);

  // 每节课能不能算：未授课不算；「这节有记录」或「这节及以后有记录」（标准版的 COUNTA(E$3:$BR$42)）
  function countedLessons(cls, scheme) {
    const n = scheme.excelLessons, has = new Array(n).fill(false);
    for (const r of cls.records) if (r.lesson < n && r.status && r.status !== 'na') has[r.lesson] = true;
    const anyRecord = new Array(n).fill(false);  // 标准版：这一列及之后只要有任何填写（含 N/A、星星、备注）
    for (const r of cls.records) if (r.lesson < n && (r.status || r.raw)) for (let i = 0; i <= r.lesson; i++) anyRecord[i] = true;
    return cls.lessons.slice(0, n).map((l, i) => !l.notTaught && (scheme.attendance.lessonCountsWhen === 'this_or_later_lesson_has_records' ? anyRecord[i] : has[i]));
  }

  function attendance(cls, scheme, student, counted) {
    let den = 0, hit = 0;
    for (let i = 0; i < scheme.excelLessons; i++) {
      if (!counted[i]) continue;
      const r = cls.byKey.get(i + '|' + student.id), raw = r ? r.status : '';
      const st = student.noAbsent && raw === 'absent' ? 'present' : raw;  // SEN「不记缺勤」：缺勤那节当出勤
      const rule = scheme.attendance.statuses[st] || scheme.attendance.statuses[''];
      if (rule.counted) { den++; if (rule.attended) hit++; }
    }
    return den ? { value: finish(hit / den * scheme.attendance.points, scheme), rate: hit / den, lessons: den } : { value: null };
  }

  function participation(cls, scheme, student) {
    const p = scheme.participation, scores = [];
    for (let i = 0; i < scheme.excelLessons; i++) {
      const l = cls.lessons[i]; if (!l || l.notTaught) continue;
      const r = cls.byKey.get(i + '|' + student.id) || { status: '', stars: 0, level: '', warned: false };
      if (!p.eligible.includes(r.status)) continue;
      if (p.perLesson.type === 'stars') {
        if (r.level === 'pending') continue;  // 「待录入」
        const stars = r.level === 'excellent' ? p.perLesson.excellentStars : r.starsForScore;
        scores.push(r.warned ? (stars === 0 ? p.perLesson.warnedNoStars : p.perLesson.warnedWithStars) : p.perLesson.base + stars);
      } else {
        // 标准版：Excel 公式要求这一列及之后有记录才计入（和出勤同一个条件）
        if (!cls._counted[i]) continue;
        scores.push(p.perLesson.levels[r.level || ''] ?? p.perLesson.levels['']);
      }
    }
    if (!scores.length) return { value: null };
    let avg = mean(scores); if (num(p.cap)) avg = Math.min(p.cap, avg);
    return { value: finish(avg, scheme), lessons: scores.length };
  }

  // 一次测评某学生的听说：听和说都有就相加，否则用导入的听说合计
  function lsOf(s) { return num(s.listen) && num(s.speak) ? s.listen + s.speak : num(s.ls) ? s.ls : null; }

  function units(cls, scheme, student) {
    const u = scheme.units, out = {};
    const tests = cls.assessments.filter(a => a.kind === 'unit' || (a.kind === 'final_quiz' && (u.finalQuiz === 'always' || cls.finalQuizIncluded)));
    for (const item of Object.keys(u.items)) {
      const vals = tests.map(a => { const s = cls.scoreOf(a.id, student.id); return item === 'ls' ? lsOf(s) : num(s[item]) ? s[item] : null; }).filter(num);
      out[item] = vals.length ? finish(u.combine === 'max' ? Math.max(...vals) : mean(vals), scheme) : null;
    }
    return out;
  }

  function pbl(cls, scheme, student) {
    const out = {};
    for (const item of Object.keys(scheme.pbl.items)) {
      const vals = cls.assessments.filter(a => a.kind === 'pbl').map(a => cls.scoreOf(a.id, student.id)[item]).filter(num);
      out[item] = vals.length ? finish(scheme.pbl.combine === 'max' ? Math.max(...vals) : mean(vals), scheme) : null;
    }
    return out;
  }

  const gradeOf = (total, scheme) => total === null ? '' : scheme.grades.find(([limit]) => limit === null || total < limit)[1];

  /* cls = { lessons:[{idx, notTaught}], students:[{id, code, name}], records:[{lesson, student, status, stars, starsForScore, level, warned}],
   *         assessments:[{id, kind, idx}], scores:[{assessment, student, item, value}], finalQuizIncluded } */
  function scoreClass(cls, scheme) {
    cls.byKey = new Map(cls.records.map(r => [r.lesson + '|' + r.student, r]));
    const sc = new Map(); for (const s of cls.scores) { const k = s.assessment + '|' + s.student; (sc.get(k) || sc.set(k, {}).get(k))[s.item] = s.value; }
    cls.scoreOf = (a, st) => sc.get(a + '|' + st) || {};
    const counted = countedLessons(cls, scheme); cls._counted = counted;
    return cls.students.map(st => {
      const att = attendance(cls, scheme, st, counted), part = participation(cls, scheme, st), un = units(cls, scheme, st), pb = pbl(cls, scheme, st);
      const items = { att: att.value, part: part.value, ls: un.ls, read: un.read, write: un.write, process: pb.process, outcome: pb.outcome };
      const filled = Object.values(items).filter(num);
      const total = filled.length ? round(filled.reduce((a, b) => a + b, 0), 1) : null;
      return { id: st.id, code: st.code, name: st.name, ...items, total, grade: gradeOf(total, scheme), detail: { attRate: att.rate, attLessons: att.lessons, partLessons: part.lessons } };
    });
  }

  // 星星总数（只在星星榜里用，不进 Excel）：所有课（含第 23–24 节）的星星 + 换班带来的星星；N/A 和未授课的课不算
  function starTotals(cls) {
    const out = new Map(cls.students.map(s => [s.id, s.extraStars || 0]));
    for (const r of cls.records) {
      const l = cls.lessons[r.lesson]; if (!l || l.notTaught || r.status === 'na') continue;
      out.set(r.student, (out.get(r.student) || 0) + (r.stars || 0));
    }
    return out;
  }

  const api = { scoreClass, starTotals, round, roundUp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StarScoring = api;
})(typeof window !== 'undefined' ? window : globalThis);
