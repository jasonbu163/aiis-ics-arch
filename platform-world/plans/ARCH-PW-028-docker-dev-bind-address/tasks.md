Task ID: ARCH-PW-028
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，r1 仅离线
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Docker Dev 宿主机 Web 和 API 发布地址
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

Human Owner「批准 ARCH-PW-028 r1，仅离线验证」。正式工作树已整合，未提交。无阻塞，无 QA 返工。

1. AC01。dev.mjs 读取显式文件，缺省回退到全部 IPv4，校验非空地址，预检与 Compose 共用地址。四条映射和示例同步。dev.test.mjs 以 VM 代替实际命令，覆盖两组合缺文件、缺键、空、回环、网卡及端口、非法值和 shell 冲突。初次模拟缺 app.env，补齐合成文件后通过。
2. AC02。沿用权限更新绑定保留逻辑，模拟 up、switch、rebuild。人工对照前态，两份 Compose 仅改 Web/API 地址，健康检查不变，dev.sh、dev.ps1 透传，未改 MySQL、Prod、database-only 或项目命名。
3. AC03。下列清单为 deployment 相对路径及交付 SHA256，含五对中英文入口说明。Node 22.19.0 于 platform-world/deployment 运行下列命令均退出 0。3 个定向测试通过。另用 python3 pathlib 和正则提取十份说明的 Markdown 本地链接核对文件存在，退出 0，无缺失。git diff --check 限清单文件退出 0。

```
node --check dev.mjs
node --check dev.test.mjs
node --test --test-name-pattern='ARCH-PW-028|^(legacy|bind) Dev rejects invalid inputs' dev.test.mjs
3d0fa84bbd47b77fc2211d2f10905e5216ed5ed71bdb51fbe40708b301b8643a  dev.mjs
d6e6c67490c6b84bf87426d84afed677767b9d1fc12907e33373fa98cbcc49c6  dev.test.mjs
fabca5dde07acdc06e5fbfd5b2a7e63bf94d0fe6145db135d5b6d019fad629db  .env.dev.example
4b262a85f151cf605588043ac6b5bf97aee8d717b33492fe045cee6302832d7e  python-typescript/docker-compose.dev.yml
180ef10a25dbed78b33f660fa16c872adffb5a5fd45da52933efa417c106267f  csharp-javascript/docker-compose.dev.yml
8de8b838b2721de6db3c8f5f501622f88acb743f5690642c60470931d3baf4fc  linux-dev.md
e0d1e86c4387b2ea8c32c34f99b16a11b992be30aa14e1ecb45a6e97c0b9ce08  linux-dev.zh-CN.md
40d45966ed0af5136c51ef8ef4e00798edb7aff37904ca8b559d860dab2f5062  install.md
d08cf5278d3c6c250d29d9c187b7c58fbf5ec7954e554519e63023463e0eca07  install.zh-CN.md
4641cccc524a20364389e82a3386e211219aa12cd81212ffcdf0c84d4c73aa52  README.md
e7273a0015775ffdb58b4abdb8f072ae345b52ac05c73e9c95634843944f46a4  README.zh-CN.md
b9a2ab5beb8d6e26f62b9fde1f0e2e6c761694691e606c030aba9f4ee6cdeccc  python-typescript/README.md
174cfcd8f95f5f969e00fa0e17527a69d9b2f09b98eabe5c29b3ef56d386bb38  python-typescript/README.zh-CN.md
bfb61557871894d349f431e9c75cd28417c1e7ba4043f37f23f562a992b5deed  csharp-javascript/README.md
906551edf05f6b31ffda6be8fe94fcd1d3d157537fd64724dbad9cbd83112c8b  csharp-javascript/README.zh-CN.md
```

交接独立 Verification 按 r1 同范围离线复核。未接触 Docker、真实配置、实际端口、网络、数据库和实例。现场可达性未验证。未指定地址的常规重新发布可能暴露源码与 API，仅限可信内网，需本机访问时提前显式设置回环。

临时资源未回收。保留仓根 .local/ARCH-PW-028/before/ 的 15 个实施前文件供核对 027 与本次差异，终验且无依赖后定向回收。
