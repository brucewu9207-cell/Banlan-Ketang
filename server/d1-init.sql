-- 星星榜线上版 · D1 数据库表结构（SQLite 语法）
-- 原则：数据库只记「发生了什么」；分数由计分引擎按方案算出，Excel 只是导出。
-- 每张属于某位老师的表都带 teacher_id，所有查询都按 teacher_id 过滤（老师只能看到自己的数据）。
-- 删除一律先软删除（deleted_at），回收站可恢复。


-- 老师：id 就是斑斓老师账号的 id，登录沿用斑斓
CREATE TABLE IF NOT EXISTS teachers (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL DEFAULT '',
  email       TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL
);

-- 评分方案：owner 为空 = 公共方案（项目组标准版，由 Bruce 维护）；否则是某位老师的个性化方案
CREATE TABLE IF NOT EXISTS schemes (
  id          TEXT PRIMARY KEY,
  owner_id    TEXT REFERENCES teachers(id),
  name        TEXT NOT NULL,
  version     INTEGER NOT NULL DEFAULT 1,
  config      TEXT NOT NULL,              -- JSON：计分规则（见 scheme-*.json）
  updated_at  TEXT NOT NULL
);
-- 方案每改一次留一份，可恢复；学期存档时记下用的是哪一版
CREATE TABLE IF NOT EXISTS scheme_versions (
  scheme_id   TEXT NOT NULL REFERENCES schemes(id),
  version     INTEGER NOT NULL,
  config      TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  created_by  TEXT,
  PRIMARY KEY (scheme_id, version)
);

-- 学期：一位老师一学年三个学期；已存档的学期只读
CREATE TABLE IF NOT EXISTS terms (
  id              TEXT PRIMARY KEY,
  teacher_id      TEXT NOT NULL REFERENCES teachers(id),
  year            TEXT NOT NULL,            -- 2026-2027
  name            TEXT NOT NULL,            -- Term 1
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  scheme_id       TEXT NOT NULL REFERENCES schemes(id),
  scheme_version  INTEGER,                  -- 存档时冻结
  created_at      TEXT NOT NULL
);

-- 班级
CREATE TABLE IF NOT EXISTS classes (
  id          TEXT PRIMARY KEY,
  teacher_id  TEXT NOT NULL REFERENCES teachers(id),
  term_id     TEXT NOT NULL REFERENCES terms(id),
  name        TEXT NOT NULL,                -- 9A
  school      TEXT NOT NULL DEFAULT '',
  scheme_id   TEXT NOT NULL REFERENCES schemes(id),   -- 这个班用的评分方案（建班时选：标准 / 个性化）
  settings    TEXT NOT NULL DEFAULT '{}',   -- JSON：分层、固定小组、小班长、开关的功能
  created_at  TEXT NOT NULL,
  deleted_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id, term_id);

-- 学生
CREATE TABLE IF NOT EXISTS students (
  id          TEXT PRIMARY KEY,
  teacher_id  TEXT NOT NULL REFERENCES teachers(id),
  class_id    TEXT NOT NULL REFERENCES classes(id),
  code        TEXT NOT NULL,                -- 学号（和斑斓一致）
  name        TEXT NOT NULL,
  number      INTEGER,                      -- 班内编号
  note        TEXT NOT NULL DEFAULT '',
  join_date   TEXT,                         -- 转入日期；之前的课自动不计
  removed     INTEGER NOT NULL DEFAULT 0,   -- 已移出（Excel 里的【已移出】）
  extra_stars INTEGER NOT NULL DEFAULT 0,   -- 换班时原班没搬过来的星星
  created_at  TEXT NOT NULL,
  deleted_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);

-- 课次：idx 从 0 开始（第 1 周第 1 节 = 0）
CREATE TABLE IF NOT EXISTS lessons (
  id          TEXT PRIMARY KEY,
  teacher_id  TEXT NOT NULL REFERENCES teachers(id),
  class_id    TEXT NOT NULL REFERENCES classes(id),
  idx         INTEGER NOT NULL,
  week        INTEGER,
  slot        INTEGER,                      -- 这一周的第几节
  date        TEXT,
  title       TEXT NOT NULL DEFAULT '',     -- 表头上的说明（如「发课本」）
  not_taught  INTEGER NOT NULL DEFAULT 0,   -- 【未授课】
  learned     TEXT NOT NULL DEFAULT '',     -- 课堂进度
  next_plan   TEXT NOT NULL DEFAULT '',
  UNIQUE (class_id, idx)
);

