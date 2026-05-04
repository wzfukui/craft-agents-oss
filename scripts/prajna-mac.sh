#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

ARCH="${PRAJNA_ARCH:-arm64}"
case "$ARCH" in
  arm64) APP_DIR_NAME="mac-arm64" ;;
  x64) APP_DIR_NAME="mac" ;;
  *)
    echo "ERROR: unsupported PRAJNA_ARCH '$ARCH'. Use arm64 or x64."
    exit 1
    ;;
esac
APP_PATH="$ROOT_DIR/apps/electron/release/$APP_DIR_NAME/Prajna.app"

usage() {
  cat << EOF
Usage: scripts/prajna-mac.sh <command>

Commands:
  rebuild      Rebuild the packaged macOS app and release artifacts
  run          Open the latest packaged app
  rebuild-run  Rebuild, then open the packaged app

Environment:
  PRAJNA_ARCH  Build/run architecture, arm64 or x64 (default: arm64)
EOF
}

ensure_bun_on_path() {
  export PATH="$HOME/.bun/bin:$PATH"
  if ! command -v bun >/dev/null 2>&1; then
    echo "ERROR: bun was not found. Install Bun or add it to PATH."
    exit 1
  fi
}

ensure_ripgrep_dependency() {
  local rg_dest="$ROOT_DIR/node_modules/@vscode/ripgrep/bin/rg"
  if [ -x "$rg_dest" ]; then
    return
  fi

  if ! command -v rg >/dev/null 2>&1; then
    echo "ERROR: @vscode/ripgrep/bin/rg is missing and no system rg was found."
    echo "Install ripgrep or run: bun pm trust @vscode/ripgrep && bun install"
    exit 1
  fi

  echo "Seeding missing @vscode/ripgrep/bin/rg from system ripgrep..."
  mkdir -p "$(dirname "$rg_dest")"
  cp "$(command -v rg)" "$rg_dest"
  chmod +x "$rg_dest"
}

rebuild() {
  ensure_bun_on_path
  cd "$ROOT_DIR"
  bun install
  ensure_ripgrep_dependency
  bash apps/electron/scripts/build-dmg.sh "$ARCH"
}

run_app() {
  if [ ! -d "$APP_PATH" ]; then
    echo "ERROR: Prajna.app was not found at:"
    echo "  $APP_PATH"
    echo "Run: bun run prajna:rebuild"
    exit 1
  fi

  open "$APP_PATH"
}

case "${1:-}" in
  rebuild)
    rebuild
    ;;
  run)
    run_app
    ;;
  rebuild-run)
    rebuild
    run_app
    ;;
  -h|--help|help)
    usage
    ;;
  *)
    usage
    exit 1
    ;;
esac
