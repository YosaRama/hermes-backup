---
name: flutter-platform-conditional-imports
description: "Use when adding web support to a Flutter project that uses mobile-only packages (Drift/SQLite, flutter_secure_storage, path_provider). Covers conditional imports, platform stubs, and AutoRoute dual-router setup."
version: 1.0.0
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [flutter, web, platform, conditional-imports, drift, secure-storage, autoroute]
---

# Flutter Platform Conditional Imports

## Overview

When adding web support to a Flutter app that uses mobile-only packages (Drift, flutter_secure_storage, path_provider), use conditional imports to provide platform-specific implementations at compile time. This avoids `dart:ffi` / `dart:io` compilation errors on web while keeping native functionality on mobile.

## When to Use

- Adding `flutter build web` support to an existing mobile-first Flutter app
- Any Flutter package that imports `dart:io`, `dart:ffi`, `package:drift/native.dart`, `package:path_provider`, or `package:flutter_secure_storage`
- Setting up a second Flutter entry point (e.g., admin web portal alongside customer mobile app)

## Conditional Import Pattern

### Step 1: Create the stub

```
lib/core/<feature>/<feature>_stub.dart
```

```dart
// Minimal stub — never invoked at runtime. Conditional imports select
// the correct implementation at compile time.
import 'package:drift/drift.dart' show LazyDatabase;

LazyDatabase openDatabaseConnection(String dbName) {
  throw UnsupportedError('No implementation for this platform.');
}
```

### Step 2: Create the native (IO) implementation

```
lib/core/<feature>/<feature>_io.dart
```

```dart
import 'dart:io';
import 'package:drift/drift.dart';
import 'package:drift/native.dart';
// ... other dart:io/dart:ffi imports ...

LazyDatabase openDatabaseConnection(String dbName) {
  return LazyDatabase(() async {
    // Native SQLite setup...
    return NativeDatabase.createInBackground(file);
  });
}
```

### Step 3: Create the web implementation

```
lib/core/<feature>/<feature>_web.dart
```

```dart
import 'package:drift/drift.dart';
import 'package:drift/web.dart';  // IndexedDB-backed, no FFI

LazyDatabase openDatabaseConnection(String dbName) {
  return LazyDatabase(() async => WebDatabase(dbName));
}
```

### Step 4: Import conditionally in the main file

```dart
// In the file that needs the platform-specific code:
import '<feature>_stub.dart'
    if (dart.library.io) '<feature>_io.dart'
    if (dart.library.html) '<feature>_web.dart';
```

The compiler selects exactly one implementation based on the target platform. On web, `dart:io` and `dart:ffi` are never loaded.

## Real Examples

### Drift Database

**Problem:** `app_database.dart` imported `dart:io`, `package:drift/native.dart`, `package:path_provider`, `package:sqlite3` — all fail on web.

**Solution:** 
- `database_connection_stub.dart` — declares `LazyDatabase openDatabaseConnection(String dbName)`
- `database_connection_io.dart` — native SQLite via `NativeDatabase.createInBackground`
- `database_connection_web.dart` — IndexedDB via `WebDatabase(dbName)`
- `app_database.dart` uses conditional import, `AppDatabase` constructor calls `openDatabaseConnection('senoko.db')`

### Secure Storage

**Problem:** `flutter_secure_storage` has no web implementation.

**Solution:**
- `platform_secure_storage.dart` — abstract class with `write/read/delete/deleteAll`
- `secure_storage_factory_io.dart` — wraps `FlutterSecureStorage`
- `secure_storage_factory_web.dart` — wraps `window.localStorage` (via `dart:html`)
- `secure_storage_provider.dart` — Riverpod provider that calls `createPlatformSecureStorage()` via conditional import

**Important:** `dart:html` is only importable on web. The conditional import ensures it's never loaded on native platforms.

**Riverpod integration:** Change the provider type from `FlutterSecureStorage` to your abstract class (`PlatformSecureStorage`). Run `dart run build_runner build` to regenerate `.g.dart` files. All callers that use `secureStorageServiceProvider.notifier` are unaffected — only the underlying implementation changes.

## Pitfalls

