#!/bin/bash
# Gera o APK: copia os arquivos web para build-www e compila.
set -e
cd "$(dirname "$0")"
rm -rf build-www && mkdir build-www
cp ../index.html ../style.css ../icones.js ../app.js ../modulos.js ../modulos2.js ../icon.svg ../logo-mini.svg ../icon-192.png ../icon-512.png ../icon-maskable-512.png ../manifest.webmanifest build-www/
cp -r ../data build-www/
gradle assembleRelease "$@"
echo "APK: app/build/outputs/apk/release/app-release.apk"
