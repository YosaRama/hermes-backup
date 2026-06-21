# Sitecore Template & Field GUIDs

## Common Template IDs

| Template | GUID | Used For |
|----------|------|----------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` | Folders under `/sitecore/templates/Project/` |
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` | Data template items |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` | `Data` sections within templates |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` | Individual fields |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` | Rendering items under `/sitecore/layout/Renderings/` |
| Placeholder Settings | `5c547d4e-7111-4995-95b0-6b561751bf2e` | Placeholder settings items |

## Field Type Values (for Template Field items)

| Field Type String | Used With |
|-------------------|-----------|
| `"Single-Line Text"` | `Text` component, `Field<string>` |
| `"Rich Text"` | `RichText` component, `Field<string>` |
| `"Image"` | `Image` component, `ImageField` |
| `"General Link"` | `Link` component, `LinkField` |
| `"Checkbox"` | Boolean fields |
| `"Number"` | Numeric fields |

## Key SharedField GUIDs

### Rendering fields
| Field | GUID | Description |
|-------|------|-------------|
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` | Maps to component-map key |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` | Template for auto-created datasources |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` | Where datasources are stored (e.g., `./Components`) |

### Template field definition
| Field | GUID | Description |
|-------|------|-------------|
| Type | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` | Field type string |
| __Sortorder | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` | Display order |
| __Standard values | `f7d48a55-2158-4f02-9356-756654404f73` | Standard values item reference |

### Placeholder settings
| Field | GUID | Description |
|-------|------|-------------|
| Allowed Controls | `e391b526-d0c5-439d-803e-17512eae6222` | Pipe-separated rendering IDs |
| Placeholder Key | `7256bdab-1fd2-49dd-b205-cb4873d2917c` | Key used in AppPlaceholder |

## Project Folder IDs (installation-specific — pull to confirm)

These vary per installation. Pull from CMS or check existing serialized items:

| Path | Purpose |
|------|---------|
| `/sitecore/templates/Project` | Parent of template folders |
| `/sitecore/layout/Renderings/Project` | Parent of rendering folders |
| `/sitecore/layout/Placeholder Settings/Project` | Parent of placeholder folders |
