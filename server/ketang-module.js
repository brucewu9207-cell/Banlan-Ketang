// ═══════════════════════════════════════════════════════════════════
// ★ ketang: 斑斓课堂（星星榜线上版）· 后台接口
//   数据：D1（绑定名 DB）；登录：斑斓老师账号（getCurrentTeacher）；计分：StarScoring（scoring.js）
//   原则：① 每个接口先确认「这个班是这位老师的」② 所有修改写操作记录（可撤销）③ 删除先进回收站
// ═══════════════════════════════════════════════════════════════════

const KT = {
  STATUSES: ['present', 'late', 'absent', 'outside', 'makeup', 'na'],
  LEVELS: ['', 'excellent', 'normal', 'poor', 'pending'],
  ITEMS: ['listen', 'speak', 'ls', 'read', 'write', 'process', 'outcome'],
  LESSONS: 24,
  TRASH_DAYS: 30,
  STANDARD_ID: 'standard',
};
const ktNow = () => new Date().toISOString();
const ktId = () => crypto.randomUUID();
const ktErr = (msg, status = 400, extra = {}) => jsonResponse({ error: msg, ...extra }, status);

// D1 出错（含免费额度用完）统一变成 503 + code，页面据此弹窗、把操作留在设备上稍后补传
async function ktSafe(fn) {
  try { return await fn(); }
  catch (e) {
    const msg = String(e && e.message || e);
    const quota = /limit|quota|exceeded|too many/i.test(msg);
    return jsonResponse({ error: quota ? '今天的免费用量已经用完，操作已保存在这台设备上，稍后会自动补传。' : '数据库暂时不可用，操作已保存在这台设备上，稍后会自动补传。',
      code: quota ? 'quota' : 'db_unavailable', detail: msg.slice(0, 200) }, 503);
  }
}

// 这个班是不是这位老师的（回收站里的班只有恢复接口能访问）
async function ktClass(env, teacher, classId, { allowDeleted = false } = {}) {
  const c = await env.DB.prepare('SELECT * FROM classes WHERE id = ? AND teacher_id = ?').bind(classId, teacher.id).first();
  if (!c || (c.deleted_at && !allowDeleted)) return null;
  return c;
}

async function ktAudit(env, teacher, classId, action, target, before, after) {
  const r = await env.DB.prepare('INSERT INTO audit_log (teacher_id, class_id, action, target, before, after, at) VALUES (?,?,?,?,?,?,?)')
    .bind(teacher.id, classId, action, target, before === undefined ? null : JSON.stringify(before), after === undefined ? null : JSON.stringify(after), ktNow()).run();
  return r.meta && r.meta.last_row_id;
}

// 离线补传：同一个 opId 只执行一次
async function ktOnce(env, teacher, opId) {
  if (!opId) return true;
  const r = await env.DB.prepare('INSERT OR IGNORE INTO client_ops (op_id, teacher_id, at) VALUES (?,?,?)').bind(String(opId).slice(0, 80), teacher.id, ktNow()).run();
  return (r.meta && r.meta.changes) > 0;
}

// 第一次进来：建好这位老师的记录和当前学期
async function ktEnsureTeacher(env, teacher) {
  await env.DB.prepare('INSERT OR IGNORE INTO teachers (id, name, email, created_at) VALUES (?,?,?,?)')
    .bind(teacher.id, teacher.displayName || teacher.username || '', teacher.email || '', ktNow()).run();
  let term = await env.DB.prepare("SELECT * FROM terms WHERE teacher_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1").bind(teacher.id).first();
  if (!term) {
    const y = new Date().getUTCFullYear(), m = new Date().getUTCMonth() + 1, year = m >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
    term = { id: ktId(), teacher_id: teacher.id, year, name: 'Term 1', status: 'active', scheme_id: KT.STANDARD_ID, scheme_version: null, created_at: ktNow() };
    await env.DB.prepare('INSERT INTO terms VALUES (?,?,?,?,?,?,?,?)').bind(term.id, term.teacher_id, term.year, term.name, term.status, term.scheme_id, null, term.created_at).run();
  }
  return term;
}

// 老师能用的方案：公共方案（项目组标准版）+ 自己的个性化方案；别人的方案看不到
async function ktSchemes(env, teacher) {
  const { results } = await env.DB.prepare('SELECT id, owner_id, name, version, config, updated_at FROM schemes WHERE owner_id IS NULL OR owner_id = ?').bind(teacher.id).all();
  return results.map(s => ({ ...s, config: JSON.parse(s.config), mine: s.owner_id === teacher.id }));
}
async function ktScheme(env, teacher, id) {
  const s = await env.DB.prepare('SELECT * FROM schemes WHERE id = ? AND (owner_id IS NULL OR owner_id = ?)').bind(id, teacher.id).first();
  return s ? { ...s, config: JSON.parse(s.config) } : null;
}

// ─── 总览：学期、班级、方案、付费意愿 ───
async function ktBootstrap(request, env, _m, teacher) {
  return ktSafe(async () => {
    const term = await ktEnsureTeacher(env, teacher);
    const { results: classes } = await env.DB.prepare(
      `SELECT c.id, c.name, c.school, c.scheme_id, c.term_id, (SELECT COUNT(*) FROM students s WHERE s.class_id = c.id AND s.deleted_at IS NULL AND s.removed = 0) AS students
       FROM classes c WHERE c.teacher_id = ? AND c.deleted_at IS NULL ORDER BY c.name`).bind(teacher.id).all();
    const schemes = await ktSchemes(env, teacher);
    const pay = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM pay_interest) AS total, (SELECT COUNT(*) FROM pay_interest WHERE teacher_id = ?) AS mine').bind(teacher.id).first();
    return jsonResponse({ teacher: { id: teacher.id, name: teacher.displayName || teacher.username, owner: OWNER_USERNAMES.indexOf(teacher.username) >= 0 }, term, classes,
      schemes: schemes.map(s => ({ ...s, name: s.config.name || s.name })), payInterest: { total: pay.total, mine: !!pay.mine } });
  });
}

