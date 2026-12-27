#!/usr/bin/env bash
# Выкладка: ./release.sh "что изменилось". Проверяет, поднимает версию, коммитит и пушит в main.
set -euo pipefail
cd "$(dirname "$0")"
[ -n "${1:-}" ] || { echo 'Напиши, что изменилось: ./release.sh "текст"'; exit 1; }
[ "$(git branch --show-current)" = main ] || { echo 'Выкладка только из ветки main'; exit 1; }
git pull -q --ff-only
python3 test/check.py
V=$(($(cat version.txt)+1))
python3 - "$V" <<'PY'
import re,sys
v=sys.argv[1];s=open('index.html',encoding='utf-8').read()
s,a=re.subn(r"window\.KIRA_V='\d+'",f"window.KIRA_V='{v}'",s)
s,b=re.subn(r'\.(js|css)\?v=\d+',rf'.\1?v={v}',s)
assert a==1 and b>=10,(a,b)
open('index.html','w',encoding='utf-8').write(s);open('version.txt','w').write(v+'\n')
PY
git add -A
git commit -qm "$1"
git push -q origin main
echo "Выложено, версия $V. Сайт обновится через минуту-две."
