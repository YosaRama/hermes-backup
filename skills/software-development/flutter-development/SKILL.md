---
name: flutter-development
description: Flutter/Dart development patterns — conditional imports for web+mobile, platform channels, state management (Riverpod), routing (AutoRoute), local storage, testing.
version: 1.0.0
metadata:
  hermes:
    tags: [flutter, dart, mobile, web, riverpod, autoroute, drift]
---

# Flutter Development

## Overview

Proven patterns and pitfalls for Flutter/Dart projects targeting both mobile and web. Covers conditional imports, AutoRoute multi-router setup, Riverpod architecture, Drift database, and secure storage across platforms.

## Conditional Imports for Web + Native

When a Flutter project needs to run on both web and native (Android/iOS/desktop), packages that use `dart:ffi`, `dart:io`, or platform-specific APIs will break web compilation. The fix is **conditional imports** — Dart selects the right file at compile time based on available libraries.

> **Full code examples:** See `references/conditional-imports-and-multi-router.md` for complete Drift database, secure storage, and AutoRoute multi-router implementations from a real project.

### Pattern: Stub + Platform Implementations

```
lib/core/feature/
  feature_stub.dart       # Interface + throw-on-wrong-platform stub
  feature_io.dart         # Native implementation (dart:io, dart:ffi, path_provider, etc.)
  feature_web.dart        # Web implementation (dart:html, drift/web, etc.)
```

In the consumer file:
```dart
import 'feature_stub.dart'
    if (dart.library.io) 'feature_io.dart'
    if (dart.library.html) 'feature_web.dart';
```

The stub file contains a function/class with the same signature but a `throw UnsupportedError` body — it's never called, only there for the analyzer to see the type.

### Pitfall: Unconditional imports of native packages

If any file in the import chain imports `dart:ffi`, `dart:io`, or `package:sqlite3/...` without a `kIsWeb` guard or conditional import, the entire web build fails. Check for:
- `import 'dart:io';`
- `import 'package:path_provider/...';`
- `import 'package:sqlite3/...';`
- `import 'package:drift/native.dart';`
- `import 'package:flutter_secure_storage/...';`

### Verified working: Drift on Web

For Drift (SQLite ORM), the web backend is `drift/web.dart`'s `WebDatabase` (IndexedDB-backed). The native backend is `drift/native.dart`'s `NativeDatabase`.

**Web connection:**
```dart
import 'package:drift/drift.dart';
import 'package:drift/web.dart';

LazyDatabase openDatabaseConnection(String dbName) {
  return LazyDatabase(() async => WebDatabase(dbName));
}
```

**Native connection:**
```dart
import 'dart:io';
import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:sqlite3/sqlite3.dart';

LazyDatabase openDatabaseConnection(String dbName) {
  return LazyDatabase(() async {
    final dbFolder = await getApplicationSupportDirectory();
    final file = File(p.join(dbFolder.path, dbName));
    final cachebase = (await getTemporaryDirectory()).path;
    sqlite3.tempDirectory = cachebase;
    return NativeDatabase.createInBackground(file);
  });
}
```

### Verified working: Secure Storage on Web

`flutter_secure_storage` does NOT work on web. Replace with `dart:html`'s `window.localStorage`.

Define an abstract interface:
```dart
abstract class PlatformSecureStorage {
  Future<void> write({required String key, required String value});
  Future<String?> read({required String key});
  Future<void> delete({required String key});
  Future<void> deleteAll();
}
```

Web implementation uses `window.localStorage[key]`. The service class uses `PlatformSecureStorage` instead of `FlutterSecureStorage` directly. The provider uses the same conditional import pattern.

**Important:** localStorage tokens are visible in DevTools. This is NOT a security boundary — the backend must enforce authorization. localStorage is used only for session persistence across page refreshes.

---

## AutoRoute with Multiple Entry Points (Multi-Router)

### The Problem

When a Flutter project has multiple `@AutoRouterConfig` classes (e.g., `AppRouter` for customer app and `AdminRouter` for admin portal), the `auto_route_generator` generates route classes for **ALL** `@RoutePage()` annotations in the entire project into **EVERY** router's `.gr.dart` file.