// ─── 班级 ───
async function ktCreateClass(request, env, _m, teacher) {
  return ktSafe(async () => {
    const b = await safeJSON(request) || {};
    const name = String(b.name || '').trim().slice(0, 40);
    if (!name) return ktErr('请填写班级名称');
    const term = await ktEnsureTeacher(env, teacher);
    const scheme = await ktScheme(env, teacher, b.schemeId || KT.STANDARD_ID);
    if (!scheme) return ktErr('评分方案不存在');
    const id = ktId();
    await env.DB.prepare('INSERT INTO classes (id, teacher_id, term_id, name, school, scheme_id, settings, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(id, teacher.id, term.id, name, String(b.school || '').slice(0, 80), scheme.id, '{}', ktNow()).run();
    await ktInitLessons(env, teacher, id);
    await ktAudit(env, teacher, id, 'class.create', 'class:' + id, null, { name });
    return jsonResponse({ id });
  });
}

async function ktInitLessons(env, teacher, classId) {
  const stmts = [];
  for (let i = 0; i < KT.LESSONS; i++) stmts.push(env.DB.prepare('INSERT OR IGNORE INTO lessons (id, teacher_id, class_id, idx, week, slot) VALUES (?,?,?,?,?,?)')
    .bind(`${classId}-L${i}`, teacher.id, classId, i, Math.floor(i / 2) + 1, i % 2 + 1));
  const kinds = [['unit', 0], ['unit', 1], ['unit', 2], ['unit', 3], ['final_quiz', 0], ['pbl', 0], ['pbl', 1], ['pbl', 2], ['pbl', 3]];
  for (const [k, i] of kinds) stmts.push(env.DB.prepare('INSERT OR IGNORE INTO assessments (id, teacher_id, class_id, kind, idx) VALUES (?,?,?,?,?)').bind(`${classId}-${k}${i}`, teacher.id, classId, k, i));
  await env.DB.batch(stmts);
}

// 整个班的数据 + 按方案算好的分数 + 星星总数
async function ktGetClass(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const [st, ls, rec, as, sc, scheme] = await Promise.all([
      env.DB.prepare('SELECT id, code, name, number, note, join_date, removed, extra_stars FROM students WHERE class_id = ? AND deleted_at IS NULL ORDER BY number, name').bind(c.id).all(),
      env.DB.prepare('SELECT idx, week, slot, date, title, not_taught, learned, next_plan FROM lessons WHERE class_id = ? ORDER BY idx').bind(c.id).all(),
      env.DB.prepare('SELECT l.idx AS lesson, r.student_id AS student, r.status, r.stars, r.level, r.warned, r.warning_note, r.note, r.extra, r.updated_at FROM lesson_records r JOIN lessons l ON l.id = r.lesson_id WHERE l.class_id = ?').bind(c.id).all(),
      env.DB.prepare('SELECT id, kind, idx, title FROM assessments WHERE class_id = ? ORDER BY kind, idx').bind(c.id).all(),
      env.DB.prepare('SELECT s.assessment_id AS assessment, s.student_id AS student, s.item, s.value, s.source FROM scores s JOIN assessments a ON a.id = s.assessment_id WHERE a.class_id = ?').bind(c.id).all(),
      ktScheme(env, teacher, c.scheme_id),
    ]);
    const students = st.results.filter(s => true);
    const lessons = ls.results.map(l => ({ ...l, notTaught: !!l.not_taught }));
    const records = rec.results.map(r => ({ ...r, warned: !!r.warned, starsForScore: r.level === 'poor' ? 0 : r.stars, raw: !!(r.stars || r.level || r.note || r.warned) }));
    const settings = JSON.parse(c.settings || '{}');
    const cls = { lessons, students: students.map(s => ({ id: s.id, code: s.code, name: s.name, extraStars: s.extra_stars, noAbsent: (settings.noAbsent || []).map(String).includes(String(s.code)) })), records, assessments: as.results, scores: sc.results, finalQuizIncluded: !!settings.finalQuizIncluded };
    const computed = StarScoring.scoreClass(cls, scheme.config);
    const stars = StarScoring.starTotals(cls);
    return jsonResponse({ class: { id: c.id, name: c.name, school: c.school, schemeId: c.scheme_id, settings }, scheme: { id: scheme.id, name: scheme.config.name || scheme.name, config: scheme.config },
      students, lessons, records, assessments: as.results, scores: sc.results,
      results: computed.map(r => ({ ...r, stars: stars.get(r.id) || 0 })) });
  });
}

async function ktUpdateClass(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const b = await safeJSON(request) || {};
    const next = { name: b.name != null ? String(b.name).trim().slice(0, 40) : c.name, school: b.school != null ? String(b.school).slice(0, 80) : c.school,
      settings: b.settings != null ? JSON.stringify(b.settings).slice(0, 20000) : c.settings, scheme_id: c.scheme_id };
    if (b.schemeId && b.schemeId !== c.scheme_id) { if (!(await ktScheme(env, teacher, b.schemeId))) return ktErr('评分方案不存在'); next.scheme_id = b.schemeId; }
    if (!next.name) return ktErr('班级名称不能为空');
    await env.DB.prepare('UPDATE classes SET name = ?, school = ?, settings = ?, scheme_id = ? WHERE id = ?').bind(next.name, next.school, next.settings, next.scheme_id, c.id).run();
    await ktAudit(env, teacher, c.id, 'class.update', 'class:' + c.id, { name: c.name, school: c.school, settings: c.settings, scheme_id: c.scheme_id }, next);
    return jsonResponse({ ok: true });
  });
}

async function ktDeleteClass(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    await env.DB.prepare('UPDATE classes SET deleted_at = ? WHERE id = ?').bind(ktNow(), c.id).run();
    await ktAudit(env, teacher, c.id, 'class.delete', 'class:' + c.id, { deleted_at: null }, { deleted_at: 'trash' });
    return jsonResponse({ ok: true, trash: true });
  });
}

// 班级转交：把整个班交给另一位老师（填对方的斑斓用户名）
async function ktTransferClass(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const b = await safeJSON(request) || {};
    const toId = await env.BANLAN_KV.get(`teacher_username:${String(b.username || '').trim()}`);
    if (!toId) return ktErr('找不到这个用户名的老师');
    if (toId === teacher.id) return ktErr('不能转交给自己');
    if (String(b.confirmName || '') !== c.name) return ktErr('请输入班级名称确认转交');
    const toJSON = await env.BANLAN_KV.get(`teacher:${toId}`), to = toJSON ? JSON.parse(toJSON) : { id: toId };
    const toTerm = await ktEnsureTeacher(env, to);
    const tables = ['students', 'lessons', 'assessments', 'exit_cards'];
    await env.DB.batch([
      env.DB.prepare('UPDATE classes SET teacher_id = ?, term_id = ?, scheme_id = CASE WHEN scheme_id IN (SELECT id FROM schemes WHERE owner_id IS NULL) THEN scheme_id ELSE ? END WHERE id = ?').bind(toId, toTerm.id, KT.STANDARD_ID, c.id),
      ...tables.map(t => env.DB.prepare(`UPDATE ${t} SET teacher_id = ? WHERE class_id = ?`).bind(toId, c.id)),
      env.DB.prepare('UPDATE lesson_records SET teacher_id = ? WHERE lesson_id IN (SELECT id FROM lessons WHERE class_id = ?)').bind(toId, c.id),
      env.DB.prepare('UPDATE scores SET teacher_id = ? WHERE assessment_id IN (SELECT id FROM assessments WHERE class_id = ?)').bind(toId, c.id),
    ]);
    await ktAudit(env, teacher, c.id, 'class.transfer', 'class:' + c.id, { teacher_id: teacher.id }, { teacher_id: toId });
    return jsonResponse({ ok: true });
  });
}

