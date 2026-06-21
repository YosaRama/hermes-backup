# Placeholder Settings YAML — Field IDs & Templates

## Template IDs

| Item | Template ID |
|------|------------|
| Placeholder Settings | `5c547d4e-7111-4995-95b0-6b561751bf2e` |
| Template (for datasource templates) | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |

## Field IDs (SharedFields)

| Hint | ID |
|------|-----|
| Placeholder Key | `7256bdab-1fd2-49dd-b205-cb4873d2917c` |
| Allowed Controls | `e391b526-d0c5-439d-803e-17512eae6222` |
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| Placeholders | `069a8361-b1cd-437c-8c32-a3be78941446` |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` |
| Type (field type) | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |
| __Sortorder | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` |
| __Shared revision | `dbbbeca1-21c7-4906-9dd2-493c1efa59a2` |
| __Created | `25bed78c-4957-4165-998a-ca1b52f67497` |

## Placeholder Settings YAML Template

```yaml
---
ID: "<generate-new-guid>"
Parent: "<project-placeholder-settings-folder-id>"
Template: "5c547d4e-7111-4995-95b0-6b561751bf2e"
Path: "/sitecore/layout/Placeholder Settings/Project/<site>/<category>/<placeholder-key>"
SharedFields:
- ID: "7256bdab-1fd2-49dd-b205-cb4873d2917c"
  Hint: Placeholder Key
  Value: "<placeholder-key>"
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: |
    {<child-rendering-id>}
    {<another-child-rendering-id>}
- ID: "dbbbeca1-21c7-4906-9dd2-493c1efa59a2"
  Hint: __Shared revision
  Value: "<generate-new-guid>"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

## Rendering YAML Template

**For leaf components** (no children):

```yaml
---
ID: "<generate-new-guid>"
Parent: "<project-renderings-folder-id>"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/<site>/<category>/<ComponentName>"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: <ComponentName>
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/<site>/<category>/<ComponentName>"
- ID: "b5b27af1-25ef-405c-87ce-369b3a004016"
  Hint: Datasource Location
  Value: "./Components"
- ID: "dbbbeca1-21c7-4906-9dd2-493c1efa59a2"
  Hint: __Shared revision
  Value: "<generate-new-guid>"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

**For composite parents** (containers with child placeholders) — add the `Placeholders` field linking to the placeholder settings item:

```yaml
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: <ComponentName>
- ID: "069a8361-b1cd-437c-8c32-a3be78941446"
  Hint: Placeholders
  Value: "{<placeholder-settings-item-id>}"
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/<site>/<category>/<ComponentName>"
- ID: "b5b27af1-25ef-405c-87ce-369b3a004016"
  Hint: Datasource Location
  Value: "./Components"
- ID: "dbbbeca1-21c7-4906-9dd2-493c1efa59a2"
  Hint: __Shared revision
  Value: "<generate-new-guid>"
```

**Without this field**, the Pages editor won't show the "Add component" area for child items even if the `<Placeholder>` component is correctly used in React code. The rendering data from CMS will lack the `placeholders` key.

## headless-main.yml — Adding Allowed Controls

Each parent component's rendering ID must be added to the headless-main placeholder's Allowed Controls field:

```yaml
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: |
    {<existing-id-1>}
    {<existing-id-2>}
    {<new-parent-rendering-id>}
```

## Senoko Energy Project — Current CMS Folder IDs

Pulled from CMS (2026-06-11). If these go stale, re-pull with `dotnet sitecore ser pull`.

| Folder | ID |
|--------|-----|
| Templates / BasicNextjs | `81BB0C02-246F-4D96-B8C4-5A038D88F4C4` |
| Renderings / BasicNextjs | `BFE53E9E-2E88-4A04-8FBE-DB3D394B46E6` |
| Placeholder Settings / BasicNextjs | `21315D57-B3A3-4688-87A3-97D917D2CE52` |
