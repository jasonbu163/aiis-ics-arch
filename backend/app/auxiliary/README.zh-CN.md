# Auxiliary 辅助业务模块

[English version](README.md)

auxiliary归属ShiftTeam、Shift、ShiftRule及既有/shift-teams、/shifts、/shift-rules接口。
唯一权限key为auxiliary，不授权价格；价格由[energy](../energy/README.zh-CN.md)唯一归属。
历史[模块PLAN](PLAN.zh-CN.md)及已验收价格bundle保留原owner/时点事实。

普通GET不生成班次或默认规则；规则空表返回共享成功信封data:null。前端显示“未配置”，无真实id时不开放编辑/保存。
本模块没有创建规则API，首次初始化仍为另行明确授权的数据/配置操作；已有规则GET/PUT保持。
CRUD只查询/add/flush，显式写事务由Service commit/rollback。停机归属[维保](../maintenance/README.zh-CN.md)。旧模型导入路径继续解析为维保模块的同一个映射。
