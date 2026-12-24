Task ID: ARCH-REL-003
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: r1 A 返工 1，交新 fresh-context Verification 定向复核 F-QA1-001。B、C 未执行。

# SMA 三平台手动试包开发交接

依据[批准规格](spec.md)，正式工作树 HEAD 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。A 段新增工作流、辅助程序及合成测试、双语构建说明和本记录，更新两份应用 README 与根代码索引。下列八个交付文件的 SHA-256 用于对照未提交的候选。

```text
8770865ba83a466670d68a745639faf5f979adce465f9f8537a6646e4551b274  .github/workflows/sma-manual-build.yml
d2e0909ff9151e21b27ce0d5a863e579779c261c500b0c113570903627b0d0e2  .github/scripts/sma-artifacts.mjs
728cb524a05357fe1407d894a14bfe4f3e15361a7e50929d8f18f3a3e6d3db23  .github/scripts/sma-artifacts.test.mjs
bf6a96bb5962a22d5817cb35d97709949c5368a813d1bfc689df30c160729eff  automation-world/semantic-mapping-agent/BUILD.md
b8401f870e8cdabac1561972d6bbf76dc2a1c2ba40585a2b2350bbdea24a0911  automation-world/semantic-mapping-agent/BUILD.zh-CN.md
f27064693e756a8f6bf401be82af1ed3fd554f450c41e9e515fd51da562a4829  automation-world/semantic-mapping-agent/README.md
049f00a9cbd29575034ff287a4ecea87b094f26b70b33123b7a5607b02df0dad  automation-world/semantic-mapping-agent/README.zh-CN.md
f84771f7efd068d9d1ec798c3ceedae62e4f4b6d870b56a35347665203f6f2d1  CODE_INDEX.md
```

## 实施与自检

- AC01、AC05。核对任务路径、工作树差异与双语说明。两版区分 A、B、C 的批准、输入、操作、预期、异常与清退。未改变普通开发入口或产品代码。
- AC02。手动事件先检查默认分支与完整小写 SHA，错误分支、Tag 或不相符的 SHA 在检出前失败。每项校验 HEAD，构建无写权限。汇总只匹配当前 run ID 和 attempt，部分重跑缺少同批三件时失败。独立原生矩阵保留其他作业诊断。
- AC03。核对 SMA 的 pnpm 版本、Cargo.lock、CU 别名、Tauri 配置及本机 CLI 帮助和 schema。源码 package.json、Cargo 包及 Tauri 声明须匹配 0.1.0。锁定构建后比对锁文件。Windows 检查 NSIS 内 PE 版本和离线资源，macOS 核对镜像内应用 plist 和架构，Linux 检查包元数据与 ELF 依赖。缺检查结果则不封存。显示版本待 C 实测。
- AC04。16 项 Node 测试通过。有效样本重算三条摘要并读取清单，重复执行拒绝覆盖。其他样本验证缺件、重复、多余、空文件、链接、越界文件名、错提交、混批、平台和版本错误、篡改、证据缺失、字节数及目标错误和冲突。异常路径不生成成功清单。

在根目录使用 Node 22.19.0 和 Ruby Psych 3.1.0。下列检查退出 0。

```sh
git rev-parse HEAD
git diff --check -- CODE_INDEX.md automation-world/semantic-mapping-agent/README*.md
git status --short -uall -- .github
automation-world/semantic-mapping-agent/node_modules/.bin/tauri build --help
node --test .github/scripts/sma-artifacts.test.mjs
ruby -ryaml -e 'w=YAML.load_file(ARGV[0]); abort unless w["on"].keys==["workflow_dispatch"] && w["permissions"]=={"contents"=>"read"} && w["jobs"]["build"]["strategy"]["matrix"]["include"].size==3 && w["jobs"]["collect"]["needs"]=="build"; w["jobs"].each_value{|j|j["steps"].each{|s|abort unless system("bash","-n","-c",s["run"]) if s["run"] && !s["shell"]}}; puts "OK"' .github/workflows/sma-manual-build.yml
shasum -a 256 .github/workflows/sma-manual-build.yml .github/scripts/sma-artifacts*.mjs automation-world/semantic-mapping-agent/{BUILD,README}*.md CODE_INDEX.md
```

另以 Python 内联只读核对两份 BUILD 相对链接存在且各 README 指向对应说明，输出 OK，退出 0。Node 单独核查 Cargo.toml 包版本断言退出 0。

## 证据边界

本地 YAML 和 Bash 语法、自检与纸面推演未验证 Actions 表达式、PowerShell、runner 与工具版本兼容性、NSIS 解包布局、真实安装包元数据、签名及断网运行。未联网、访问 GitHub、操作 Git refs、安装依赖、实际构建、接触真实配置、服务、数据库、3307 或设备。B 前另批核实官方资料、固定外部 Action 完整提交并复核，C 另批。合成测试的独占目录已由测试回收，无 Development 临时资源。计时目录归协调者。

## 返工 1 · F-QA1-001

[QA1](checklist.md) 的 qa_failed 保留。原工作流摘要为 `fe65f5810acad96119d88811546d90d29913d0aef5c4b411484045397cb114d1`，原 AC02 推演被 Bash 3.2 实测纠正。本次仅更新工作流和本记录，上表已换为当前候选。五处独立判断均加 `|| exit 1`，避免依赖不同版本的 errexit 行为。

用 `ruby -ryaml -ropen3 -` 复用 QA1 复现方式，从实际 YAML 提取首步、DMG 和 DEB 选择行、glibc 与 WebKitGTK 判断，逐项传入 `/bin/bash --noprofile --norc -eo pipefail -s`，追加 echo continued，断言失败时无标记且退出 1，成功退出 0 并有标记。驱动退出 0，输出 `011111011011011`。默认分支合法、其他分支、Tag、错 SHA、短 SHA、push 依次为 011111。两个包选择各用单个 CODE_INDEX.md、两个已有普通文件、缺失文件模拟，均为 011。依赖完整、空 glibc、缺 WebKitGTK 为 011。未复制、运行或制作包。用 `shasum -a 256 .github/workflows/sma-manual-build.yml` 复算成功。其余证据和限制沿用首轮，无新增临时资源。
