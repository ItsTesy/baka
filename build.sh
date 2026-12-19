#!/usr/bin/env bash
# baka.apk from raw sdk tools and cargo-ndk
# BAKA_EMU=1 makes an emulator only apk in build/emu
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:-$HOME/Android/sdk}"
BT="$SDK/build-tools/36.0.0"
ANDROID_JAR="$SDK/platforms/android-36/android.jar"
JH="${JAVA_HOME:-/usr/lib/jvm/default}"
JAVA="$JH/bin/java"; JAVAC="$JH/bin/javac"; KEYTOOL="$JH/bin/keytool"
export ANDROID_NDK_HOME="${ANDROID_NDK_HOME:-$SDK/ndk/29.0.14206865}"
EMU="${BAKA_EMU:-0}"
OUT="build"
TARGET="target"
if [ "$EMU" = "1" ]; then OUT="build/emu"; TARGET="target/emu"; fi
SO_NAME="libbaka_core.so"
SO="$OUT/jniLibs/arm64-v8a/$SO_NAME"

for f in "$BT/aapt2" "$BT/zipalign" "$BT/lib/d8.jar" "$BT/lib/apksigner.jar" "$ANDROID_JAR" "$JAVAC"; do
  [ -e "$f" ] || { echo "missing $f" >&2; exit 1; }
done

VC=$(cat VERSION)
VN="0.$VC"
if [ "$EMU" = "1" ]; then VN="$VN-emu"; fi
echo ">> version $VN (code $VC)"

mkdir -p "$OUT"
find "$OUT" -mindepth 1 -maxdepth 1 ! -name jniLibs -exec rm -rf {} +
mkdir -p "$OUT/classes" "$OUT/dex" "$OUT/gen" "$OUT/stage/lib/arm64-v8a"

if [ "${SKIP_RUST:-0}" = "1" ]; then
  if [ ! -f "$SO" ] && [ -f "core/$TARGET/aarch64-linux-android/release/$SO_NAME" ]; then
    mkdir -p "$(dirname "$SO")"
    cp "core/$TARGET/aarch64-linux-android/release/$SO_NAME" "$SO"
  fi
  if [ -f "$SO" ]; then
    echo ">> SKIP_RUST=1: reusing $SO"
  else
    echo "!! no $SO_NAME, apk without core" >&2
  fi
else
  command -v cargo-ndk >/dev/null 2>&1 || PATH="$HOME/.cargo/bin:$PATH"
  command -v cargo-ndk >/dev/null 2>&1 || { echo "cargo-ndk not found" >&2; exit 1; }
  [ -d "$ANDROID_NDK_HOME/toolchains" ] || { echo "missing $ANDROID_NDK_HOME" >&2; exit 1; }
  echo ">> rust core (arm64-v8a)"
  (
    cd core
    export CARGO_ENCODED_RUSTFLAGS=$'-Clink-arg=-Wl,-z,max-page-size=16384\x1f'"--remap-path-prefix=$HOME=/build"
    features=()
    if [ "$EMU" = "1" ]; then
      export CARGO_TARGET_DIR="$TARGET"
      features=(--features emu)
    fi
    cargo ndk -t arm64-v8a --platform 33 -o "../$OUT/jniLibs" build --release "${features[@]}"
  )
  [ -f "$SO" ] || { echo "cargo-ndk did not produce $SO" >&2; exit 1; }
fi

echo ">> compile resources"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"

echo ">> link"
DEBUG=()
if [ "$EMU" = "1" ]; then DEBUG=(--debug-mode); fi
"$BT/aapt2" link -o "$OUT/app-unsigned.apk" -I "$ANDROID_JAR" \
  --manifest AndroidManifest.xml -A assets --java "$OUT/gen" \
  --min-sdk-version 33 --target-sdk-version 36 \
  --version-code "$VC" --version-name "$VN" "${DEBUG[@]}" "$OUT/res.zip"

echo ">> compile java"
"$JAVAC" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -classpath "$BT/core-lambda-stubs.jar" -Xlint:-options \
  -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java')

echo ">> dex"
"$JAVA" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release \
  --min-api 33 --lib "$ANDROID_JAR" --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

echo ">> add dex and native lib"
( cd "$OUT/dex" && zip -q "../app-unsigned.apk" classes.dex )
if [ -f "$SO" ]; then
  cp "$SO" "$OUT/stage/lib/arm64-v8a/$SO_NAME"
  ( cd "$OUT/stage" && zip -q -0 "../app-unsigned.apk" "lib/arm64-v8a/$SO_NAME" )
fi

echo ">> align"
"$BT/zipalign" -f -P 16 4 "$OUT/app-unsigned.apk" "$OUT/app-aligned.apk"

# own key so it never installs over the real app
if [ "$EMU" = "1" ]; then
  KS="dev/emu.keystore"
  [ -f "$KS" ] || "$KEYTOOL" -genkeypair -keystore "$KS" -storetype PKCS12 -alias emu -keyalg RSA -keysize 2048 \
    -validity 10950 -storepass android -keypass android -dname "CN=baka emu" >/dev/null 2>&1
  echo ">> sign (emulator key)"
  "$JAVA" -jar "$BT/lib/apksigner.jar" sign --ks "$KS" --ks-key-alias emu --ks-pass pass:android \
    --min-sdk-version 33 --out "$OUT/baka-emu.apk" "$OUT/app-aligned.apk"
  "$JAVA" -jar "$BT/lib/apksigner.jar" verify --min-sdk-version 33 "$OUT/baka-emu.apk"
  echo ">> done: $(pwd)/$OUT/baka-emu.apk ($VN, emulator only)"
  exit 0
fi

KS="release.keystore"; PF="keystore.pass"
if [ ! -f "$KS" ]; then
  [ ! -f "$PF" ] || { echo "keystore.pass but no release.keystore" >&2; exit 1; }
  echo ">> new release.keystore"
  ( umask 077; head -c 24 /dev/urandom | base64 | tr -d '\n=+/' > "$PF" )
  "$KEYTOOL" -genkeypair -keystore "$KS" -storetype PKCS12 -alias baka -keyalg RSA -keysize 4096 \
    -validity 10950 -storepass:file "$PF" -keypass:file "$PF" \
    -dname "CN=Baka" >/dev/null 2>&1
  chmod 600 "$KS"
fi
[ -f "$PF" ] || { echo "missing $PF" >&2; exit 1; }

echo ">> sign"
"$JAVA" -jar "$BT/lib/apksigner.jar" sign --ks "$KS" --ks-key-alias baka \
  --ks-pass "file:$PF" \
  --min-sdk-version 33 --out "$OUT/baka.apk" "$OUT/app-aligned.apk"
"$JAVA" -jar "$BT/lib/apksigner.jar" verify --min-sdk-version 33 "$OUT/baka.apk"

echo ">> done: $(pwd)/$OUT/baka.apk ($VN)"
