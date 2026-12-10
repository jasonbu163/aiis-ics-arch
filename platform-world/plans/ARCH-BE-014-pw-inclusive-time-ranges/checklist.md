Task ID: ARCH-BE-014
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已最终验收，交协调者核对证据并清退任务临时资源
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Updated: 2026-12-09 Asia/Shanghai

# 独立验证结果

2026-12-09，fresh-context Verification。正式工作树 HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`。spec、developer_handoff tasks、产品清单 SHA-256 分别为 `3d11654146787066db86523f30cc1cef7d812135196fe944bb37f37abc829bcc`、`af17653d0a1e319c09d0690f9aa24253ea2db8619b1e7f545842cdd1eac988dd`、`ffb09a27f6bb36d84f25751d5a931cb6c075013f5f2900ba20510f0012dfb4e1`。在正式工作树用 shasum -a 256 -c 核对全部 25 项成功，后端及三个合同目录的 git status 与清单一致，含三份未跟踪的新快照。读取根及 PW、后端规则、任务记录和改动。按照 backend-arch 审核分层，四个用户入口分别显式传递开关至查询层，计数与列表共用过滤条件。采集使用 sampled_at；其余使用 created_at。

| 项 | 判定和独立复验观察 |
| --- | --- |
| AC01 | 通过。四路 SQLite ID 集合均验证下界、上界前后微秒、两条同刻及移动上界；相邻半开窗口的边界只落入后一窗。 |
| AC02 | 通过。闭区间等值返回两个同刻 ID，空点返回空页；倒序为 422；默认保留计划及实绩空结果、质量及采集 422。 |
| AC03 | 通过。前三路支持单端或不填，采集单端 422，两端清空仍查最近样本。 |
| AC04 | 通过。前三路按实际瞬间处理 Z 与上海偏移，采集要求 +08:00；无偏移及超六位输入走原有 422。 |
| AC05 | 通过。采集七天边界总数分别为 58 与 59，再多一微秒被拒；过滤过期及其他设备后，最近结果计 50 条，覆盖首页、末页和越界页。 |
| AC06 | 通过。三个登录入口的 401、403、200，免 Bearer 的合成采集目标，响应信封、时间、质量字段、非法开关 422 和每页一条的并列 ID 排序均获断言。列表及计数语句另以 MySQL 方言检查比较符和微秒绑定。 |
| AC07 | 通过。已发布集成计划忽略额外开关，集成质量拒绝额外开关。SMA 对 history 的既有相邻请求保持半开；已退役入口缺席。消费／修复谓词无产品 diff。相关回归的历史例外见下。 |
| AC08 | 通过。三份新版 OpenAPI 与各自运行时契约的断言通过，逆投影至旧快照相同，仅四个目标 GET 声明可选且默认 false 的布尔参数。冻结工件无 diff。新增文档链接解析通过。 |

## 命令与证据

Darwin arm64，项目 Python 3.13.3。下列 q 指仓库根 .local/ARCH-BE-014/qa 的绝对路径。从 Development 复制并审核合成运行器到 q，独立生成日志；它屏蔽项目 .env、清除现场授权标记并阻断 INET bind/connect。测试工作目录为 platform-world/backend-python。

```sh
export PYTHONDONTWRITEBYTECODE=1 UV_CACHE_DIR="$q/uv-cache"
uv run --offline --frozen --no-sync python "$q/run-synthetic.py" pytest -q -rs -m no_db -k 'not test_mysql_authorized_ingest_browse_and_cleanup' --basetemp "$q/current" -p no:cacheprovider tests/test_{generic_task_flow,quality_results,plc_facts_v2,acquisition_data_browse,acquisition_consumption_contract}.py
```

- current.log，退出 1，192 passed、2 failed、1 skipped、1 deselected。跳过项限定 BE012 保留候选，显式排除项需真实 MySQL 写授权。
- 从根执行 `git archive HEAD platform-world/backend-python`，解包至 q/base。在归档后端以同一 venv Python 和 q/run-synthetic.py 执行 pytest -q -p no:cacheprovider --basetemp "$q/basetemp" 加以下两个节点，退出 1（base.log）。候选和原 HEAD 均在 test_plc_facts_v2.py::test_business_runner_accepts_only_guarded_previous_and_successor 得到 dedicated public temporary source required（任务夹具位于仓库 .local），在 test_acquisition_consumption_contract.py::test_single_forward_successor 均得到 head 63ee9a7124d0、断言要求 9e0c5d41b7a2。两项均独立确认为既有失败。
- 同运行器另跑 pytest -q -rs -p no:cacheprovider --basetemp "$q/ranges" -k 'pw_created_time_ranges or history_time_ranges_use_exact_sample_instant' tests/test_{generic_task_flow,quality_results,acquisition_data_browse}.py，4 passed、120 deselected（ranges.log），退出 0。
- 对清单内 16 个 Python 文件执行内存 compile，检查 6 份 README 相对 HEAD 新增的 Markdown 链接文件存在，退出 0。git diff --check -- platform-world/backend-python contracts 退出 0。

无本任务 QA blocker。证据覆盖同进程 ASGI、真实 SQLite 合成行、MySQL 方言编译；未实跑 MySQL、设备、部署或预览服务，目标环境的采用状态待后续确认。前端由原聊天在接口验收后同步。

本次 QA 测试进程已退出。保留 .local/ARCH-BE-014/qa/ 的基线归档、测试夹具、运行器、缓存与日志供复核；Human Owner 最终验收且证据持久化后由协调者回收。

## Human Owner 最终验收记录

2026-12-09 Asia/Shanghai，Human Owner 原话「验收通过 ARCH-BE-014 r1」。独立 QA 历史判定为 `qa_passed`，验收前 checklist SHA-256 为 `e00eda8ae9555106481e9dc892e3931c4a758fc05b6364212958846ae22ab340`。登记时重新核对正式工作树 25 项产品指纹全部吻合。本次仅登记验收，业务回归结果沿用上文。协调者核对持久化证据后可清退本任务临时目录。

<details>
<summary>正式候选的 25 项 SHA-256（相对仓库根）</summary>

```text
62fafa26fa9a72e1ed5881a4753f67a50221459688b81eac20bf9a977ff96611  contracts/published/http-api/generic-task-workflow-v2/README.md
45fa311c0ec18d3b213e60c628437bf552a952cf0b5fd10b58650bd86a97900d  contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md
de3afa8b02d1d81506ae99087bb8538c2cbbd00c76e9524e01892613d3bafa87  contracts/published/http-api/generic-task-workflow-v2/openapi-pw-time-ranges-r1.json
83d537b79d85acdbd991f05f9ed90a192cd459ec8205984b0e282a52281ad04b  contracts/published/http-api/plc-facts-v2/README.md
c86421ab3b2a80320f6c4c7ee51838ea06f667d359d5a7f8bee637905b5c8298  contracts/published/http-api/plc-facts-v2/README.zh-CN.md
e1469ec9554bf5683e22c3b80c80554e457136e91cd5c1c9f72774e6c4c8bdb4  contracts/published/http-api/plc-facts-v2/openapi-acquisition-dev-r6.json
b3e298b392a734523fdb5d3777e086b205b31df97ce9bf151ffa307450b0cbe8  contracts/published/http-api/quality-results-v1/README.md
3ffc05c4913bb0a057c69d1591a11c59bea4bdd923518c8b60bf50637d8fbddd  contracts/published/http-api/quality-results-v1/README.zh-CN.md
2f3690b77831b191e184215937367da1654fb3ef3049c52d915074377bdc4600  contracts/published/http-api/quality-results-v1/openapi-pw-time-ranges-r1.json
18a1eee469328fc9067ef87cb1e6df121696324c5477d28a77033e726c450c8e  platform-world/backend-python/app/performance/api/routes.py
9d7baf42fed81357eee173457622436c46c60f1b43efe004a216e971a00d50e6  platform-world/backend-python/app/performance/services/async_workflow.py
f27c5d16eaec993d88f0b27a46c65bb36ce87b412d6c1751905584e6c946a2e8  platform-world/backend-python/app/plan/api/routes.py
b39692892d0379b2cafc7ee4fc7897335bab0d69aca18b0855b903e640639b44  platform-world/backend-python/app/plan/services/async_workflow.py
7ea4e638e71fcf2993e58c6e4e949cc436cd2b661ea00017cdaa420a963761a2  platform-world/backend-python/app/plc_facts/api/v2.py
77134d3e61132ca7003c7571e4c013bc1b695f0855bcb0c167c134c4c3129d73  platform-world/backend-python/app/plc_facts/crud/async_v2.py
4fb0e48b46ff74464d1b684e8be1cb16332cbcfb6297a0b647b261757efe2bb7  platform-world/backend-python/app/plc_facts/services/async_v2.py
493ecb52845b4226e6e8cd604609bf3ef3e604dbcfabe037edf770df05604100  platform-world/backend-python/app/quality/api/results.py
da555f9828a5ca9fbc111af613026b2246ee93513c72ef0fdeab291ec03ad060  platform-world/backend-python/app/quality/crud/results.py
3fdae06eb3d0f8ecac0eeb1d3b75781cc2fbcfcf6c58c99fb3195076a1dcb17e  platform-world/backend-python/app/quality/schemas/results.py
4bd9566312ff13601fec9cf471495e5b13305af76e0f0f389aa1ded9a2793771  platform-world/backend-python/app/quality/services/results.py
4628dcfa9a3480bd1d326e42dc64239fc51c8689f59bad03b5c5fb77742f8461  platform-world/backend-python/app/task/crud/async_records.py
f030fde0e8f583c407e74935b0678f81477cb72da470ae0000c1fcc903f702f9  platform-world/backend-python/tests/test_acquisition_data_browse.py
c3a1098709581142f3f96336ecd5801da593e23cd6e46694d384523dae16d716  platform-world/backend-python/tests/test_generic_task_flow.py
46e7f98b4b6bf8f0eb33de9e6b8440d9867b90a463fa4d04fbbd2702c6a5ddb2  platform-world/backend-python/tests/test_plc_facts_v2.py
97ee5b4f2895c42a37fd903f916732dcb7e9382428b509b89a60f273a450c3e0  platform-world/backend-python/tests/test_quality_results.py
```

</details>

<details>
<summary>隔离 pytest 运行器</summary>

复验时创建仓库根下的 `.local/ARCH-BE-014/qa/`，将下列代码保存为该目录的 `run-synthetic.py`，依上文命令设置 q 并从正式后端目录运行。

```python
"""运行 ARCH-BE-014 本地闭区间检查，隔离配置并禁用网络。"""
import json
import os
from pathlib import Path
import socket
import sys

