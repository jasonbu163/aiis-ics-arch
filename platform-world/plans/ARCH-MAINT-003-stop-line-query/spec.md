Task ID: ARCH-MAINT-003
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已明确批准「批准 ARCH-MAINT-003 r1，按 STD 开始开发。」交 Development 实施。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 按产线编码回查停机实绩
Owner: Platform World 维保管理
Acceptance Chain Reference: 本规格验收标准及 Development Lifecycle Workflow
Related Task: ARCH-MAINT-002

# 公共停机实绩按产线查询

集成方知道产线编码即可回查上报结果。现有免认证列表增加可选查询参数，例如 `GET /api/v1/integration/maintenance/stop-records?lineCode=TEST-LINE-002`。同一产线可有多条停机实绩，继续返回分页列表。

## 验收标准

1. 隔离测试中通过公共 POST 写入同线多条和近似编码的另一条产线记录。GET 按去除首尾空白后的完整编码等值筛选，排除前缀或子串匹配。与 `source`、`from`、`to` 取交集后计算总数和分页，沿用排序、时间边界及响应结构。验证跨页结果和无匹配时的成功空页。
2. 省略参数保持原行为，空串或纯空白返回 422，避免误查全部。按 id 查详情保持兼容。防止共享查询模型将参数暴露给故障或保养接口，回归其未知参数校验。
3. 运行时 Swagger 和维保 v1 OpenAPI、双语说明及示例一致，仅目标列表声明该参数。用仓库 uv 环境运行维保聚焦测试并核对合同差异。

## 边界与交接

批准后 Development 按 `backend-arch` 仅修改 `platform-world/backend-python/app/maintenance/` 内相关查询链路、`platform-world/backend-python/tests/test_maintenance_records.py` 和 `contracts/published/http-api/maintenance-records-v1/`。不改写入、权限、私有接口、UI、其他模块或数据库结构，不增加 taskNo、跨模块关联或新路由。禁止真实库写入和现场操作。

Development 在本目录 tasks.md 记录自检并交接，全新上下文 Verification 在 checklist.md 独立复核上述标准，最终由 Human Owner 验收。
