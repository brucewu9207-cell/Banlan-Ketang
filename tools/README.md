# 工具：从 Mac 版星星榜导入、核对计分

- `import_classes.py`：读 Mac 版星星榜的班级 Excel 和附带 JSON，生成导入数据（只读，不改原文件）
- `excel_truth.py`：用星星榜自己的公式引擎算 Excel 期末汇总，作为核对标准
- `verify.js`：计分引擎 vs Excel 逐格核对
- `check_standard.py`：用模拟数据核对项目组标准版
