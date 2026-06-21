# Sitecore Serialization — Well-Known IDs

## Template Item IDs (Sitecore system templates)

| Item type | Template ID |
|-----------|-------------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` |
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |

## Field IDs (shared fields on items)

### On Renderings

| Field name | ID |
|------------|-----|
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` |

### On Template Fields

| Field name | ID |
|------------|-----|
| Type | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |
| Source | `1eb8ae32-e190-44a6-968d-ed904c794ebf` |
| Title (display name) | `19a69332-a23e-4e70-8d16-b2640cb24cc8` |
| __Sortorder | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` |

### System Fields (on all items)

| Field name | ID |
|------------|-----|
| __Standard values | `f7d48a55-2158-4f02-9356-756654404f73` |
| __Base template | `12c33f3f-86c5-43a5-aeb4-5598cec45116` |
| __Created | `25bed78c-4957-4165-998a-ca1b52f67497` |

## Field Types (for Type field on template fields)

| Type value |
|------------|
| Single-Line Text |
| Rich Text |
| Image |
| Multilist |
| General Link |

## YAML Template: Template Item

```yaml
ID: "generated-uuid"
Parent: "parent-folder-id"
Template: "ab86861a-6030-46c5-b394-e8f99e8b87db"
Path: "/sitecore/templates/Project/BasicNextjs/MyComponent"
SharedFields: []
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## YAML Template: Field Item

```yaml
ID: "generated-uuid"
Parent: "data-section-id"
Template: "455a3e98-a627-4b40-8035-e683a0331ac7"
Path: "/sitecore/templates/Project/BasicNextjs/MyComponent/Data/title"
SharedFields:
- ID: "ab162cc0-dc80-4abf-8871-998ee5d7ba32"
  Hint: Type
  Value: "Single-Line Text"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## YAML Template: Rendering Item

```yaml
ID: "generated-uuid"
Parent: "rendering-folder-id"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/BasicNextjs/MyComponent"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: MyComponent
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/BasicNextjs/MyComponent"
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
