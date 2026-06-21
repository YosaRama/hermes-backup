---
name: flutter-fastlane-setup
description: "Set up Fastlane for Flutter mobile apps — Android keystore, iOS certs, build scripts, manual distribution."
version: 1.2.0
platforms: [linux, macos]
tags: [flutter, fastlane, android, ios, ci-cd, build]
---

# Flutter Fastlane Build & Distribution

## Overview

Set up Fastlane for a Flutter project to build signed Android AAB/APK and iOS IPA, with one-command convenience scripts and manual distribution instructions. Covers the common pitfalls: Ruby 3.3+ default gem conflicts, Flutter's non-standard build output paths, Gradle KTS keystore resolution, and auto-detecting JDK from Android Studio's bundled JBR.

## When to Use

- Setting up Fastlane for a new or existing Flutter project
- The project already has Android flavors (dev/uat/prod) configured in Gradle KTS
- Manual distribution (no CI yet) — build locally, upload to Play Console / TestFlight manually
- Linux dev environment with Android Studio installed (JDK auto-detection)

## Phase 1: Installation

### Ruby + Fastlane

On Ruby 3.3+, **use `gem install fastlane` directly** — NOT `bundle install`. Ruby 3.3+ ships many gems as "defaults" (base64, public_suffix, abbrev, rexml, etc.) and Bundler tries to install newer versions that conflict with the system defaults.

```bash
gem install fastlane
```

If `gem install fastlane` fails to compile native extensions (nkf, json), install `ruby-dev` first:
```bash
sudo apt install ruby-dev build-essential   # Linux
```

After install, add to PATH:
```bash
export PATH="$HOME/.local/share/gem/ruby/3.3.0/bin:$PATH"
```

### Java JDK

Flutter/Android Studio bundles a JDK in its JBR (JetBrains Runtime). Auto-detect in scripts:

```bash
if [ -d "/opt/android-studio-for-platform/jbr" ]; then
  export JAVA_HOME="/opt/android-studio-for-platform/jbr"
fi
export PATH="$JAVA_HOME/bin:$PATH"
```

### Android SDK

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
```

## Phase 2: Directory Structure

```
project/
├── Gemfile                    # gem "fastlane"
├── scripts/
│   ├── build_android.sh       # One-command: bash scripts/build_android.sh dev aab
│   └── build_ios.sh           # macOS only: bash scripts/build_ios.sh dev
├── android/
│   ├── fastlane/
│   │   ├── Appfile            # Package names per flavor
│   │   └── Fastfile           # Build + deploy lanes
│   ├── keystore/
│   │   └── senoko-release.keystore  # git-ignored
│   └── key.properties         # git-ignored, local credentials
├── ios/
│   └── fastlane/
│       ├── Appfile
│       └── Fastfile
└── docs/
    └── fastlane.md            # Setup, build, and manual upload instructions
```

## Phase 3: Android Keystore

### Generate keystore

```bash
keytool -genkey -v \
  -keystore android/keystore/senoko-release.keystore \
  -alias senoko-release \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=Company, OU=Mobile, O=Company, L=City, ST=State, C=SG"
```

### key.properties (git-ignored)

```properties
storePassword=YOUR_PASSWORD
keyPassword=YOUR_PASSWORD
keyAlias=senoko-release
storeFile=keystore/senoko-release.keystore
```

> **Critical path pitfall:** `storeFile` resolves relative to `android/` (the Gradle rootProject), NOT the project root. Use `keystore/senoko-release.keystore` (no `../` prefix).

### build.gradle.kts signing config

```kotlin
import java.util.Properties

val keystoreProperties = Properties()
val keystoreFile = rootProject.file("key.properties")
if (keystoreFile.exists()) {
    keystoreProperties.load(keystoreFile.inputStream())
}

android {
    signingConfigs {
        create("release") {
            if (keystoreFile.exists()) {
                keyAlias = keystoreProperties["keyAlias"] as String?
                keyPassword = keystoreProperties["keyPassword"] as String?
                storeFile = keystoreProperties["storeFile"]?.let { rootProject.file(it) }
                storePassword = keystoreProperties["storePassword"] as String?
            }
        }
    }
    buildTypes {
        release {
            signingConfig = if (keystoreFile.exists()) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")  // CI fallback
            }
        }
    }
}
```

## Phase 4: Fastfile Lanes

### Android Fastfile — Use `flutter build`, NOT raw `gradle`

**Critical: Always use `flutter build` commands, never raw `gradle` tasks.** The `flutter build` CLI passes `--dart-define` and `--dart-define-from-file` flags to the Dart compiler. Raw `gradle(task: "bundleDevRelease")` skips the Flutter toolchain, so `String.fromEnvironment()` in `Config` classes fall back to hardcoded defaults — wrong API URLs, empty chatbot URLs, wrong portal base URLs.

### Environment Config with `--dart-define-from-file`

Flutter supports loading all `--dart-define` flags from a JSON file in one flag:
```bash
flutter build appbundle --flavor dev --dart-define-from-file=lib/config/dev.json
```

Where `lib/config/dev.json` contains:
```json
{
  "API_HOST": "https://dev-api.example.com",
  "CHATBOT_URL": "https://chat.example.com/12345/",
  "PORTAL_BASE_URL": "https://dev-portal.example.com",
  "IS_DEBUG": true
}
```

Each flavor gets its own config file (`dev.json`, `uat.json`, `prod.json`). The Dart `Config` class reads them via `String.fromEnvironment('API_HOST')`.

### Fastfile with per-flavor config

```ruby
default_platform(:android)

