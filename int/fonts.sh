#!/usr/bin/env bash
# Schriften auf die verwendeten Zeichen kürzen. Nach jeder Textänderung in ru/ar/zh/th neu ausführen.
# Quelle: github.com/google/fonts (OFL). Aufruf: bash fonts.sh <Ordner mit ru.ttf ar.ttf sc.ttf th-*.ttf>
set -e; D=${1:?Ordner}; A='U+20-7E,U+A0-FF,U+2010-2026,U+2066-2069,U+20AC'
sub(){ pyftsubset "$1" --text-file=src/i18n.mjs --unicodes="$A,$3" --layout-features='*' --flavor=woff2 --output-file="public/fonts/$2.woff2"; }
sub $D/ru.ttf ru U+400-45F,U+20BD & sub $D/ar.ttf ar U+600-6FF & sub $D/sc.ttf zh U+3000-3020,U+FF00-FF20,U+4E2D,U+56FD,U+5DF4,U+897F,U+7F8E,U+5FB7,U+6CF0,U+4FC4,U+7F57,U+65AF,U+8377,U+5170,U+FFE5 &
for w in Regular SemiBold ExtraBold; do sub $D/th-$w.ttf th-$w U+E00-E5B & done; wait; ls -la public/fonts
