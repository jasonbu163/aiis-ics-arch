# Windows 单机安装与运维

[Mac、Win11、Linux 两套 Docker Dev 共用内置 MySQL](../docs/dev.zh-CN.md)

**[Win11 已安装 MySQL · 使用现有 pw_ics 空库初始化及部署](external.zh-CN.md)**

[Win11 首装与切换 · Python + TS 和 C# + JS 共用一个库](shared.zh-CN.md) · 只安装一次，两套默认均可读写，分时运行。

[English](README.md) · [原手动入口](../docs/windows.zh-CN.md) · [私有文件及准入](../../docs/python-typescript-operations.zh-CN.md#私有配置与准入) · [验证范围](../../plans/ARCH-PW-006-windows-python-web-operations/tasks.md)

本入口仅用于首次创建一套独占环境。原手动栈及已有业务库不能接管。Python + TS（默认）、Python + JS 已在 Mac 上分组演练，Windows 11 实机、Windows Server 和现场接入均待独立批准及验证。C# + JS、C# + TS 当前仅验证了离线前端构建与 Compose 等静态检查，PowerShell、两份后端镜像和真实联调待补。一次只允许一个前端和一个业务后端，不自动切换或补写。

Mac 演练严格禁止访问 GitHub。快照只将 Dockerfile 的 uv 复制来源换为经校验的 PyPI Linux ARM64 uv 0.7.8 二进制。版本一致，来源和制品不同，尚未验证原 GHCR 镜像或 Windows x64 构建。正式 Dockerfile 保持原样。

以下单套安装和更新步骤不适用于共库组合。

## Python 首装

1. 在获准的 Windows 11 x64 主机，以日常运维用户准备 PowerShell 7.4+、Git、Node 22.19.0、pnpm 11.11.0 和 Docker Desktop Linux 容器。选择本机 desktop-linux，清除 Docker 地址和上下文覆盖。Compose 需要支持 !reset 和 !override。预置 mysql:8.4.6 和[生产文件](../python-typescript/docker-compose.prod.yml)指定摘要的 Nginx。生产构建需要 [Python Dockerfile](../../backend-python/Dockerfile) 固定的 Python 和 uv、锁定依赖及其来源访问。系统盘至少预留 3 GiB，并另核算 Docker 磁盘、数据增长、候选和备份空间。仅新实例使用未占用的 127.0.0.1:18081。
2. 独立确认主机和空库初始化授权。创建实例时持续启用 log-bin-trust-function-creators=ON，重启仍生效。仅在空库迁移窗口给来源受限的 migrator 直接目标库 SELECT、SHOW VIEW、TRIGGER、EVENT 和目标库 DDL/DML。收权后锁定定义者，仅保留触发器依赖的表权限。日常 pwapp 仅单库 SELECT、INSERT、UPDATE、DELETE。未取得上述明确批准请停止。
3. 从批准的完整提交准备干净源码。在 PowerShell 进入其目录，任选一条安装命令。输入获批完整 SHA，与显示的 HEAD 一致；输入 APPROVED 确认上述授权。遮蔽输入 admin 密码（12–20 字符，最多 72 个 UTF-8 字节），交密码保管人保管。禁止把口令写进命令、脚本或日志。

```powershell
Set-Location C:\src\aiis-ics-arch\platform-world\deployment\windows
.\pw.ps1 install
# 或仅选下面一条
.\pw.ps1 install -Backend python -Frontend js
```

4. 将 %LOCALAPPDATA%\AIIS\PW\recovery.key 单独转存到受控离线保管位置，核对可读后移走本机副本。key.protected 由当前用户 DPAPI 保护，不能删除或换钥。状态、版本、日志、迁移 JSONL 和备份均在同一受限根目录。保护 Docker 管理权限，禁止共享该目录、放链接、上传配置或直接编辑运行文件。首次安装仅生成 admin，禁止重装重置。看到 running 和退出码 0 后打开 http://127.0.0.1:18081，确认登录、权限和同源 /api/v1/health。仅 Web 发布回环端口，数据库不发布端口。
5. Python 排班、观测和采集由已启用的 manifest 装配，先核对[换版访问范围](../docs/configuration.zh-CN.md#python-换版前检查)。任务映射和消费仍需专用配置。生产构建固定 /api/v1，关闭 Mock 与演示账号。主管和操作员默认无页面或 API 授权，额外权限需独立审批。

## C# 首装及恢复差异

1. 沿用上述主机工具、回环端口、磁盘和独占空库授权。每轮核算 Docker 网络余量，覆盖候选和独立恢复网络，不足即停。JS 模块测试遇 URL 编码路径会失败，构建目录请用无空格的纯英文路径。本机预置冻结锁文件对应的 pnpm 缓存、MySQL、[生产代理](../csharp-javascript/docker-compose.prod.yml)、已审核 BE-021 应用镜像与 Python 维护镜像。该路径不拉取镜像或构建后端。
2. 在 Git 之外将[无秘密样例](images.example.json)复制为 PW 同级的 `%LOCALAPPDATA%\AIIS\PW-images.json`。填入批准的 40 位提交、两个不同的完整本地镜像 ID 和一致的 Linux 平台。须独立比对交付记录核实来源，脚本的镜像元数据检查无法证明出处。两组前端演练使用同一对 ID。
3. 每个新根仅执行 `.\pw.ps1 install -Backend csharp -Frontend js` 或 `.\pw.ps1 install -Backend csharp -Frontend ts` 之一。按提示确认提交、权限并输入管理员口令。默认 Daily，输入 DAILY 确认单库 SELECT、INSERT、UPDATE、DELETE。可选 ReadOnly 仅 SELECT。仅开放服务名单内动作，只读不持久化退出。禁用户管理写入、机器写入和控制。Python 仅在迁移及初始化窗口运行，独立初始化账号仅 users 表 SELECT、INSERT，不重置密码。上线前核实收权及拒登。
4. 仅 Web 发布回环端口。检查输出地址、/api/v1/health、匿名 401、登录及 /plan/list 刷新。就绪仅容器内检查。[BE-021 配置](../csharp-javascript/README.zh-CN.md)使用来源限定账号和 REQUIRE SSL，对 mysql 执行 VerifyFull。每实例独立 CA 与服务端证书有效期一年，须提前安排轮换。服务端私钥只进 MySQL TLS 卷。运行文件与 CA 归 app UID，0400，所在卷目录 0700 且只读。检查可写 0700 日志卷和 stdout 的上海时间与脱敏 JSONL，Docker 保留五个 10m 文件。分开保管站点秘密、离线恢复密钥和备份。
5. 沿用下方 pending 格式和前端键。C# 后端只接受 SCHEDULING_ADOPTED、ACQUISITION_ADOPTED 和两组 API 权限数组字符串。排班采用需前后端一致。主管、操作员页面及动作默认空。仅支持摘要、schema 和 serverUuid 匹配的 observation.json，缺失时无站点观测数据。更新锁定模式、组合及两个审核镜像 ID。密钥轮换及回退后重新登录。遇不兼容或未决写入停止切换。
6. 恢复时在下方 Node 命令末尾按原组合和模式追加参数，例如 `csharp js Daily` 或 `csharp ts ReadOnly`。须保留两镜像。新实例重建账号口令、密钥、CA 和 UUID，重启后核对维保记录、权限和认证读回。C# 探针不写业务数据。结果不明禁止重放。

## 日常操作

同一用户在包含 pw.ps1 及配套脚本的目录开新窗口。重启系统后执行 start，不依赖原源码位置。每次只执行一个操作，检查 $LASTEXITCODE。stop、backup、update 均安排停写窗口，先停上游生产者并确认在途写入回执。

```powershell
.\pw.ps1 start
.\pw.ps1 stop
.\pw.ps1 backup
.\pw.ps1 update
```

- start 按原 ID 启动 MySQL、已选后端和 Web，复核 UUID、时区、表结构、容器健康、主页和代理。stop 先关闭入口并排空写入，再停后端和数据库。重复命令保留原数据。
- backup 使用本地临时受限账号逻辑备份，含表结构、数据、触发器、应用配置、私有文件、版本、授权及摘要。完成收权和 AES-256-GCM 解密校验后才发布 backups/*.pw。保存输出的 SHA256、时间和版本，将包与密钥分开异地保管。只在本机保存不能抵御主机损坏。演练版本在内存中处理转储，子进程输出上限 256 MiB，大库先另行规划。失败检查空间、密钥与数据库身份，核对原启停状态后再备份。
- update 从获准新提交的对应目录运行，重新确认完整 HEAD 及当前 admin 口令。先生成独立候选，同版同配置无变更。对比后端实现与迁移摘要、实际表列、索引、约束及触发器；依赖或数据语义变化须另行核准兼容方案。本命令不升降库。停写并备份后核验新后端和登录再开放入口。保留前版镜像、静态文件及配置，失败且同库兼容、无未决写入时恢复原版，命令仍失败。若状态、身份、结构、收权或在途写入不明确，保持停写，由 DBA 对账。禁止清卷、回灌覆盖、切后端补写或自动重试。
- 应用日志在 logs，JSONL 每文件 10 MiB，保留 5 份；Docker 日志每文件 10m、最多 5 个文件。按上海时间、阶段、请求路径和脱敏错误排查，禁止导出未脱敏的 inspect、env、转储和日志。

## Python 配置更新

在受限根目录新建 pending。按完整候选写入 settings.json 和仅本次所需私有文件。省略 API 数组保留已有授权，显式 [] 撤权。所有设置值使用字符串，数组使用 JSON 字符串，files 按文件名填写原始字节的 SHA256 小写十六进制。禁止额外文件和目录链接。运行 update，验证成功后移走 pending。失败时修正候选，原配置保留。

```json
{"frontend":{},"backend":{},"files":{}}
```

- frontend 仅 VITE_SUPERVISOR_PAGE_ACCESS_JSON、VITE_OPERATOR_PAGE_ACCESS_JSON、VITE_SCHEDULING_ADOPTED。按所选前端 manifest 分配页面，操作员是主管子集。backend 的 SUPERVISOR_API_PERMISSIONS_JSON、OPERATOR_API_PERMISSIONS_JSON 按 Python actions 校验。
- [按需配置](../../docs/python-typescript-operations.zh-CN.md)中的 TASK_INTEGRATION_ENABLED 对应 task.json，OBSERVATION_PROFILE_FILE 对应 obs.json，优先于 OBSERVATION_SCOPES_JSON。新候选移除旧 plc.json。凭据 consumers.json 仅保存高强度凭据摘要及消费者、PLC、DB 和操作白名单。脚本把文件复制到 Linux 私有卷，目录 0700、文件 0600，UID 0，与生产进程相同，挂载 /run/pw 只读。不得用主机任意路径代替。
通用实绩上报无需旧接入文件。已使用历史 performance.json 的站点应保留原配置并在更新前单独核查，不要将旧参数写入新站点。采集、观测和任务映射按[独立准入要求](../../docs/python-typescript-operations.zh-CN.md)核对来源及授权。

## 恢复及中断

1. 停止上游和原写入者，对账备份后新增数据。核验备份记录、离线密钥及原后端镜像 ID。另行批准全新独占恢复实例和持续触发器参数，准备受限父目录，以下目标子目录必须不存在。原库不覆盖。
2. 在上述脚本目录用 PowerShell 输入实际文件、已登记的摘要和新目录。密钥和备份时 admin 密码仅用遮蔽输入传给标准输入。

```powershell
$package = Read-Host 'Absolute backup path'
$sha = Read-Host 'Recorded SHA256'
$destination = Read-Host 'Absolute new recovery directory'
$key = Read-Host 'Offline recovery key' -MaskInput
$admin = Read-Host 'Admin password at backup' -MaskInput
"$key`n$admin" | node .\recover.mjs $package $sha $destination APPROVED-NEW-INSTANCE
Remove-Variable key,admin
```

3. 错密钥或损坏包应在建库前拒绝。成功时 recovery.json 标记 verified-offline。程序重建受限账号和触发器定义者，检查表结构、逐表行数、计划和实绩键、用户权限、事务回滚读写、登录与重启，随后停止恢复库。新 UUID 必须重新审批私有配置，独立复验真实业务键、增量对账及接入，禁止直接把恢复库替换进服务。
4. 遇到锁先确认原进程及其子进程均已退出，保留 state.json 和日志，核实后执行 stop 处理过期锁。迁移中断先隔离、清会话和收权，确认 migration-grants.txt、迁移记录、账户锁定及无活动连接。失联时禁止上线。半迁移卷封存，另行批准新库或恢复，禁止删状态重装、续迁、stamp 或补表。缺少状态、密钥或资源不符均交管理员核实，不猜测接管。

每个临时账号须确认零会话、仅 USAGE 和实际登录被 MySQL 3118 拒绝。连接异常、其他登录错误均不能证明锁户，未确认时保持停写。核实中断进程及其子进程均已退出后，迁移、初始化或备份窗口使用 stop。若 C# 恢复中断于 restore，使用完全相同的恢复命令及输入核对原恢复记录。该路径仅封存并返回失败，绝不继续导入。探针仅在撤权后保持锁户状态重设丢失的临时口令。记录缺失或不符交 DBA 核查。重新恢复须另用获准的全新目录。输入原口令时保留首尾空格。
