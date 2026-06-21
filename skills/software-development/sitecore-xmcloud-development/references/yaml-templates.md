# YAML Templates for Sitecore Serialization

Copy-pasteable templates for each item type. Replace `___PLACEHOLDER___` values.

## Template (Data Template)

```yaml
---
ID: "___UUID___"
Parent: "___FOLDER_UUID___"
Template: "ab86861a-6030-46c5-b394-e8f99e8b87db"
Path: "/sitecore/templates/Project/___FOLDER___/___NAME___"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Section (Data Section)

```yaml
---
ID: "___UUID___"
Parent: "___TEMPLATE_UUID___"
Template: "e269fbb5-3750-427a-9149-7aa950b49301"
Path: "/sitecore/templates/Project/___FOLDER___/___NAME___/Data"
SharedFields:
- ID: "ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e"
  Hint: __Sortorder
  Value: 100
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Field (Single-Line Text)

```yaml
---
ID: "___UUID___"
Parent: "___SECTION_UUID___"
Template: "455a3e98-a627-4b40-8035-e683a0331ac7"
Path: "/sitecore/templates/Project/___FOLDER___/___NAME___/Data/___FIELDNAME___"
SharedFields:
- ID: "ab162cc0-dc80-4abf-8871-998ee5d7ba32"
  Hint: Type
  Value: "Single-Line Text"
- ID: "ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e"
  Hint: __Sortorder
  Value: 100
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Field (Rich Text)

Same as Single-Line Text but change `Type` value:

```yaml
  Value: "Rich Text"
```

## Field (Image)

Same as Single-Line Text but change `Type` value:

```yaml
  Value: "Image"
```

## JSON Rendering

```yaml
---
ID: "___UUID___"
Parent: "___RENDERING_FOLDER_UUID___"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/___FOLDER___/___NAME___"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: ___COMPONENT_MAP_KEY___
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/___FOLDER___/___NAME___"
- ID: "b5b27af1-25ef-405c-87ce-369b3a004016"
  Hint: Datasource Location
  Value: "./Components"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Placeholder Settings (headless-main)

```yaml
---
ID: "___UUID___"
Parent: "___PLACEHOLDER_FOLDER_UUID___"
Template: "5c547d4e-7111-4995-95b0-6b561751bf2e"
Path: "/sitecore/layout/Placeholder Settings/Project/___FOLDER___/headless-main"
SharedFields:
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: "{___RENDERING_ID_1___}|{___RENDERING_ID_2___}|{___RENDERING_ID_3___}"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Placeholder Values Reference

| Placeholder | Replace with |
|-------------|-------------|
| `___UUID___` | New UUID (use `uuidgen` or Python `uuid.uuid4()`) |
| `___FOLDER_UUID___` | Parent folder ID (from CMS or existing serialized item) |
| `___TEMPLATE_UUID___` | The template item's UUID |
| `___SECTION_UUID___` | The Data section's UUID |
| `___FIELDNAME___` | Field name (lowercase, matches component's `fields` interface) |
| `___NAME___` | Component name (PascalCase, matches component-map key) |
| `___FOLDER___` | Project subfolder name (e.g., `BasicNextjs`) |
| `___COMPONENT_MAP_KEY___` | Exact key used in component-map (usually equals `___NAME___`) |
| `___RENDERING_ID_N___` | UUID of the JSON Rendering item |
| `___RENDERING_FOLDER_UUID___` | UUID of the renderings folder |
| `___PLACEHOLDER_FOLDER_UUID___` | UUID of the placeholder settings folder |
