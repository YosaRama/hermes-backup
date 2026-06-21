# Flutter Web Error Patterns & Resolutions

## "No Material widget found" — InkWell in MaterialApp.router builder

```
══╡ EXCEPTION CAUGHT BY WIDGETS LIBRARY ╞═══
No Material widget found.
_InkResponseStateWidget widgets require a Material widget ancestor
The relevant error-causing widget was: InkWell
```

**Root cause:** Widgets in `MaterialApp.router(builder: ...)` are OUTSIDE the internal `Material` widget. `InkWell` requires a `Material` ancestor.

**Fix:** Replace `InkWell` with `GestureDetector` (no Material dependency).

## "AutoRouter operation requested with a context that does not include an AutoRouter"

```
Uncaught (in promise) DartError: AutoRouter operation requested with a context
that does not include an AutoRouter.
```

**Root cause:** Calling `context.router` from a widget in the builder — above the AutoRouter tree.

**Fix:** Store router in a Riverpod provider:

```dart
final adminRouterProvider = Provider<RootStackRouter>((ref) {
  throw UnimplementedError('Must be overridden');
});
// In main(): adminRouterProvider.overrideWithValue(_adminRouter)
// In widget: ref.read(adminRouterProvider).replaceAll([...])
```

## "dart:ffi not available" — missing conditional imports

```
Error: Dart library 'dart:ffi' is not available on this platform.
Error: Type 'Pointer' not found.
```

**Fix:** Use conditional imports: `import 'stub.dart' if (dart.library.io) 'io.dart' if (dart.library.html) 'web.dart';`

## AutoRoute route name mismatches

- `RebatesFaqPage` → `RebatesFAQRoute` (not `RebatesFaqRoute`)
- `WebViewPage` → `WebViewRoute` (not `WebviewRoute`)
- Check with: `grep "class.*Route " lib/core/routes/*.gr.dart`

## AutoRoute needs `package:collection`

```
Error: Not a constant expression.
const ListEquality<Widget>().equals(actions, other.actions);
```

**Fix:** `import 'package:collection/collection.dart';` in the router file.

## Application types leak into router imports

```
Error: Type 'MorePremiseDetailsData' not found.
```

**Fix:** Import the model file even if it's in `application/` layer. AutoRoute-generated args reference constructor parameter types.

## Riverpod type change needs regeneration

After changing provider return type, run `dart run build_runner build --delete-conflicting-outputs`.
