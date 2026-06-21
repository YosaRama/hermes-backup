# Serialization Structure

## File Layout

```
authoring/items/
├── basic-nextjs.module.json              # Module config
└── basic-nextjs/
    ├── templates/
    │   └── senoko-energy-site/
    │       ├── senoko-energy-site.yml     # Site folder
    │       └── BasicNextjs/
    │           ├── BasicNextjs.yml        # Component category folder
    │           ├── Card.yml               # Template
    │           ├── Card/
    │           │   ├── Data.yml           # Section
    │           │   └── Data/
    │           │       ├── title.yml      # Field
    │           │       └── image.yml
    │           └── ...
    ├── renderings/
    │   └── senoko-energy-site/
    │       └── BasicNextjs/
    │           ├── Card.yml               # Rendering
    │           └── ...
    └── placeholderSettings/
        └── senoko-energy-site/
            └── BasicNextjs/
                └── headless-main.yml      # Allowed controls
```

## Common Template GUIDs

| Template | GUID |
|----------|------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` |
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |
| Placeholder Settings | `5c547d4e-7111-4995-95b0-6b561751bf2e` |

## Key Field GUIDs

| Field | GUID |
|-------|------|
| componentName (rendering) | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` |
| Type (template field) | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |
| Sortorder | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` |
| Allowed Controls | `e391b526-d0c5-439d-803e-17512eae6222` |

## Project Folder Parent GUIDs

| Folder | GUID |
|--------|------|
| /sitecore/templates/Project | `a722122a-181d-4660-8b33-6a86d76f34f5` |
| /sitecore/layout/Renderings/Project | `1995806f-0a84-42b5-93b0-88f0e2ff872c` |
| /sitecore/layout/Placeholder Settings/Project | `f5f0fbe3-61ad-4967-a5d8-8d760331d6a1` |

## Module Config Pattern

`authoring/items/basic-nextjs.module.json`:
```json
{
    "$schema": "../../.sitecore/schemas/ModuleFile.schema.json",
    "namespace": "SenokoEnergy.BasicNextjs",
    "items": {
        "path": "basic-nextjs",
        "includes": [
            {
                "name": "templates",
                "path": "/sitecore/templates/Project/senoko-energy-site/BasicNextjs"
            },
            {
                "name": "renderings",
                "path": "/sitecore/layout/Renderings/Project/senoko-energy-site/BasicNextjs"
            },
            {
                "name": "placeholderSettings",
                "path": "/sitecore/layout/Placeholder Settings/Project/senoko-energy-site/BasicNextjs"
            }
        ]
    }
}
```

## YAML Item Format

Every file starts with `---`. Required fields:
- `ID` — unique GUID
- `Parent` — GUID of parent item
- `Template` — template GUID this item uses
- `Path` — full Sitecore content path
- `SharedFields` — field values (by GUID)
- `Languages` — language versions with timestamps
