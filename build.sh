#!/usr/bin/env bash
# Сборка: dist/firefox, dist/chromium и zip-архивы. Требуется: bash, zip (python3 — для подстановки версии).
set -euo pipefail
cd "$(dirname "$0")"
V=$(cat VERSION)
rm -rf dist && mkdir -p dist
for T in firefox chromium; do
  mkdir -p "dist/$T"
  cp -r src/. "dist/$T/"
  sed "s/__VERSION__/$V/" "manifests/$T.json" > "dist/$T/manifest.json"
  cp docs/WIKI.md docs/WIKI_RU.md docs/WIKI_UZ.md docs/README.md docs/COMPATIBILITY.md docs/COMPATIBILITY_RU.md docs/COMPATIBILITY_UZ.md "dist/$T/"
  (cd "dist/$T" && zip -qr -X "../persdata-guard-$V-$T.zip" .)
done
cp "dist/persdata-guard-$V-firefox.zip" "dist/persdata-guard-$V-firefox.xpi"
echo "Готово: dist/persdata-guard-$V-firefox.zip (.xpi), dist/persdata-guard-$V-chromium.zip"
