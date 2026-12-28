#!/usr/bin/env bash
#
# Rec App desktop app — installer for macOS.
#   curl -fsSL https://get.rec.tools/rec-app | bash
#
# Downloads from the latest GitHub release through a permanent /latest/download
# URL, so this script never calls api.github.com and never meets its 60 requests
# per hour limit for unauthenticated callers.
#
# Windows is not covered here: fetch the .msi from the releases page instead.
# Linux has no build: see "Not on Linux" in the README.

set -euo pipefail

REPO="rdcstarr/pake-rec-app"
BASE="https://github.com/${REPO}/releases/latest/download"
RELEASES="https://github.com/${REPO}/releases/latest"
OFFLINE="GitHub could not be reached. Check your connection and try again."

say()  { printf '\033[36m==\033[0m %s\n' "$*"; }
warn() { printf '\033[33m!!\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[31mxx\033[0m %s\n' "$*" >&2; exit 1; }

command -v curl >/dev/null 2>&1 || die "curl is required."

# The script is delivered on stdin, so nothing here may prompt.
if [ "$(id -u)" -eq 0 ]; then SUDO=""; else SUDO="sudo"; fi

os="$(uname -s)"
arch="$(uname -m)"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# GitHub answers /releases/latest with a redirect: to /releases/tag/<version>
# when a release exists, and to the bare /releases list when none does. That
# yields the published version without api.github.com and its 60 requests per
# hour — printed before anything is downloaded, because "it installed but I
# still have the old version" is otherwise invisible until the app is open.
published_version() {
  local latest
  latest="$(curl -sI --max-time 20 --proto '=https' -o /dev/null -w '%{redirect_url}' "$RELEASES")" || die "$OFFLINE"
  case "$latest" in
    */releases/tag/*) printf '%s' "${latest##*/}" ;;
    *) printf '' ;;
  esac
}

diagnose() {
  local asset="$1" latest
  latest="$(curl -sI --max-time 20 --proto '=https' -o /dev/null -w '%{redirect_url}' "$RELEASES")" || die "$OFFLINE"

  case "$latest" in
    */releases/tag/*)
      die "Release ${latest##*/} has no asset named ${asset} — nothing is published for ${os} ${arch}. See ${RELEASES}"
      ;;
    *)
      die "No release has been published yet. If a build is still running it will appear at ${RELEASES} when it finishes: https://github.com/${REPO}/actions"
      ;;
  esac
}

fetch() {
  curl -fL --proto '=https' --tlsv1.2 --speed-limit 1000 --speed-time 30 --progress-bar -o "$2" "$1" && return
  # 22 is an answer from GitHub that is an error, so the file is not there; any other is the connection.
  if [ $? -ne 22 ]; then die "The download stopped. Check your connection and try again."; fi
  diagnose "$(basename "$1")"
}

install_macos() {
  say "Downloading the .dmg"
  fetch "${BASE}/rec-app-macos-arm64.dmg" "${TMP}/rec-app.dmg"

  local mount app name
  mount="${TMP}/mnt"

  # Naming the mount point removes the need to parse hdiutil's output for it,
  # which is both fragile and the format Apple has started deprecating. Its
  # stderr is kept rather than shown: on a healthy run it is only the
  # deprecation notice, and on a failure it is the whole explanation.
  if ! hdiutil attach -nobrowse -readonly -mountpoint "$mount" "${TMP}/rec-app.dmg" >/dev/null 2>"${TMP}/attach.err"; then
    if [ -s "${TMP}/attach.err" ]; then cat "${TMP}/attach.err" >&2; fi
    die "Could not mount the disk image."
  fi
  [ -d "$mount" ] || die "Disk image mounted nowhere."

  app="$(find "$mount" -maxdepth 1 -name '*.app' -print -quit)"
  if [ -z "$app" ]; then hdiutil detach "$mount" -quiet >/dev/null 2>&1 || true; die "No .app inside the disk image."; fi
  name="$(basename "$app")"

  say "Copying ${name} to /Applications"
  rm -rf "/Applications/${name}" 2>/dev/null || $SUDO rm -rf "/Applications/${name}"
  cp -R "$app" /Applications/ 2>/dev/null || $SUDO cp -R "$app" /Applications/
  hdiutil detach "$mount" -quiet >/dev/null 2>&1 || true

  # The binary is not signed or notarised, so Gatekeeper would refuse it outright.
  xattr -dr com.apple.quarantine "/Applications/${name}" 2>/dev/null \
    || $SUDO xattr -dr com.apple.quarantine "/Applications/${name}" 2>/dev/null \
    || warn "Could not clear the quarantine flag — open the app with right-click → Open the first time."

  say "Installed. Open it from /Applications."
}

VERSION="$(published_version)"
if [ -z "$VERSION" ]; then
  die "No release has been published yet. If a build is still running it will appear at ${RELEASES} when it finishes: https://github.com/${REPO}/actions"
fi
say "Installing ${VERSION} for ${os} ${arch}"

case "$os" in
  Darwin)
    case "$arch" in
      arm64) install_macos ;;
      *) die "Only Apple Silicon builds are published; this Mac is ${arch}. See ${RELEASES}" ;;
    esac
    ;;
  *)
    die "No build for ${os}. On Windows, download the .msi from ${RELEASES}"
    ;;
esac

echo
say "Sign in with your Rec App email and password."
