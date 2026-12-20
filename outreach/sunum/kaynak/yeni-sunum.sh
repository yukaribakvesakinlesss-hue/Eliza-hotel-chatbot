#!/usr/bin/env bash
# Kullanım: bash outreach/sunum/kaynak/yeni-sunum.sh <tr|en> <slug> "<OTEL ADI BÜYÜK HARF>"
# Çıktı: outreach/sunum/AXON-PMS-<slug>.pdf  (sha256 da yazdırılır, Gmail eki için)
set -euo pipefail
dil="$1"; slug="$2"; ad="$3"
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
cp -r "$here/$dil/." "$tmp/"
sed -i "s|__HOTEL__|$ad|" "$tmp/project/slides/cover.html"
out="$here/../AXON-PMS-$slug.pdf"
node "$here/render.js" "$tmp" "$out"
rm -rf "$tmp"
sha256sum "$out"