// ─── 学生 ───
async function ktAddStudents(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const b = await safeJSON(request) || {};
    const list = Array.isArray(b.students) ? b.students.slice(0, 80) : [];
    if (!list.length) return ktErr('没有学生');
    const { results: existing } = await env.DB.prepare('SELECT code FROM students WHERE class_id = ? AND deleted_at IS NULL').bind(c.id).all();
    const have = new Set(existing.map(s => s.code)), added = [], skipped = [];
    const stmts = [];
    for (const s of list) {
      const code = String(s.code || '').trim().slice(0, 40), name = String(s.name || '').trim().slice(0, 80);
      if (!code || !name) { skipped.push({ ...s, reason: '学号或姓名为空' }); continue; }
      if (have.has(code)) { skipped.push({ code, name, reason: '学号已存在' }); continue; }
      have.add(code);
      const id = `${c.id}-${code}`;
      stmts.push(env.DB.prepare('INSERT OR REPLACE INTO students (id, teacher_id, class_id, code, name, number, note, join_date, removed, extra_stars, created_at) VALUES (?,?,?,?,?,?,?,?,0,0,?)')
        .bind(id, teacher.id, c.id, code, name, Number.isInteger(s.number) ? s.number : null, String(s.note || '').slice(0, 200), s.joinDate || null, ktNow()));
      added.push({ id, code, name });
    }
    if (stmts.length) await env.DB.batch(stmts);
    if (added.length) await ktAudit(env, teacher, c.id, 'students.add', 'class:' + c.id, null, added);
    return jsonResponse({ added, skipped });
  });
}

async function ktUpdateStudent(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const s = await env.DB.prepare('SELECT * FROM students WHERE id = ? AND class_id = ?').bind(m[2], c.id).first(); if (!s) return ktErr('找不到这个学生', 404);
    const b = await safeJSON(request) || {};
    const del = request.method === 'DELETE';
    const next = del ? { ...s, deleted_at: ktNow() } : { ...s, name: b.name != null ? String(b.name).trim().slice(0, 80) : s.name, number: b.number !== undefined ? b.number : s.number,
      note: b.note != null ? String(b.note).slice(0, 200) : s.note, join_date: b.joinDate !== undefined ? b.joinDate : s.join_date, removed: b.removed !== undefined ? (b.removed ? 1 : 0) : s.removed };
    await env.DB.prepare('UPDATE students SET name = ?, number = ?, note = ?, join_date = ?, removed = ?, deleted_at = ? WHERE id = ?').bind(next.name, next.number, next.note, next.join_date, next.removed, next.deleted_at || null, s.id).run();
    await ktAudit(env, teacher, c.id, del ? 'student.delete' : 'student.update', 'student:' + s.id, s, next);
    return jsonResponse({ ok: true, trash: del });
  });
}

// ─── 课次与课堂记录 ───
async function ktLesson(env, c, idx) {
  const i = Number(idx);
  if (!Number.isInteger(i) || i < 0 || i >= KT.LESSONS) return null;
  return env.DB.prepare('SELECT * FROM lessons WHERE class_id = ? AND idx = ?').bind(c.id, i).first();
}
async function ktRecordRow(env, lessonId, studentId) {
  return env.DB.prepare('SELECT * FROM lesson_records WHERE lesson_id = ? AND student_id = ?').bind(lessonId, studentId).first();
}
async function ktActiveStudents(env, c) {
  const { results } = await env.DB.prepare('SELECT id FROM students WHERE class_id = ? AND deleted_at IS NULL AND removed = 0').bind(c.id).all();
  return results.map(s => s.id);
}

async function ktUpdateLesson(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const l = await ktLesson(env, c, m[2]); if (!l) return ktErr('课次无效');
    const b = await safeJSON(request) || {};
    const next = { date: b.date !== undefined ? b.date : l.date, title: b.title != null ? String(b.title).slice(0, 120) : l.title, not_taught: b.notTaught !== undefined ? (b.notTaught ? 1 : 0) : l.not_taught,
      learned: b.learned != null ? String(b.learned).slice(0, 1000) : l.learned, next_plan: b.next != null ? String(b.next).slice(0, 1000) : l.next_plan };
    await env.DB.prepare('UPDATE lessons SET date = ?, title = ?, not_taught = ?, learned = ?, next_plan = ? WHERE id = ?').bind(next.date, next.title, next.not_taught, next.learned, next.next_plan, l.id).run();
    await ktAudit(env, teacher, c.id, 'lesson.update', 'lesson:' + l.id, l, { ...l, ...next });
    return jsonResponse({ ok: true });
  });
}

// 点名：必须给每个在班学生都选一个状态才能保存
async function ktAttendance(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const l = await ktLesson(env, c, m[2]); if (!l) return ktErr('课次无效');
    const b = await safeJSON(request) || {};
    if (!(await ktOnce(env, teacher, b.opId))) return jsonResponse({ ok: true, duplicate: true });
    const given = new Map((Array.isArray(b.records) ? b.records : []).map(r => [r.studentId, r.status]));
    const active = await ktActiveStudents(env, c);
    const missing = active.filter(id => !KT.STATUSES.includes(given.get(id)));
    if (missing.length) return ktErr(`还有 ${missing.length} 个学生没点名`, 400, { code: 'incomplete', missing });
    const before = [], stmts = [], now = ktNow();
    for (const id of active) {
      const old = await ktRecordRow(env, l.id, id);
      before.push(old || { lesson_id: l.id, student_id: id, _none: true });
      stmts.push(env.DB.prepare(`INSERT INTO lesson_records (lesson_id, student_id, teacher_id, status, updated_at) VALUES (?,?,?,?,?)
        ON CONFLICT (lesson_id, student_id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at`).bind(l.id, id, teacher.id, given.get(id), now));
    }
    await env.DB.batch(stmts);
    await ktAudit(env, teacher, c.id, 'attendance.set', 'lesson:' + l.id, before, active.map(id => ({ student_id: id, status: given.get(id) })));
    return jsonResponse({ ok: true });
  });
}

// 加星 / 减星：只传增量（+1 / -1），多台设备同时点也不会互相覆盖
async function ktStars(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const l = await ktLesson(env, c, m[2]); if (!l) return ktErr('课次无效');
    const b = await safeJSON(request) || {};
    const delta = Math.trunc(Number(b.delta)); if (!delta || Math.abs(delta) > 20) return ktErr('星星数无效');
    const s = await env.DB.prepare('SELECT id FROM students WHERE id = ? AND class_id = ? AND deleted_at IS NULL').bind(b.studentId, c.id).first(); if (!s) return ktErr('找不到这个学生', 404);
    if (!(await ktOnce(env, teacher, b.opId))) { const r = await ktRecordRow(env, l.id, s.id); return jsonResponse({ ok: true, duplicate: true, stars: r ? r.stars : 0 }); }
    const old = await ktRecordRow(env, l.id, s.id);
    await env.DB.prepare(`INSERT INTO lesson_records (lesson_id, student_id, teacher_id, stars, updated_at) VALUES (?,?,?,?,?)
      ON CONFLICT (lesson_id, student_id) DO UPDATE SET stars = MAX(0, stars + ?), updated_at = excluded.updated_at`).bind(l.id, s.id, teacher.id, Math.max(0, delta), ktNow(), delta).run();
    const now = await ktRecordRow(env, l.id, s.id);
    await ktAudit(env, teacher, c.id, 'stars.add', `record:${l.id}|${s.id}`, old || { lesson_id: l.id, student_id: s.id, _none: true }, now);
    return jsonResponse({ ok: true, stars: now.stars });
  });
}

