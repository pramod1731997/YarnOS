#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tar -cJf "$tmp/app.tar.xz" server web
digest=$(sha256sum "$tmp/app.tar.xz" | cut -d' ' -f1)
split -b 72000 -d "$tmp/app.tar.xz" "$tmp/part-"
invoke(){
  local result
  bash -n "$tmp/command"
  if [[ ${CHECK_ONLY:-} == 1 ]]; then return; fi
  result=$(az vm run-command invoke -g rg-yarnos-prod -n vm-yarnos --command-id RunShellScript --scripts @"$tmp/command" --query 'value[].message' -o tsv)
  echo "$result"
  grep -Fq "$1" <<<"$result"
}
for chunk in "$tmp"/part-*; do
 cat >"$tmp/command" <<SCRIPT
#!/bin/bash
set -eu
umask 077
mkdir -p /var/lib/yarnos-releases/$digest
cd /var/lib/yarnos-releases/$digest
base64 -d >$(basename "$chunk") <<'PAYLOAD'
$(base64 "$chunk")
PAYLOAD
echo '$(sha256sum "$chunk"|cut -d" " -f1)  $(basename "$chunk")' | sha256sum -c -
echo YARNOS_STAGED
SCRIPT
 invoke YARNOS_STAGED
done
{ echo '#!/bin/bash'; echo "digest=$digest"; cat tools/release/activate.sh; } > "$tmp/command"
invoke YARNOS50_OK