This means:
- `app_router.gr.dart` contains routes for admin pages (AdminLoginPage, CustomerListPage) even though they're not in `AppRouter`'s route list.
- `admin_router.gr.dart` contains routes for customer auth pages (LoginPage, ForgotPasswordPage, etc.) even though they're not in `AdminRouter`'s route list.

### The Fix

**Every router file must import every page file** that has a `@RoutePage()` annotation anywhere in the project. Otherwise, the generated `.gr.dart` file references constructors from pages that aren't imported.

**Additionally**, if any page constructor takes parameters whose types come from the DLS package (e.g., `SenokoPremise`, custom enums like `PremisesContractState`), the router file must also import the DLS umbrella (`import 'package:xxx_dls/xxx_dls.dart';`). The generated route class exposes those types in its constructor, and since `.gr.dart` is `part of` the router file, it inherits the router's imports but not the page file's transitive imports.

```dart
// app_router.dart — must import ALL pages in the project
import 'package:senoko/features/admin/presentation/pages/admin_login_page.dart';
import 'package:senoko/features/admin/presentation/pages/customer_list_page.dart';
import 'package:senoko/features/auth/presentation/pages/login_page.dart';
// ... all other pages

part 'app_router.gr.dart';

@AutoRouterConfig(replaceInRouteName: 'Page,Route')
class AppRouter extends RootStackRouter {
  @override
  List<AutoRoute> get routes => [
    AutoRoute(page: LoginRoute.page),
    // Only list the routes this router actually uses
  ];
}
```

Same pattern in `admin_router.dart` — import all pages, list only admin routes.

### Duplicate Route Classes in LSP

The Dart LSP may show "ambiguous import" warnings when the same route class exists in both `.gr.dart` files. These are **false positives** — the Dart compiler handles identical classes in different part files correctly. Build will succeed.

When a page file (e.g., `home_page.dart`) needs route classes, import from only ONE router file — typically the customer-facing `app_router.dart` — to keep the LSP clean.

---

## Read-Only Mode / Impersonation Pattern

When building an admin/CustOps portal that lets staff impersonate customers with read-only access, use a global Riverpod flag that every interactive component checks.

### Provider

```dart
// lib/core/providers/read_only_provider.dart
@Riverpod(keepAlive: true)
class IsReadOnly extends _$IsReadOnly {
  @override
  bool build() => false;

  void enable() => state = true;
  void disable() => state = false;
}
```

### Pattern: Apply to any page in 3 steps

**Step 1 — Read the flag at the top of `build()`:**
```dart
final isReadOnly = ref.watch(isReadOnlyProvider);
```

**Step 2 — Pass it down to interactive widgets (callbacks become null when read-only):**
```dart
onEmailPressed: isReadOnly ? null : _toggleEmail,
onSavePressed: isReadOnly ? null : _saveChanges,
isEnabled: _hasChanges && !_isSaving && !isReadOnly,
```

**Step 3 — Each widget handles `isReadOnly` visually:**
- **Toggles/switches:** Replace with 🔒 lock icon, gray out label text
- **Save/submit buttons:** Force disabled + show "Read-only — changes cannot be saved" notice above the button
- **Text fields:** Set `readOnly: true`

### Network-layer safety net

Add a Dio interceptor that blocks POST/PUT/PATCH/DELETE when `isReadOnly` is true. This catches any UI gaps:

```dart
onRequest: (options, handler) {
  if (isReadOnly?.call() == true &&
      !['GET', 'HEAD', 'OPTIONS'].contains(options.method)) {
    handler.reject(DioException(
      requestOptions: options,
      type: DioExceptionType.cancel,
      message: 'Write operations are disabled in read-only mode.',
    ));
    return;
  }
  handler.next(options);
},
```

Wire it in the provider:
```dart
final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(
    isReadOnly: () => ref.read(isReadOnlyProvider),
  );
});
```

### Full example

See `references/is-read-only-pattern.md` for a complete implementation on a marketing preferences page (toggles + save button + network guard).

### Browser back button during impersonation

Use `PopScope` to intercept back navigation when `isReadOnly` is true:

```dart
PopScope(
  canPop: !ref.read(isReadOnlyProvider),
  onPopInvokedWithResult: (didPop, _) {
    if (!didPop) _showExitImpersonationDialog(context);
  },
  child: child,
);
```

---

