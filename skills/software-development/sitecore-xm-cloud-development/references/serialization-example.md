# Serialization: Creating Sitecore Items via YAML

When using Approach 2 (serialization), you need:
1. A `.module.json` defining the namespace and paths
2. YAML item files under `authoring/items/<namespace>/`

## Module File Structure

```json
{
    "$schema": "../../.sitecore/schemas/ModuleFile.schema.json",
    "namespace": "Project.<your-project>",
    "items": {
        "includes": [
            {
                "name": "<project>.templates",
                "path": "/sitecore/templates/Project/<your-project>",
                "allowedPushOperations": "CreateUpdateAndDelete"
            },
            {
                "name": "<project>.renderings",
                "path": "/sitecore/Layout/Renderings/Project/<your-project>",
                "allowedPushOperations": "CreateUpdateAndDelete"
            },
            {
                "name": "<project>.placeholderSettings",
                "path": "/sitecore/Layout/Placeholder Settings/Project/<your-project>",
                "allowedPushOperations": "CreateUpdateAndDelete"
            }
        ]
    }
}
```

## YAML Item Format

### Datasource Template

```yaml
---
ID: "<generate-new-guid>"
Parent: "<parent-template-folder-id>"
Template: "AB86861A-6030-46C5-B394-E8F99E8B87DB"  # Standard Template
Path: /sitecore/templates/Project/<your-project>/ImageWithText
SharedFields:
- ID: "12C33F3F-86C5-43A5-AEB4-5598CEC45116"     # __Base template
  Hint: __Base template
  Type: TreelistEx
  Value: "{1930BBEB-7805-471A-A3BE-4858AC7CF696}"  # Standard template base
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25BED78C-4957-4165-998A-CA1B52F67497"   # __Created
      Hint: __Created
      Value: "<timestamp>"
```

### Template Field (e.g. "heading")

```yaml
---
ID: "<generate-new-guid>"
Parent: "<template-id>"
Template: "455A3E98-A890-4861-B5CF-B5F091DD451A"  # Template Field
Path: /sitecore/templates/Project/<your-project>/ImageWithText/Data/heading
SharedFields:
- ID: "AB162CC0-DC80-4ABF-8871-998EE5D7BA32"     # Type
  Hint: Type
  Value: "Single-Line Text"
- ID: "BA3F86A2-4A1C-4F78-B63D-91C2819C5D9A"     # Sortorder
  Hint: Sortorder
  Value: 100
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "B5E02AD9-D56F-4C41-A065-A133DB87BDEB"   # __Display name
      Hint: __Display name
      Value: heading
```

### JSON Rendering

```yaml
---
ID: "<generate-new-guid>"
Parent: "<rendering-folder-id>"
Template: "D05E3E4A-2FE5-44C5-96BD-894E34DA2116"  # JSON Rendering
Path: /sitecore/layout/Renderings/Project/<your-project>/ImageWithText
SharedFields:
- ID: "96835FC0-9AA0-45D4-9BD9-901E320DAF5F"     # ComponentName
  Hint: ComponentName
  Value: ImageWithText
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "B5E02AD9-D56F-4C41-A065-A133DB87BDEB"   # __Display name
      Hint: __Display name
      Value: ImageWithText
```

## Field Type Values

| Field Type          | Type field value      |
|--------------------|-----------------------|
| Single-Line Text   | Single-Line Text      |
| Rich Text          | Rich Text             |
| Image              | Image                 |
| Multi-Line Text    | Multi-Line Text       |
| Checklist          | Checklist             |
| Droplist           | Droplist              |
| General Link       | General Link          |
| Number             | Number                |
| Date               | Date                  |

## Push to CMS

```bash
dotnet sitecore ser push
```

## Pro Tips

- Use `dotnet sitecore ser pull` first to get existing item GUIDs (like the parent folder IDs)
- When creating new items, generate fresh GUIDs — never reuse existing ones
- The `Template` GUID values (like `AB86861A-6030-46C5-B394-E8F99E8B87DB` for Standard Template) are Sitecore system templates and are the same across all instances
- Field hint values are case-sensitive and must match Sitecore's internal names exactly
