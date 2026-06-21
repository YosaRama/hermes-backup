---
name: sitecore-xm-cloud-nextjs
description: Develop Sitecore XM Cloud Next.js projects with Content SDK v2.x — components, serialization, dotnet CLI, project structure, and troubleshooting.
triggers:
  - Sitecore component creation
  - Sitecore serialization YAML
  - dotnet sitecore ser push/pull
  - Sitecore Content SDK component registration
  - XM Cloud Pages editor component debugging
  - sitecore-tools generate-map CRLF error
---

# Sitecore XM Cloud + Next.js Development

## Project Structure

This project uses a `themes/<project-name>/` pattern at repo root:

```
repo-root/
├── themes/
│   └── senoko-energy/          ← the Next.js project
│       ├── src/components/     ← all Sitecore components
│       ├── package.json
│       └── .env.local
├── authoring/items/basic-nextjs/  ← serialization YAMLs
├── scripts/generate-component.mjs ← component generator
└── .config/                      ← dotnet CLI tools
```

Run `yarn dev` from inside the theme directory, never from repo root.

## Component Pattern (Content SDK v2.x)

Every component MUST follow this exact pattern:

```tsx
'use client';

import React, { JSX } from 'react';
import { Field, Text, withDatasourceCheck } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type MyComponentProps = ComponentProps & {
  fields: {
    title: Field<string>;
  };
};

const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div>
      <Text field={fields?.title} />
    </div>
  );
};

export default withDatasourceCheck()<MyComponentProps>(MyComponent);
```

### Rules
1. ALWAYS `'use client'` at the top
2. ALWAYS extend `ComponentProps` from `lib/component-props`
3. ALWAYS wrap with `withDatasourceCheck()` HOC
4. ALWAYS use optional chaining on fields: `fields?.fieldName`

### Field Types
| Sitecore Field | TypeScript Type | Import |
|---------------|-----------------|--------|
| Single-Line Text | `Field<string>` | `Field` |
| Rich Text | `Field<string>` | `RichText` |
| Image | `ImageField` | `Image`, `ImageField` |
| General Link | `LinkField` | `Link`, `LinkField` |

## Component Registration

Components are auto-registered by `sitecore-tools project component generate-map` which scans `src/components/` and generates `.sitecore/component-map.ts` and `.sitecore/component-map.client.ts`.

Run `yarn dev` — it auto-generates the map on start and watches for changes.

## Serialization (YAML → CMS)

### Module Config
`authoring/items/basic-nextjs.module.json` scopes Sitecore paths:
```json
{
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

### YAML Structure
```
authoring/items/basic-nextjs/
├── templates/
│   └── senoko-energy-site/
│       ├── senoko-energy-site.yml     ← folder
│       └── BasicNextjs/
│           ├── BasicNextjs.yml        ← folder
│           └── Card/                  ← template
│               ├── Card.yml
│               ├── Data.yml           ← section
│               └── Data/
│                   ├── title.yml      ← field
│                   └── description.yml
├── renderings/
│   └── senoko-energy-site/
│       └── BasicNextjs/
│           └── Card.yml               ← rendering
└── placeholderSettings/
    └── senoko-energy-site/
        └── BasicNextjs/
            └── headless-main.yml      ← allowed controls
```

### Key Template IDs
| Template | GUID |
|----------|------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` |
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |
| Placeholder Settings | `5c547d4e-7111-4995-95b0-6b561751bf2e` |

### Key Field IDs (for SharedFields)
| Field | GUID |
|-------|------|
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` |
| Type (field) | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |
| Allowed Controls | `e391b526-d0c5-439d-803e-17512eae6222` |

Every YAML file MUST start with `---`.

## dotnet CLI Setup

### Install
```bash
wget https://dot.net/v1/dotnet-install.sh -O /tmp/dotnet-install.sh
chmod +x /tmp/dotnet-install.sh
/tmp/dotnet-install.sh --channel 8.0
echo 'export PATH="$HOME/.dotnet:$PATH"' >> ~/.bashrc
```

### Auth & Connect (one-time)
```bash
dotnet tool restore                                    # installs sitecore.cli
dotnet sitecore cloud login --allow-write              # browser auth
dotnet sitecore connect -n DEV --cm "https://..." --ref xmcloud --allow-write=true
dotnet sitecore env set-default -n DEV
```

### Daily Workflow
```bash
dotnet sitecore ser pull   # CMS → files
dotnet sitecore ser push   # files → CMS
```

### Pitfalls
- `--allow-write` requires `=true` suffix in CLI v6: `--allow-write=true`
- `--cm` requires `https://` prefix
- Module include paths must not overlap with other modules (e.g., CCL's `click-click-launch`)
- Folder items at include boundary need YAML files — the folder itself must exist in CMS or be created first

## CRLF Bug (sitecore-tools on Linux)

The `@sitecore-content-sdk/cli` package ships with Windows line endings (CRLF) in its shebang. On Linux, this causes:
```
env: 'node\r': No such file or directory
```

### Permanent Fix
Add to `package.json`:
```json
"postinstall": "sed -i 's/\\r$//' node_modules/@sitecore-content-sdk/cli/dist/cjs/bin/sitecore-tools.js 2>/dev/null || true"
```

This auto-fixes after every `yarn install`.

## Component Generator

Located at `scripts/generate-component.mjs`. Usage from theme directory:

```bash
# Interactive mode
yarn generate:component

# CLI mode
yarn generate:component Hero --fields title,description,backgroundImage

# Composite (parent + child items)
yarn generate:component Accordion --fields title --items title,description,image
```

Auto-detects field types by name:
- `image`, `icon`, `logo`, `photo`, `avatar` → Image
- `link`, `cta`, `url`, `button` → General Link
- `description`, `body`, `content`, `rich` → Rich Text
- everything else → Single-Line Text

## Pitfalls

### Tailwind CSS in Pages Editor
The Pages editor renders components in an iframe. Tailwind classes may not apply. Use inline `style` props for critical styling if components appear unstyled.

### "no datasource" warning
The rendering item in CMS needs both `Datasource Template` and `Datasource Location` fields set. `./Components` is a common value for Datasource Location.

### Component shows as white box
Check that the rendering's `componentName` field matches the component-map key exactly (case-sensitive).

### Module boundary conflicts
When creating serialization modules, ensure include paths don't overlap with existing modules. The CCL module at `/sitecore/templates/Project/click-click-launch` conflicted with our module at `/sitecore/templates/Project/BasicNextjs`. Solution: nest under a site-specific folder like `senoko-energy-site/BasicNextjs`.

### Network issues with dotnet CLI
The `dotnet sitecore cloud login` command opens a browser. On headless servers, run this on a machine with a display.

### build step failure
`sitecore-tools:build` requires valid `.env.local` with `SITECORE_EDGE_CONTEXT_ID` or `apiHost`+`apiKey`. If build fails, Next.js won't start (the `yarn dev` script uses `--serial`).