### Stale generated files
After changing the return type of a Riverpod provider (e.g., `FlutterSecureStorage` → `PlatformSecureStorage`), you MUST run `dart run build_runner build --delete-conflicting-outputs`. The `.g.dart` file will still reference the old type until regenerated.

### Don't create extra unused files
When experimenting, you might create files like `database_io.dart` that later get replaced by `database_connection_io.dart`. Delete the stale file immediately — even if nothing imports it, `flutter analyze` will flag errors in it.

### Stub file needs a function body
The Dart analyzer requires a function body even on the stub. Use `throw UnsupportedError(...)` — it will never execute because the conditional import selects a real implementation.

## AutoRoute Dual-Router Setup

When you have two entry points (`main.dart` and `main_admin.dart`) each with their own router, AutoRoute generates routes for ALL `@RoutePage()` annotated classes into EVERY router's part file. This means:

1. **Both routers must import ALL page files** — even pages they don't use in their route tree. The `.gr.dart` part file inherits imports from the parent router file and references every `@RoutePage()` class in the project.

2. **Generated route names may differ from expected** — AutoRoute applies its own naming conventions. `RebatesFaqPage` becomes `RebatesFAQRoute` (not `RebatesFaqRoute`), `WebViewPage` becomes `WebViewRoute`. Check the generated `.gr.dart` file if a route name is "undefined."

3. **Application-layer types leak into routers** — If a page constructor takes a custom model type (e.g., `MorePremiseDetailsData`), the generated route args class references it. The router file must import that model's file, even if it's in an `application/` layer.

4. **AutoRoute may need `package:collection`** — Generated route args use `ListEquality` for `==` and `hashCode`. Add `import 'package:collection/collection.dart';` to router files.

5. **Duplicate route classes are fine** — `app_router.gr.dart` and `admin_router.gr.dart` both generate identical route classes (e.g., `AboutRoute`). The Dart compiler handles this correctly — the LSP may show false-positive "ambiguous import" warnings. The actual build works.

## readOnly Pattern for Admin Impersonation

When building an admin portal that impersonates customers with read-only access:

```dart
// 1. Global provider
@Riverpod(keepAlive: true)
class IsReadOnly extends _$IsReadOnly {
  @override
  bool build() => false;
  void enable() => state = true;
  void disable() => state = false;
}

// 2. In every page that has write actions:
final isReadOnly = ref.watch(isReadOnlyProvider);

// 3. Disable interactive elements:
SenokoButton.primary(
  label: 'Save changes',
  isDisabled: !isEnabled || isReadOnly,
  onPressed: (isEnabled && !isReadOnly) ? onSavePressed : null,
);

// 4. Pass callbacks as null when read-only:
onEmailPressed: isReadOnly ? null : _toggleEmail,

// 5. Show visual indicator:
if (isReadOnly)
  Text('Read-only — changes cannot be saved', style: errorStyle),

// 6. Network-layer safety net in ApiClient Dio interceptor:
if (isReadOnly?.call() == true &&
    !['GET', 'HEAD', 'OPTIONS'].contains(options.method)) {
  handler.reject(DioException(...));
  return;
}
```

## Widget Placement in MaterialApp.router Builder

Widgets placed in the `builder` callback of `MaterialApp.router` are OUTSIDE both the `Material` widget tree and the `AutoRouter` widget tree. This means:

- **`InkWell` won't work** — no `Material` ancestor for ink splashes. Use `GestureDetector` instead.
- **`context.router` won't work** — no `AutoRouter` ancestor. Use a Riverpod provider that holds the router reference: `final adminRouterProvider = Provider<RootStackRouter>(...)` and call `router.replaceAll(...)` on it.
- **`showDialog` / `showModalBottomSheet` may work** — they use `Navigator.of(context)` which is available, but `showDialog` depends on `Material`. Test carefully.

## 500px Mobile Container for Web

To display a web app at mobile width (e.g., admin portal showing customer's mobile view):

```dart
MaterialApp.router(
  builder: (context, child) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 500),
        child: child!,
      ),
    );
  },
);
```

Wrap `child` directly (not inside a `Column`/`Expanded`) to avoid Material context issues.
