# 斑斓课堂 · 后台

后台不单独部署，嵌在 banlan-api（Cloudflare Worker）里：`build_worker.py` 把 `scoring.js` 和 `ketang-module.js` 加进现有 Worker，生成新的 Worker 文件，再到 Cloudflare 编辑器部署。

| 文件 | 作用 |
| --- | --- |
| schema.sql | D1 数据库表结构 |
| d1-init.sql | 第一次建库：表结构 + 项目组标准版方案（在 D1 控制台执行） |
| scheme-standard.json | 项目组标准版 2026-2027 计分方案 |
| scoring.js | 计分引擎（页面和后台共用） |
| ketang-module.js | 接口：`/api/ketang/*` |
| test_ketang.js | 本地模拟测试（Node 自带 SQLite 模拟 D1） |

个人方案（如 Bruce 的方案）存在数据库里，只属于自己的账号，不放进仓库。