platform :android do
  desc "Build dev APK"
  lane :build_dev do
    sh("cd ../.. && flutter clean")
    sh("cd ../.. && flutter build apk --flavor dev --dart-define-from-file=lib/config/dev.json")
  end

  desc "Build UAT APK"
  lane :build_uat do
    sh("cd ../.. && flutter clean")
    sh("cd ../.. && flutter build apk --flavor uat --dart-define-from-file=lib/config/uat.json")
  end

  desc "Build production APK"
  lane :build_prod_apk do
    sh("cd ../.. && flutter clean")
    sh("cd ../.. && flutter build apk --flavor prod --dart-define-from-file=lib/config/prod.json")
  end

  desc "Build dev AAB (for Play Console)"
  lane :build_dev_aab do
    sh("cd ../.. && flutter clean")
    sh("cd ../.. && flutter build appbundle --flavor dev --dart-define-from-file=lib/config/dev.json")
  end

  desc "Build UAT AAB"
  lane :build_uat_aab do
    sh("cd ../.. && flutter clean")
    sh("cd ../.. && flutter build appbundle --flavor uat --dart-define-from-file=lib/config/uat.json")
  end

  desc "Build production AAB"
  lane :build_prod_aab do
    sh("cd ../.. && flutter clean")
    sh("cd ../.. && flutter build appbundle --flavor prod --dart-define-from-file=lib/config/prod.json")
  end

  desc "Build DEV AAB and show manual Play Console upload instructions"
  lane :deploy_dev do
    build_dev_aab
    aab_path = Dir.glob("../../build/app/outputs/bundle/devRelease/*.aab").first
    if aab_path
      UI.success("AAB: #{aab_path}")
      # Print upload instructions...
    end
  end
end
```

> **Why `sh("cd ../.. && flutter build ...")`?** Fastlane runs from `android/`, but `flutter build` must run from the project root. The `sh(...)` runs in a subshell, so the `cd` doesn't affect Fastlane's working directory. The build output goes to `build/app/outputs/` at the project root — Fastlane finds it via `../../build/app/outputs/...`.

### What happens if you use raw `gradle` instead

If a Fastlane lane uses `gradle(task: "bundleDevRelease")` instead of `flutter build`:

- The Gradle build succeeds (APK/AAB is produced)
- But the app at runtime has **wrong config values** — `String.fromEnvironment('API_HOST')` gets its `defaultValue`, not the value from `dev.json`
- Symptoms: app launches but API calls fail (wrong URL), chatbot doesn't load (empty URL), portal links go to wrong environment
- The fix is invisible to Gradle — it builds fine, the bug is only visible at runtime

> **Critical path pitfall:** Flutter projects output builds to `build/app/outputs/` at the PROJECT ROOT, not `android/app/build/outputs/`. Fastlane runs from `android/`, so use `../../build/app/outputs/` to find the output.

## Phase 5: Build Script

The build script should auto-detect Java, Android SDK, and Fastlane PATH so the user doesn't need to export anything:

```bash
#!/bin/bash
set -euo pipefail

FLAVOR="${1:-prod}"
TYPE="${2:-aab}"

cd "$(dirname "$0")/.."

# Auto-detect Java from Android Studio JBR
if [ -z "${JAVA_HOME:-}" ]; then
  for jbr in "/opt/android-studio-for-platform/jbr" "$HOME/android-studio/jbr"; do
    if [ -d "$jbr" ]; then export JAVA_HOME="$jbr"; break; fi
  done
fi
[ -n "${JAVA_HOME:-}" ] && export PATH="$JAVA_HOME/bin:$PATH"

# Auto-detect Android SDK
if [ -z "${ANDROID_HOME:-}" ] && [ -d "$HOME/Android/Sdk" ]; then
  export ANDROID_HOME="$HOME/Android/Sdk"
  export ANDROID_SDK_ROOT="$ANDROID_HOME"
fi

# Auto-detect Fastlane
FASTLANE_BIN="$HOME/.local/share/gem/ruby/3.3.0/bin"
[ -d "$FASTLANE_BIN" ] && export PATH="$FASTLANE_BIN:$PATH"

