#!/bin/bash
# Builds Neonshell IDE into dist/. Run from Git Bash; `--dev` skips minifying, which is quicker.
set -eo pipefail
cd "$(dirname "$0")/.."
. neonshell/env.sh
kind=vscode-win32-x64-min
[ "$1" = --dev ] && kind=vscode-win32-x64

[ -f extensions/neonshell/bin/neonshell.exe ] || sh neonshell/update-shell.sh
ELECTRON_SKIP_BINARY_DOWNLOAD=1 pnpm install --frozen-lockfile
pnpm run download-builtin-extensions
pnpm run gulp "$kind"
# VS Code's scripts put the result next to the source folder.
rm -rf dist
mv ../VSCode-win32-x64 dist
echo "Built dist/Neonshell IDE.exe"
