---
name: sitecore-xmc-component-development
description: Full workflow for creating Sitecore XM Cloud components in Next.js (Content SDK v2.x). Covers component code pattern, registration, CMS items via serialization YAML, common pitfalls, and debugging.
---

# Sitecore XM Cloud Component Development (Content SDK v2.x)

End-to-end workflow for creating, registering, and debugging Sitecore XM Cloud
components in a Next.js App Router project using `@sitecore-content-sdk/nextjs`.

## Trigger Conditions

Load this skill when the user:
- Wants to create a new Sitecore component
- Asks how to register a component for drag-and-drop in the Pages editor
- Hits "no datasource" or "white box" issues in the editor
- Wants to understand or use the `authoring/` serialization folder
- Asks about `component-map`, BYOC, FEAAS, or `sitecore-tools`

---

## 1. Component Code Pattern

Every Sitecore component MUST follow this pattern:

```tsx
'use client';                                       // REQUIRED for Pages editor

import { ComponentProps } from 'lib/component-props'; // or '@/lib/component-props'
import {
  Field, ImageField, Text, RichText, Image,
  withDatasourceCheck,                             // REQUIRED HOC
} from '@sitecore-content-sdk/nextjs';

type MyComponentProps = ComponentProps & {          // MUST extend ComponentProps
  fields: {
    myTextField: Field<string>;                    // field names MUST match CMS template EXACTLY
    myRichTextField: Field<string>;
    myImageField: ImageField;
  };
};

const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div>
      <Text field={fields?.myTextField} />
      <RichText field={fields?.myRichTextField} />
      <Image field={fields?.myImageField} width={600} height={400} />
    </div>
  );
};

export default withDatasourceCheck()<MyComponentProps>(MyComponent);
```

### Critical Rules

| Rule | Why |
|------|-----|
| `'use client'` at top | Pages editor renders client-side; without it, inline editing breaks |
| Extend `ComponentProps` | Provides `page`, `rendering`, `params` — needed by `withDatasourceCheck` |
| Wrap with `withDatasourceCheck()` | Handles empty datasource state; shows placeholder in editing mode |
| Use `fields?.fieldName` (optional chaining) | Fields may be undefined before datasource is assigned |
| Do NOT manually guard `if (!props.fields)` | The HOC handles this; manual guards interfere with editing mode placeholders |

### Styling

Tailwind classes may not load in the Pages editor iframe. If a component renders
as a white box but the data is connected, prefer inline `style` props as the
primary styling method.

---

## 2. Component Registration (Code Side)

Registration is **automatic** — no manual imports needed.

### What Happens

`yarn dev` (and `yarn build`) runs:
```
sitecore-tools project component generate-map
```

This scans `src/components/` and auto-generates:
- `.sitecore/component-map.ts` (server-side component map)
- `.sitecore/component-map.client.ts` (client-side component map)

Any file in `src/components/` with a default export is picked up.

### BYOC Import

In `src/byoc/index.hybrid.ts`, import your component to register it with the
FEAAS/BYOC system for client-side Pages editor support:

```ts
import '../components/MyComponent';
```

This file may already auto-discover components; check if manual import is needed.

---

## 3. CMS Items (Three Required)

For drag-and-drop in the Pages editor, Sitecore needs:

| Item | Path | Key Fields |
|------|------|------------|
| **Template** | `/sitecore/templates/Project/<ProjectName>/<ComponentName>` | Section `Data` with typed fields |
| **Rendering** | `/sitecore/layout/Renderings/Project/<ProjectName>/<ComponentName>` | `componentName`, `Datasource Template`, `Datasource Location` |
| **Placeholder Settings** | `/sitecore/layout/Placeholder Settings/Project/<ProjectName>/headless-main` | Allowed Controls list |

### Rendering Fields (Critical)

On the JSON Rendering item, these fields MUST be set:

| Field | Value | Example |
|-------|-------|---------|
| `componentName` | Exact match of component-map key | `MyComponent` |
| `Datasource Template` | Path to the template | `/sitecore/templates/Project/BasicNextjs/MyComponent` |
| `Datasource Location` | Where to create datasource items | `./Components` |

**Without Datasource Location + Datasource Template**, the component shows
"no datasource" and the assign dialog fails to create items.

