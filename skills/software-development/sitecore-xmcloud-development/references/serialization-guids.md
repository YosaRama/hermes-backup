# Sitecore Serialization — Template and Field GUIDs

## Template GUIDs (use as `Template:` value in YAML)

| Item type | GUID |
|-----------|------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` |
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |
| Placeholder Settings | `5c547d4e-7111-4995-95b0-6b561751bf2e` |

## Field GUIDs (use as field ID in SharedFields)

| Field purpose | GUID |
|---------------|------|
| componentName (on rendering) | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| Datasource Template (on rendering) | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| Datasource Location (on rendering) | `b5b27af1-25ef-405c-87ce-369b3a004016` |
| Type (on template field) | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |
| Allowed Controls (on placeholder) | `e391b526-d0c5-439d-803e-17512eae6222` |
| __Sortorder | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` |
| __Standard values | `f7d48a55-2158-4f02-9356-756654404f73` |
| __Created | `25bed78c-4957-4165-998a-ca1b52f67497` |

## Project Folder GUIDs (common parent IDs)

| Folder | Example GUID (varies per instance) |
|--------|-------------------------------------|
| /sitecore/templates/Project | `a722122a-181d-4660-8b33-6a86d76f34f5` |
| /sitecore/layout/Renderings/Project | `1995806f-0a84-42b5-93b0-88f0e2ff872c` |
| /sitecore/layout/Placeholder Settings/Project | `f5f0fbe3-61ad-4967-a5d8-8d760331d6a1` |

Note: Project folder GUIDs are installation-specific. Use `dotnet sitecore ser pull` to get the correct IDs for your instance.

## YAML File Structure Example

**Template:**
```yaml
---
ID: "<uuid>"
Parent: "<parent-folder-id>"
Template: "ab86861a-6030-46c5-b394-e8f99e8b87db"
Path: "/sitecore/templates/Project/<site>/<category>/<Component>"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

**Template Section:**
```yaml
---
ID: "<uuid>"
Parent: "<template-id>"
Template: "e269fbb5-3750-427a-9149-7aa950b49301"
Path: "/sitecore/templates/Project/<site>/<category>/<Component>/Data"
SharedFields:
- ID: "ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e"
  Hint: __Sortorder
  Value: 100
Languages:
- Language: en
  ...
```

**Template Field:**
```yaml
---
ID: "<uuid>"
Parent: "<section-id>"
Template: "455a3e98-a627-4b40-8035-e683a0331ac7"
Path: "/sitecore/templates/Project/<site>/<category>/<Component>/Data/<fieldName>"
SharedFields:
- ID: "ab162cc0-dc80-4abf-8871-998ee5d7ba32"
  Hint: Type
  Value: "Single-Line Text"
- ID: "ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e"
  Hint: __Sortorder
  Value: 100
Languages:
- Language: en
  ...
```

**Rendering:**
```yaml
---
ID: "<uuid>"
Parent: "<rendering-folder-id>"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/<site>/<category>/<Component>"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: <Component>
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/<site>/<category>/<Component>"
- ID: "b5b27af1-25ef-405c-87ce-369b3a004016"
  Hint: Datasource Location
  Value: "./Components"
Languages:
- Language: en
  ...
```

**Placeholder Settings (headless-main):**
```yaml
---
ID: "<uuid>"
Parent: "<placeholder-folder-id>"
Template: "5c547d4e-7111-4995-95b0-6b561751bf2e"
Path: "/sitecore/layout/Placeholder Settings/Project/<site>/<category>/headless-main"
SharedFields:
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: "{<rendering-id-1>}|{<rendering-id-2>}"
Languages:
- Language: en
  ...
```