// 表现等级、警告、备注（一个学生一节课）
async function ktRecord(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const l = await ktLesson(env, c, m[2]); if (!l) return ktErr('课次无效');
    const s = await env.DB.prepare('SELECT id FROM students WHERE id = ? AND class_id = ?').bind(m[3], c.id).first(); if (!s) return ktErr('找不到这个学生', 404);
    const b = await safeJSON(request) || {};
    if (!(await ktOnce(env, teacher, b.opId))) return jsonResponse({ ok: true, duplicate: true });
    const old = await ktRecordRow(env, l.id, s.id) || { lesson_id: l.id, student_id: s.id, status: '', stars: 0, level: '', warned: 0, warning_note: '', note: '', extra: '', _none: true };
    const next = { status: b.status !== undefined ? b.status : old.status, level: b.level !== undefined ? b.level : old.level, warned: b.warned !== undefined ? (b.warned ? 1 : 0) : old.warned,
      warning_note: b.warningNote != null ? String(b.warningNote).slice(0, 1800) : old.warning_note, note: b.note != null ? String(b.note).slice(0, 2000) : old.note,
      stars: b.stars !== undefined ? Math.max(0, Math.min(999, Math.trunc(Number(b.stars) || 0))) : old.stars, extra: b.extra !== undefined ? ktExtra(b.extra) : (old.extra || '') };
    if (next.status && !KT.STATUSES.includes(next.status)) return ktErr('出勤状态无效');
    if (!KT.LEVELS.includes(next.level)) return ktErr('表现等级无效');
    await env.DB.prepare(`INSERT INTO lesson_records (lesson_id, student_id, teacher_id, status, stars, level, warned, warning_note, note, extra, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT (lesson_id, student_id) DO UPDATE SET status = excluded.status, stars = excluded.stars, level = excluded.level, warned = excluded.warned, warning_note = excluded.warning_note, note = excluded.note, extra = excluded.extra, updated_at = excluded.updated_at`)
      .bind(l.id, s.id, teacher.id, next.status || '', next.stars, next.level, next.warned, next.warning_note, next.note, next.extra, ktNow()).run();
    await ktAudit(env, teacher, c.id, 'record.update', `record:${l.id}|${s.id}`, old, { ...old, ...next, _none: undefined });
    return jsonResponse({ ok: true });
  });
}

// ─── 分数（单元测评、期末小测、PBL；null = 清空） ───
async function ktScore(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const b = await safeJSON(request) || {};
    const a = await env.DB.prepare('SELECT * FROM assessments WHERE id = ? AND class_id = ?').bind(b.assessmentId, c.id).first(); if (!a) return ktErr('测评不存在');
    const s = await env.DB.prepare('SELECT id FROM students WHERE id = ? AND class_id = ?').bind(b.studentId, c.id).first(); if (!s) return ktErr('找不到这个学生', 404);
    if (!KT.ITEMS.includes(b.item)) return ktErr('分项无效');
    const v = b.value === null || b.value === '' ? null : Number(b.value);
    if (v !== null && !(Number.isFinite(v) && v >= 0 && v <= 100)) return ktErr('分数无效');
    const old = await env.DB.prepare('SELECT * FROM scores WHERE assessment_id = ? AND student_id = ? AND item = ?').bind(a.id, s.id, b.item).first();
    if (v === null) await env.DB.prepare('DELETE FROM scores WHERE assessment_id = ? AND student_id = ? AND item = ?').bind(a.id, s.id, b.item).run();
    else await env.DB.prepare(`INSERT INTO scores (assessment_id, student_id, teacher_id, item, value, source, updated_at) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT (assessment_id, student_id, item) DO UPDATE SET value = excluded.value, source = excluded.source, updated_at = excluded.updated_at`).bind(a.id, s.id, teacher.id, b.item, v, b.source === 'online' ? 'online' : 'manual', ktNow()).run();
    await ktAudit(env, teacher, c.id, 'score.set', `score:${a.id}|${s.id}|${b.item}`, old || null, v === null ? null : { assessment_id: a.id, student_id: s.id, item: b.item, value: v });
    return jsonResponse({ ok: true });
  });
}

// ─── 操作记录与撤销 ───
async function ktHistory(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1], { allowDeleted: true }); if (!c) return ktErr('找不到这个班', 404);
    const { results } = await env.DB.prepare('SELECT id, action, target, at, undone_at FROM audit_log WHERE class_id = ? AND teacher_id = ? ORDER BY id DESC LIMIT 100').bind(c.id, teacher.id).all();
    return jsonResponse({ history: results });
  });
}

