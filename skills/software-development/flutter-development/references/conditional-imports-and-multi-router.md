# Flutter Web + Native Conditional Imports — Real Examples

## Drift Database

### File structure
```
lib/core/database/
  database_connection_stub.dart  # Stub (never executed)
  database_connection_io.dart    # Native SQLite via drift/native.dart
  database_connection_web.dart   # Web IndexedDB via drift/web.dart
  app_database.dart              # Imports one of the above conditionally
```

### app_database.dart (consumer)
```dart
import 'package:drift/drift.dart';
import 'package:hooks_riverpod/hooks_riverpod.dart';

import 'database_connection_stub.dart'
    if (dart.library.io) 'database_connection_io.dart'
    if (dart.library.html) 'database_connection_web.dart';

part 'app_database.g.dart';

@DriftDatabase(tables: [Users])
class AppDatabase extends _$AppDatabase {
  AppDatabase([QueryExecutor? executor])
    : super(executor ?? openDatabaseConnection('senoko.db'));
  // ...
}
```

Key: The `openDatabaseConnection` function is resolved at compile time. On web, it returns a `WebDatabase`. On native, a `NativeDatabase`. The `app_database.dart` file no longer imports `dart:io`, `sqlite3`, or `drift/native.dart` directly.

---

## Secure Storage

### File structure
```
lib/core/local_storage/
  platform_secure_storage.dart          # Abstract interface
  secure_storage_factory_stub.dart      # Stub
  secure_storage_factory_io.dart        # FlutterSecureStorage wrapper
  secure_storage_factory_web.dart       # window.localStorage wrapper
  secure_storage_provider.dart          # Riverpod provider
```

### PlatformSecureStorage (abstract interface)
```dart
abstract class PlatformSecureStorage {
  const PlatformSecureStorage();
  Future<void> write({required String key, required String value});
  Future<String?> read({required String key});
  Future<void> delete({required String key});
  Future<void> deleteAll();
}
```

### Web implementation (localStorage)
```dart
import 'dart:html' as html show window;
import 'platform_secure_storage.dart';

class WebPlatformSecureStorage extends PlatformSecureStorage {
  const WebPlatformSecureStorage();

  @override
  Future<void> write({required String key, required String value}) async {
    html.window.localStorage[key] = value;
  }

  @override
  Future<String?> read({required String key}) async {
    return html.window.localStorage[key];
  }

  @override
  Future<void> delete({required String key}) async {
    html.window.localStorage.remove(key);
  }

  @override
  Future<void> deleteAll() async {
    html.window.localStorage.clear();
  }
}

PlatformSecureStorage createPlatformSecureStorage() {
  return const WebPlatformSecureStorage();
}
```

### Native implementation (FlutterSecureStorage)
```dart
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'platform_secure_storage.dart';

class IoPlatformSecureStorage extends PlatformSecureStorage {
  const IoPlatformSecureStorage(this._storage);
  final FlutterSecureStorage _storage;

  @override
  Future<void> write({required String key, required String value}) =>
      _storage.write(key: key, value: value);
  // ... read, delete, deleteAll similarly
}

PlatformSecureStorage createPlatformSecureStorage() {
  return const IoPlatformSecureStorage(FlutterSecureStorage());
}
```

### Provider (consumer)
```dart
import 'platform_secure_storage.dart';
import 'secure_storage_factory_stub.dart'
    if (dart.library.io) 'secure_storage_factory_io.dart'
    if (dart.library.html) 'secure_storage_factory_web.dart';

@Riverpod(keepAlive: true)
PlatformSecureStorage secureStorage(Ref ref) {
  return createPlatformSecureStorage();
}

@Riverpod(keepAlive: true)
class SecureStorageService extends _$SecureStorageService {
  @override
  PlatformSecureStorage build() => ref.watch(secureStorageProvider);

  Future<void> write(String key, String value) =>
      state.write(key: key, value: value);
  Future<String?> read(String key) => state.read(key: key);
  // ...
}
```

---

## AutoRoute Multi-Router Pattern

When you have two `@AutoRouterConfig` classes in the same project:

### app_router.dart
```dart
// MUST import every @RoutePage() in the ENTIRE project
import 'package:senoko/features/about/presentation/pages/about_page.dart';
import 'package:senoko/features/admin/presentation/pages/admin_login_page.dart';
import 'package:senoko/features/admin/presentation/pages/customer_list_page.dart';
import 'package:senoko/features/auth/presentation/pages/forgot_password_page.dart';
import 'package:senoko/features/auth/presentation/pages/login_page.dart';
// ... every other page

part 'app_router.gr.dart';

@AutoRouterConfig(replaceInRouteName: 'Page,Route')
class AppRouter extends RootStackRouter {
  @override
  List<AutoRoute> get routes => [
    // Only list customer-facing routes
    AutoRoute(page: LoginRoute.page),
    AutoRoute(page: HomeRoute.page),
    // ...
  ];
}
```

### admin_router.dart
```dart
// ALSO must import every @RoutePage() in the ENTIRE project
// (same imports as app_router.dart)

part 'admin_router.gr.dart';

@AutoRouterConfig(replaceInRouteName: 'Page,Route')
class AdminRouter extends RootStackRouter {
  @override
  List<AutoRoute> get routes => [
    AutoRoute(page: AdminLoginRoute.page, initial: true),
    AutoRoute(page: CustomerListRoute.page),
    AutoRoute(page: HomeRoute.page),   // reuse customer pages
    AutoRoute(page: BillsRoute.page),
  ];
}
```

### Main entry points
```dart
// main.dart — customer app
final _appRouter = AppRouter();

// main_admin.dart — admin web portal
final _adminRouter = AdminRouter();
```

Build separately:
```bash
flutter build web                           # customer
flutter build web -t lib/main_admin.dart    # admin
```

### LSP false positives

The LSP may flag "ambiguous import" for route classes that exist in both `.gr.dart` files. This is a false positive — the Dart compiler handles identical classes in different part files. Build will succeed. In page files, import from only ONE router to minimize noise.
