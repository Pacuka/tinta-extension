#!/usr/bin/env bash
# Telepíthető ZIP a dist/ mappába (tesztek és dokumentáció nélkül).
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
mkdir -p dist
out="dist/tinta-bovitmeny-$version.zip"
rm -f "$out"
zip -qr "$out" manifest.json LICENSE.md PRIVACY.md icons fonts popup src
echo "$out"
