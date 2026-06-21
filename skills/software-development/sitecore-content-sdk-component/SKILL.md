---
name: sitecore-content-sdk-component
description: Create and register components for Sitecore XM Cloud with Content SDK v2.x (Next.js App Router). Covers the correct component pattern, component-map registration, CMS item creation, and common pitfalls.
---

# Sitecore Content SDK Component Development

Creating drag-and-drop components for the Sitecore Pages editor using Content SDK v2.x with Next.js App Router.

## Trigger

When the user wants to create a new Sitecore component, register it for drag-and-drop in Pages editor, or debug a component that renders blank/white in the editor.

## Component Pattern (mandatory)

Every Sitecore component must follow this exact pattern:

```tsx
'use client';                                    // 1. Client component REQUIRED

import { JSX } from 'react';
import {
  Field,
  ImageField,
  Text,
  RichText,
  Image,
  withDatasourceCheck,                          // 2. HOC for datasource lifecycle
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';  // 3. Base props (page, rendering, params)

type MyComponentProps = ComponentProps & {      // 4. Extend ComponentProps
  fields: {
    myTextField: Field<string>;                 // 5. Field types: Field (text), ImageField, LinkField
    myImageField: ImageField;
  };
};

const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div>
      <Text field={fields?.myTextField} />      {/* 6. Use optional chaining */}
      <Image field={fields?.myImageField} />
    </div>
  );
};

export default withDatasourceCheck()<MyComponentProps>(MyComponent);  // 7. Wrap with HOC
```

**Why each piece matters:**
- `'use client'` — Pages editor runs client-side for inline editing
- `ComponentProps` — provides `page` (for `isEditing` checks), `rendering`, `params`
- `withDatasourceCheck()` — handles empty datasource state; shows clickable placeholders in editing mode
- Optional chaining (`fields?.`) — safe when datasource isn't assigned yet

## Component Registration (code side — automatic)

The `sitecore-tools project component generate-map` command (runs on every `yarn dev` and `yarn build`) auto-scans `src/components/` and generates:
- `.sitecore/component-map.ts` — server-side map
- `.sitecore/component-map.client.ts` — client-side map

**No manual registration needed.** Just place your `.tsx` file in `src/components/` and restart the dev server.

The BYOC import in `src/byoc/index.hybrid.ts` should include your component:
```ts
import '../components/YourComponent';
```

## CMS Items (required for drag-and-drop)

For the Pages editor to show your component in the toolbox, create these 3 items in **Content Editor**:

### 1. Datasource Template
Path: `/sitecore/templates/Project/<YourProject>/<ComponentName>`

- Template type: **Template** (not Template Folder)
- Add a **Section** named `Data`
- Inside `Data`, add fields matching your component's `fields` interface:

| Name        | Type               |
|-------------|--------------------|
| myTextField | Single-Line Text   |
| myImageField| Image              |

Field names must **exactly match** (case-sensitive) the keys in your component's `fields` type.

### 2. JSON Rendering
Path: `/sitecore/layout/Renderings/Project/<YourProject>/<ComponentName>`

- Template type: **JSON Rendering**
- Set these fields:

| Field               | Value                                         |
|---------------------|-----------------------------------------------|
| Component Name      | `<ComponentName>` (must match component-map key) |
| Datasource          | `./Components` (relative path)                |
| Datasource Template | `/sitecore/templates/Project/<YourProject>/<ComponentName>` |

### 3. Placeholder Settings
Path: `/sitecore/layout/Placeholder Settings/Project/<YourProject>/headless-main`

- Open the placeholder settings item
- Add your rendering to **Allowed Controls**

## Pitfalls

### "No datasource" / white box when dragged in
**Symptom:** Component can be dragged but shows "no datasource" warning or renders blank.

**Fix:** The rendering's `Datasource` and `Datasource Template` fields must be set on the JSON Rendering item. Also, the "Assign Content Item" dialog sometimes won't let you select a newly created item — pre-create the datasource manually in Content Editor:
1. Navigate to your page in Content Editor
2. Create a `Components` folder under the page
3. Insert an item using your datasource template
4. In Pages editor, browse to that pre-created item instead of using "Create"

