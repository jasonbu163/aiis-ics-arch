"""本机权限、目录投影和只读预检。只向正式进程的标准输入发送投影。"""

import ast
import io
import json
import os
import pathlib
import re
import stat
import subprocess
import unicodedata
import uuid
from dotenv import dotenv_values

P = pathlib.Path
api = P(__file__).resolve().parents[1]
root = api.parents[1]
dll = api / "bin/Release/net10.0/AIIS.Backend.Api.dll"
home = P.home() / ".local/share/aiis/ARCH-BE-025-r5"
sid = ".microsoft/usersecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json"


def fields(src, keys):
    keys = keys.split()
    if set(keys).intersection(os.environ):
        raise ValueError
    result = {}
    with open(root / "platform-world" / src / ".env", "rb") as f:
        for line in f:
            key = line.partition(b"=")[0].strip().removeprefix(b"export ").decode()
            if key not in keys:
                continue
            if key in result or b"${" in line:
                raise ValueError
            value = dotenv_values(stream=io.StringIO(line.decode()), interpolate=False)[
                key
            ]
            if value is None:
                raise ValueError
            result[key] = value
    return result


def flag(v, key):
    a = v.get(key, "false").lower()
    if a not in ("true", "false", "1", "0"):
        raise ValueError
    return a in ("true", "1")


def modules(v):
    enabled = "User Task PlanWorkflow Performance Service UserManagement Project SystemDictionary Scheduling Quality Maintenance Acquisition".split()
    c = {"Modules:" + k + ":Enabled": "true" for k in enabled}
    c["Modules:User:Store"] = "SharedDev"
    c["Modules:Scheduling:Adopted"] = str(flag(v, "SCHEDULING_ADOPTED")).lower()
    c["Modules:Acquisition:Adopted"] = str(flag(v, "PLC_FACTS_V2_ENABLED")).lower()
    c["Auth:PermissionMode"] = v.get("API_PERMISSION_MODE", "legacy")
    for role in ("Supervisor", "Operator"):
        grants = json.loads(v.get(role.upper() + "_API_PERMISSIONS_JSON", "[]"))
        if not isinstance(grants, list) or any(not isinstance(k, str) for k in grants):
            raise ValueError
        grants = [
            k
            for k in grants
            if not k.startswith(("control_agent.", "energy.", "monitor.", "equipment."))
        ]
        c["Auth:" + role + "PermissionsJson"] = json.dumps(grants)
    return c


def backend(h):
    return dict(
        PATH=os.environ["PATH"],
        HOME=str(h),
        DOTNET_CLI_HOME=str(h),
        ASPNETCORE_ENVIRONMENT="Development",
        DOTNET_CLI_TELEMETRY_OPTOUT="1",
        DOTNET_NOLOGO="1",
        DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE="1",
        TMPDIR=str(h),
    )


def unique(items):
    result = {}
    for k, v in items:
        if k in result:
            raise ValueError
        result[k] = v
    return result


def project(raw):
    # 从公开源码只取纯验证规则，不导入应用、Settings、数据库或其他文件。
    ns = dict(re=re, unicodedata=unicodedata)
    for filename, names in [
        ("common/integration/envelope.py", {"identifier"}),
        ("app/equipment_observation/profile.py", {"valid_identifier", "parse_profile"}),
    ]:
        file = root / "platform-world/backend-python" / filename
        code = ast.parse(file.read_text())
        code.body = [
            n for n in code.body if isinstance(n, ast.FunctionDef) and n.name in names
        ]
        exec(compile(code, str(file), "exec"), ns)
        ns["core_identifier"] = ns["identifier"]
    source = json.loads(
        raw.decode("utf-8"),
        object_pairs_hook=unique,
        parse_constant=lambda _: (_ for _ in ()).throw(ValueError()),
    )
    ns["parse_profile"](source)
    target = source["target"]
    if str(uuid.UUID(target["serverUuid"])) != target["serverUuid"] or not ns[
        "valid_identifier"
    ](target["schema"]):
        raise ValueError
    result = {"target": {k: target[k] for k in ("serverUuid", "schema")}}
    result["devices"] = [
        {
            k: x[k]
            for k in (
                "equipmentId",
                "nameZh",
                "nameEn",
                "staleAfterSeconds",
                "futureToleranceSeconds",
            )
        }
        for x in source["devices"]
    ]
    result["producers"] = [
        {"producerId": x["producerId"]}
        for x in source["producers"]
        if re.fullmatch("obsreg_[0-9a-f]{57}", x["producerId"])
    ]
    for k in (
        "meters",
        "meterReadScopes",
        "readScopes",
        "historyRules",
        "groupSettings",
    ):
        if k in source:
            result[k] = source[k]
    return result


