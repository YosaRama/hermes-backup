---
name: sitecore-xmc-nextjs
description: Sitecore XM Cloud + Next.js (Content SDK v2.x) development — component creation, serialization, Pages editor, CLI workflow. Load for any Sitecore XM Cloud task.
---

# Sitecore XM Cloud + Next.js Development

## When to load this skill
- Creating, debugging, or registering Sitecore components
- Setting up serialization (YAML files) for CMS items
- Configuring `sitecore-tools` CLI, dotnet, or `dotnet sitecore ser push/pull`
- Troubleshooting Pages editor issues (components not appearing, white box, no datasource)
- Setting up `authoring/` module structure

## Component pattern (mandatory rules)

Use `templates/component.tsx` as a starting point (copy and replace `{{ComponentName}}`). Every Sitecore component MUST follow this exact pattern:

```tsx
'use client';                                          // ← CRITICAL for Pages editor

import { Field, Text, RichText, Image, ImageField, withDatasourceCheck } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';  // ← provides page, rendering, params

type MyComponentProps = ComponentProps & {
  fields: {
    title: Field<string>;
    description: Field<string>;
    image: ImageField;
  };
};

const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div>
      <Text field={fields?.title} />            {/* ← always use optional chaining */}
      <RichText field={fields?.description} />
      <Image field={fields?.image} width={600} height={400} />
    </div>
  );
};

export default withDatasourceCheck()<MyComponentProps>(MyComponent);
```

### Rules checklist
- [ ] `'use client'` at line 1 (Pages editor runs client-side)
- [ ] Extends `ComponentProps` from `lib/component-props` (provides `page`, `rendering`, `params`)
- [ ] Wrapped with `withDatasourceCheck()` HOC (handles empty datasource state in editor)
- [ ] All field access uses optional chaining: `fields?.fieldName`
- [ ] Import `ComponentProps` from `lib/component-props` (NOT `@/lib/component-props` unless tsconfig has `@/*` alias)

### Pitfall: White box / no content in Pages editor

If component renders as a white box but editing works:
- **Tailwind classes don't load in the Pages editor iframe.** Use inline `style` props instead:
  ```tsx
  // ❌ Broken in editor iframe:
  <div className="bg-white rounded-2xl shadow-lg">
  // ✅ Always works:
  <div style={{ background: '#fff', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
  ```
- If only SOME components work with Tailwind but others don't: the issue is likely field name mismatch, not CSS. Add a debug bar: `fields received: [{Object.keys(fields).join(', ')}]`

### Pitfall: "no datasource" warning

The rendering item in CMS must have these fields set:
- **Datasource Template**: path to the template (e.g. `/sitecore/templates/Project/site/BasicNextjs/Card`)
- **Datasource Location**: `./Components` (relative to page)

If Pages editor shows a datasource picker that won't let you select: pre-create the datasource item in Content Editor, then browse to it in Pages editor.

## Serialization workflow

### Module structure
```
authoring/items/
├── <project>.module.json       # scopes Sitecore paths to sync
└── <project>/                  # YAML files mirror Sitecore tree
    ├── templates/
    │   └── <Folder>/
    │       ├── <Component>.yml       # template
    │       ├── <Component>/Data.yml  # section
    │       └── <Component>/Data/<field>.yml  # field
    ├── renderings/
    │   └── <Folder>/
    │       └── <Component>.yml       # JSON rendering
    └── placeholderSettings/
        └── <Folder>/
            └── headless-main.yml     # allowed controls
```

### Module.json format
```json
{
    "$schema": "../../.sitecore/schemas/ModuleFile.schema.json",
    "namespace": "Project.MyModule",
    "items": {
        "path": "<module-folder>",
        "includes": [
            {
                "name": "templates",
                "path": "/sitecore/templates/Project/<SiteFolder>/<ComponentFolder>"
            },
            {
                "name": "renderings",
                "path": "/sitecore/layout/Renderings/Project/<SiteFolder>/<ComponentFolder>"
            },
            {
                "name": "placeholderSettings",
                "path": "/sitecore/layout/Placeholder Settings/Project/<SiteFolder>/<ComponentFolder>"
            }
        ]
    }
}
```

### YAML format reference