### Content renders as white/blank but structure exists
**Symptom:** You see the component's box (rounded corners, shadow) but no text/images inside.

**Likely cause:** Field name mismatch between CMS template and component code.
- Add a debug bar to verify: `const fieldKeys = fields ? Object.keys(fields) : [];`
- Check that CMS template field names match EXACTLY what the component expects
- In Content Editor, the field "Name" column (not display name) must match the component key

### Tailwind classes don't apply in Pages editor
**Symptom:** Component looks fine in local dev but unstyled in Pages editor.

The Pages editor renders in an iframe. Tailwind CSS usually works, but if it doesn't:
- Test with inline styles first to isolate CSS vs data issues
- Do NOT convert working components to inline styles — only fix the broken one
- If a component works fine with Tailwind, leave it alone

### Don't fix what isn't broken
When debugging two similar components where one works and one doesn't, do NOT apply sweeping changes to both. The working component proves the pattern is correct. Focus on what's different about the broken one (field names, CMS config, component name).

## Composite Components (Parent + Children via Placeholder)

When a component contains child items (e.g., Accordion → AccordionItem, ImageGrid → GridItem):

### React Pattern

The parent uses `<Placeholder>` from the SDK to render children dynamically:

```tsx
import { Placeholder } from '@sitecore-content-sdk/nextjs';

const Parent = ({ fields, rendering }) => (
  <div>
    <Text field={fields?.title} />
    <Placeholder name="parentname-items" rendering={rendering} />
  </div>
);

export default withDatasourceCheck()(Parent);
export { ChildComponent };  // re-export for the parent's module
```

**Key rule: each child must be its own `.tsx` file with a default export.** The codegen auto-discovers one entry per FILE. Named exports inside a parent file are not auto-registered.

```
src/components/
├── Accordion.tsx        → registered as 'Accordion'
├── AccordionItem.tsx    → registered as 'AccordionItem'  ← separate file!
├── ImageGrid.tsx        → registered as 'ImageGrid'
└── GridItem.tsx         → registered as 'GridItem'       ← separate file!
```

The parent imports the child and re-exports:
```tsx
// Accordion.tsx
import AccordionItem from './AccordionItem';
export { AccordionItem };  // keeps the module's named export
```

### CMS Wiring (3 pieces)

For child components to be placeable inside the parent:

**1. Placeholder Settings item** — defines the placeholder key and allowed child renderings:
```yaml
Path: "/sitecore/layout/Placeholder Settings/Project/<site>/BasicNextjs/accordion-items"
SharedFields:
- Hint: Placeholder Key, Value: "accordion-items"
- Hint: Allowed Controls, Value: "{<child-rendering-id>}"
```

**2. Parent Rendering's `Placeholders` field** — links the rendering to its placeholder settings:
```yaml
# In Accordion.yml rendering:
- ID: "069a8361-b1cd-437c-8c32-a3be78941446"   # Placeholders field
  Hint: Placeholders
  Value: "{<placeholder-settings-id>}"
```

**3. Child Rendering** — standard rendering item with its own `componentName` and `Datasource Template`

### Content Editor Limitation

Content Editor's Presentation Details cannot nest renderings inside another rendering. The parent-child placeholder hierarchy only works in **Pages editor** (drag-and-drop). For Content Editor, use child components standalone in the page's main placeholder.

### Pages Editor Component Panel Spinning (but Pages Render Fine)

**Symptom:** Pages editor renders pages correctly, but the left-side component panel (toolbox) spins indefinitely, never loading available components.

**Diagnosis:** The component list loads from **Sitecore CMS** (not from your local Next.js app). Pages editor queries CMS for available renderings, templates, and component metadata. If the panel spins:
- Check if CMS is responsive (try Content Editor, Launchpad, or `dotnet sitecore ser push`)
- HTTP 524 errors from Cloudflare = CMS origin server timing out
- This is a **CMS-side infrastructure issue**, not a code/config problem
- When CMS recovers, the panel loads normally — no code changes needed

**Not the same as design library.** The design library (component previews) loads from your localhost via the editing API and is a separate feature from the component toolbox.

### Generator Automation