cd android
fastlane "build_${FLAVOR}_${TYPE}" || fastlane "build_${FLAVOR}"
```

## Phase 6: Documentation

Write `docs/fastlane.md` covering:
1. One-time setup (Ruby, keystore, iOS signing)
2. Build commands per flavor
3. Step-by-step manual upload for Google Play Console (Internal Testing + Production)
4. Step-by-step manual upload for Apple TestFlight (Internal + External)
5. Troubleshooting (keystore path, version code, iOS macOS requirement)

## Templates

- `templates/build_android.sh` — Full build script with auto-detection of Java, Android SDK, and Fastlane. Handles all three flavors (dev/uat/prod) and both APK/AAB.

## Version Management (Google Play Console)

### versionCode vs versionName

Flutter's `pubspec.yaml` version string is dual-purpose:

```yaml
version: 1-snap-0.0.1+2
#        ^              ^
#        versionName    versionCode
```

| Field | Rules | Used by |
|-------|-------|---------|
| `versionCode` (after `+`) | Positive integer, MUST monotonically increase across tracks | Google Play — determines which build is newer |
| `versionName` (before `+`) | Any string, cosmetic only, no semantic rules | User-facing — visible on Play Store listing |

You can use any versionName scheme: `1-snap-0.0.1`, `2026.06.19-dev`, `banana-build`, etc. Google Play does not enforce semver.

### Replacing builds on Internal Testing (same versionCode)

During rapid development, you can upload a new AAB to Internal Testing **without incrementing versionCode**. Google Play allows replacing the artifact on the same track:

**Play Console steps:**
1. Go to https://play.google.com/console → select app → Testing → Internal testing
2. Click **"Create new release"**
3. Upload the new AAB (same versionCode)
4. Play Console shows: "You've already added artifact X. Uploading will replace it."
5. Fill release name + notes → Review → Start rollout

Testers get the updated build automatically (or pull from Play Store listing).

**Limitation:** Same versionCode cannot exist on two different tracks. It only replaces on the same track. When promoting to Closed Testing or Production, you must increment versionCode.

### Fastlane `replace_dev` lane

A dedicated lane for rebuild-and-replace workflow. Builds the AAB (same versionCode) and prints concise replacement instructions:

```ruby
desc "Rebuild DEV AAB and show replace-instructions (same versionCode, no bump)"
lane :replace_dev do
  build_dev_aab
  aab_path = Dir.glob("../../build/app/outputs/bundle/devRelease/*.aab").first
  if aab_path
    UI.success("DEV AAB rebuilt! (same versionCode — replaces existing)")
    UI.message("1. https://play.google.com/console")
    UI.message("2. Select app → Testing → Internal testing")
    UI.message("3. Click 'Create new release'")
    UI.message("4. Upload: #{aab_path}")
    UI.message("5. Click 'Review' → 'Start rollout to Internal testing'")
  end
end
```

**Contrast with `deploy_dev`:** `deploy_dev` assumes version bump (release checklist reminds about versionCode); `replace_dev` explicitly says no bump needed. Use `replace_dev` during active iteration, `deploy_dev` when promoting.

### Production version strategy

Production builds should jump to a clean round number to leave room for pre-release builds:

```
1-snap-0.0.1+2    # snapshot
1-snap-0.0.2+3    # snapshot
1.0.0-beta+4       # beta
1.0.0+100          # production (jump to safe number)
```

Gaps in versionCode are fine — Google Play only checks monotonic increase.

## Common Pitfalls

| Symptom | Cause | Fix |
|---------|-------|-----|
| Symptom | Cause | Fix |
|---------|-------|-----|
| App builds fine but API calls fail / chatbot empty / wrong URLs at runtime | `gradle(task:)` used instead of `flutter build` — `--dart-define-from-file` not passed | Replace `gradle(task: "bundleDevRelease")` with `sh("cd ../.. && flutter build appbundle --flavor dev --dart-define-from-file=lib/config/dev.json")` |
| Same wrong-URL symptom, but Fastlane IS using `flutter build` with correct `--dart-define-from-file` | Flutter build cache reuses old compiled artifacts with stale `String.fromEnvironment()` constants | Add `flutter clean` as the first step in every build lane. Verify post-build: `strings build/app/outputs/flutter-apk/app-uat-release.apk | grep 'azurewebsites'` — correct URL should appear, not the default |
| `bundle install` fails with `public_suffix`/`base64` errors | Ruby 3.3+ default gem conflicts | Use `gem install fastlane` instead |
| `gem install fastlane` fails compiling nkf | Missing `ruby-dev` headers | `sudo apt install ruby-dev build-essential` |
| `validateSigningRelease FAILED: Keystore file not found` | `storeFile` path resolution wrong in Gradle KTS | `rootProject.file("keystore/x.keystore")` resolves relative to `android/` not project root |
| AAB not found after build | Looking in `android/app/build/` | Flutter outputs to `build/app/outputs/` at project root |
| `keytool: command not found` | JDK not in PATH | Export `JAVA_HOME=/opt/android-studio-for-platform/jbr` |
| Fastlane warns about Gemfile | Gemfile exists but using `gem install` | Harmless — add `opt_out_usage` to Fastfile to suppress |

## .gitignore

```
# Fastlane
**/fastlane/report.xml
**/fastlane/Preview.html
**/fastlane/screenshots
**/fastlane/test_output

# Android signing
android/keystore/*.keystore
android/key.properties

# iOS build artifacts
ios/build/
```
