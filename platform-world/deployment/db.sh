#!/bin/sh
# 在已准备好的 Python 项目环境运行明确选择的维护动作。
set -eu
cd "$(dirname "$0")/../backend-python"
command -v uv >/dev/null || { echo 'Prepare uv first.' >&2; exit 127; }
[ -x .venv/bin/python ] || { echo 'Prepare backend-python/.venv first.' >&2; exit 2; }
exec uv run --offline --no-sync --no-python-downloads python scripts/maintenance/db.py "$@"
