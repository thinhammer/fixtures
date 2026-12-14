#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../plasmoids/agents/contents"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export HOME="$tmp/test home" PATH=/usr/bin:/bin XDG_CACHE_HOME="$tmp/cache"
mkdir -p "$HOME/.local/bin"
real="$HOME/.local/bin/mise"
cat > "$real" <<'MOCK'
#!/bin/bash
case "$1" in
  ls) cat "$HOME/list" ;;
  upgrade) echo "$*" >> "$HOME/log"; exit "${FAIL:-0}" ;;
  use) mkdir -p "$HOME/.local/share/mise/shims"
       printf '#!/bin/bash\necho login\n' > "$HOME/.local/share/mise/shims/codex"
       chmod +x "$HOME/.local/share/mise/shims/codex" ;;
  reshim) exit 0 ;;
  *) exit 1 ;;
esac
MOCK
chmod +x "$real"
bash code/upgrade.sh --location | grep -F "$real"
AGENTS_MODE=kde bash code/run.sh 'mise use -g codex && codex login' > "$tmp/result"
grep -F "$real" "$tmp/result"
grep -x login "$tmp/result"
cat > "$HOME/list" <<'JSON'
{"codex":[{"installed":true,"active":true,"requested_version":"latest"}],
 "claude":[{"installed":true,"active":true,"requested_version":"2.1.0"}],
 "grok":[{"installed":false,"active":true,"requested_version":"latest"}],
 "node":[{"installed":true,"active":true,"requested_version":"latest"}]}
JSON
if FAIL=1 bash code/upgrade.sh; then exit 1; fi
for attempt in 1 2; do
  bash code/upgrade.sh
done
[[ $(cat "$HOME/log") == $'upgrade --yes codex\nupgrade --yes codex' ]]
touch -d '2 days ago' "$XDG_CACHE_HOME/com.github.jc372.agents/last-upgrade"
echo '{}' > "$HOME/list"
bash code/upgrade.sh
[[ $(wc -l < "$HOME/log") == 2 ]]
echo 'Agent upgrade tests passed'
