# Source this from Git Bash before running pnpm: `. neonshell/env.sh`
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# A Node.js and pnpm of the versions VS Code asks for, if they are not the installed ones.
[ -d "$root/.build/tools/node" ] && export PATH="$root/.build/tools/node:$PATH"
# To build with Spectre mitigation, install "MSVC Spectre-mitigated libs" and remove this line.
export ForceImportBeforeCppProps="$(cygpath -w "$root/neonshell/no-spectre.props")"
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
# Leaves out the server for SSH and WSL windows, which the desktop app does not contain.
export NEONSHELL_SKIP_REMOTE=1
# Packaging runs signtool.exe, which the Windows SDK does not put on PATH.
sdk="$(ls -d "/c/Program Files (x86)/Windows Kits/10/bin/"10.*/x64 2>/dev/null | sort -V | tail -1)"
[ -n "$sdk" ] && export PATH="$PATH:$sdk"