### Workaround: Pre-Create Datasource

If the Pages editor assign dialog won't let you select/assign, pre-create the
datasource item in Content Editor:

1. Navigate to the page in Content Editor
2. Create a `Components` folder under the page
3. Insert item using your template, name it `ComponentName-1`
4. In Pages editor, browse to and select that item (don't click "Create")

---

## 4. Serialization (YAML-based CMS Items)

Instead of manual Content Editor clicks, define CMS items as YAML files.

### Module Structure

```
authoring/items/
├── my-project.module.json          # module config
└── my-project/                     # items.path from module
    ├── README.md
    ├── templates/<ProjectName>/
    │   └── ComponentName.yml
    └── renderings/<ProjectName>/
        └── ComponentName.yml
```

### Module JSON

```json
{
    "$schema": "../../.sitecore/schemas/ModuleFile.schema.json",
    "namespace": "Project.MyProject",
    "items": {
        "path": "my-project",
        "includes": [
            {
                "name": "templates",
                "path": "/sitecore/templates/Project/MyProject",
                "allowedPushOperations": "CreateUpdateAndDelete"
            },
            {
                "name": "renderings",
                "path": "/sitecore/Layout/Renderings/Project/MyProject",
                "allowedPushOperations": "CreateUpdateAndDelete"
            },
            {
                "name": "placeholderSettings",
                "path": "/sitecore/Layout/Placeholder Settings/Project/MyProject",
                "allowedPushOperations": "CreateUpdateAndDelete"
            }
        ]
    }
}
```

### Well-Known Template IDs

Used in YAML `Template:` field:

| Item Type | Template ID |
|-----------|-------------|
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |

### Well-Known Field IDs

Used in YAML `SharedFields[].ID`:

| Field | ID |
|-------|-----|
| `componentName` | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| `Datasource Template` | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| `Datasource Location` | `b5b27af1-25ef-405c-87ce-369b3a004016` |
| `Type` (field type) | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |
| `__Standard values` | `f7d48a55-2158-4f02-9356-756654404f73` |
| `__Sortorder` | `ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e` |

### YAML Template Structure

See `references/yaml-templates.md` for complete working examples of template
(folder, section, Single-Line Text, Rich Text, Image fields) and JSON Rendering YAML files.

### Commands

```bash
dotnet sitecore ser pull   # CMS → YAML files (download existing items)
dotnet sitecore ser push   # YAML files → CMS (deploy new items)
```

**Pull first** to get existing item IDs (like folder parent IDs), then push new items.

---

## 5. Debugging Common Issues

### "No datasource" in Pages editor
- Check rendering has `Datasource Location` set (e.g., `./Components`)
- Check rendering has `Datasource Template` set (path to template)
- Try pre-creating the datasource in Content Editor (see Section 3)

### White box / content not rendering
1. Check debug bar: add a `<div>` showing `Object.keys(fields)` to verify field names
2. Template field names must match component field names **exactly** (case-sensitive)
3. If Tailwind classes aren't loading in the iframe, use inline `style` props
4. Verify the component is in `.sitecore/component-map.ts` (regenerate with `yarn dev`)

### Component not appearing in Pages editor toolbox
- Verify rendering item exists and `componentName` matches the component-map key
- Verify the rendering is in the placeholder's Allowed Controls
- Verify component-map was regenerated after adding the file

### CRLF line endings in node_modules binaries
On Linux, if `yarn sitecore-tools` fails with "No such file or directory", the
binary may have Windows line endings. Fix:
```bash
sed -i 's/\r$//' node_modules/@sitecore-content-sdk/cli/dist/cjs/bin/sitecore-tools.js
```

---

## Pitfalls

- **Don't change components that already work.** If a component renders correctly
  in the editor, don't refactor its styling or structure just because another
  component has issues. Debug the broken one in isolation.
- **Field name case matters.** `title` ≠ `Title` ≠ `TITLE`. Check the exact
  field names in the CMS template and match them in the component.
- **Parent IDs in YAML must be real.** When creating serialization YAML for
  items under existing folders, pull first to get the folder IDs, or look them
  up in Content Editor (right-click → Properties).
- **Datasource Location is NOT optional.** Without it, the Pages editor can't
  auto-create datasource items and the assign dialog breaks.