-- 每节课每个学生一条：出勤、星星、表现、警告、备注
-- status: present / late / absent / outside / makeup / na / ''（还没点名）
CREATE TABLE IF NOT EXISTS lesson_records (
  lesson_id     TEXT NOT NULL REFERENCES lessons(id),
  student_id    TEXT NOT NULL REFERENCES students(id),
  teacher_id    TEXT NOT NULL REFERENCES teachers(id),
  status        TEXT NOT NULL DEFAULT '',
  stars         INTEGER NOT NULL DEFAULT 0,
  level         TEXT NOT NULL DEFAULT '',   -- 项目组标准版用：excellent / normal / poor；'pending' = 待录入
  warned        INTEGER NOT NULL DEFAULT 0,
  warning_note  TEXT NOT NULL DEFAULT '',
  note          TEXT NOT NULL DEFAULT '',
  extra         TEXT NOT NULL DEFAULT '',
  updated_at    TEXT NOT NULL,
  PRIMARY KEY (lesson_id, student_id)
);

-- 测评：单元测试 Unit 1–4、期末小测、PBL 1–4
CREATE TABLE IF NOT EXISTS assessments (
  id          TEXT PRIMARY KEY,
  teacher_id  TEXT NOT NULL REFERENCES teachers(id),
  class_id    TEXT NOT NULL REFERENCES classes(id),
  kind        TEXT NOT NULL CHECK (kind IN ('unit','final_quiz','pbl')),
  idx         INTEGER NOT NULL,             -- Unit 1 = 0
  title       TEXT NOT NULL DEFAULT '',     -- 主题 / 任务名称
  UNIQUE (class_id, kind, idx)
);

-- 分数：item = listen / speak / ls（只有听说合计时）/ read / write / process / outcome
CREATE TABLE IF NOT EXISTS scores (
  assessment_id TEXT NOT NULL REFERENCES assessments(id),
  student_id    TEXT NOT NULL REFERENCES students(id),
  teacher_id    TEXT NOT NULL REFERENCES teachers(id),
  item          TEXT NOT NULL,
  value         REAL NOT NULL,
  source        TEXT NOT NULL DEFAULT 'manual',   -- manual / online / import
  updated_at    TEXT NOT NULL,
  PRIMARY KEY (assessment_id, student_id, item)
);

-- 外出卡
CREATE TABLE IF NOT EXISTS exit_cards (
  id          TEXT PRIMARY KEY,
  teacher_id  TEXT NOT NULL REFERENCES teachers(id),
  class_id    TEXT NOT NULL REFERENCES classes(id),
  student_id  TEXT NOT NULL REFERENCES students(id),
  destination TEXT NOT NULL DEFAULT '',
  out_at      INTEGER NOT NULL,
  back_at     INTEGER
);

-- 操作记录：撤销、恢复、「这个班什么时候改了什么」都靠它
CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id  TEXT NOT NULL,
  class_id    TEXT,
  action      TEXT NOT NULL,                -- 如 stars.add / attendance.set / class.delete
  target      TEXT NOT NULL DEFAULT '',
  before      TEXT,                         -- JSON：改之前
  after       TEXT,                         -- JSON：改之后
  at          TEXT NOT NULL,
  undone_at   TEXT                          -- 已撤销
);
CREATE INDEX IF NOT EXISTS idx_audit_class ON audit_log(class_id, at);

-- 「愿意付费」意愿征集
CREATE TABLE IF NOT EXISTS pay_interest (
  teacher_id  TEXT PRIMARY KEY REFERENCES teachers(id),
  at          TEXT NOT NULL
);

