# 斑斓课堂

星星榜线上版：课堂记录、出勤、星星、单元测评与期末成绩，给所有使用斑斓账号的老师用。

| 文件夹 | 内容 |
|---|---|
| `web/` | 老师用的网页：Mac 版「课堂星星榜」页面原样搬上线，`online.js` 把页面的请求转到线上数据库（部署到 Vercel，Root Directory 选 `web`） |
| `server/` | banlan-api 里的「斑斓课堂」模块、D1 表结构、计分引擎、测试 |
| `bianqian/` | 斑斓便签：「我的工作便签」的线上版（任务、日历、日程、课表），用斑斓账号登录，数据存在 `/api/ketang/docs`（键名前缀 `note:`）。单独一个 Vercel 项目，Root Directory 选 `bianqian` |
| `tools/` | 把 Mac 版星星榜的班级导出成 JSON、和 Excel 核对分数 |

## 本地预览（不用部署）

```bash
node --experimental-sqlite server/dev_server.js
# 打开 http://localhost:8787/?api=http://localhost:8787 ，账号 mozhou / 1234
```

## 注意

- `web/` 里除了 `online.js`、`sw.js`、`scoring.js`，其余文件来自 Mac 版 `课堂星星榜.app/Contents/Resources`（只改了几处「Excel」字样）。Mac 版更新页面后，把这些文件复制过来即可。
- `web/scoring.js` 是 `server/scoring.js` 的副本，两边要保持一样（改计分规则时一起改）。
- 网页默认连 `https://banlan-api.bruce-wu9207.workers.dev`；地址后面加 `?api=...` 可以临时连别的后台。
- Bruce 的个人方案不在仓库里，只在他自己的账号里。
