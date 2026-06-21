---
name: flutter-web-admin-portal
description: "Build a web-only admin portal in a Flutter app — separate entry point, read-only impersonation, web-compatible storage/DB."
version: 1.0.0
platforms: [web]
tags: [flutter, web, admin, impersonation, auto-route, riverpod, drift]
---

# Flutter Web Admin Portal (Multi-Entry-Point)

## Overview

Add a second Flutter entry point (`main_admin.dart`) for a web-only admin/CustOps portal within an existing mobile Flutter app. The admin portal reuses existing customer-facing pages wrapped in a read-only mode, with its own auth flow and route tree. Covers platform abstraction patterns (conditional imports for web-compatible Drift and secure storage), AutoRoute multi-router setup, and the `isReadOnly` Riverpod pattern.

## Architecture

```
main.dart (customer mobile + web)        main_admin.dart (web-only admin)
       ↓                                        ↓
  AppRouter (customer routes)            AdminRouter (admin + reused customer routes)
  - LoginPage                            - AdminLoginPage
  - MainShellRoute (tab shell)           - CustomerListPage
  - BillsPage, AboutPage...              - MainShellRoute (reused, read-only)
                                         - BillsPage (reused, read-only)
```

## Phase 1: Platform Abstraction

### Drift (local database)

Drift needs different backends per platform. Use conditional exports:

**`database_connection_stub.dart`** (never invoked, satisfies analyzer):
```dart
import 'package:drift/drift.dart' show LazyDatabase;
LazyDatabase openDatabaseConnection(String dbName) {
  throw UnsupportedError('No database implementation for this platform.');
}
```

**`database_connection_io.dart`** (Android/iOS/desktop):
```dart
import 'dart:io';
import 'package:drift/native.dart';
import 'package:path_provider/path_provider.dart';
import 'package:sqlite3/sqlite3.dart';

LazyDatabase openDatabaseConnection(String dbName) {
  return LazyDatabase(() async {
    final dbFolder = await getApplicationSupportDirectory();
    sqlite3.tempDirectory = (await getTemporaryDirectory()).path;
    return NativeDatabase.createInBackground(File(p.join(dbFolder.path, dbName)));
  });
}
```

**`database_connection_web.dart`** (web):
```dart
import 'package:drift/web.dart';
LazyDatabase openDatabaseConnection(String dbName) {
  return LazyDatabase(() async => WebDatabase(dbName));
}
```

**`app_database.dart`** — use conditional import:
```dart
import 'database_connection_stub.dart'
    if (dart.library.io) 'database_connection_io.dart'
    if (dart.library.html) 'database_connection_web.dart';

@DriftDatabase(tables: [Users])
class AppDatabase extends _$AppDatabase {
  AppDatabase([QueryExecutor? executor])
    : super(executor ?? openDatabaseConnection('senoko.db'));
}
```

### Secure Storage

Same pattern — abstract interface + platform factories:

**`platform_secure_storage.dart`**:
```dart
abstract class PlatformSecureStorage {
  Future<void> write({required String key, required String value});
  Future<String?> read({required String key});
  Future<void> delete({required String key});
  Future<void> deleteAll();
}
```

**`secure_storage_factory_io.dart`** — wraps `FlutterSecureStorage`
**`secure_storage_factory_web.dart`** — wraps `window.localStorage` from `dart:html`

Riverpod provider:
```dart
import 'secure_storage_factory_stub.dart'
    if (dart.library.io) 'secure_storage_factory_io.dart'
    if (dart.library.html) 'secure_storage_factory_web.dart';

@Riverpod(keepAlive: true)
PlatformSecureStorage secureStorage(Ref ref) => createPlatformSecureStorage();
```

> **Note:** `dart:html` is deprecated — prefer `package:web` for new code. For existing projects, `dart:html` + conditional imports is the pragmatic choice.

## Phase 2: AutoRoute Multi-Router

### Problem: Route Duplication

AutoRoute generates routes for ALL `@RoutePage()` annotations in the project into EVERY router's `.gr.dart` part file. Having two routers (`AppRouter` + `AdminRouter`) means both generated files contain ALL route classes.

**Solution:** Both routers must import all page files, even pages they don't use in their route tree. The generated route classes are identical — the Dart compiler handles duplicates from different part files.

```dart
// Both app_router.dart AND admin_router.dart need ALL page imports:
import 'package:senoko/features/about/presentation/pages/about_page.dart';
import 'package:senoko/features/admin/presentation/pages/admin_login_page.dart';
import 'package:senoko/features/auth/presentation/pages/login_page.dart';
// ... ALL @RoutePage-annotated pages ...
import 'package:collection/collection.dart'; // for ListEquality in generated code
import 'package:senoko_dls/senoko_dls.dart';   // for DLS types used by routes
```

### Admin Router

