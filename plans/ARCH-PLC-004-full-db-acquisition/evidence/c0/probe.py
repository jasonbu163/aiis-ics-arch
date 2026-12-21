"""从仓库内运行，仅生成隔离 Rust 探针，标准输入输出为 JSON Lines。"""

import pathlib, subprocess, shutil, sys

import argparse

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("role", choices=("dev", "qa"), help="隔离输出目录")
if len(sys.argv) == 1:
    parser.print_help()
    sys.exit(0)
role = parser.parse_args().role
if sys.flags.optimize:
    parser.error("测量需要启用断言，请关闭 Python 优化模式")

here = pathlib.Path(__file__).resolve().parent
root = here.parents[3]
work = root / ".local/ARCH-PLC-004" / role
src = root / "automation-world/data-acquisition-agent/src-tauri"
work.mkdir(parents=True, exist_ok=True)
deps = [
    s
    for s in (src / "Cargo.toml").read_text().splitlines()
    if s.split(" ")[0]
    in "serde serde_json chrono sha2 uuid reqwest aiis-tia-import-core".split()
]
(work / "Cargo.toml").write_text(
    '[package]\nname="probe"\nversion="0.1.0"\nedition="2021"\n[[bin]]\nname="probe"\npath="main.rs"\n[dependencies]\n'
    + "\n".join(deps).replace("../../shared", str(src.parents[1] / "shared"))
)
shutil.copyfile(src / "Cargo.lock", work / "Cargo.lock")
domain = src / "src/domain"
mods = "business_time facts_canonical facts_wire local_delivery local_sample local_configuration plc_catalog point_naming source_import".split()
code = "#![allow(dead_code)]\nmod domain {\n" + "".join(
    f'#[path="{domain}/{m}.rs"] mod {m};\n' for m in mods
)
upload = (domain / "sample_upload.rs").read_text()
code += (
    "mod sample_upload {\n"
    + upload
    + "\npub(super) fn size(x:String)->bool{check_body_size(x).is_ok()}\n}\n"
)
code += upload[upload.index("    use crate::domain::{") : upload.index("    #[test]")]
code += "use local_configuration::{Configuration,segments,validate_for_runtime}; use local_sample::{CycleManifest,SamplePayload,ReadTiming,encode,digest}; use serde_json::Value;\n"
code += upload[
    upload.index("    fn two_db_fixture") : upload.index(
        "    #[test]\n    fn separate_complete"
    )
]
(work / "main.rs").write_text(
    code + (here / "measure.rs").read_text() + "}\nfn main(){domain::run()}"
)
subprocess.run(["cargo", "run", "--offline", "--quiet"], cwd=work, check=True)
