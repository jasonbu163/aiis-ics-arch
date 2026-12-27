#!/usr/bin/env bash
# Linux 外置 MySQL 生产入口。仅在交互终端读取口令。
set -euo pipefail
set +x
umask 077
cd "$(dirname "$0")"
action=${1:-help}
case "$action" in
  help|-h|--help) echo 'bash linux-prod.sh check|attach HOST [PORT] | init-db | bootstrap | deploy python-ts|csharp-js [--read-only] | update/update-web/update-backend/update-ports/rollback python-ts|csharp-js | start python-ts|csharp-js | stop | status'; exit 0 ;;
  check|attach) [[ $# -ge 2 && $# -le 3 && ${3:-3306} =~ ^[0-9]+$ ]] || exit 2 ;;
  deploy|update|update-web|update-backend|update-ports|rollback|start) [[ ${2:-} == python-ts || ${2:-} == csharp-js ]] || exit 2
    [[ $# == 2 || ( $# == 3 && $action == deploy && $2 == csharp-js && $3 == --read-only ) ]] || exit 2 ;;
  init-db|bootstrap|stop|status) [[ $# == 1 ]] || exit 2 ;;
  *) exit 2 ;;
esac
site="$HOME/.local/share/aiis/pw-external"
[[ $(uname -s) == Linux && ! -L $site ]] || exit 2
if [[ $action == check || $action == attach ]]; then mkdir -p "$site"; fi
[[ -d $site && -O $site && $(stat -c %a "$site") == 700 ]] || { echo 'Check private site directory and run check first'; exit 1; }
commit=''
case "$action" in
  check|attach|init-db|bootstrap|deploy|update|update-web|update-backend|update-ports)
    commit=$(git rev-parse HEAD)
    dirty=$(git status --porcelain --untracked-files=all)
    [[ -z $dirty ]] || { echo 'Use a clean checkout'; exit 1; } ;;
esac
uuid='' migration='' app='' admin='' reader=''
if [[ $action == attach ]]; then read -r -p 'Verified MySQL UUID: ' uuid; fi
if [[ $action == init-db ]]; then
  node -e 'const s=require(process.argv[1]); console.log(s.hostName,s.port,"pw_ics",s.uuid)' "$site/external.json"
  read -r -p 'Approved empty DB, writers paused, DBA present. Type INIT pw_ics: ' answer
  [[ $answer == 'INIT pw_ics' ]] || exit 1
  IFS= read -rs -p 'pw_ics_mig password: ' migration; echo
fi
case "$action" in
  check|attach|init-db|bootstrap) IFS= read -rs -p 'pw_ics_app password: ' app; echo ;;
esac
if [[ $action == init-db || $action == bootstrap ]]; then IFS= read -rs -p 'Admin password (12-20 characters): ' admin; echo; fi
if [[ ${3:-} == --read-only ]]; then IFS= read -rs -p 'pw_ics_ro password: ' reader; echo; fi
printf '%s\0' "$migration" "$app" "$admin" "$reader" |
  node -e 'const [commit,action,arg,opt,uuid]=process.argv.slice(1)
    const [migration,app,admin,reader]=require("fs").readFileSync(0,"utf8").split("\0")
    process.stdout.write(JSON.stringify({commit,action,pair:arg,hostName:arg,port:Number(opt||3306),uuid,
      readOnly:opt==="--read-only",migration,app,admin,reader}))' "$commit" "$action" "${2:-}" "${3:-}" "$uuid" |
  node windows/external.mjs "$site"