The generator (`scripts/generate-component.mjs`) now handles composite components:
- Creates placeholder settings YAML with correct Allowed Controls
- Returns the placeholder settings ID
- Writes it as the `Placeholders` field on the parent rendering YAML
- Template YAML for parent goes to `BasicNextjs/<Name>.yml` (not inside the subfolder)
- `writePlaceholderSettings()` now returns the generated ID for wiring into the parent rendering

**Generator path bug (fixed):** The `writeTemplateYAMLs` function was writing template YAML inside the component subfolder (`BasicNextjs/Name/Name.yml`) instead of at the parent level (`BasicNextjs/Name.yml`). This caused serialization validation errors on every push. Fixed by writing to `parentDir` (the BasicNextjs folder) for the template `.yml`, while Data section and field YAMLs remain in the subfolder.

## Debug Pattern

When content doesn't render, add a yellow debug bar to the component:

```tsx
const fieldKeys = fields ? Object.keys(fields) : [];
// Render at top of component:
<div style={{ background: '#fef3c7', padding: '4px 8px', fontSize: '11px', fontFamily: 'monospace' }}>
  fields received: [{fieldKeys.join(', ')}]
</div>
```

This shows exactly what field keys Sitecore is sending. If they don't match what your component expects (e.g., `Image` instead of `image`), rename the CMS template fields to match.

## XM Cloud CLI Setup & Authentication

### Install dotnet (Linux)

```bash
wget -q https://dot.net/v1/dotnet-install.sh -O /tmp/dotnet-install.sh
chmod +x /tmp/dotnet-install.sh
/tmp/dotnet-install.sh --channel 8.0
echo 'export PATH="$HOME/.dotnet:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### Install Sitecore CLI tools

```bash
cd <project-root>
dotnet tool restore   # reads .config/dotnet-tools.json
```

### Authenticate to XM Cloud

**XM Cloud uses `dotnet sitecore cloud login` — NOT `dotnet sitecore login`:**

```bash
# Interactive browser auth (run on a machine with a browser):
dotnet sitecore cloud login --allow-write

# Then connect to the specific environment:
dotnet sitecore connect -n DEV --cm "https://xmc-<your-instance>.sitecorecloud.io" --ref xmcloud --allow-write=true

# Set as default:
dotnet sitecore env set-default -n DEV
```

Useful commands to discover project/environment info:
```bash
dotnet sitecore cloud project list
dotnet sitecore cloud environment list --project-id <id>
```

### CRLF fix for sitecore-tools CLI

On Linux, the `sitecore-tools` binary may have Windows line endings (CRLF) in its shebang, causing `env: 'node\r': No such file or directory`:

```bash
sed -i 's/\r$//' node_modules/@sitecore-content-sdk/cli/dist/cjs/bin/sitecore-tools.js
```

Alternatively run directly with node:
```bash
node node_modules/@sitecore-content-sdk/cli/dist/cjs/bin/sitecore-tools.js project component generate-map
```

## Serialization (Authoring) Approach

Instead of manually creating CMS items in Content Editor, define them as YAML files under `authoring/items/` and push with:

```bash
dotnet sitecore ser pull   # CMS → files (get existing items, folder IDs)
dotnet sitecore ser push   # files → CMS (deploy new items)
```

### YAML file requirements

- Every YAML file MUST start with `---` on the first line (Sitecore serialization parser requirement)
- Missing `---` header causes: `Invalid YAML format, missing expected --- header`
- Parent IDs must be real GUIDs that exist in CMS — use `dotnet sitecore ser pull` first to get existing folder IDs, or reference well-known parent IDs from already-serialized items

### How it works

`sitecore.json` at project root → points to `authoring/items/**/*.module.json` → each module.json defines which Sitecore paths to sync → YAML files represent Sitecore items.

### Known parent folder IDs (this project's XM Cloud instance)

These IDs were extracted from existing serialized items (ccl module):

| Folder | Sitecore Path | ID |
|--------|--------------|-----|
| Templates Project | `/sitecore/templates/Project` | `a722122a-181d-4660-8b33-6a86d76f34f5` |
| Renderings Project | `/sitecore/layout/Renderings/Project` | `1995806f-0a84-42b5-93b0-88f0e2ff872c` |
| Placeholder Settings Project | `/sitecore/layout/Placeholder Settings/Project` | `f5f0fbe3-61ad-4967-a5d8-8d760331d6a1` |

### YAML file path mapping

Files under `authoring/items/{module-items-path}/` map to Sitecore paths:
- The folder at the include boundary gets a YAML file with the include's last path segment as filename
- Sub-items go in subdirectories mirroring the Sitecore path
- E.g., `basic-nextjs/templates/BasicNextjs.yml` → folder at `/sitecore/templates/Project/BasicNextjs`
- E.g., `basic-nextjs/templates/BasicNextjs/Card.yml` → template at `/sitecore/templates/Project/BasicNextjs/Card`

### This project's module

Already created at `authoring/items/basic-nextjs/basic-nextjs.module.json`:

```json
{
    "namespace": "Project.BasicNextjs",
    "items": {
        "includes": [
            {"name": "templates", "path": "/sitecore/templates/Project/BasicNextjs", ...},
            {"name": "renderings", "path": "/sitecore/Layout/Renderings/Project/BasicNextjs", ...},
            {"name": "placeholderSettings", "path": "/sitecore/Layout/Placeholder Settings/Project/BasicNextjs", ...}
        ]
    }
}
```

To add a component via serialization: create the template and rendering YAML files under `authoring/items/basic-nextjs/`, then `dotnet sitecore ser push`. See `references/serialization-ids.md` for exact YAML field IDs, well-known template GUIDs, and structure. Also see `references/well-known-ids.md` for a quick-reference table of all GUIDs (template types, field IDs, rendering fields, and this project's folder IDs).

## Component Generator

A Node.js generator script creates everything for a new component in one step:

```bash
# Interactive mode (step-by-step prompts):
yarn generate:component

