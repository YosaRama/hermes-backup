# Merge Fix: Senoko Energy feat-enable-flutter-web ← develop

## Context

Branch `feature/20-feat-enable-flutter-web` was merged with `develop`. The develop branch added 14+ new pages (MainShellRoute, DashboardTab, RewardsTab, MoreTab, PremisesDetails, Profile pages, Marketing, Chatbot, Contact), a new `SenokoToastHost` widget, and updated `showSenokoToast` / `dialogContext` patterns. The feature branch added admin portal pages and `PlatformSecureStorage` abstraction.

## Errors Encountered & Fixes

### 1. home_page.dart — Duplicate Widget Tree After Merge

**Error:**
```
riverpod_generator on lib/features/home/presentation/pages/home_page.dart:
  287:13: Expected an identifier.
  287:13: Expected to find ')'.
  278:13: Expected to find ')'.
```

**Root cause:** The merge algorithm placed develop's "Show FCM Token" button code INSIDE the feature branch's same button, creating nested/duplicate widgets. A `]` closed the `Column(children:)` list prematurely at line 278, leaving later children orphaned outside the list.

**Fix:** Rewrote the entire `home_page.dart` cleanly:
- Used develop's code as the base (newer API: `showSenokoToast` over `SnackBar`, `dialogContext` name)
- Wrapped develop's dev buttons in `if (!isReadOnly) ...[ ... ]`
- Kept the feature branch's exit-impersonation/logout buttons at the end

### 2. app_router.gr.dart / admin_router.gr.dart — Missing Types

**Error:**
```
lib/core/routes/admin_router.gr.dart:377:14: Error: Type 'SenokoPremise' not found.
lib/core/routes/admin_router.gr.dart:379:5: Error: Type 'PremisesContractState' not found.
lib/core/routes/app_router.gr.dart:72:20: Error: Couldn't find constructor 'BillsTabPage'.
```

**Root cause:** The develop merge added 14 new `@RoutePage()` classes. AutoRoute generates routes for ALL pages into EVERY router's `.gr.dart` file. The router files didn't import the new pages or the DLS package (`senoko_dls`).

**Fix:**
1. Added imports for all 22 `@RoutePage()` files to both `app_router.dart` and `admin_router.dart`
2. Added `import 'package:senoko_dls/senoko_dls.dart';` to both router files
3. Synced `app_router.dart`'s route tree to match develop's (MainShellRoute with tab children)
4. Updated admin impersonation navigation from `HomeRoute` to `MainShellRoute`

### 3. Test Files — Type Mismatch After Provider Migration

**Error:**
```
Error: The argument type 'MockFlutterSecureStorage' can't be assigned to the parameter type 'PlatformSecureStorage'.
```

**Fix:** Updated `MockFlutterSecureStorage` → `MockPlatformSecureStorage` in both `auth_repository_test.dart` and `biometric_login_repository_test.dart`, along with imports.

### 4. Stale File Leftover

`lib/core/database/database_io.dart` — intermediate experiment file left behind, not imported by anything. Replaced with comment stub.

### 5. Blank Screen on flutter run

`_BootstrapLoadingApp` used `SizedBox.shrink()` — invisible. Changed to `Center(child: CircularProgressIndicator())`.
