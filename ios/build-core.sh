#!/bin/bash
set -euo pipefail
export PATH="$HOME/.cargo/bin:$PATH"
case "$PLATFORM_NAME:$ARCHS" in
    iphoneos:arm64) target=aarch64-apple-ios ;;
    iphonesimulator:arm64) target=aarch64-apple-ios-sim ;;
    iphonesimulator:x86_64) target=x86_64-apple-ios ;;
    *) echo "Unsupported platform: $PLATFORM_NAME $ARCHS" >&2; exit 1 ;;
esac
cd "$SRCROOT/../core"
export CARGO_TARGET_DIR="$PROJECT_TEMP_DIR/rust"
export RUSTFLAGS="--remap-path-prefix=$HOME=/build"
profile=debug
if [[ "$CONFIGURATION" == Release ]]; then profile=release; fi
cargo rustc --locked --lib --crate-type staticlib --target "$target" --profile "${profile/debug/dev}"
cp "$CARGO_TARGET_DIR/$target/$profile/libbaka_core.a" "$TARGET_TEMP_DIR/libbaka_core.a"
