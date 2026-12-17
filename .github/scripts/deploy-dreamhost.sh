#!/usr/bin/env bash
# BECOMING's upload to DreamHost, run by .github/workflows/deploy-dreamhost.yml
# from the repository's root, after the build:
#
#   check    the secrets are set, DH_PATH is a site's own folder and
#            DH_SSH_KEY is a whole private key file (no network)
#   test     signs in and lists what an upload of dist/ would change in the
#            site's folder, changing nothing
#   upload   puts dist/ live in three passes: every file but the pages, then
#            the pages (*.html, .htaccess), then removes what the site no
#            longer has, so a page never asks for a file that is not there
#            yet; each file is written under a temporary name and swapped in
#   verify   checks that the site serves the build in dist/
#
# The DH_* values come from the repository's secrets and are never printed
# (GitHub masks them in the log as well). DreamHost's own files, .well-known/
# (the HTTPS certificate's checks) and .dh-diag, are never touched.
set -euo pipefail

SITE=${SITE:-https://becomingnn.com}
DIST=${DIST:-dist}
VERIFY_WAIT=${VERIFY_WAIT:-10}
WORK=${RUNNER_TEMP:-/tmp}/dreamhost
KEY=$WORK/deploy_key
# lftp's own syntax: these go into its command lines as written.
KEEP='--exclude-glob .well-known/ --exclude-glob .dh-diag'
PAGES='--include-glob "*.html" --include-glob .htaccess'
NOT_PAGES='--exclude-glob "*.html" --exclude-glob .htaccess'

fail() {
  echo "::error::$*"
  exit 1
}

# Stray spaces or line breaks pasted into the secrets are dropped.
trim() { printf '%s' "${1:-}" | tr -d '\r\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//'; }

DH_HOST=$(trim "${DH_HOST:-}")
DH_USER=$(trim "${DH_USER:-}")
DH_PATH=$(trim "${DH_PATH:-}")
DH_PATH=${DH_PATH%/}
DH_SSH_KEY=${DH_SSH_KEY:-}
DH_PASSWORD=${DH_PASSWORD:-}

umask 077
mkdir -p "$WORK"
trap 'rm -f "$KEY" "$WORK/session.lftp"' EXIT
SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o "UserKnownHostsFile=$WORK/known_hosts"
  -o StrictHostKeyChecking=accept-new -o PasswordAuthentication=no -o BatchMode=yes
  -o ConnectTimeout=20 -o ServerAliveInterval=15)