All files MUST start with `---`. See `references/yaml-field-guids.md` for the complete known GUID mapping.

**Template:**
```yaml
---
ID: "<uuid>"
Parent: "<parent-folder-uuid>"
Template: "ab86861a-6030-46c5-b394-e8f99e8b87db"
Path: "/sitecore/templates/Project/<site>/<folder>/<Component>"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

**Template Field:**
```yaml
---
ID: "<uuid>"
Parent: "<section-uuid>"
Template: "455a3e98-a627-4b40-8035-e683a0331ac7"
Path: "/sitecore/templates/Project/<site>/<folder>/<Component>/Data/<fieldName>"
SharedFields:
- ID: "ab162cc0-dc80-4abf-8871-998ee5d7ba32"
  Hint: Type
  Value: "Single-Line Text"   # or "Rich Text", "Image", "General Link"
- ID: "ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e"
  Hint: __Sortorder
  Value: 100
```

**Rendering:**
```yaml
---
ID: "<uuid>"
Parent: "<rendering-folder-uuid>"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/<site>/<folder>/<Component>"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: <Component>           # MUST match component-map key
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/<site>/<folder>/<Component>"
- ID: "b5b27af1-25ef-405c-87ce-369b3a004016"
  Hint: Datasource Location
  Value: "./Components"
```

**Placeholder Settings:**
```yaml
---
ID: "<uuid>"
Parent: "<placeholder-folder-uuid>"
Template: "5c547d4e-7111-4995-95b0-6b561751bf2e"
Path: "/sitecore/layout/Placeholder Settings/Project/<site>/<folder>/headless-main"
SharedFields:
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: "{<rendering-uuid-1>}|{<rendering-uuid-2>}"
```

### Pitfall: Module scope conflicts

If another module (e.g., CCL starter kit) already covers `/sitecore/templates/Project/`, avoid overlapping at the same level. Use a unique site-level folder:
- ✅ `/sitecore/templates/Project/my-site/BasicNextjs/`
- ❌ `/sitecore/templates/Project/BasicNextjs/` (conflicts with CCL)

Use `dotnet sitecore ser push` (not pull) to create new items. Pull may fail if the path doesn't exist yet. Once items exist, pull works both ways.

## CLI Setup

### One-time setup (Linux)
```bash
# Install .NET SDK 8.0
wget https://dot.net/v1/dotnet-install.sh -O /tmp/dotnet-install.sh
chmod +x /tmp/dotnet-install.sh
/tmp/dotnet-install.sh --channel 8.0
echo 'export PATH="$HOME/.dotnet:$PATH"' >> ~/.bashrc
source ~/.bashrc

# Install Sitecore CLI
cd <project-root>
dotnet tool restore
```

### Authentication
```bash
# Browser-based (on machine with display):
dotnet sitecore cloud login --allow-write

# Connect to environment:
dotnet sitecore connect -n DEV \
  --cm "https://<cm-hostname>" \
  --ref xmcloud \
  --allow-write=true

# Set as default:
dotnet sitecore env set-default -n DEV
```

### Pull/Push workflow
```bash
dotnet sitecore ser pull    # CMS → files
dotnet sitecore ser push    # files → CMS
```

Always `push` first for new items. `pull` may error on paths that don't exist in CMS yet.

## Component generator

The project includes `scripts/generate-component.mjs` — an interactive + CLI generator.

```bash
# Interactive (step-by-step):
yarn generate:component

# CLI mode:
yarn generate:component Hero --fields title,description,backgroundImage
yarn generate:component Accordion --fields title --items title,description,image
```

Field type auto-detection by name:
- `image/icon/logo/photo/avatar` → Image
- `link/cta/url/button` → General Link
- `description/body/content/rich` → Rich Text
- everything else → Single-Line Text

## CMS item creation flow (for drag-and-drop in Pages editor)

A component needs 4 CMS items to appear in Pages editor:
1. **Template** — defines fields (in `/sitecore/templates/Project/<site>/<folder>/`)
2. **Rendering** — links template to component-map key (in `/sitecore/layout/Renderings/Project/<site>/<folder>/`)
3. **Placeholder Settings** — allows the rendering on a placeholder (e.g., `headless-main`)
4. **Datasource item** — actual content instance created when dragging onto a page
