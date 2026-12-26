#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
local_tools="$PWD/.android-tools"
export JAVA_HOME="${JAVA_HOME:-$local_tools/jdk/Contents/Home}"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
if [[ -d "$local_tools/tools/android-15" ]]; then
  tools="$local_tools/tools/android-15"
  platform="$local_tools/platform/android-35/android.jar"
else
  tools="$sdk/build-tools/35.0.0"
  platform="$sdk/platforms/android-35/android.jar"
fi
export PATH="$JAVA_HOME/bin:$tools:$PATH"
out=android/build
mkdir -p "$out"
tmp=$(mktemp -d "$out/work.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{assets,res/drawable-nodpi,classes,dex}
cp dist/Banda-do-Oliver.html "$tmp/assets/"
cp dist/img/oliver-192.png "$tmp/res/drawable-nodpi/oliver.png"
aapt2 compile --dir "$tmp/res" -o "$tmp/resources.zip"
aapt2 link -I "$platform" --manifest android/AndroidManifest.xml \
  --version-name "$npm_package_version" --version-code "$(node -p 'const [a,b,c]=process.env.npm_package_version.split(".").map(Number); a*10000+b*100+c')" \
  -A "$tmp/assets" -o "$tmp/app.apk" "$tmp/resources.zip"
javac -source 8 -target 8 -bootclasspath "$platform" -d "$tmp/classes" android/MainActivity.java
d8 --release --min-api 26 --lib "$platform" --output "$tmp/dex" "$tmp"/classes/br/com/halan/bandadooliver/*.class
zip -qj "$tmp/app.apk" "$tmp/dex/classes.dex"
zipalign -f 4 "$tmp/app.apk" "$tmp/aligned.apk"
case "${1:-debug}" in
  release)
    key="$PWD/.android-signing/release.p12"
    password="$PWD/.android-signing/keystore.pass"
    if [[ ! -s "$key" || ! -s "$password" ]]; then
      echo "Assinatura de produção ausente. Confira a seção Android do README." >&2
      exit 1
    fi
    apk="$out/Banda-do-Oliver-$npm_package_version.apk"
    apksigner sign --ks "$key" --ks-key-alias oliver --ks-pass "file:$password" --out "$apk" "$tmp/aligned.apk"
    ;;
  debug)
    key="$local_tools/debug.keystore"
    if [[ ! -f "$key" ]]; then
      mkdir -p "$local_tools"
      keytool -genkeypair -keystore "$key" -alias androiddebugkey -keyalg RSA -keysize 2048 \
        -validity 10000 -storepass android -keypass android -dname "CN=Android Debug,O=Android,C=US"
    fi
    apk="$out/Banda-do-Oliver-$npm_package_version-debug.apk"
    apksigner sign --ks "$key" --ks-pass pass:android --out "$apk" "$tmp/aligned.apk"
    ;;
  *) exit 2 ;;
esac
apksigner verify --verbose --print-certs "$apk"
zipalign -c 4 "$apk"
unzip -p "$apk" assets/Banda-do-Oliver.html | cmp - dist/Banda-do-Oliver.html
echo "$apk"
