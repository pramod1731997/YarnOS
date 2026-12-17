#!/bin/bash
set -Eeuo pipefail
trap 'echo "Stopped at line $LINENO"' ERR
host=yarnos-4bf18471c4.centralindia.cloudapp.azure.com
app=/opt/yarnos
home=/var/lib/yarnos
test -s "$home/mill.sqlite"
test -d "$app/server"
test -d "$app/web"
exec 9>/run/yarnos-deploy.lock
flock -n 9
systemctl is-active yarnos
systemctl is-enabled yarnos
stage=$(mktemp -d /opt/yarnos-stage-XXXXXXXX)
cd "$stage"
cat /var/lib/yarnos-releases/$digest/part-* > archive
echo "$digest  archive" | sha256sum -c -
rm -f /var/lib/yarnos-releases/"$digest"/part-*
mkdir next
tar xJf archive --no-same-owner -C next
cd next
grep -F 'YarnOS 5.0' web/public/YarnOS.html
YARNOS_DATA="$stage/trial" YARNOS_PORT=18977 /opt/node/bin/node server/start.mjs >/dev/null 2>&1 &
pid=$!
trap 'kill "$pid" || true' EXIT
curl --retry 6 --retry-connrefused --retry-delay 1 -fs http://127.0.0.1:18977/ | grep -F 'YarnOS 5.0'
kill "$pid"
wait "$pid" || true
trap - EXIT
cd /opt
checkOwner(){
 curl -fsS --max-time 10 --resolve "$host:443:127.0.0.1" "https://$host/access" -H "Origin: https://$host" -H 'Content-Type: application/json' -H 'X-YarnOS: 1' -d '{"action":"init","language":"en"}' | python3 -c 'import sys,json; x=json.load(sys.stdin)["ownerExists"];assert isinstance(x,bool);print(x)'
}
before=$(checkOwner)
echo "Setup checked"
old="$stage/previous"
rollback(){
 set +e
 systemctl stop yarnos
 if test -d "$old"; then
   if test -d "$app"; then mv "$app" "$stage/rejected"; fi
   mv "$old" "$app"
 fi
 systemctl start yarnos
 echo "Rolled back"
}
umask 077
snapshot=$(mktemp /var/lib/yarnos/pre50-XXXXXXXX.sqlite)
trap rollback EXIT
systemctl stop yarnos
python3 - "$snapshot" <<'PY'
import sys,sqlite3
d=sqlite3.connect('file:/var/lib/yarnos/mill.sqlite?mode=ro',uri=True)
b=sqlite3.connect(sys.argv[1])
d.backup(b)
assert b.execute('pragma integrity_check').fetchall()==[('ok',)]
assert not b.execute('pragma foreign_key_check').fetchall()
print("Verified snapshot",sys.argv[1])
PY
mv "$app" "$old"
mv "$stage/next" "$app"
systemctl start yarnos
curl --retry 6 --retry-connrefused --retry-delay 1 --max-time 10 --resolve "$host:443:127.0.0.1" -fs "https://$host/" | grep -F 'YarnOS 5.0'
test "$(checkOwner)" = "$before"
for asset in assets/js/insights.js assets/js/app.js sw.js; do
  curl -fsS --max-time 10 --resolve "$host:443:127.0.0.1" "https://$host/$asset" | cmp - "$app/web/public/$asset"
done
python3 - "$snapshot" <<'PY'
import sqlite3,sys
def rev(path):
 c=sqlite3.connect('file:'+path+'?mode=ro',uri=True)
 assert c.execute('pragma integrity_check').fetchall()==[('ok',)]
 assert not c.execute('pragma foreign_key_check').fetchall()
 r=c.execute("select value from meta where key='revision'").fetchone()
 return int(r[0]) if r else 0
assert rev('/var/lib/yarnos/mill.sqlite')>=rev(sys.argv[1])
print('Database integrity and revision OK')
PY
systemctl is-active yarnos
trap - EXIT
echo "YARNOS50_OK previous=$old"
systemctl is-enabled certbot.timer || true
