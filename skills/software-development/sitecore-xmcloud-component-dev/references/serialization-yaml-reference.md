# Sitecore Serialization YAML Reference

## Module Config (module.json)

```json
{
    "$schema": "../../.sitecore/schemas/ModuleFile.schema.json",
    "namespace": "Project.BasicNextjs",
    "items": {
        "path": "basic-nextjs",
        "includes": [
            {
                "name": "templates",
                "path": "/sitecore/templates/Project/senoko-energy-site/BasicNextjs",
                "allowedPushOperations": "CreateUpdateAndDelete"
            },
            {
                "name": "renderings",
                "path": "/sitecore/layout/Renderings/Project/senoko-energy-site/BasicNextjs",
                "allowedPushOperations": "CreateUpdateAndDelete"
            },
            {
                "name": "placeholderSettings",
                "path": "/sitecore/layout/Placeholder Settings/Project/senoko-energy-site/BasicNextjs",
                "allowedPushOperations": "CreateUpdateAndDelete"
            }
        ]
    }
}
```

The `includes[].path` defines which Sitecore paths this module owns. The `name` field maps to the subdirectory under the module's items path. The file path structure mirrors the Sitecore path relative to the include path.

**File → Sitecore path mapping example:**
- Module items path: `basic-nextjs`
- Include name: `templates`
- Include path: `/sitecore/templates/Project/senoko-energy-site/BasicNextjs`
- File: `templates/senoko-energy-site/BasicNextjs/Card.yml`
- Maps to: `/sitecore/templates/Project/senoko-energy-site/BasicNextjs/Card`

## Template YAML

Every template needs: the template item itself, a Data section, and one field per field definition.

### Template item (`Card.yml`)
```yaml
---
ID: "5F9822A2-49B4-4419-879F-B40AAF6DBC52"
Parent: "83170A1C-3E8A-41D7-A070-9C1A451BE4DF"
Template: "ab86861a-6030-46c5-b394-e8f99e8b87db"
Path: "/sitecore/templates/Project/senoko-energy-site/BasicNextjs/Card"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

### Data section (`Card/Data.yml`)
```yaml
---
ID: "04B4D9DF-983A-4990-AC3C-A67E6D942FB6"
Parent: "5F9822A2-49B4-4419-879F-B40AAF6DBC52"
Template: "e269fbb5-3750-427a-9149-7aa950b49301"
Path: "/sitecore/templates/Project/senoko-energy-site/BasicNextjs/Card/Data"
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

### Field definition (`Card/Data/title.yml`)
```yaml
---
ID: "01D1A998-F165-490F-97D0-73584F14FFF0"
Parent: "04B4D9DF-983A-4990-AC3C-A67E6D942FB6"
Template: "455a3e98-a627-4b40-8035-e683a0331ac7"
Path: "/sitecore/templates/Project/senoko-energy-site/BasicNextjs/Card/Data/title"
SharedFields:
- ID: "ab162cc0-dc80-4abf-8871-998ee5d7ba32"
  Hint: Type
  Value: "Single-Line Text"
- ID: "ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e"
  Hint: __Sortorder
  Value: 200
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Rendering YAML

```yaml
---
ID: "C2769C6B-A85F-4910-A24B-6A6C9800D18A"
Parent: "73109F0F-CCD6-4162-A542-997B60B611DA"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/senoko-energy-site/BasicNextjs/Card"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: Card
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/senoko-energy-site/BasicNextjs/Card"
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

## Placeholder Settings YAML

```yaml
---
ID: "C4BCF943-9F86-417F-8787-C7AF77E0BCE5"
Parent: "95F659A7-FAE1-4B5F-BC14-C0C2E5E1F903"
Template: "5c547d4e-7111-4995-95b0-6b561751bf2e"
Path: "/sitecore/layout/Placeholder Settings/Project/senoko-energy-site/BasicNextjs/headless-main"
SharedFields:
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: "{EFB56C6F-AD77-4CA0-8B45-2C2E0C9E567A}|{C2769C6B-A85F-4910-A24B-6A6C9800D18A}|{FD3627B6-FA56-4905-A9B9-482D3FDE01D8}"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Well-Known Template GUIDs

| Template | GUID | Notes |
|----------|------|-------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` | For category folders |
| Template (data template) | `ab86861a-6030-46c5-b394-e8f99e8b87db` | The actual data template |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` | Sections inside templates |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` | Individual fields |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` | Rendering definition |
| Placeholder Settings | `5c547d4e-7111-4995-95b0-6b561751bf2e` | Placeholder allowed controls |

## Well-Known Field GUIDs

| Field | GUID | Used On |
|-------|------|---------|
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` | Rendering |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` | Rendering |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` | Rendering |
| Type (field type) | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` | Template Field |
| Allowed Controls | `e391b526-d0c5-439d-803e-17512eae6222` | Placeholder Settings |
| __Sortorder | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` | Section, Field |
| __Standard values | `f7d48a55-2158-4f02-9356-756654404f73` | Template |
| __Base template | `12c33f3f-86c5-43a5-aeb4-5598cec45116` | Template |
| __Created | `25bed78c-4957-4165-998a-ca1b52f67497` | All items (language version) |

## Common Field Type Values

For the `Type` field (`ab162cc0-dc80-4abf-8871-998ee5d7ba32`):

| Type Value | Component SDK Type | Field Component |
|------------|-------------------|-----------------|
| `Single-Line Text` | `Field<string>` | `Text` |
| `Rich Text` | `Field<string>` | `RichText` |
| `Image` | `ImageField` | `Image` |
| `General Link` | `LinkField` | `Link` |
| `Number` | `Field<string>` | `Text` |
| `Date` | `Field<string>` | `Text` |
| `Checkbox` | `Field<string>` | `Text` |

## Dotnet CLI Quick Reference

```bash
# Auth (one-time, needs browser)
dotnet sitecore cloud login --allow-write
dotnet sitecore connect -n DEV --cm "https://xmc-..." --ref xmcloud --allow-write=true
dotnet sitecore env set-default -n DEV

# Sync
dotnet sitecore ser pull    # CMS → files
dotnet sitecore ser push    # files → CMS

# List projects/environments
dotnet sitecore cloud project list
dotnet sitecore cloud environment list --project-id <id>
```

## Pitfalls

### Module include path conflicts
If two modules overlap in their include paths (e.g., both cover `/sitecore/templates/Project/`), items can be cross-deleted. Use unique namespaces under Project (e.g., `senoko-energy-site/BasicNextjs` instead of just `BasicNextjs`).

### Folder items at include boundary
Folders at the exact include path (e.g., `BasicNextjs` when include is `/sitecore/templates/Project/BasicNextjs`) need their own YAML file at the boundary level. Use `templates/BasicNextjs.yml` (not `templates/BasicNextjs/BasicNextjs.yml`).

### Item ID conflicts with CCL module
If using the starter kits alongside a CCL module, use unique UUIDs for folder items. The CCL module cleans up orphaned items by ID, which can delete items from your module if they share IDs.
