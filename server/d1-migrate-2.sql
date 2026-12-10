-- 斑斓课堂 · 第 2 次数据库升级（Mac 版页面搬上线）
ALTER TABLE lesson_records ADD COLUMN extra TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS kt_docs (teacher_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (teacher_id, key));
