#!/bin/sh
# Builds neonshell.exe from the Neonshell source next to this folder and puts it in the extension.
set -e
here="$(cd "$(dirname "$0")/.." && pwd)"
cd "${NEONSHELL_SOURCE:-$here/../neonshell}"
target="$(cygpath -m "$PWD/target/dist")"
sep="$(printf '\037')"
# As in Neonshell's own setup/build.sh: no runtime to install, and no paths of this PC inside.
export CARGO_ENCODED_RUSTFLAGS="-Ctarget-feature=+crt-static$sep--remap-path-prefix=$USERPROFILE\\.cargo=cargo$sep--remap-path-prefix=$(cygpath -w "$PWD")=neonshell$sep--remap-path-prefix=$target=target"
cargo build --release --locked --target-dir "$target" -p neonshell
mkdir -p "$here/extensions/neonshell/bin"
cp "$target/release/neonshell.exe" LICENSE "$here/extensions/neonshell/bin/"