# The upload removes what the site does not have, so DH_PATH must be a site's
# own folder: /home/<user>/<site> (or deeper), or <site> under the login's
# home. Never a home folder, ~, . or ..
site_folder() {
  local part count=0 parts
  [ -n "$DH_PATH" ] || return 1
  IFS=/ read -ra parts <<< "${DH_PATH#/}"
  for part in "${parts[@]}"; do
    case "$part" in
      '' | .) ;;
      ..) return 1 ;;
      '~') [ "$count" -eq 0 ] || return 1 ;;
      *) count=$((count + 1)) ;;
    esac
  done
  case "$DH_PATH" in
    /*) [ "$count" -ge 3 ] ;;
    *) [ "$count" -ge 1 ] ;;
  esac
}

# Writes the deploy key for this run only, readable by the runner alone, and
# says plainly what is wrong with it, never what it is.
write_key() {
  local first err
  printf '%s\n' "$DH_SSH_KEY" | tr -d '\r' | sed 's/[[:space:]]*$//' | sed '/./,$!d' > "$KEY"
  chmod 600 "$KEY"
  first=$(head -n1 "$KEY")
  case "$first" in
    ssh-* | ecdsa-* | sk-*)
      fail 'DH_SSH_KEY holds the public key (.pub). Paste the private file, becoming-deploy, without .pub' ;;
    '-----BEGIN '*' PRIVATE KEY-----') ;;
    *)
      fail "DH_SSH_KEY does not start with its -----BEGIN line (its first line has ${#first} characters). Paste the whole private file, from -----BEGIN OPENSSH PRIVATE KEY----- to -----END OPENSSH PRIVATE KEY-----" ;;
  esac
  grep -q -- '^-----END .*PRIVATE KEY-----$' "$KEY" ||
    fail 'DH_SSH_KEY has no -----END line: the end of the key was not pasted'
  if ! err=$(ssh-keygen -y -P '' -f "$KEY" 2>&1 > /dev/null); then
    case "$err" in
      *passphrase*) fail 'DH_SSH_KEY is protected by a passphrase. Make a key without one (ssh-keygen ... -N "")' ;;
      *) fail "DH_SSH_KEY could not be read as a key ($err). Copy the whole file again (pbcopy < ~/Desktop/becoming-deploy) and paste it" ;;
    esac
  fi
}

check() {
  local missing='' name
  for name in DH_HOST DH_USER DH_PATH; do
    [ -n "${!name}" ] || missing="$missing $name"
  done
  [ -n "$DH_SSH_KEY$DH_PASSWORD" ] || missing="$missing DH_SSH_KEY"
  [ -z "$missing" ] || fail "Missing repository secret(s):$missing (Settings > Secrets and variables > Actions)"
  site_folder || fail 'DH_PATH must be the site'\''s own folder, e.g. /home/<user>/becomingnn.com: never a home folder, ~, . or ..'
  if [ -n "$DH_SSH_KEY" ]; then
    write_key
    echo 'The secrets are set; signing in with the deploy key.'
  else
    echo 'The secrets are set; signing in with the password.'
  fi
}

# A short sign-in that says why a login fails. With the password, lftp signs
# in by itself and reports its own error.
signin() {
  local out
  [ -n "$DH_SSH_KEY" ] || return 0
  if out=$(sftp -v "${SSH_OPTS[@]}" -b /dev/null "$DH_USER@$DH_HOST" 2>&1); then
    echo 'Signed in to DreamHost with the deploy key.'
    return 0
  fi
  printf '%s\n' "$out" | grep -E 'Authentications that can continue|Permission denied|Connection (closed|refused|timed out)|Could not resolve|subsystem request failed|This service allows sftp' || true
  case "$out" in
    *'Could not resolve'*) fail 'DH_HOST is not a server name that can be found' ;;
    *'timed out'* | *'Connection refused'*) fail 'The server did not answer on port 22: check DH_HOST, or ask DreamHost whether GitHub'\''s addresses are blocked' ;;
    *'Permission denied'*) fail 'The server refused the key: its public half must be in ~/.ssh/authorized_keys for DH_USER, and DH_USER needs SSH access' ;;
    *) fail 'Signing in failed (the lines above say how far it got)' ;;
  esac
}

# Runs the lftp commands given on standard input, signed in. The first
# command that fails stops the session, and this script with it.
session() {
  {
    echo 'set cmd:fail-exit yes'
    echo 'set net:max-retries 3'
    echo 'set net:timeout 30'
    echo 'set net:reconnect-interval-base 5'
    echo 'set sftp:auto-confirm yes'
    echo 'set xfer:use-temp-file yes'
    if [ -n "$DH_SSH_KEY" ]; then
      echo "set sftp:connect-program \"ssh -a -x ${SSH_OPTS[*]}\""
      echo "open -u \"$DH_USER,\" \"sftp://$DH_HOST\""
    else
      echo "open --env-password -u \"$DH_USER\" \"sftp://$DH_HOST\""
    fi
    cat
  } > "$WORK/session.lftp"
  LFTP_PASSWORD=$DH_PASSWORD lftp -f "$WORK/session.lftp"
}

# A dry run's new files (+) and removals (-), relative to the site's folder.
changes() {
  local line base=${DH_PATH##*/} root
  root=$(cd "$DIST" && pwd)
  while IFS= read -r line; do
    case "$line" in
      'get '*) line=${line##* file:}; echo "+ ${line#"$root"/}" ;;
      'rm -r '*) echo "- ${line#*/"$base"/}/" ;;
      'rm '*) echo "- ${line#*/"$base"/}" ;;
    esac
  done
}

