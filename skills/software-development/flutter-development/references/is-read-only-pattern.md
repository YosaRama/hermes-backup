# isReadOnly Pattern — Full Marketing Preferences Example

This file shows the complete `isReadOnly` implementation on the Senoko Energy
Marketing Preferences page. Use as a reference when applying `isReadOnly` to
any interactive page.

## Architecture

```
isReadOnlyProvider (global Riverpod StateProvider<bool>)
       ↓  ref.watch(isReadOnlyProvider)
  [Page build() method]
       ↓  pass isReadOnly down
  ┌─ Toggle tiles: labels grayed, switches → lock icons, onTap = null
  ├─ Save button: forced disabled + red notice text
  └─ Network layer: Dio interceptor blocks POST/PUT/DELETE
```

## Step-by-step

### 1. Provider (global, app-wide)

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

### 2. Import and read at top of build()

```dart
import 'package:senoko/core/providers/read_only_provider.dart';

@override
Widget build(BuildContext context) {
  final isReadOnly = ref.watch(isReadOnlyProvider);
  // ...
}
```

### 3. Pass down to child widgets

```dart
// Toggle callbacks become null when read-only:
onEmailPressed: isReadOnly ? null : _toggleEmail,
onSmsPressed: isReadOnly ? null : _toggleSms,

// Save button disabled + visual cue:
_SaveChangesBar(
  isEnabled: _hasChanges && !_isSaving && !isReadOnly,
  isReadOnly: isReadOnly,
  onSavePressed: _saveChanges,
),
```

### 4. Toggle tile — switch becomes lock icon

```dart
class _MarketingPreferenceTile extends StatelessWidget {
  final bool isReadOnly;
  final VoidCallback? onTap;  // nullable — null when read-only

  Widget build(BuildContext context) {
    return Row(
      children: [
        Text(label, style: TextStyle(
          color: isReadOnly ? textInactive : textDefault,
        )),
        if (isReadOnly)
          Icon(Icons.lock_outline, color: textInactive)
        else
          GestureDetector(onTap: onTap, child: switchWidget),
      ],
    );
  }
}
```

### 5. Save bar — disabled button + notice

```dart
class _SaveChangesBar extends StatelessWidget {
  final bool isEnabled;
  final bool isReadOnly;

  Widget build(BuildContext context) {
    return Column(
      children: [
        if (isReadOnly)
          Row(children: [
            Icon(Icons.visibility, color: errorColor),
            Text('Read-only — changes cannot be saved', style: errorStyle),
          ]),
        SenokoButton.primary(
          label: 'Save changes',
          isDisabled: !isEnabled || isReadOnly,
          onPressed: (isEnabled && !isReadOnly) ? onSavePressed : null,
        ),
      ],
    );
  }
}
```

### 6. Network safety net (api_client.dart)

```dart
class ApiClient {
  final bool Function()? isReadOnly;

  ApiClient({this.isReadOnly, ...}) {
    _dio.interceptors.add(InterceptorsWrapper(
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
    ));
  }
}

// Wire it:
final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(
    isReadOnly: () => ref.read(isReadOnlyProvider),
  );
});
```

## Quick reference: how to add to any page

```dart
// 1. Add import
import 'package:senoko/core/providers/read_only_provider.dart';

// 2. Watch at top of build()
final isReadOnly = ref.watch(isReadOnlyProvider);

// 3. Disable interactions
onPressed: isReadOnly ? null : handleAction,
onTap: isReadOnly ? null : handleTap,
enabled: isEnabled && !isReadOnly,

// 4. Visual cue (optional)
if (isReadOnly) Icon(Icons.lock, ...)
```