```dart
@AutoRouterConfig(replaceInRouteName: 'Page,Route')
class AdminRouter extends RootStackRouter {
  @override
  List<AutoRoute> get routes => [
    AutoRoute(page: AdminLoginRoute.page, initial: true),
    AutoRoute(page: CustomerListRoute.page),
    // Reuse customer pages for impersonation:
    AutoRoute(page: MainShellRoute.page, children: [
      AutoRoute(page: DashboardTabRoute.page, initial: true),
      AutoRoute(page: BillsPaymentsRoute.page),
      // ... other tabs
    ]),
    AutoRoute(page: BillDetailRoute.page),
    // ... other detail pages
  ];
}
```

### Entry Point

```dart
// main_admin.dart
void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final sharedPrefs = await SharedPreferences.getInstance();

  runApp(ProviderScope(
    overrides: [sharedPreferencesProvider.overrideWithValue(sharedPrefs)],
    child: MaterialApp.router(
      title: 'Admin Portal',
      routerConfig: AdminRouter().config(),
      // ...
    ),
  ));
}
```

Build: `flutter build web -t lib/main_admin.dart`

## Phase 3: Read-Only Impersonation

### Global Flag

```dart
// lib/core/providers/read_only_provider.dart
@Riverpod(keepAlive: true)
class IsReadOnly extends _$IsReadOnly {
  bool build() => false;
  void enable() => state = true;
  void disable() => state = false;
}
```

### Impersonation Flow

1. **Login bypass** (for dev): `AdminLoginPage` navigates directly to `CustomerListRoute` without calling auth API
2. **Customer list**: searchable list from mock API, each tile tappable
3. **Impersonate**: call `impersonationController.impersonate(userId)` → stores mock tokens → sets `isReadOnly = true` → navigate to `MainShellRoute`
4. **Exit**: `impersonationController.exitImpersonation()` → clears tokens → `isReadOnly = false` → navigate to `CustomerListRoute`

### Read-Only Banner

Must use `GestureDetector` NOT `InkWell` — the banner is rendered outside `MaterialApp`'s internal `Material` widget. Must use a Riverpod provider for navigation (not `context.router`) — the banner context is outside the AutoRouter widget tree.

```dart
class ReadOnlyBanner extends ConsumerWidget {
  Widget build(BuildContext context, WidgetRef ref) {
    final isReadOnly = ref.watch(isReadOnlyProvider);
    if (!isReadOnly) return const SizedBox.shrink();

    return Container(
      color: warningColor,
      child: Row(children: [
        Icon(Icons.visibility),
        Text('Read-only mode'),
        GestureDetector(  // NOT InkWell — no Material ancestor here
          onTap: () async {
            await ref.read(impersonationControllerProvider.notifier).exitImpersonation();
            final router = ref.read(adminRouterProvider); // Provider, not context.router
            await router.replaceAll([const CustomerListRoute()]);
          },
          child: Text('Back to customers'),
        ),
      ]),
    );
  }
}
```

### Disable Write Actions on Pages

On each page that needs read-only protection:

```dart
Widget build(BuildContext context, WidgetRef ref) {
  final isReadOnly = ref.watch(isReadOnlyProvider);

  // Pass to interactive widgets:
  onTogglePressed: isReadOnly ? null : _toggleValue,
  // Disable save buttons:
  isSaveEnabled: _hasChanges && !isReadOnly,
  // Gray out labels:
  style: isReadOnly ? inactiveStyle : activeStyle,
  // Replace switches with lock icons:
  if (isReadOnly) Icon(Icons.lock_outline) else ToggleSwitch(...)
}
```

### Network-Layer Safety Net

Add a Dio interceptor that blocks write requests:

```dart
_dio.interceptors.add(InterceptorsWrapper(
  onRequest: (options, handler) {
    if (isReadOnly?.call() == true &&
        !['GET', 'HEAD', 'OPTIONS'].contains(options.method)) {
      handler.reject(DioException(
        requestOptions: options,
        message: 'Write operations disabled in read-only mode.',
      ));
      return;
    }
    handler.next(options);
  },
));
```

## Common Pitfalls

| Symptom | Cause | Fix |
|---------|-------|-----|
| `No Material widget found` on `InkWell` | Widget rendered in MaterialApp `builder` — no Material ancestor | Use `GestureDetector` instead |
| `AutoRouter operation requested with a context that does not include an AutoRouter` | `context.router` called from builder wrapper (outside router tree) | Pass router via Riverpod `Provider<RootStackRouter>` |
| Route classes not found in router | Missing page imports in router file | Both routers need ALL page imports (AutoRoute generates routes for every `@RoutePage`) |
| `Not a constant expression` in generated router | Missing `package:collection/collection.dart` import (for `ListEquality`) | Add `import 'package:collection/collection.dart'` to router |
| `dart:ffi not available` on web | `sqlite3`/`drift/native.dart` imported unconditionally | Use conditional imports with `dart.library.io`/`dart.library.html` |
| `flutter_secure_storage` fails on web | No web implementation | Use `window.localStorage` via `dart:html` + conditional import |
