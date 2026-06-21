#!/bin/bash
# ──────────────────────────────────────────────────────────────────
# build_android.sh — Build Flutter Android App (Fastlane wrapper)
#
# Usage:
#   bash scripts/build_android.sh [dev|uat|prod] [apk|aab]
#
# Auto-detects Java from Android Studio JBR and Android SDK from ~/Android/Sdk.
# ──────────────────────────────────────────────────────────────────

set -euo pipefail

FLAVOR="${1:-prod}"
TYPE="${2:-aab}"

cd "$(dirname "$0")/.."

# ── Auto-detect Java (Android Studio bundled JBR) ────────────────
if [ -z "${JAVA_HOME:-}" ]; then
  if [ -d "/opt/android-studio-for-platform/jbr" ]; then
    export JAVA_HOME="/opt/android-studio-for-platform/jbr"
  elif [ -d "$HOME/android-studio/jbr" ]; then
    export JAVA_HOME="$HOME/android-studio/jbr"
  fi
fi
if [ -n "${JAVA_HOME:-}" ]; then
  export PATH="$JAVA_HOME/bin:$PATH"
fi

# ── Auto-detect Android SDK ──────────────────────────────────────
if [ -z "${ANDROID_HOME:-}" ]; then
  if [ -d "$HOME/Android/Sdk" ]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
  fi
fi
if [ -n "${ANDROID_HOME:-}" ]; then
  export ANDROID_SDK_ROOT="$ANDROID_HOME"
  export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
fi

# ── Ensure Fastlane is in PATH ───────────────────────────────────
FASTLANE_BIN="$HOME/.local/share/gem/ruby/3.3.0/bin"
if [ -d "$FASTLANE_BIN" ] && [[ ":$PATH:" != *":$FASTLANE_BIN:"* ]]; then
  export PATH="$FASTLANE_BIN:$PATH"
fi

echo "🔨 Building Android — flavor: $FLAVOR, type: $TYPE"
echo "   JAVA_HOME: ${JAVA_HOME:-not set}"
echo "   ANDROID_HOME: ${ANDROID_HOME:-not set}"
echo ""

cd android

if [ "$TYPE" = "aab" ]; then
  LANE="build_${FLAVOR}_aab"
  bundle exec fastlane "$LANE" 2>/dev/null || fastlane "$LANE" 2>/dev/null || {
    echo "⚠️  Lane '$LANE' not found, falling back to build_prod_aab"
    bundle exec fastlane build_prod_aab 2>/dev/null || fastlane build_prod_aab
  }
else
  LANE="build_${FLAVOR}"
  bundle exec fastlane "$LANE" 2>/dev/null || fastlane "$LANE" 2>/dev/null || {
    echo "⚠️  Lane '$LANE' not found, falling back to build_prod_apk"
    bundle exec fastlane build_prod_apk 2>/dev/null || fastlane build_prod_apk
  }
fi

echo ""
echo "✅ Build complete."
echo "   APK: build/app/outputs/apk/$FLAVOR/release/"
echo "   AAB: build/app/outputs/bundle/$FLAVOR"Release"/"
