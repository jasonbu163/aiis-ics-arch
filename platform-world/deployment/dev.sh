#!/bin/sh
# macOS / Linux 与 Windows 共用同一入口。
exec node "$(dirname "$0")/dev.mjs" "$@"
