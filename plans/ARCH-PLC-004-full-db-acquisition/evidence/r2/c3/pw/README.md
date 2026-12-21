# PW 采集页复跑

从仓根执行。需已安装项目锁定的前端依赖、本机 Chrome 和独立于项目的 Playwright。先启动同一角色的隔离联调链，使 `.local/ARCH-PLC-004/r2/<role>/c3chain/live.json` 指向任务专用的回环 HTTP 服务，提供 original、pressure、compact、precision 四份已入库样本。不要连接常驻库或真实设备。

```sh
export NODE_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
node plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c3/pw/browser.cjs dev
```

独立复核将唯一参数换为 `qa`，由 Verification 启动自己的链。无参或 `--help` 只显示用法，其他输入退出 2。脚本使用项目 Vite、正式页面和合成登录壳。逐页比对中英文详情的点 ID、类型、值、质量、原因及秒级时间，核对写入合同、来源身份和实时第 2 页。旧版本保护和时间范围由前端目录的 `pnpm exec node --test tests/module-registry/acquisition-data.test.mjs` 补测。未覆盖真实登录或独立旧服务。

成功后标准输出及 `.local/ARCH-PLC-004/r2/<role>/c3pw/results.json` 记录本轮结果。缓存和临时目录位于同级 `cache/`、`tmp/`，Chrome 与 Vite 在结束时关闭。复跑不修改这里的开发证据。