// 撤销一条操作：把改动前的样子写回去（如果之后又被改过，提示「已被后来的修改覆盖」）
async function ktUndo(request, env, _m, teacher) {
  return ktSafe(async () => {
    const b = await safeJSON(request) || {};
    const e = await env.DB.prepare('SELECT * FROM audit_log WHERE id = ? AND teacher_id = ?').bind(b.id, teacher.id).first();
    if (!e) return ktErr('找不到这条操作', 404);
    if (e.undone_at) return ktErr('这条操作已经撤销过了');
    const before = e.before ? JSON.parse(e.before) : null, after = e.after ? JSON.parse(e.after) : null;
    const putRecord = row => row._none
      ? env.DB.prepare('DELETE FROM lesson_records WHERE lesson_id = ? AND student_id = ?').bind(row.lesson_id, row.student_id)
      : env.DB.prepare(`INSERT INTO lesson_records (lesson_id, student_id, teacher_id, status, stars, level, warned, warning_note, note, extra, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT (lesson_id, student_id) DO UPDATE SET status = excluded.status, stars = excluded.stars, level = excluded.level, warned = excluded.warned, warning_note = excluded.warning_note, note = excluded.note, extra = excluded.extra, updated_at = excluded.updated_at`)
        .bind(row.lesson_id, row.student_id, teacher.id, row.status || '', row.stars || 0, row.level || '', row.warned || 0, row.warning_note || '', row.note || '', row.extra || '', ktNow());
    const stmts = [];
    if (e.action === 'stars.add' || e.action === 'record.update') {
      const cur = await ktRecordRow(env, before.lesson_id, before.student_id);
      if (e.action === 'stars.add' && cur && after && cur.stars !== after.stars) return ktErr('这条操作之后又被修改过，不能直接撤销', 409);
      stmts.push(putRecord(before));
    } else if (e.action === 'assessment.title') {
      stmts.push(env.DB.prepare('UPDATE assessments SET title = ? WHERE id = ? AND teacher_id = ?').bind(before.title, e.target.slice(11), teacher.id));
    } else if (e.action === 'lesson.save') {
      const L = before.lesson;
      stmts.push(env.DB.prepare('UPDATE lessons SET date = ?, not_taught = ?, title = ? WHERE id = ? AND teacher_id = ?').bind(L.date, L.not_taught, L.title, L.id, teacher.id));
      for (const row of before.records) stmts.push(row._none ? env.DB.prepare('DELETE FROM lesson_records WHERE lesson_id = ? AND student_id = ?').bind(row.lesson_id, row.student_id)
        : env.DB.prepare(`INSERT INTO lesson_records (lesson_id, student_id, teacher_id, status, stars, level, warned, warning_note, note, extra, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT (lesson_id, student_id) DO UPDATE SET status = excluded.status, stars = excluded.stars, level = excluded.level, warned = excluded.warned, warning_note = excluded.warning_note, note = excluded.note, extra = excluded.extra, updated_at = excluded.updated_at`)
          .bind(row.lesson_id, row.student_id, teacher.id, row.status || '', row.stars || 0, row.level || '', row.warned || 0, row.warning_note || '', row.note || '', row.extra || '', ktNow()));
    } else if (e.action === 'attendance.set') {
      for (const row of before) {
        const cur = await ktRecordRow(env, row.lesson_id, row.student_id);
        stmts.push(row._none ? (cur && !cur.stars && !cur.level && !cur.note && !cur.warned ? putRecord(row) : env.DB.prepare("UPDATE lesson_records SET status = '' WHERE lesson_id = ? AND student_id = ?").bind(row.lesson_id, row.student_id))
          : env.DB.prepare('UPDATE lesson_records SET status = ? WHERE lesson_id = ? AND student_id = ?').bind(row.status, row.lesson_id, row.student_id));
      }
    } else if (e.action === 'score.set') {
      const [, aid, sid, item] = e.target.match(/^score:(.+)\|(.+)\|(.+)$/);
      stmts.push(before ? env.DB.prepare(`INSERT INTO scores (assessment_id, student_id, teacher_id, item, value, source, updated_at) VALUES (?,?,?,?,?,?,?)
          ON CONFLICT (assessment_id, student_id, item) DO UPDATE SET value = excluded.value, source = excluded.source, updated_at = excluded.updated_at`).bind(aid, sid, teacher.id, item, before.value, before.source || 'manual', ktNow())
        : env.DB.prepare('DELETE FROM scores WHERE assessment_id = ? AND student_id = ? AND item = ?').bind(aid, sid, item));
    } else if (e.action === 'student.update' || e.action === 'student.delete') {
      stmts.push(env.DB.prepare('UPDATE students SET name = ?, number = ?, note = ?, join_date = ?, removed = ?, deleted_at = ? WHERE id = ? AND teacher_id = ?')
        .bind(before.name, before.number, before.note, before.join_date, before.removed, before.deleted_at || null, before.id, teacher.id));
    } else if (e.action === 'students.add') {
      for (const s of after) stmts.push(env.DB.prepare('UPDATE students SET deleted_at = ? WHERE id = ? AND teacher_id = ?').bind(ktNow(), s.id, teacher.id));
    } else if (e.action === 'class.update') {
      stmts.push(env.DB.prepare('UPDATE classes SET name = ?, school = ?, settings = ?, scheme_id = ? WHERE id = ? AND teacher_id = ?').bind(before.name, before.school, before.settings, before.scheme_id, e.class_id, teacher.id));
    } else if (e.action === 'class.delete') {
      stmts.push(env.DB.prepare('UPDATE classes SET deleted_at = NULL WHERE id = ? AND teacher_id = ?').bind(e.class_id, teacher.id));
    } else if (e.action === 'lesson.update') {
      stmts.push(env.DB.prepare('UPDATE lessons SET date = ?, title = ?, not_taught = ?, learned = ?, next_plan = ? WHERE id = ? AND teacher_id = ?').bind(before.date, before.title, before.not_taught, before.learned, before.next_plan, before.id, teacher.id));
    } else return ktErr('这类操作不能撤销');
    stmts.push(env.DB.prepare('UPDATE audit_log SET undone_at = ? WHERE id = ?').bind(ktNow(), e.id));
    await env.DB.batch(stmts);
    return jsonResponse({ ok: true });
  });
}

// ─── 回收站：30 天内删掉的班级、学生 ───
async function ktTrash(request, env, _m, teacher) {
  return ktSafe(async () => {
    const since = new Date(Date.now() - KT.TRASH_DAYS * 864e5).toISOString();
    const [c, s] = await Promise.all([
      env.DB.prepare('SELECT id, name, deleted_at FROM classes WHERE teacher_id = ? AND deleted_at > ?').bind(teacher.id, since).all(),
      env.DB.prepare('SELECT s.id, s.name, s.code, s.deleted_at, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.teacher_id = ? AND s.deleted_at > ?').bind(teacher.id, since).all(),
    ]);
    return jsonResponse({ classes: c.results, students: s.results, keepDays: KT.TRASH_DAYS });
  });
}
async function ktRestore(request, env, _m, teacher) {
  return ktSafe(async () => {
    const b = await safeJSON(request) || {};
    const table = b.kind === 'class' ? 'classes' : b.kind === 'student' ? 'students' : null;
    if (!table) return ktErr('类型无效');
    const r = await env.DB.prepare(`UPDATE ${table} SET deleted_at = NULL WHERE id = ? AND teacher_id = ?`).bind(b.id, teacher.id).run();
    if (!(r.meta && r.meta.changes)) return ktErr('找不到', 404);
    await ktAudit(env, teacher, b.kind === 'class' ? b.id : null, b.kind + '.restore', b.kind + ':' + b.id, null, null);
    return jsonResponse({ ok: true });
  });
}

// ─── 评分方案：个性化方案只属于自己；公共方案（项目组标准版）只有 owner 能改 ───
async function ktSaveScheme(request, env, _m, teacher) {
  return ktSafe(async () => {
    const b = await safeJSON(request) || {};
    const cfg = b.config;
    if (!cfg || typeof cfg !== 'object' || !cfg.attendance || !cfg.participation || !cfg.units || !cfg.pbl || !Array.isArray(cfg.grades)) return ktErr('方案格式不完整');
    const raw = JSON.stringify(cfg); if (raw.length > 20000) return ktErr('方案太大');
    const isOwner = OWNER_USERNAMES.indexOf(teacher.username) >= 0;
    let s = b.id ? await env.DB.prepare('SELECT * FROM schemes WHERE id = ?').bind(b.id).first() : null;
    if (s && !(s.owner_id === teacher.id || (s.owner_id === null && isOwner))) return ktErr('不能修改别人的方案', 403);
    await ktEnsureTeacher(env, teacher);
    const id = s ? s.id : ktId(), version = s ? s.version + 1 : 1, now = ktNow(), name = String(cfg.name || b.name || '我的方案').slice(0, 60);
    await env.DB.batch([
      s ? env.DB.prepare('UPDATE schemes SET name = ?, version = ?, config = ?, updated_at = ? WHERE id = ?').bind(name, version, raw, now, id)
        : env.DB.prepare('INSERT INTO schemes (id, owner_id, name, version, config, updated_at) VALUES (?,?,?,?,?,?)').bind(id, teacher.id, name, 1, raw, now),
      env.DB.prepare('INSERT INTO scheme_versions (scheme_id, version, config, created_at, created_by) VALUES (?,?,?,?,?)').bind(id, version, raw, now, teacher.id),
    ]);
    return jsonResponse({ id, version });
  });
}

// ─── 「愿意付费」意愿征集 ───
async function ktPayInterest(request, env, _m, teacher) {
  return ktSafe(async () => {
    await ktEnsureTeacher(env, teacher);
    const b = await safeJSON(request) || {};
    if (b.want === false) await env.DB.prepare('DELETE FROM pay_interest WHERE teacher_id = ?').bind(teacher.id).run();
    else await env.DB.prepare('INSERT OR IGNORE INTO pay_interest (teacher_id, at) VALUES (?,?)').bind(teacher.id, ktNow()).run();
    const r = await env.DB.prepare('SELECT COUNT(*) AS total FROM pay_interest').first();
    return jsonResponse({ total: r.total, mine: b.want !== false });
  });
}