## Multiple Entry Points: ProviderScope Setup

When a Flutter project has two `main()` functions (e.g., `main.dart` for customers and `main_admin.dart` for admin), each entry point **must set up its own ProviderScope overrides**. The admin entry point typically skips Firebase but still needs `SharedPreferences`:

```dart
// main_admin.dart
void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final sharedPrefs = await SharedPreferences.getInstance();
  runApp(
    ProviderScope(
      overrides: [
        sharedPreferencesProvider.overrideWithValue(sharedPrefs),
      ],
      child: const _AdminApp(),
    ),
  );
}
```

**Without this override**, `sharedPreferencesProvider` throws `UnimplementedError` at runtime — it expects the override. The same applies to any provider declared with a `throw UnimplementedError` body.

### Pitfall: Forgotten ProviderScope overrides

If the admin entry point crashes silently with a blank screen:
1. Check `sharedPreferencesProvider.overrideWithValue(...)` is set
2. Check `SecureStorageService` has a web implementation (via conditional imports)
3. Check `talkerProvider` resolves (it should — it's a simple singleton)

---

## Riverpod Architecture

### Pattern: Feature-based structure

```
lib/features/<name>/presentation/
  pages/          # @RoutePage() widgets
  controllers/    # @riverpod / @Riverpod(keepAlive: true) classes
  widgets/        # Reusable UI pieces
lib/core/
  network/
    api/          # ApiClient (Dio wrapper)
    services/     # Per-domain API services
    models/       # Request/response DTOs
  repositories/   # Business logic, session management
  providers/      # App-wide Riverpod providers
  database/       # Drift tables + database class
```

### Provider types

- **Functional providers** (`@riverpod`): For simple derived state or one-off async operations (e.g., `customerListControllerProvider`).
- **Notifier providers** (`@Riverpod(keepAlive: true)`): For mutable state with lifecycle methods (e.g., `AuthController`, `IsReadOnly`). Use `keepAlive: true` for app-wide singletons.
- **FutureProvider**: For async bootstrap that returns once (e.g., `authSessionBootstrapProvider` to check stored tokens on startup).

### State updates in notifiers

Riverpod notifiers use `state` directly:
```dart
@Riverpod(keepAlive: true)
class MyController extends _$MyController {
  @override
  AsyncValue<void> build() => const AsyncValue.data(null);

  Future<void> doSomething() async {
    state = const AsyncValue.loading();
    try {
      // ... work ...
      state = const AsyncValue.data(null);
    } catch (e, s) {
      state = AsyncValue.error(e, s);
    }
  }
}
```

---

## Debugging Config Loading (dart-define-from-file)

When a Flutter app uses `String.fromEnvironment('API_HOST')` with `--dart-define-from-file=lib/config/dev.json`, it's easy to accidentally ship a build that falls back to hardcoded defaults — no compile error, no crash, just silently wrong URLs. This section covers how to verify that dart-defines actually reached the compiled binary.

### Technique 1: Startup console log (adb logcat)

Add a `logConfig()` static method to your config class that prints every value at startup:

```dart
class Config {
  static const apiHost = String.fromEnvironment('API_HOST', defaultValue: 'https://fallback.example.com');
  // ...

  static void logConfig() {
    print('═══════ CONFIG ═══════');
    print('  API_HOST = $apiHost');
    print('  CHATBOT_URL = $chatbotUrl');
    print('═══════════════════════');
  }
}
```

Call it in `main()` **before** `runApp()`:

```dart
void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  Config.logConfig();  // ← appears in adb logcat
  // ...
  runApp(...);
}
```

View on a connected device: `adb logcat | grep CONFIG`

### Technique 2: In-page debug banner (visible to user)

Add a colored banner at the top of a key page (login page is ideal — it's the first screen users see):

```dart
class _DebugBanner extends StatelessWidget {
  Widget build(BuildContext context) {
    final isDefaultApi = Config.apiHost == 'https://fallback.example.com';
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      color: isDefaultApi ? Colors.orange.shade800 : Colors.green.shade700,
      child: Text(
        isDefaultApi ? '⚠️ DEFAULTS' : '✅ Config OK',
        style: const TextStyle(color: Colors.white, fontSize: 12),
      ),
    );
  }
}
```

Place it as the **first child** of the page's Column (NOT in MaterialApp.router builder Stack — see "Pitfall: Positioned widgets in builder Stack" above):

```dart
Column(children: [
  if (Config.isDebug) const _DebugBanner(),  // ← first child
  const SizedBox(height: 32),
  Image.asset('logo.png'),
  // ... rest of page
])
```

### Technique 3: Talker FAB for runtime log inspection

Add a FloatingActionButton that opens TalkerScreen so you can inspect logs at runtime without adb:

```dart
Scaffold(
  floatingActionButton: Config.isDebug
    ? FloatingActionButton(
        mini: true,
        backgroundColor: Colors.redAccent,
        onPressed: () {
          final talker = ref.read(talkerProvider);
          Navigator.push(context, MaterialPageRoute(
            builder: (_) => TalkerScreen(talker: talker),
          ));
        },
        child: const Icon(Icons.bug_report, color: Colors.white),
      )
    : null,
  // ...
)
```

### Why dart-defines might not load

| Cause | Check |
|-------|-------|
| Build command missing `--dart-define-from-file` | Verify `flutter build apk --flavor dev --dart-define-from-file=lib/config/dev.json` |
| Fastlane calling Gradle directly instead of `flutter build` | Fastfile lanes must use `sh("flutter build ...")`, not `gradle(task: ...)` |
| Config JSON file path wrong | File must exist at the path relative to project root |
| JSON file malformed | Must be valid JSON — no trailing commas, no comments |
| Wrong flavor selected | `--flavor dev` reads `dev.json`, `--flavor uat` reads `uat.json` — make sure they match |
| Build script uses wrong lane name | `scripts/build_android.sh uat apk` looks for `build_uat` lane — verify it exists in Fastfile |

### Technique 4: APK string verification (pre-install)

After building, verify dart-defines are baked into the APK without needing a device:

```bash
strings build/app/outputs/flutter-apk/app-uat-release.apk | grep 'azurewebsites'
```

If the correct API URL (e.g., `https://...azurewebsites.net`) appears, the dart-defines are baked in. If only the default (`https://senoko.com/api`) appears, the dart-defines were NOT applied — rebuild with `flutter clean` first.

This also works for verifying the debug banner text, chatbot URL, and any other compile-time string constant.

### Pitfall: Flutter build cache with --dart-define-from-file

**Flutter caches compiled kernel artifacts.** When you rebuild without cleaning, Flutter may reuse cached `.dill` files that still have the **old** `String.fromEnvironment()` constants — even if you pass a different `--dart-define-from-file` on the command line. The build succeeds, the APK is produced, but the wrong values are baked in.

**Symptom:** After updating config JSON or switching flavors, the app at runtime still uses old/default URLs. The `strings` verification (Technique 4 above) shows the old values.

**Fix:** Always run `flutter clean` before building when dart-defines change:

```bash
flutter clean && flutter build apk --flavor uat --dart-define-from-file=lib/config/uat.json
```

In Fastlane, add `flutter clean` as the first step in every build lane (see `flutter-fastlane-setup` skill for updated Fastfile pattern).

**When this matters most:**
- After switching build flavors (dev → uat → prod)
- After editing any config JSON file
- After pulling a branch that changed config files
- Before distributing any build to testers

### Verification workflow

1. Build with the script: `bash scripts/build_android.sh uat apk`
2. Check the Fastlane log to confirm `--dart-define-from-file=lib/config/uat.json` appears in the output
3. **Verify pre-install:** `strings build/app/outputs/flutter-apk/app-uat-release.apk | grep 'azurewebsites'` — correct URL should appear
4. Install APK on device
5. Open app → look at the banner on the login page (green = loaded, orange = defaults)
6. If orange, run `adb logcat | grep CONFIG` to see actual values
7. Tap the 🐛 FAB to inspect Talker logs for API errors

---

## Build & Verification

### Build commands

```bash
# Customer web app
flutter build web

# Admin web app (separate entry point)
flutter build web -t lib/main_admin.dart --output-dir=build/admin

# Code generation (Riverpod, Drift, AutoRoute)
dart run build_runner build
```

### Common build failures

| Symptom | Cause | Fix |
|---------|-------|-----|
| `dart:ffi not available on this platform` | Native-only package imported unconditionally | Use conditional imports (see above) |
| `Couldn't find constructor 'XxxPage'` in `.gr.dart` | Missing page import in router file | Import the page in the router's dart file |
| `Type 'SenokoPremise' not found` in `.gr.dart` | Page constructor uses a DLS type, but router file doesn't import DLS | Add `import 'package:xxx_dls/xxx_dls.dart';` to the router file — the generated `.gr.dart` is a `part of` the router and inherits all its imports |
| `Undefined name 'XxxRoute'` in router after adding a new page | The generated route class name differs from what you typed (AutoRoute derives names from the page class) | Check `router.gr.dart` for the actual generated class name. **Case sensitivity matters** — `class RebatesFAQPage` generates `RebatesFAQRoute`, not `RebatesFaqRoute`. Never guess route names; grep the `.gr.dart` file. |
| `Not a constant expression` / `Undefined class 'ListEquality'` in `.gr.dart` | Generated route args class uses `ListEquality<Widget>` from `package:collection` but router file doesn't import it | Add `import 'package:collection/collection.dart';` to the router file — the `.gr.dart` is a `part of` and inherits imports from its parent |
| `Too few positional arguments` on storage | Named vs positional param mismatch between abstract interface and service wrapper | `PlatformSecureStorage` uses named params (`{required String key, required String value}`) but `SecureStorageService` wraps them as positional (`write(String key, String value)`). When calling through the service, use positional; when calling the storage interface directly, use named. |
| `dart:html` not available | Web-only `dart:html` imported without `kIsWeb` guard | Wrap in `if (dart.library.html)` conditional import or use `import '...' if (dart.library.html) '...';` |

### Always verify after code gen changes

After modifying any file with `part '...g.dart'`:
```bash
dart run build_runner build
flutter build web          # verify customer
flutter build web -t lib/main_admin.dart  # verify admin
```

### After merging branches that add new pages

When a branch merge introduces new `@RoutePage()` classes:

1. **Find all new pages:** `grep -rn "@RoutePage" lib/` to list every annotated page in the project.
2. **Update every router file:** Add import lines for each new page to ALL router `.dart` files that have a `part '...gr.dart'` — even if those routes aren't in that router's route list. AutoRoute generates routes for every `@RoutePage` into every `.gr.dart`.
3. **Check for DLS types:** If new page constructors take DLS types as parameters (e.g., `SenokoPremise`, custom enums), add `import 'package:xxx_dls/xxx_dls.dart';` to the router file too — the generated route class references those types.
4. **Re-run build_runner:** `dart run build_runner build`
5. **Build both entry points:** Verify both `flutter build web` and `flutter build web -t lib/main_admin.dart` pass.

Skipping this workflow after a merge produces cryptic errors like `Type 'SenokoPremise' not found` in generated `.gr.dart` files.

---

## Merge Conflict Resolution in Flutter Widget Files

### Symptoms of a Bad Merge

When merging a feature branch with develop in Flutter widget files:

- Widgets appear **duplicated** (same button/component defined twice with slightly different implementations from each branch)
- A `]` closes a `children: [` list **too early**, leaving later children syntactically orphaned outside the list
- Widgets from one branch end up **nested inside** widgets from the other branch (e.g., `const SizedBox(...)` appears inside an `ElevatedButton` constructor after the `child:` parameter)
- `flutter analyze` reports syntax errors at mid-file lines (e.g., `Expected an identifier` at a line that looks fine in isolation)

### Fix Approach

1. **Read the entire merged file first** — never patch blind. The structural damage spans many lines.
2. **Identify the base branch** — use develop's code as the foundation (it has the newer API patterns: `showSenokoToast` over `SnackBar`, `dialogContext` over reusing `context`, updated widget signatures).
3. **Rewrite the file cleanly from scratch**, incorporating changes from both branches:
   - Keep develop's updated API usage
   - Wrap develop's widgets in the feature branch's guards (`if (!isReadOnly) ...`)
   - Add the feature branch's new widgets at the end
4. Run `flutter analyze` after the rewrite (not before — the merged file is already broken).

### Example: home_page.dart merge

A typical bad merge produces structure like:
```dart
ElevatedButton(
  onPressed: () => throw Exception('Something went wrong'),  // from develop
  child: const Text('Test Crashlytics'),
),
const SizedBox(height: 8),             // THIS IS INSIDE the next button!
ElevatedButton(                        // duplicate from feature branch
  style: ...,
  onPressed: () async { ... },        // 20+ lines of duplicate handler
  child: const Text('Show FCM Token'),
),
],                                      // closes Column children too early
const SizedBox(height: 16),            // ORPHANED — not inside any list
```

**Fix:** Rewrite the entire `Column(children: [...])` block, placing all children in correct order with proper guards.

---

## Provider Type Migration: Test Impact

When changing a Riverpod provider's return type (e.g., `FlutterSecureStorage` → `PlatformSecureStorage`), all test files using `Mock<OldType>` break with `argument_type_not_assignable`.

### Fix checklist:
1. Search for `implements <OldType>` across all `test/` directories
2. Change mock class to implement the new type
3. Add the new type's import; remove the old type's import
4. Update variable declarations and constructor calls
5. Run `flutter analyze` — there may be test files from develop merges that didn't exist before

Example migration:
```diff
- import 'package:flutter_secure_storage/flutter_secure_storage.dart';
+ import 'package:senoko/core/local_storage/platform_secure_storage.dart';

- class MockFlutterSecureStorage extends Mock implements FlutterSecureStorage {}
+ class MockPlatformSecureStorage extends Mock implements PlatformSecureStorage {}

- late MockFlutterSecureStorage mockSecureStorage;
+ late MockPlatformSecureStorage mockSecureStorage;

- mockSecureStorage = MockFlutterSecureStorage();
+ mockSecureStorage = MockPlatformSecureStorage();
```

### Pitfall: Invisible Loading Screen

The default Flutter bootstrap pattern often uses `SizedBox.shrink()` as the loading placeholder:
```dart
home: const Scaffold(body: SizedBox.shrink()),
```
This renders a **completely blank white screen**. Users can't tell if the app is loading, crashed, or hung. **Always replace with a visible indicator:**
```dart
home: const Scaffold(
  body: Center(child: CircularProgressIndicator()),
),
```

### Pitfall: Admin Portal Login Bypass Pattern

When building an admin portal that depends on backend endpoints not yet built (see plan's Backend Action Items), implement a **development bypass login** that skips the auth API and navigates directly:

```dart
// In AdminLoginPage — bypass mode for development
Future<void> submitLogin() async {
  if (!canSubmit) return;
  dismissKeyboard();
  isSubmitting.value = true;

  // Simulate brief loading for UX
  await Future.delayed(const Duration(milliseconds: 500));

  if (!context.mounted) return;
  await context.router.replaceAll([const CustomerListRoute()]);
}
```

**Key points:**
- Add a visible warning label on the login form: "⚠ Bypass mode — any credentials work" so developers know it's a mock
- Keep the real `adminAuthController.login()` call commented nearby, ready to uncomment when the backend endpoint is available
- The impersonation flow also needs mock tokens — the `ImpersonationService` returns placeholder tokens that the `ImpersonationController` stores via `secureStorage` and `sharedPrefs`
- The bypass works because no real token validation happens; the app trusts whatever tokens are stored
- When backend is ready, uncomment the real API call and remove the warning label

### Pitfall: Admin Web Build Uses Wrong HTML

When building a web entry point with a custom `web/admin_index.html`, Flutter still copies `web/index.html` into the build output. The admin HTML has the correct `<title>` and meta tags; the default `index.html` does not.

**Fix in build script:**
```bash
# After flutter build web:
if [ -f build/admin/admin_index.html ]; then
  cp build/admin/admin_index.html build/admin/index.html
fi
```

**Critical:** Use `cp` (not `[ ! -f ... ]` conditional skip) — `index.html` already exists from the Flutter build, so you must **overwrite** it, not skip if it exists.

**Debugging blank pages on Flutter web:** `flutter build web` + `python3 -m http.server` + **headless/automated Chrome** = blank page (CanvasKit/Wasm renderer needs GPU-accelerated browser). Use `flutter run -d chrome` for local testing — that works. The build output is correct; the blank page is a headless browser limitation, not a code bug.

## Templates

- `templates/build_admin_web.sh` — Starter build script for Flutter web admin portals with custom HTML shell. Copies `admin_index.html` → `index.html` post-build.

### Pitfall: Stale Files from Refactoring

When replacing a conditional-import file (e.g., `database_io.dart` → `database_connection_io.dart`), the old file may remain on disk even though nothing imports it. `flutter analyze` will flag errors in the stale file. Either delete it or overwrite it with a comment-only stub.

**Find stale files:** `flutter analyze 2>&1 | grep "uri_does_not_exist\|undefined_class"`

### Pitfall: showDialog from MaterialApp.router builder context

Avoid calling `showDialog` from widgets rendered inside the `MaterialApp.router`'s `builder` closure. The builder context sits above the `Navigator` in the widget tree, so `showDialog` (which internally calls `Navigator.of(context)`) may fail with "No Material widget found" or "Navigator operation requested with a context that does not include a Navigator."

**Also note:** `InkWell` requires a `Material` ancestor. Inside the `builder` closure, the `Material` widget from `MaterialApp.router` is applied to `child` (the Navigator output), NOT to widgets placed directly in the builder. So `InkWell` in a banner/overlay inside the builder will throw "No Material widget found" even when `showDialog` isn't called.

**Fix — `InkWell` replacement:**
```dart
// ❌ Breaks: InkWell needs Material ancestor
InkWell(onTap: ..., child: ...)

// ✅ Works: GestureDetector has no Material requirement
GestureDetector(onTap: ..., child: ...)
```

**Pitfall: `Positioned` widgets in `builder` Stack are hidden behind page Scaffolds:**

When you add an overlay/banner via `Positioned(top: 0, ...)` inside a `Stack` in the `MaterialApp.router` builder, it renders **behind** any page's `Scaffold`, `SafeArea`, or full-screen widget. The Navigator places the route's widget as `child` in the builder, and a page `Scaffold` with a solid background color paints over everything in the Stack behind it. You won't see the overlay at all.

**Fix:** Put debug banners/overlays **inside the page body** — not in the MaterialApp builder. Add them as the first child of the page's `Column(children: [...])` or as a `floatingActionButton` on the page's `Scaffold`.

```dart
// ❌ Hidden behind page Scaffold — never visible
MaterialApp.router(
  builder: (context, child) => Stack(children: [
    child!,
    const Positioned(top: 0, child: DebugBanner()), // INVISIBLE
  ]),
)

// ✅ Visible — inside the page body
Scaffold(
  body: Column(children: [
    if (Config.isDebug) const DebugBanner(),  // FIRST child = visible
    const Logo(),
    const LoginForm(),
  ]),
)
```

**Pitfall: `FloatingActionButton` from `package:inspector` doesn't render outside its panel:**

The inspector package (`package:inspector/inspector.dart`) exports a custom `FloatingActionButton` widget. This widget only renders when inside an active `Inspector` tree. When used in a plain `Stack` or `Scaffold` without `Inspector(isPanelVisible: true)`, it produces nothing — no button, no error, just silence. Use Flutter's standard `FloatingActionButton` from `package:flutter/material.dart` instead. The two have the same constructor signature so the fix is just changing the import.

**Fix — navigation from builder context:**
```dart
// ❌ Breaks: context.router only works inside AutoRouter tree
context.router.replaceAll([const SomeRoute()])

// ✅ Store router in a Riverpod provider set in main_admin.dart
final adminRouterProvider = Provider<RootStackRouter>((ref) {
  throw UnimplementedError('Must be overridden');
});

// In main_admin.dart ProviderScope overrides:
adminRouterProvider.overrideWithValue(_adminRouter),

// In the builder widget: read from provider
final router = ref.read(adminRouterProvider);
await router.replaceAll([const SomeRoute()]);
```

**Fix — `Column` + `Expanded` wrapping Navigator child:**

Wrapping the `child` parameter of `MaterialApp.router`'s builder in `Column(children: [banner, Expanded(child: child)])` is safe — the `child` is the Navigator output, and `Expanded` inside `Column` lets it fill remaining space. Use `Stack` only if the banner should overlay (not push down) content, but `Positioned(top: 0)` will cover the page's AppBar.

---

## Related Skills

- `writing-plans` — Write implementation plans before coding
- `test-driven-development` — RED-GREEN-REFACTOR for Flutter tests
- `subagent-driven-development` — Delegate plan tasks to subagents