from dotenv.main import DotEnv

backend = Path.cwd()
run_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend))
env_reader = DotEnv.dict

def synthetic_dotenv(self):
    if self.dotenv_path and Path(self.dotenv_path).resolve() == backend / ".env":
        return {}
    return env_reader(self)

DotEnv.dict = synthetic_dotenv
os.environ.update(
    APP_NAME="ARCH-BE-014 Synthetic", APP_VERSION="1.0.0", API_V1_PREFIX="/api/v1",
    DEBUG="False", TESTING="True", DATABASE_TYPE="mysql", MYSQL_ENABLED="True",
    MYSQL_HOST="127.0.0.1", MYSQL_PORT="1", MYSQL_USER="synthetic", MYSQL_PASSWORD="synthetic",
    MYSQL_DATABASE="arch_be_014_synthetic", TEST_MYSQL_DATABASE="arch_be_014_fixture",
    MYSQL_ROOT_USER="synthetic_root", MYSQL_ROOT_PASSWORD="synthetic",
    JWT_SECRET_KEY="synthetic-fixture", JWT_ALGORITHM="HS256",
    ACCESS_TOKEN_EXPIRE_MINUTES="30", REFRESH_TOKEN_EXPIRE_DAYS="1",
    LOG_DIR=str(run_dir / "logs"), PLC_FACTS_V2_ENABLED="False", PLC_FACTS_V2_PROFILE_FILE="",
    ACQ_CONSUMPTION_CREDENTIALS_FILE="", TZ="Asia/Shanghai",
)
for key in tuple(os.environ):
    if key.startswith(("ARCH_ACQ003_", "ARCH_ACQ006_", "ARCH_BE012_")):
        del os.environ[key]

def reject_inet(event, args):
    if event in {"socket.connect", "socket.bind"} and args[0].family in {socket.AF_INET, socket.AF_INET6}:
        raise RuntimeError("ARCH-BE-014 synthetic checks forbid internet sockets")

sys.addaudithook(reject_inet)
mode, *args = sys.argv[1:]
if mode == "pytest":
    import pytest
    raise SystemExit(pytest.main(args))
raise SystemExit("Usage: run-synthetic.py pytest [options]")
```

</details>