// ─── 导入：把 Mac 版星星榜的一个班（import_classes.py 生成的 JSON）导进自己的账号 ───
async function ktImport(request, env, _m, teacher) {
  return ktSafe(async () => {
    const b = await safeJSON(request) || {};
    const d = b.data; if (!d || !Array.isArray(d.students) || !Array.isArray(d.lessons)) return ktErr('导入数据格式不对');
    const term = await ktEnsureTeacher(env, teacher);
    let schemeId = KT.STANDARD_ID;
    if (b.scheme && typeof b.scheme === 'object') {  // 同时带上个人方案：建成自己的个性化方案
      const sid = ktId(), raw = JSON.stringify(b.scheme), now = ktNow();
      await env.DB.batch([env.DB.prepare('INSERT INTO schemes (id, owner_id, name, version, config, updated_at) VALUES (?,?,?,?,?,?)').bind(sid, teacher.id, String(b.scheme.name || '我的方案').slice(0, 60), 1, raw, now),
        env.DB.prepare('INSERT INTO scheme_versions (scheme_id, version, config, created_at, created_by) VALUES (?,?,?,?,?)').bind(sid, 1, raw, now, teacher.id)]);
      schemeId = sid;
    } else if (b.schemeId && await ktScheme(env, teacher, b.schemeId)) schemeId = b.schemeId;
    const cid = ktId(), now = ktNow(), stmts = [];
    stmts.push(env.DB.prepare('INSERT INTO classes (id, teacher_id, term_id, name, school, scheme_id, settings, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(cid, teacher.id, term.id, String(d.name || '导入的班').slice(0, 40), String(d.school || '').slice(0, 80), schemeId, JSON.stringify({ ...(d.settings || {}), finalQuizIncluded: !!d.finalQuizIncluded }), now));
    const sid = {};
    for (const s of d.students.slice(0, 80)) {
      const id = `${cid}-${String(s.code).slice(0, 40)}`; sid[s.id] = id;
      stmts.push(env.DB.prepare('INSERT INTO students (id, teacher_id, class_id, code, name, number, note, join_date, removed, extra_stars, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .bind(id, teacher.id, cid, String(s.code).slice(0, 40), String(s.name).slice(0, 80), s.number || null, String(s.note || '').slice(0, 200), s.joinDate || null, s.removed ? 1 : 0, s.extraStars || 0, now));
    }
    for (const l of d.lessons.slice(0, KT.LESSONS)) stmts.push(env.DB.prepare('INSERT INTO lessons (id, teacher_id, class_id, idx, week, slot, date, title, not_taught, learned, next_plan) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .bind(`${cid}-L${l.idx}`, teacher.id, cid, l.idx, l.week || null, l.slot || null, l.date || null, String(l.title || '').slice(0, 120), l.notTaught ? 1 : 0, l.learned || '', l.next || ''));
    for (const r of (d.records || [])) if (sid[r.student]) stmts.push(env.DB.prepare('INSERT INTO lesson_records (lesson_id, student_id, teacher_id, status, stars, level, warned, warning_note, note, extra, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .bind(`${cid}-L${r.lesson}`, sid[r.student], teacher.id, r.status || '', r.stars || 0, r.level || '', r.warned ? 1 : 0, r.warningNote || '', r.note || '', ktExtra(r.extra), now));
    const aid = {};
    for (const a of (d.assessments || [])) { const id = `${cid}-${a.kind}${a.idx}`; aid[a.id] = id; stmts.push(env.DB.prepare('INSERT INTO assessments (id, teacher_id, class_id, kind, idx, title) VALUES (?,?,?,?,?,?)').bind(id, teacher.id, cid, a.kind, a.idx, a.title || '')); }
    for (const s of (d.scores || [])) if (aid[s.assessment] && sid[s.student] && KT.ITEMS.includes(s.item)) stmts.push(env.DB.prepare('INSERT INTO scores (assessment_id, student_id, teacher_id, item, value, source, updated_at) VALUES (?,?,?,?,?,?,?)')
      .bind(aid[s.assessment], sid[s.student], teacher.id, s.item, s.value, 'import', now));
    for (let i = 0; i < stmts.length; i += 400) await env.DB.batch(stmts.slice(i, i + 400));  // D1 一次批量别太大
    await ktInitLessons(env, teacher, cid);  // 补齐没有的课次和测评
    await ktAudit(env, teacher, cid, 'class.import', 'class:' + cid, null, { name: d.name, students: d.students.length });
    return jsonResponse({ id: cid, schemeId });
  });
}


// ─── Mac 版页面用：一次保存一整节课（点名 + 星星 + 警告 + 备注），对应 Mac 版的「保存出勤 / 保存课堂表现」 ───
// extra：{ warn: 警告次数, notebook: 作业本奖励, crown: 皇冠奖励 }（不参与计分，只给页面显示）
function ktExtra(x) {
  if (!x || typeof x !== 'object') return '';
  const o = {};
  if (Number.isInteger(x.warn) && x.warn > 0) o.warn = Math.min(x.warn, 99);
  if (x.notebook === true) o.notebook = true;
  if (x.crown === true) o.crown = true;
  return Object.keys(o).length ? JSON.stringify(o) : '';
}
async function ktSaveLesson(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const l = await ktLesson(env, c, m[2]); if (!l) return ktErr('课次无效');
    const b = await safeJSON(request) || {};
    if (!(await ktOnce(env, teacher, b.opId))) return jsonResponse({ ok: true, duplicate: true });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || '')) ? b.date : null;
    const notTaught = b.notTaught === true, stage = b.stage === 'attendance' && !notTaught ? 'attendance' : 'full';
    const reason = String(b.reason || '').slice(0, 1000);
    if (notTaught && !reason.trim()) return ktErr('请填写占课原因');
    const list = Array.isArray(b.students) ? b.students : [];
    const { results: studs } = await env.DB.prepare('SELECT id, join_date FROM students WHERE class_id = ? AND deleted_at IS NULL AND removed = 0').bind(c.id).all();
    const given = new Map(list.map(x => [x.studentId, x]));
    const missing = studs.filter(s => !given.has(s.id));
    if (missing.length) return ktErr('名单和线上不一致，请刷新页面', 400, { code: 'roster', missing: missing.map(s => s.id) });
    const now = ktNow(), stmts = [], before = [];
    stmts.push(env.DB.prepare('UPDATE lessons SET date = ?, not_taught = ?, title = ? WHERE id = ?').bind(date || l.date, notTaught ? 1 : 0, notTaught ? reason : (l.not_taught ? '' : l.title), l.id));
    for (const s of studs) {
      const x = given.get(s.id), old = await ktRecordRow(env, l.id, s.id);
      before.push(old || { lesson_id: l.id, student_id: s.id, _none: true });
      let status = KT.STATUSES.includes(x.status) ? x.status : 'present';
      let stars = Math.max(0, Math.min(999, Math.trunc(Number(x.stars) || 0)));
      if (s.join_date && date && date < s.join_date) { status = 'na'; stars = 0; }
      if (old && old.status === 'makeup' && status === 'absent') status = 'makeup';  // 保留已登记的补课
      if (notTaught) stars = 0;
      if (stage === 'attendance') {
        // 只存出勤：参与分标成「待录入」，已有的星星和备注不动
        const keepLevel = old && old.level && old.level !== 'pending' ? old.level : (['present', 'late'].includes(status) ? 'pending' : '');
        stmts.push(env.DB.prepare(`INSERT INTO lesson_records (lesson_id, student_id, teacher_id, status, level, updated_at) VALUES (?,?,?,?,?,?)
          ON CONFLICT (lesson_id, student_id) DO UPDATE SET status = excluded.status, level = excluded.level, updated_at = excluded.updated_at`).bind(l.id, s.id, teacher.id, status, keepLevel, now));
      } else {
        const counted = ['present', 'late'].includes(status);
        const extra = notTaught ? '' : ktExtra({ warn: Math.trunc(Number(x.warn) || 0), notebook: x.notebook === true && counted, crown: x.crown === true && counted });
        stmts.push(env.DB.prepare(`INSERT INTO lesson_records (lesson_id, student_id, teacher_id, status, stars, level, warned, warning_note, note, extra, updated_at) VALUES (?,?,?,?,?,?,0,?,?,?,?)
          ON CONFLICT (lesson_id, student_id) DO UPDATE SET status = excluded.status, stars = excluded.stars, level = excluded.level, warned = 0, warning_note = excluded.warning_note, note = excluded.note, extra = excluded.extra, updated_at = excluded.updated_at`)
          .bind(l.id, s.id, teacher.id, status, counted ? stars : 0, '', String(x.warningNote || '').slice(0, 1800), String(x.note || '').slice(0, 2000), extra, now));
      }
    }
    await env.DB.batch(stmts);
    await ktAudit(env, teacher, c.id, 'lesson.save', 'lesson:' + l.id, { lesson: l, records: before }, { stage, date, notTaught });
    return jsonResponse({ ok: true });
  });
}

// ─── 通用小文件：分组、分层、小班长、课程进度、外出卡、照片、听说分项、在线测试草稿等（每位老师自己的） ───
const KT_DOC_KEY = /^[a-z][a-z0-9_.:-]{0,120}$/i;
async function ktGetDocs(request, env, _m, teacher) {
  return ktSafe(async () => {
    const keys = (new URL(request.url).searchParams.get('keys') || '').split(',').map(k => k.trim()).filter(k => KT_DOC_KEY.test(k)).slice(0, 50);
    const prefix = new URL(request.url).searchParams.get('prefix');
    let rows = [];
    if (prefix && KT_DOC_KEY.test(prefix)) rows = (await env.DB.prepare("SELECT key, value, updated_at FROM kt_docs WHERE teacher_id = ? AND key LIKE ? ESCAPE '\\'").bind(teacher.id, prefix.replace(/[\\%_]/g, '\\$&') + '%').all()).results;
    else if (keys.length) rows = (await env.DB.prepare(`SELECT key, value, updated_at FROM kt_docs WHERE teacher_id = ? AND key IN (${keys.map(() => '?').join(',')})`).bind(teacher.id, ...keys).all()).results;
    const docs = {}; for (const r of rows) docs[r.key] = { value: JSON.parse(r.value), updatedAt: r.updated_at };
    return jsonResponse({ docs });
  });
}
async function ktPutDoc(request, env, m, teacher) {
  return ktSafe(async () => {
    const key = decodeURIComponent(m[1]); if (!KT_DOC_KEY.test(key) || /^sys:/i.test(key)) return ktErr('名称无效');
    const b = await safeJSON(request) || {};
    if (b.value === null) { await env.DB.prepare('DELETE FROM kt_docs WHERE teacher_id = ? AND key = ?').bind(teacher.id, key).run(); return jsonResponse({ ok: true }); }
    const raw = JSON.stringify(b.value === undefined ? null : b.value);
    if (raw.length > 1800000) return ktErr('内容太大（上限约 1.8MB）');
    await ktEnsureTeacher(env, teacher);
    await env.DB.prepare(`INSERT INTO kt_docs (teacher_id, key, value, updated_at) VALUES (?,?,?,?)
      ON CONFLICT (teacher_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(teacher.id, key, raw, ktNow()).run();
    return jsonResponse({ ok: true });
  });
}

// ─── 斑斓便签 · 日历订阅（.ics）───
// 老师拿一个私密链接，在 Outlook / iPhone 日历里「订阅」；日历软件定时来取，不需要登录。
// 链接里的 token 存在这位老师自己的 kt_docs（键 sys:note-ics-token，老师不能用 docs 接口改写）；换链接 = 换 token，旧链接立刻失效。
// 内容：便签里的日程 + 没完成、有截止日期的任务（最近 60 天起）。只读，不改便签数据。
const NOTE_ICS_KEY = 'sys:note-ics-token', NOTE_TZ = 'Asia/Dubai';
async function ktNoteIcsToken(request, env, _m, teacher) {
  return ktSafe(async () => {
    const reset = request.method === 'POST';
    let row = reset ? null : await env.DB.prepare('SELECT value FROM kt_docs WHERE teacher_id = ? AND key = ?').bind(teacher.id, NOTE_ICS_KEY).first();
    let token = row ? JSON.parse(row.value) : null;
    if (!token) {
      token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 8);
      await ktEnsureTeacher(env, teacher);
      await env.DB.prepare(`INSERT INTO kt_docs (teacher_id, key, value, updated_at) VALUES (?,?,?,?)
        ON CONFLICT (teacher_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(teacher.id, NOTE_ICS_KEY, JSON.stringify(token), ktNow()).run();
    }
    return jsonResponse({ token, path: '/api/ketang/note-ics/' + token + '.ics' });
  });
}
function noteIcsText(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function noteIcsFold(line) { // 每行不超过 75 字节（按 UTF-8 算，不拆开一个字）
  const out = []; let cur = '', n = 0;
  for (const ch of line) { const c = ch.codePointAt(0), b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; }
  out.push(cur); return out.join('\r\n ');
}
async function ktNoteIcs(request, env, m) {
  try {
    const token = m[1];
    if (!/^[a-f0-9]{40}$/.test(token)) return new Response('Not found', { status: 404 });
    const owner = await env.DB.prepare('SELECT teacher_id FROM kt_docs WHERE key = ? AND value = ?').bind(NOTE_ICS_KEY, JSON.stringify(token)).first();
    if (!owner) return new Response('Not found', { status: 404 });
    const rows = (await env.DB.prepare('SELECT key, value FROM kt_docs WHERE teacher_id = ? AND key IN (?,?,?)')
      .bind(owner.teacher_id, 'note:work-note-standalone-v1', 'note:work-note-events-v1', 'note:work-note-categories-v1').all()).results;
    const doc = k => { const r = rows.find(x => x.key === 'note:' + k); try { const v = r ? JSON.parse(JSON.parse(r.value)) : null; return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    const tasks = doc('work-note-standalone-v1'), events = doc('work-note-events-v1'), cats = doc('work-note-categories-v1');
    const label = k => { const c = cats.find(x => x && x.key === k); return (c && c.label) || k || ''; };
    const z = n => String(n).padStart(2, '0'), day = d => d.replace(/-/g, '');
    const nextDay = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
    const plus = (hm, mins) => { const [h, mi] = hm.split(':').map(Number), x = Math.min(23 * 60 + 59, h * 60 + mi + mins); return z(Math.floor(x / 60)) + ':' + z(x % 60); };
    const since = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const isDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d), isTime = t => typeof t === 'string' && /^\d{2}:\d{2}$/.test(t);
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Banlan//Bianqian//ZH', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:斑斓便签', 'X-WR-TIMEZONE:' + NOTE_TZ, 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
      'BEGIN:VTIMEZONE', 'TZID:' + NOTE_TZ, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0400', 'TZOFFSETTO:+0400', 'TZNAME:+04', 'END:STANDARD', 'END:VTIMEZONE'];
    const add = (uid, date, start, end, title, desc, loc, cat) => {
      L.push('BEGIN:VEVENT', 'UID:' + uid + '@banlan-bianqian', 'DTSTAMP:' + stamp);
      if (isTime(start)) { L.push('DTSTART;TZID=' + NOTE_TZ + ':' + day(date) + 'T' + start.replace(':', '') + '00', 'DTEND;TZID=' + NOTE_TZ + ':' + day(date) + 'T' + (isTime(end) && end > start ? end : plus(start, 30)).replace(':', '') + '00'); }
      else L.push('DTSTART;VALUE=DATE:' + day(date), 'DTEND;VALUE=DATE:' + day(nextDay(date)));
      L.push('SUMMARY:' + noteIcsText(title));
      if (desc) L.push('DESCRIPTION:' + noteIcsText(desc));
      if (loc) L.push('LOCATION:' + noteIcsText(loc));
      if (cat) L.push('CATEGORIES:' + noteIcsText(cat));
      L.push('TRANSP:' + (isTime(start) ? 'OPAQUE' : 'TRANSPARENT'), 'END:VEVENT');
    };
    for (const e of events) {
      if (!e || !e.id || !isDate(e.date) || e.date < since) continue;
      add('ev-' + e.id, e.date, e.start, e.end, e.title || '日程', e.note, e.location, label(e.category));
    }
    for (const t of tasks) {
      if (!t || !t.id || t.recurringHistory || t.status === '已完成' || typeof t.due !== 'string') continue;
      const d = t.due.slice(0, 10); if (!isDate(d) || d < since) continue;
      let tm = t.due.length >= 16 ? t.due.slice(11, 16) : ''; if (tm === '00:00' || tm === '23:59') tm = '';
      add('task-' + t.id, d, tm, '', '【截止】' + (t.title || '任务'), t.note, '', label(t.category));
    }
    L.push('END:VCALENDAR');
    return new Response(L.map(noteIcsFold).join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, max-age=900', 'Content-Disposition': 'inline; filename="banlan-bianqian.ics"', 'Access-Control-Allow-Origin': '*' } });
  } catch (e) {
    return new Response('暂时无法生成日历，请稍后再试。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '600' } });
  }
}

// 测评名称（单元主题、PBL 项目名）
async function ktAssessTitle(request, env, m, teacher) {
  return ktSafe(async () => {
    const c = await ktClass(env, teacher, m[1]); if (!c) return ktErr('找不到这个班', 404);
    const a = await env.DB.prepare('SELECT * FROM assessments WHERE id = ? AND class_id = ?').bind(decodeURIComponent(m[2]), c.id).first(); if (!a) return ktErr('测评不存在', 404);
    const b = await safeJSON(request) || {};
    const title = String(b.title || '').slice(0, 120);
    await env.DB.prepare('UPDATE assessments SET title = ? WHERE id = ?').bind(title, a.id).run();
    await ktAudit(env, teacher, c.id, 'assessment.title', 'assessment:' + a.id, { title: a.title }, { title });
    return jsonResponse({ ok: true });
  });
}

const ketangRoutes = [
  { m: 'GET',    p: /^\/api\/ketang\/bootstrap$/,                                         h: ktBootstrap,     auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/classes$/,                                           h: ktCreateClass,   auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/import$/,                                            h: ktImport,        auth: true },
  { m: 'GET',    p: /^\/api\/ketang\/classes\/([^\/]+)$/,                                 h: ktGetClass,      auth: true },
  { m: 'PUT',    p: /^\/api\/ketang\/classes\/([^\/]+)$/,                                 h: ktUpdateClass,   auth: true },
  { m: 'DELETE', p: /^\/api\/ketang\/classes\/([^\/]+)$/,                                 h: ktDeleteClass,   auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/classes\/([^\/]+)\/transfer$/,                       h: ktTransferClass, auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/classes\/([^\/]+)\/students$/,                       h: ktAddStudents,   auth: true },
  { m: 'PUT',    p: /^\/api\/ketang\/classes\/([^\/]+)\/students\/([^\/]+)$/,             h: ktUpdateStudent, auth: true },
  { m: 'DELETE', p: /^\/api\/ketang\/classes\/([^\/]+)\/students\/([^\/]+)$/,             h: ktUpdateStudent, auth: true },
  { m: 'PUT',    p: /^\/api\/ketang\/classes\/([^\/]+)\/lessons\/(\d+)$/,                 h: ktUpdateLesson,  auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/classes\/([^\/]+)\/lessons\/(\d+)\/attendance$/,     h: ktAttendance,    auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/classes\/([^\/]+)\/lessons\/(\d+)\/stars$/,          h: ktStars,         auth: true },
  { m: 'PUT',    p: /^\/api\/ketang\/classes\/([^\/]+)\/lessons\/(\d+)\/records\/([^\/]+)$/, h: ktRecord,     auth: true },
  { m: 'PUT',    p: /^\/api\/ketang\/classes\/([^\/]+)\/scores$/,                         h: ktScore,         auth: true },
  { m: 'GET',    p: /^\/api\/ketang\/classes\/([^\/]+)\/history$/,                        h: ktHistory,       auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/undo$/,                                              h: ktUndo,          auth: true },
  { m: 'GET',    p: /^\/api\/ketang\/trash$/,                                             h: ktTrash,         auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/trash\/restore$/,                                    h: ktRestore,       auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/schemes$/,                                           h: ktSaveScheme,    auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/classes\/([^\/]+)\/lessons\/(\d+)\/save$/,         h: ktSaveLesson,    auth: true },
  { m: 'PUT',    p: /^\/api\/ketang\/classes\/([^\/]+)\/assessments\/([^\/]+)$/,       h: ktAssessTitle,   auth: true },
  { m: 'GET',    p: /^\/api\/ketang\/docs$/,                                             h: ktGetDocs,       auth: true },
  { m: 'PUT',    p: /^\/api\/ketang\/docs\/([^\/]+)$/,                                  h: ktPutDoc,        auth: true },
  { m: 'GET',    p: /^\/api\/ketang\/note-ics-token$/,                                  h: ktNoteIcsToken,  auth: true },
  { m: 'POST',   p: /^\/api\/ketang\/note-ics-token$/,                                  h: ktNoteIcsToken,  auth: true },
  { m: 'GET',    p: /^\/api\/ketang\/note-ics\/([a-z0-9]+)\.ics$/,                       h: ktNoteIcs,       auth: false },  // 日历软件来取，不登录（凭私密链接）
  { m: 'POST',   p: /^\/api\/ketang\/pay-interest$/,                                      h: ktPayInterest,   auth: true },
];