test_run() {
  local listing line names='' plan files size added removed
  check
  signin
  listing=$(session <<< "cls -1a \"$DH_PATH/\"")
  while IFS= read -r line; do
    case "$line" in
      */./ | */../ | '') ;;
      */) line=${line%/}; names="$names ${line##*/}/" ;;
      *) names="$names ${line##*/}" ;;
    esac
  done <<< "$listing"
  plan=$(session <<< "mirror --reverse --delete --only-missing --dry-run $KEEP \"$DIST/\" \"$DH_PATH/\"" | changes)
  files=$(find "$DIST" -type f | wc -l | tr -d ' ')
  size=$(du -sm "$DIST" | cut -f1)
  added=$(grep -c '^+ ' <<< "$plan" || true)
  removed=$(grep -c '^- ' <<< "$plan" || true)
  {
    echo
    echo "The site's folder holds:$names"
    echo
    echo "An upload of this build ($files files, $size MB) would:"
    echo "  add $added files the site does not have yet,"
    echo "  upload the other $((files - added)) again, each swapped in whole,"
    echo "  remove $removed files the build no longer has."
    grep '^- ' <<< "$plan" || true
    grep '^+ ' <<< "$plan" | head -n 60 || true
    [ "$added" -le 60 ] || echo "+ ... and $((added - 60)) more"
    echo "DreamHost's own .well-known/ and .dh-diag stay as they are."
    echo 'This was a test: nothing on the site was changed.'
  } | tee "$WORK/report.txt"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    { echo '### Test: what an upload would change'; echo; echo '```'; cat "$WORK/report.txt"; echo '```'; } >> "$GITHUB_STEP_SUMMARY"
  fi
}

upload() {
  check
  signin
  echo 'Pass 1 of 3: every file but the pages'
  session <<< "mirror --reverse --transfer-all --parallel=4 --verbose=1 $NOT_PAGES $KEEP \"$DIST/\" \"$DH_PATH/\""
  echo 'Pass 2 of 3: the pages'
  session <<< "mirror --reverse --transfer-all --verbose=1 $PAGES $KEEP \"$DIST/\" \"$DH_PATH/\""
  echo 'Pass 3 of 3: removing what the site no longer has'
  session <<< "mirror --reverse --delete --only-missing --verbose=1 $KEEP \"$DIST/\" \"$DH_PATH/\""
  echo 'Uploaded.'
}

# The site's page must name this build's script, and the script must answer.
verify() {
  local js code=000 try
  js=$(grep -oE 'src="/assets/[^"]+\.js"' "$DIST/index.html" | head -n1 | sed -E 's/^src="//;s/"$//')
  [ -n "$js" ] || fail "No script found in $DIST/index.html"
  for try in 1 2 3 4 5 6; do
    code=$(curl -s -o "$WORK/live.html" -w '%{http_code}' -H 'Cache-Control: no-cache' "$SITE/?deploy=${GITHUB_RUN_ID:-$try}") || code=000
    if [ "$code" = 200 ] && grep -qF "$js" "$WORK/live.html"; then
      code=$(curl -s -o /dev/null -w '%{http_code}' "$SITE$js") || code=000
      if [ "$code" = 200 ]; then
        echo "$SITE serves this build: its page names $js, which answers 200."
        return 0
      fi
    fi
    [ "$try" -eq 6 ] || sleep "$VERIFY_WAIT"
  done
  fail "$SITE does not serve this build (last answer $code; looked for $js)"
}

case "${1:-}" in
  check) check ;;
  test) test_run ;;
  upload) upload ;;
  verify) verify ;;
  *) fail "Usage: $0 check|test|upload|verify" ;;
esac
