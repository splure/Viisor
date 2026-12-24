#!/bin/bash
# Makes the installer from dist/ (run viisor/build.sh first), and latest.json, which tells installed copies about it.
# Both go to .build/release and belong in the GitHub release with the tag v<version>.
set -eo pipefail
cd "$(dirname "$0")/.."
. viisor/env.sh
export VIISOR_BUILD="${VIISOR_BUILD:-$(cygpath -w "$PWD/dist")}"
pnpm run gulp vscode-win32-x64-inno-updater
pnpm run gulp vscode-win32-x64-user-setup
rm -rf .build/release
mkdir -p .build/release
node viisor/latest.cjs .build/win32-x64/user-setup/ViisorSetup.exe .build/release
