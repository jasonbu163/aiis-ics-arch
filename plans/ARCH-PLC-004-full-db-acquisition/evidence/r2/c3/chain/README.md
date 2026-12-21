# ARCH-PLC-004 r2 C3 · AC07

从 platform-world/backend-python 用锁定环境执行。沿用 [C1 私有连接格式](../../c1/README.md)，事先单独授权任务隔离实例、全新 fresh 库和本机回环。仅接受 a7 至 a24，QA 请选未用过的 tag。禁止并行启动同一 role。首次命令一直保持服务，第二个终端执行消费检查。裸调用只显示帮助。

```sh
C=../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c3/chain
uv run --frozen --no-sync python -B "$C/chain.py" --role qa --tag a7
# 另一终端，同目录
C=../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c3/chain
uv run --frozen --no-sync python -B "$C/check.py" --role qa
```

仓根 .local/ARCH-PLC-004/r2/qa/c3chain/live.json 给出 baseUrl、每个 kind 的 historyId、sampleId、plcId、dbNumber、冻结正文 SHA-256 与工件绝对目录。将它交 PW 和 SMA 使用同轮历史。消费验证一次性推进 legacy 流，复跑用新 tag。确认所有读取结束后从仓根执行 `touch .local/ARCH-PLC-004/r2/qa/c3chain/a7/stop`，按实际 tag 替换，等待启动命令退出。开发验证将 qa 换为 dev。保留本地工件至任务终验后定向清退，禁止公开 clients.json、grant.json、连接文件与日志。

chain.py 使用 C1 新源码快照、Alembic 与真实 Uvicorn manifest。管理员依赖是测试身份，消费凭据、租约和目标校验走产品逻辑。四个独立 LocalEngine worker 直接投递到该端口，以历史 content_hash 核对冻结原始字节。第五条旧合同流来自 C1 合成 HTTP 客户端。只测试回环，没有现场设备、生产配置或全平台登录。

check.py 在隔离、无并发写入的每个来源上独立比对最新有效点和分页结果。只以历史 ID 和授权 next 核对整轮。数值经 Python JSON 解析后再序列化比较，区分负零，不把等值指数记法差异当精度损失。字符串探针仅记录编码后摘要。消费客户端按稳定 ID 一对一映射，完整构造 v2 正文后按 512 点、524288 B 拦截，precision 仅核对读取。旧合同流单独执行 pending、重放、真实目标写入和确认，不推断外部客户端行为。

## DEV a7

[自检结果](dev-a7.json)含四个样本 ID、摘要、首中末或精度全点、98 条记录的 HTTP 状态和读取量。HTTP 请求记录不含检查消费者是否已存在的探测、worker 自己的请求和页面请求。200、409、401、403 分别为 80、8、5、5 次。无凭据和其他消费者凭据分别验证 401 和 403。原型、压力、紧凑三份 v2 组包为 150882、153902、177273 B，均超过点数，均未超过正文上限。检查点逐项按 pointId 关联，latest 和 browse 用带偏移量的日期时间比较毫秒与微秒表示。旧合同目标写入 454 B、2 点，确认序号 1。

调试中先后遇到详情与 next 命名空间错误码断言、毫秒与微秒同值不同字符串、前一次失败租约尚未过期。按合同分别精确断言错误码，保留 +08:00 检查并按时间值比较。等待租约自然到期后在同一 a7 完成自检。首个消费者沿用调试时创建的记录，无手工改表、跳过或重置游标。最后一轮启动进程的源脚本之后只做过 ruff 格式化。