def load(path):
    def identity(info):
        if (
            not stat.S_ISREG(info.st_mode)
            or info.st_size > 1048576
            or info.st_uid != os.getuid()
            or info.st_mode & 0o077
            or info.st_nlink != 1
        ):
            raise ValueError
        return (
            info.st_dev,
            info.st_ino,
            info.st_size,
            info.st_ctime_ns,
            info.st_mtime_ns,
        )

    if (
        not path.is_absolute()
        or path.resolve(strict=True) != path
        or path.is_relative_to(root)
    ):
        raise ValueError
    before = identity(path.lstat())
    with os.fdopen(
        os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb"
    ) as f:
        if identity(os.fstat(f.fileno())) != before:
            raise ValueError
        raw = f.read(1048577)
        if (
            len(raw) != before[2]
            or identity(os.fstat(f.fileno())) != before
            or identity(path.lstat()) != before
        ):
            raise ValueError
    return project(raw)


def payload():
    v = fields(
        "backend-python",
        "API_PERMISSION_MODE SUPERVISOR_API_PERMISSIONS_JSON OPERATOR_API_PERMISSIONS_JSON SCHEDULING_ADOPTED PLC_FACTS_V2_ENABLED OBSERVATION_ENABLED OBSERVATION_PROFILE_FILE",
    )
    if v.get("API_PERMISSION_MODE") != "actions":
        raise ValueError
    result = {"base": modules(v)}
    for role in ("Supervisor", "Operator"):
        grants = json.loads(v.get(role.upper() + "_API_PERMISSIONS_JSON", "[]"))
        result[role] = [
            g
            for g in grants
            if g
            in (
                "equipment.read",
                "monitor.read",
                "energy.consumption.read",
                "energy.pricing.read",
                "energy.pricing.write",
            )
        ]
    try:
        if not flag(v, "OBSERVATION_ENABLED"):
            raise ValueError
        result["profile"] = load(P(v["OBSERVATION_PROFILE_FILE"]))
        print("profile projected", flush=True)
    except Exception as e:
        print("dependent catalog unavailable", type(e).__name__, flush=True)
    return json.dumps(result, ensure_ascii=True) + "\n"


def check():
    h = home
    for node in (
        h,
        h / ".microsoft",
        h / ".microsoft/usersecrets",
        (h / sid).parent,
        h / sid,
    ):
        if (
            node.is_symlink()
            or node.stat().st_uid != os.getuid()
            or node.stat().st_mode & 0o077
        ):
            raise ValueError
    data = payload()
    p = subprocess.run(
        ["dotnet", str(dll), "--local-check=true"],
        input=data,
        text=True,
        cwd=api,
        env=backend(h),
        capture_output=True,
        timeout=25,
    )
    # 仅完整强制检查通过且回滚后的两种精确结果可放行。
    if (
        not p.stderr
        and p.returncode == 0
        and p.stdout.splitlines() == ["target_schema_grants_catalog_ok"]
    ):
        if not isinstance(json.loads(data).get("profile"), dict):
            raise ValueError
        print("target_schema_grants_catalog_ok", flush=True)
        return data
    if (
        not p.stderr
        and p.returncode == 4
        and p.stdout.splitlines() == ["catalog_unavailable"]
    ):
        filtered = json.loads(data)
        filtered.pop("profile", None)
        print(
            "catalog_unavailable: dependent queries disabled; independent reads available",
            flush=True,
        )
        return json.dumps(filtered, ensure_ascii=True) + "\n"
    raise ValueError("mandatory preflight failed")
