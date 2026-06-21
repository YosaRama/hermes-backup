# Sitecore Serialization Well-Known IDs

## Template Item IDs (for the `Template` field in YAML)

| Item type | Template ID |
|-----------|-------------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` |
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |
| Placeholder Settings | `a1f87aac-0e9f-462f-b00d-69e34305aea6` (check instance) |

## Rendering Shared Field IDs

| Field | ID |
|-------|-----|
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` |

## Template Field Shared Field IDs

| Field | ID |
|-------|-----|
| Type | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |
| __Standard values | `f7d48a55-2158-4f02-9356-756654404f73` |
| __Sortorder | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` |
| __Icon | `06d5295c-ed2f-4a54-9bf2-26228d113318` |
| __Base template | `12c33f3f-86c5-43a5-aeb4-5598cec45116` |

## Common Field Type Values (for `ab162cc0-dc80-4abf-8871-998ee5d7ba32`)

| Type value | Sitecore field type |
|-----------|-------------------|
| `Single-Line Text` | Single line text |
| `Rich Text` | Rich text editor |
| `Image` | Image selector |
| `General Link` | Link field |
| `Multilist` | Multi-select list |

## Language Block Template

Every YAML should include at minimum the `en` language:

```yaml
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## YAML File Structure

Every serialization YAML file MUST start with `---` on line 1:

```yaml
---
ID: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
Parent: "parent-guid"
Template: "template-guid"
Path: "/sitecore/full/item/path"
SharedFields:
- ID: "field-guid"
  Hint: FieldName
  Value: "field value"
Languages:
- Language: en
  ...
```
