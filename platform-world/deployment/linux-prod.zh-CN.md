# Linux Docker prod · 独立部署 Python + TS 或 C# + JS

[English](linux-prod.md) · [Windows 外置 MySQL 与 DBA 操作](windows/external.zh-CN.md)

Python + TS 可单独作为 Linux 生产站点。也可单独部署 C# + JS。默认用 pw_ics_app 读写同一个 pw_ics 库，已有权限和业务写入范围不变。只有维护步骤使用 pw_ics_mig。脚本不创建 MySQL，不要求运行另一套业务服务。

## 1. 选定数据库

使用同一运维用户，在干净提交的 platform-world/deployment 下执行。准备 Bash、Git、Docker Engine 默认本地 Unix socket、支持 !reset 和 !override 的 Compose、Node 22.19.0、pnpm 11.11.0 和构建依赖网络。配置及状态在 ~/.local/share/aiis/pw-external，目录权限 0700。模板为 [.env.external.example](.env.external.example)。容器须能解析并访问下列示例地址对应的实际 MySQL 主机，替换地址和端口，不用容器内的 127.0.0.1。每步成功后再继续。

**已经在 Win11 或别处完成初始化**时，仅在新部署机执行下列命令，核对 DBA 提供的实例 UUID，输入应用密码，直接进入第 2 节。DBA 需为实际应用来源配置单库权限。不能用 attach 接管迁移中断的库。

```bash
bash linux-prod.sh attach db.example.internal 3306
```

**只有未初始化的全新空库**执行下面两步。依次按[DBA 检查、专用账号、临时授权及收权 SQL](windows/external.zh-CN.md)完成检查与配合。可共用 MySQL 8 实例（8.0.17 起，含 8.0.45），仅给目标库临时权限。保持上海时钟并在初始化前确认触发器策略。check 只探测数据库并准备配置。确认停写且 DBA 在场后再运行 init-db，按提示输入 INIT pw_ics 和口令。

```bash
bash linux-prod.sh check db.example.internal 3306
# 此时由 DBA 授予临时迁移权限
bash linux-prod.sh init-db
```

无论成败都立即锁定迁移账号、核清会话并收权。成功后按手册保留触发器定义者的表权限。仅管理员创建失败且已记录完整迁移时才使用 bash linux-prod.sh bootstrap。部分 DDL 或状态不明时停止，不重跑。

## 2. 二选一部署应用

**Python + TS** 只需以下两条命令。deploy 构建生产镜像和静态资源并创建容器，start 启动已部署版本。打开 [本机 18081](http://127.0.0.1:18081/login) 用 admin 登录，核对计划与实绩。

```bash
bash linux-prod.sh deploy python-ts
bash linux-prod.sh start python-ts
```

**C# + JS** 使用 Daily 和单库 CRUD。将签发 MySQL 证书的公开 CA 放在站点目录的 ca.pem，证书 SAN 要匹配连接地址。应用按 VerifyFull 校验。仅做只读验证时在 deploy 命令末尾加 --read-only，另备受限的 pw_ics_ro。打开 [本机 18082](http://127.0.0.1:18082/login)。Python 维护镜像用于初始化与部署预检，日常运行不启动 Python 服务。

```bash
bash linux-prod.sh deploy csharp-js
bash linux-prod.sh start csharp-js
```

## 3. 日常操作

运行 `bash linux-prod.sh status` 查看状态。停上游、排空写入后运行 `bash linux-prod.sh stop`。重启只用上面的 start 命令。每套仅 deploy 一次。本机分时运行，切换后重新登录，禁止双写或跨端补写。Web 默认仅回环监听，外部访问需受控反代、TLS 和来源限制。数据库备份与升级单独管理。Linux 实机部署待验证。


## 更换已部署站点的 Logo

从 platform-world/deployment 操作。将图片放在 `../frontend-typescript/src/assets/brand/logo.png`，在 `../frontend-typescript/.env.production` 中设置 `VITE_BRAND_LOGO_FILE=logo.png`。若文件不存在，先复制同目录 .env.production.example。源码 .env、Docker 开发 .env.docker.dev 和后端配置不变。完整字段与恢复方式见[统一手册第 6 节](windows/external.zh-CN.md)。C# + JS 使用 frontend-javascript 目录和 csharp-js 参数。

先停上游并排空写入。逐条执行，失败就停止。更新只重建已部署版本的前端，复用原容器和数据库。

```bash
bash linux-prod.sh stop
bash linux-prod.sh update-web python-ts
bash linux-prod.sh start python-ts
```
