# 后端脚本

English version: [README.md](README.md)

Core 脚本表面保持最小：

| 目录 | 用途 |
| --- | --- |
| maintenance/ | 显式 Schema 与 bootstrap-user 操作 |
| api_smoke/ | 只读 HTTP 冒烟入口 |

进入 `platform-world/backend-python/`，使用该工程的环境运行脚本。

~~~bash
uv run python scripts/maintenance/ensure_admin_user.py
~~~

本目录脚本不会启动 Worker、轮询 PLC、默认执行 migration 或读取项目输入。数据库写入必须使用显式动作并确认单独获批的目标。


[business_time_adoption](business_time_adoption/README.zh-CN.md)提供BE010固定业务时间列的有限只读inspect/plan/verify。裸入口只help；目标访问和实际采用须另批，无apply或SQL代理。