# CLI mode:
yarn generate:component Hero --fields title,description,backgroundImage

# Composite (parent + child items, like Accordion):
yarn generate:component Accordion --fields title --items title,description,image
```

The generator auto-detects field types by name:
- `image`, `icon`, `logo`, `photo`, `avatar`, `banner` → **Image**
- `link`, `cta`, `url`, `button` → **General Link**
- `description`, `body`, `content`, `text`, `rich` → **Rich Text**
- everything else → **Single-Line Text**

**What it creates:**
- `src/components/<Name>.tsx` — React component with `withDatasourceCheck`
- `authoring/.../templates/.../<Name>/` — template + Data section + field YAMLs
- `authoring/.../renderings/.../<Name>.yml` — rendering YAML
- Updates `headless-main.yml` — adds rendering to allowed controls
- Composite mode (`--items`) also creates child template + rendering (e.g., AccordionItem)

**After generating:**
```bash
dotnet sitecore ser push   # deploy to CMS
```

The script is at `scripts/generate-component.mjs`. It uses zero extra dependencies (Node built-in `readline`).

---

## Serialization — Pull/Push Pitfalls

### Module path conflicts with existing modules

If your module include paths overlap with an existing module (e.g., CCL module at `/sitecore/templates/Project/click-click-launch`), items may be created at the wrong path or get deleted by the other module's cleanup. **Namespace your items under a project-specific folder** to avoid conflicts:

```
/sitecore/templates/Project/senoko-energy-site/BasicNextjs/   ← yours
/sitecore/templates/Project/click-click-launch/...              ← CCL module (don't touch)
```

### Pull fails with "path did not exist"

This happens when:
1. Items were pushed but subsequently cleaned up by a conflicting module
2. The folder at the include boundary was deleted (different module shares the parent path)

**Fix:** push first to create items, ensure module paths don't overlap with other modules. If pull still fails, check that the items actually exist in CMS by running push and observing `[A]` (added) items — then pull should work.

### Folder items at the include boundary

When a folder YAML is at the include boundary (folder path = include path), the CCL module may delete it if it shares the parent namespace. Use a sub-namespace (e.g., `senoko-energy-site/BasicNextjs` instead of just `BasicNextjs` under Project) to isolate.

### Dev server hangs after build (cache deadlock)

After running `yarn build`, `yarn dev` may hang with port 3000 open but all
HTTP requests timing out. The `.next` production build cache conflicts with
Turbopack's dev-mode incremental compilation.

**Fix:** `rm -rf .next && yarn dev`

Always clear `.next` when switching between build and dev. The warning signs:
port is listening (`ss -tlnp` shows the port), but `curl` times out.
If the build succeeds (`yarn build` completes with routes listed) but dev
hangs, this is the cache issue — not a component error.

### Turbopack lockfile warning

If Next.js warns "detected multiple lockfiles", add to `next.config.ts`:
```ts
turbopack: { root: __dirname },
```

---

## XM Cloud CLI — Full Login Flow

```bash
# 1. Authenticate to XM Cloud (opens browser):
dotnet sitecore cloud login --allow-write

# 2. List projects to find your project ID:
dotnet sitecore cloud project list

# 3. List environments for your project:
dotnet sitecore cloud environment list --project-id <id>

# 4. Connect to the environment (--ref xmcloud is required for XM Cloud):
dotnet sitecore connect \
  -n DEV \
  --cm "https://xmc-<instance>.sitecorecloud.io" \
  --ref xmcloud \
  --allow-write=true

# 5. Set as default:
dotnet sitecore env set-default -n DEV

# 6. Now pull/push work:
dotnet sitecore ser pull
dotnet sitecore ser push
```

**Note:** `--allow-write` must use `=true` syntax (`--allow-write=true`) for v6 CLI. Without `=true`, it errors "Required argument missing."

**Note:** `dotnet sitecore login` (non-cloud) is for on-prem Sitecore. For XM Cloud, always use `dotnet sitecore cloud login`.

## Vercel Deployment

This project runs on Vercel as a standard Next.js app. Key settings:

| Setting | Value |
|---|---|
| Root Directory | `themes/senoko-energy` |
| Node Version | `22.x` |
| Build Command | `npm run build` (auto-detected) |

**Required env vars:** `SITECORE_EDGE_CONTEXT_ID`, `NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID`, `NEXT_PUBLIC_DEFAULT_SITE_NAME`, `SITECORE_EDITING_SECRET`

**Critical:** Vercel's `yarn install` uses `--production` by default, which skips `devDependencies` (including `@sitecore-content-sdk/cli` needed for `sitecore-tools` during build). Add `.npmrc` with `include=dev` to `themes/senoko-energy/`.

The build uses only Node.js (`sitecore-tools` + `next build`) — no `dotnet` CLI needed on Vercel.

---

---

## Project-Specific Notes

For the `senoko-nextjs` project:
- Site name: `senoko-energy-sites` (in `.sitecore/sites.json`)
- XM Cloud project: "Senoko Energy Website" (ID: `3TFK962Kwvk58tLC6EkWjn`)
- CM hostname: `xmc-senokoenerga9fb-senokoenerg3ec2-dev8619.sitecorecloud.io`
- CMS namespace: `senoko-energy-site/BasicNextjs` (under each Project path)
- Template path: `/sitecore/templates/Project/senoko-energy-site/BasicNextjs/`
- Rendering path: `/sitecore/layout/Renderings/Project/senoko-energy-site/BasicNextjs/`
- Placeholder: `headless-main` at `/sitecore/layout/Placeholder Settings/Project/senoko-energy-site/BasicNextjs/`
- Tailwind v4 via `globals.css` (`@import 'tailwindcss'`)
- Component props import: `lib/component-props` (NOT `@/lib/component-props` — `@/` alias not configured)
- Project root is now the flat basic-nextjs (extracted from `examples/` — other starters removed)
- Serialization module: `authoring/items/basic-nextjs.module.json`
- Component generator: `yarn generate:component` (script at `scripts/generate-component.mjs`)
- Parent folder IDs in serialization (verified from CMS): BasicNextjs templates folder = `81BB0C02-246F-4D96-B8C4-5A038D88F4C4`, renderings folder = `BFE53E9E-2E88-4A04-8FBE-DB3D394B46E6`, placeholder settings folder = `21315D57-B3A3-4688-87A3-97D917D2CE52`. Pull these fresh with `dotnet sitecore ser pull` if stale.