-- 离线补传去重：设备断网时先存操作，联网后补传；同一个操作只执行一次
-- 通用小文件：分组、分层、小班长、课程进度、外出卡、照片、在线测试草稿等（每位老师自己的）
CREATE TABLE IF NOT EXISTS kt_docs (
  teacher_id  TEXT NOT NULL,
  key         TEXT NOT NULL,
  value       TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (teacher_id, key)
);

CREATE TABLE IF NOT EXISTS client_ops (
  op_id       TEXT PRIMARY KEY,
  teacher_id  TEXT NOT NULL,
  at          TEXT NOT NULL
);

-- 公共方案：项目组标准版（Bruce 维护）
INSERT OR IGNORE INTO schemes (id, owner_id, name, version, config, updated_at) VALUES ('standard', NULL, '项目组标准版 2026-2027', 1, '{"id": "standard", "name": "项目组标准版 2026-2027", "excelLessons": 22, "attendance": {"points": 10, "lessonCountsWhen": "this_or_later_lesson_has_records", "statuses": {"present": {"counted": true, "attended": true}, "late": {"counted": true, "attended": true}, "makeup": {"counted": true, "attended": true}, "absent": {"counted": true, "attended": false}, "outside": {"counted": true, "attended": false}, "": {"counted": true, "attended": true}, "na": {"counted": false, "attended": false}}}, "participation": {"points": 10, "eligible": ["present", "late", "makeup", "outside", ""], "perLesson": {"type": "levels", "levels": {"excellent": 10, "normal": 7, "poor": 3, "": 7}}, "average": "mean", "cap": null}, "units": {"items": {"ls": 20, "read": 15, "write": 15}, "combine": "mean", "finalQuiz": "switch"}, "pbl": {"items": {"process": 15, "outcome": 15}, "combine": "mean"}, "rounding": "round1", "grades": [[50, "F"], [53, "E-"], [57, "E"], [60, "E+"], [63, "D-"], [67, "D"], [70, "D+"], [73, "C-"], [77, "C"], [80, "C+"], [83, "B-"], [87, "B"], [90, "B+"], [93, "A-"], [97, "A"], [null, "A+"]], "excel": {"statusLabels": {"present": "✓ Present", "absent": "❌ Absent", "late": "📝 Late", "na": "⬜ N/A 未入班"}, "levelLabels": {"excellent": "⭐ Excellent", "normal": "➖ Normal", "poor": "⚠️ Poor"}}}', '2026-12-07T00:00:00Z');
INSERT OR IGNORE INTO scheme_versions (scheme_id, version, config, created_at, created_by) VALUES ('standard', 1, '{"id": "standard", "name": "项目组标准版 2026-2027", "excelLessons": 22, "attendance": {"points": 10, "lessonCountsWhen": "this_or_later_lesson_has_records", "statuses": {"present": {"counted": true, "attended": true}, "late": {"counted": true, "attended": true}, "makeup": {"counted": true, "attended": true}, "absent": {"counted": true, "attended": false}, "outside": {"counted": true, "attended": false}, "": {"counted": true, "attended": true}, "na": {"counted": false, "attended": false}}}, "participation": {"points": 10, "eligible": ["present", "late", "makeup", "outside", ""], "perLesson": {"type": "levels", "levels": {"excellent": 10, "normal": 7, "poor": 3, "": 7}}, "average": "mean", "cap": null}, "units": {"items": {"ls": 20, "read": 15, "write": 15}, "combine": "mean", "finalQuiz": "switch"}, "pbl": {"items": {"process": 15, "outcome": 15}, "combine": "mean"}, "rounding": "round1", "grades": [[50, "F"], [53, "E-"], [57, "E"], [60, "E+"], [63, "D-"], [67, "D"], [70, "D+"], [73, "C-"], [77, "C"], [80, "C+"], [83, "B-"], [87, "B"], [90, "B+"], [93, "A-"], [97, "A"], [null, "A+"]], "excel": {"statusLabels": {"present": "✓ Present", "absent": "❌ Absent", "late": "📝 Late", "na": "⬜ N/A 未入班"}, "levelLabels": {"excellent": "⭐ Excellent", "normal": "➖ Normal", "poor": "⚠️ Poor"}}}', '2026-12-07T00:00:00Z', NULL);
