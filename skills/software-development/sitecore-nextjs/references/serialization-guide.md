# Sitecore Serialization YAML Structure (Content SDK v2.x)

## Module Config

Place at `authoring/items/<project-name>.module.json`:

```json
{
  "$schema": "../../.sitecore/schemas/ModuleFile.schema.json",
  "namespace": "Project.BasicNextjs",
  "items": {
    "path": "<project-name>",
    "includes": [
      {
        "name": "templates",
        "path": "/sitecore/templates/Project/BasicNextjs",
        "allowedPushOperations": "CreateUpdateAndDelete"
      },
      {
        "name": "renderings",
        "path": "/sitecore/Layout/Renderings/Project/BasicNextjs",
        "allowedPushOperations": "CreateUpdateAndDelete"
      },
      {
        "name": "placeholderSettings",
        "path": "/sitecore/Layout/Placeholder Settings/Project/BasicNextjs",
        "allowedPushOperations": "CreateUpdateAndDelete"
      }
    ]
  }
}
```

The `sitecore.json` at repo root references modules via:
```json
"modules": ["authoring/items/**/*.module.json"]
```

## Directory Layout

```
authoring/items/<project-name>/
├── templates/BasicNextjs/
│   ├── Card.yml                    # template item
│   ├── Card/
│   │   ├── Data.yml                # section item
│   │   └── Data/
│   │       ├── image.yml           # field item
│   │       ├── title.yml
│   │       └── description.yml
│   ...
└── renderings/BasicNextjs/
    ├── Card.yml                    # JSON rendering item
    ...
```

File path maps to Sitecore path. For include path `/sitecore/templates/Project/BasicNextjs`, an item at `/sitecore/templates/Project/BasicNextjs/Card/Data/image` becomes `templates/BasicNextjs/Card/Data/image.yml`.

## Template YAML

```yaml
ID: "<new-guid>"
Parent: "<template-folder-guid>"
Template: "ab86861a-6030-46c5-b394-e8f99e8b87db"
Path: "/sitecore/templates/Project/BasicNextjs/Card"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Section YAML

```yaml
ID: "<new-guid>"
Parent: "<template-guid>"
Template: "e269fbb5-3750-427a-9149-7aa950b49301"
Path: "/sitecore/templates/Project/BasicNextjs/Card/Data"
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

## Field YAML

```yaml
ID: "<new-guid>"
Parent: "<section-guid>"
Template: "455a3e98-a627-4b40-8035-e683a0331ac7"
Path: "/sitecore/templates/Project/BasicNextjs/Card/Data/title"
SharedFields:
- ID: "ab162cc0-dc80-4abf-8871-998ee5d7ba32"
  Hint: Type
  Value: "Single-Line Text"  # or "Rich Text", "Image", etc.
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

## JSON Rendering YAML

```yaml
ID: "<new-guid>"
Parent: "<rendering-folder-guid>"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/BasicNextjs/Card"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: Card                              # must match component-map key
- ID: "069a8361-b1cd-437c-8c32-a3be78941446"
  Hint: Placeholders
  Value: "{<placeholder-settings-guid>}"   # only for composite/parent components
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/BasicNextjs/Card"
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

The `Placeholders` field (`069a8361-b1cd-437c-8c32-a3be78941446`) links the rendering to its placeholder settings item. Omit for leaf components (children and standalone). Required for composite/parent components that render child items via `<Placeholder>`.

## Placeholder Settings YAML

Only needed for parent components that accept child items:

```yaml
ID: "<new-guid>"
Parent: "<placeholder-settings-folder-guid>"
Template: "5c547d4e-7111-4995-95b0-6b561751bf2e"
Path: "/sitecore/layout/Placeholder Settings/Project/BasicNextjs/parentname-items"
SharedFields:
- ID: "7256bdab-1fd2-49dd-b205-cb4873d2917c"
  Hint: Placeholder Key
  Value: "parentname-items"              # must match <Placeholder name="...">
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: |
    {<child-rendering-guid>}             # one per allowed child component
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Well-Known Template IDs

| Template | ID |
|----------|-----|
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |

## Well-Known Field IDs (on rendering items)

| Hint | ID | Used for |
|------|-----|----------|
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` | React component to render |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` | Which template creates datasource items |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` | Where datasource items live (e.g. `./Components`) |
| Placeholders | `069a8361-b1cd-437c-8c32-a3be78941446` | Links to placeholder settings for child components |

## Well-Known Field IDs (on placeholder settings)

| Hint | ID | Used for |
|------|-----|----------|
| Placeholder Key | `7256bdab-1fd2-49dd-b205-cb4873d2917c` | Matches `<Placeholder name="...">` |
| Allowed Controls | `e391b526-d0c5-439d-803e-17512eae6222` | Child rendering IDs (`{guid}` format, pipe-separated) |

## Generating UUIDs

```bash
python3 -c "import uuid; print(str(uuid.uuid4()).upper())"
```
