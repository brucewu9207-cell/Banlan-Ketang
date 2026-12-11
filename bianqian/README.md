# 斑斓便签

「我的工作便签」Mac 版的网页版，给所有有**斑斓账号**的老师用。每位老师的便签各自独立；电脑、手机登录同一个账号，看到的是同一份。

| 文件 | 作用 |
|---|---|
| `index.html` | 登录页：用斑斓账号登录，读取这位老师的便签，然后打开 app.html |
| `app.html` | 便签本体（Mac 版页面的空白分享版：去掉了个人任务、课表、孩子信息、学校链接）+ 日历 + 日程 |
| `note-online.js` | 线上转接层：页面照旧写 localStorage，这里把 `work-note-*` 同步到 banlan-api |
| `sw.js` / `manifest.webmanifest` / 图标 | 手机「添加到主屏幕」、电脑「添加到程序坞」后像 app 一样打开；离线也能看 |

## 后台
**不用改 banlan-api。** 直接用斑斓课堂已有的接口：
- 登录：`POST /api/teacher/login`
- 数据：`GET /api/ketang/docs?prefix=note:`、`PUT /api/ketang/docs/note:<键名>`（每位老师自己的 `kt_docs`，单项上限约 1.8MB）

## 部署
Vercel 新建项目 → 选这个仓库 → Root Directory 选这个文件夹 → Deploy。

## 本地预览
地址后加 `?api=http://localhost:8787` 可连本地后台（斑斓课堂的 `server/dev_server.js`）。

## 线上版和 Mac 版的区别
- 没有「置顶」窗口、没有课表照片识别（Mac 版用系统自带的文字识别）；课表请用 ✎ 手动填。
- 「复制并打开邮箱」改成：复制地址，并在 Outlook 网页版新建一封写给对方的邮件。
- 任务图片的原图只存在上传它的那台设备上，其他设备显示缩略图。
