---
name: sitecore-component-development
description: Sitecore XM Cloud component development — patterns, serialization, CMS deployment, and the dotnet CLI workflow. Use when creating, registering, or deploying Sitecore components, or when debugging compilation/editor issues.
---

# Sitecore Component Development

## Quick Reference

```bash
# Generate a component (TSX + YAML)
yarn generate:component Hero --fields title,description,backgroundImage

# Composite (parent + child items)
yarn generate:component Accordion --fields title --items title,description,image

# Deploy CMS items
dotnet sitecore ser push

# Sync CMS → files
dotnet sitecore ser pull
```

## Component Code Pattern

Every Sitecore Content SDK component MUST follow this minimum pattern:

```tsx
'use client';                                          // REQUIRED for Pages editor

import { Field, Text, withDatasourceCheck } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';   // extends with page, rendering, params

type Props = ComponentProps & { fields: { title: Field<string> } };

const MyComponent = ({ fields }: Props) => (
  <div><Text field={fields?.title} /></div>              // optional chaining on fields
);

export default withDatasourceCheck()<Props>(MyComponent);  // REQUIRED HOC
```

**Rules:**
- Must have `'use client'` at the top
- Must extend `ComponentProps` (provides `page`, `rendering`, `params`)
- Must wrap with `withDatasourceCheck()` (handles empty datasource state in editor)
- Use `field={fields?.fieldName}` with optional chaining
- `Text`, `RichText`, `Image`, `Link` are the SDK field components

## Field Type Auto-Detection (Generator)

| Name pattern | Maps to |
|---|---|
| `image`, `icon`, `logo`, `photo`, `avatar`, `banner` | Image |
| `link`, `cta`, `url`, `button` | General Link |
| `description`, `body`, `content`, `text`, `rich` | Rich Text |
| everything else | Single-Line Text |

## CMS Registration (Two Layers)

### Layer 1: Code-Side (Two Steps)

**Step A — Component-map (automatic):** `sitecore-tools project component generate-map` scans `src/components/` and generates:
- `.sitecore/component-map.ts` — server-side registration
- `.sitecore/component-map.client.ts` — client-side registration

This runs on every `yarn dev`. Just placing a `.tsx` file in `src/components/` is enough for the map.

**Step B — BYOC import (manual, one-time per component):** The Pages editor also needs the component imported in `src/byoc/index.hybrid.ts` to render it for drag-and-drop:

```ts
// src/byoc/index.hybrid.ts
import '../components/ImageWithText';
import '../components/Hero';
```

Without this import, the component appears in the component-map but the Pages editor cannot render it in editing mode — it'll show as a blank or error placeholder. **Every new component must be added here.**

### Layer 2: CMS Items (via Serialization)

Three items needed in Sitecore per component:

1. **Template** — defines fields (Data section + field items)
2. **Rendering** — links component name to template, sets datasource location
3. **Placeholder Settings** — allows rendering on target placeholder

All created as YAML under `authoring/items/basic-nextjs/` and pushed via `dotnet sitecore ser push`.

See `references/serialization-structure.md` for the exact file layout and GUID reference.
See `templates/component.tsx` for a copy-paste starting template.

## dotnet CLI Setup

```bash
# One-time auth (requires browser)
dotnet sitecore cloud login --allow-write

# Connect to environment
dotnet sitecore connect -n DEV --cm "https://<host>" --ref xmcloud --allow-write=true
dotnet sitecore env set-default -n DEV

# Daily workflow
dotnet sitecore ser pull    # CMS → files
dotnet sitecore ser push    # files → CMS
```

## Component Generator

Located at `scripts/generate-component.mjs` at repo root. Two modes:

**Interactive (no args):**
```bash
yarn generate:component
# Prompts for: name → fields → composite? → child fields
```

**CLI (with flags):**
```bash
yarn generate:component Name --fields f1,f2,f3
yarn generate:component Name --fields f1 --items f1,f2,f3  # composite
```

Generates: TSX component + all serialization YAMLs + updates headless-main.

**Important:** The generator's `SRC` path must point to the actual project's `src/components/` directory. If the project is under `themes/senoko-energy/`, the line in the script must be:
```js
const SRC = resolve(ROOT, 'themes/senoko-energy/src/components');
```
Update this when the project path changes.

## Pitfalls

### Component renders as "white box" in Pages editor
Tailwind CSS doesn't always load in the Pages editor iframe. Use inline `style` props instead of Tailwind classes, or ensure CSS is loaded in the editor context.

### "no datasource" warning
The rendering's Datasource Template or Datasource Location field is misconfigured in CMS. Verify the rendering YAML has both fields and re-push.

### Module scope conflicts — use site-specific namespacing
Serialization modules that share the same parent path (e.g., both under `/sitecore/templates/Project/`) can cause cross-module deletions. The CCL module and custom modules will fight over items if they share parent scope. **Always isolate by using a site-specific intermediate folder:**

```
/sitecore/templates/Project/<site-name>/<category>/<Component>  ✅
/sitecore/templates/Project/<category>/<Component>              ❌ conflicts with CCL
```

The include path in `module.json` should target the deepest unique folder. Parent folders outside the include scope must exist in CMS before pushing.

### Root-level extraction is not safe
Never extract a single Next.js starter to the repo root. The Next.js dev server only works reliably from a subdirectory (e.g., `themes/senoko-energy/`). Running from root causes a compilation deadlock on Node 24 with NO known fix — tested with webpack, turbopack, file watcher exclusions, and memory increases.

### CRLF in sitecore-tools binary — permanent fix
The `@sitecore-content-sdk/cli` package ships with Windows line endings that break on Linux. Add a **`postinstall` script** to `package.json` so it auto-fixes after every `yarn install`/`npm install`:

```json
"scripts": {
  "postinstall": "sed -i 's/\\r$//' node_modules/@sitecore-content-sdk/cli/dist/cjs/bin/sitecore-tools.js 2>/dev/null || true"
}
```

Without this, `yarn dev` silently fails with `env: 'node\r': No such file or directory`.

### @sitecore-feaas/clientside peer dependency
The `@sitecore-content-sdk/nextjs` package has an unmet peer dependency on `@sitecore-feaas/clientside`. Install it explicitly or pages will 500 with `Module not found: Can't resolve '@sitecore-feaas/clientside/react'`:

```bash
yarn add @sitecore-feaas/clientside
```

### Sitecore SDK requires Node >= 24
`@sitecore-content-sdk/core@2.1.0` requires Node >= 24. Node 20 will not install.
