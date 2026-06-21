---
name: sitecore-xmc-development
description: Develop Sitecore XM Cloud front-end components with Content SDK v2.x — component patterns, registration, CMS serialization (YAML push/pull), and debugging common Pages editor issues.
---

# Sitecore XM Cloud Development (Content SDK v2.x)

## When to load

- Creating, registering, or debugging Sitecore XM Cloud Next.js components
- Setting up CMS items (templates, renderings, placeholder settings)
- Working with Sitecore serialization (`dotnet sitecore ser push/pull`)
- Debugging Pages editor: white box, no datasource, fields not rendering
- Scaffolding new Sitecore components or serialization YAML files

## Component pattern (Content SDK v2.x)

Every Sitecore component MUST follow this exact pattern:

```tsx
'use client';                                // 1. Client directive REQUIRED

import { ComponentProps } from 'lib/component-props';  // 2. Extend ComponentProps
import {
  Field, ImageField, Text, RichText, Image,
  withDatasourceCheck,                       // 3. HOC for datasource lifecycle
} from '@sitecore-content-sdk/nextjs';

type MyComponentProps = ComponentProps & {   // 4. fields on top-level props
  fields: {
    title: Field<string>;
    body: Field<string>;
    image?: ImageField;
  };
};

const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div>
      <Text field={fields?.title} />
      <RichText field={fields?.body} />
      <Image field={fields?.image} width={400} height={300} />
    </div>
  );
};

export default withDatasourceCheck()<MyComponentProps>(MyComponent);
//        ^^^^^^^^^^^^^^^^^ 5. Wrap with HOC always
```

**Common mistakes:**
- Missing `'use client'` — Pages editor needs client-side rendering
- Not extending `ComponentProps` — no access to `page`, `rendering`, `params`
- Using `props.fields` without `withDatasourceCheck()` — no datasource lifecycle
- Manual `if (!props.fields)` guard — HOC handles this, manual guard breaks editing mode

## Component registration

Registration is **automatic** via auto-generated files. No manual steps needed:

1. Place component in `src/components/`
2. Run `npx sitecore-tools project component generate-map` (runs on every `yarn dev`)
3. Both `.sitecore/component-map.ts` and `.sitecore/component-map.client.ts` auto-update

The component-map key (e.g., `'MyComponent'`) is the `Component Name` field in the CMS rendering item.

**BYOC registration** (`src/byoc/index.hybrid.ts`): Import the component file for FEAAS client registration. This is needed for Pages editor integration.

## CMS item creation

Every component needs 3 CMS items. Two approaches:

### Approach A: Serialization YAML (preferred — code-driven)

1. Ensure module.json exists under `authoring/items/` scoping the paths:
```json
{
  "namespace": "Project.BasicNextjs",
  "items": {
    "path": "basic-nextjs",
    "includes": [
      { "name": "templates", "path": "/sitecore/templates/Project/BasicNextjs", "allowedPushOperations": "CreateUpdateAndDelete" },
      { "name": "renderings", "path": "/sitecore/Layout/Renderings/Project/BasicNextjs", "allowedPushOperations": "CreateUpdateAndDelete" }
    ]
  }
}
```

2. Create template YAML (use well-known template IDs — see `references/well-known-ids.md`)
3. Create rendering YAML with these required fields:
   - `componentName` → matches component-map key
   - `Datasource Template` → path to template (e.g., `/sitecore/templates/Project/BasicNextjs/MyComponent`)
   - `Datasource Location` → `./Components` (relative — creates datasources in Components folder under page)

4. Run `dotnet sitecore ser push`

### Approach B: Content Editor (manual)

Create 3 items: Template (with Data section + fields), JSON Rendering (with Component Name, Datasource Location, Datasource Template), Placeholder Settings (add to Allowed Controls on headless-main).

### Required Rendering Fields

| Field | Value | Notes |
|-------|-------|-------|
| Component Name | Exact match to component-map key | Case-sensitive |
| Datasource Location | `./Components` | Relative to page |
| Datasource Template | Full template path | e.g., `/sitecore/templates/Project/BasicNextjs/Card` |

## Debugging Pages editor issues

### "No datasource" warning

The `withDatasourceCheck()` HOC shows this when no datasource exists. Fix:
1. Check the rendering's **Datasource Location** is set (e.g., `./Components`)
2. Check the rendering's **Datasource Template** points to the correct template
3. Pre-create a datasource item manually in Content Editor, then browse to it in Pages editor

### White box / content not rendering

**If the box IS visible (border/shadow/bg but no content):**
- Field names in CMS template don't match component's `fields` prop names (case-sensitive)
- Add a debug bar: `<div style={{background:'#fef3c7',fontSize:'11px'}}>fields: [{Object.keys(fields||{}).join(',')}]</div>`
- Fix: rename template fields to match component exactly

**If no styling at all (just raw text):**
- Tailwind CSS may not load in Pages editor iframe
- Use React `style` props (inline styles) instead of Tailwind classes
- Inline styles always work across iframe boundaries

### Field edit works but rendered output blank

This means datasource is connected but field values aren't rendering. Check:
1. Template field names match component's `fields` keys exactly
2. Content is saved/published
3. The Sitecore field component (`Text`, `RichText`, `Image`) receives the correct field object

## Serialization YAML reference

### Template item IDs

| Item type | Template ID |
|-----------|-------------|
| Template Folder | `0437fee2-44c9-46a6-abe9-28858d9fee8c` |
| Template | `ab86861a-6030-46c5-b394-e8f99e8b87db` |
| Template Section | `e269fbb5-3750-427a-9149-7aa950b49301` |
| Template Field | `455a3e98-a627-4b40-8035-e683a0331ac7` |
| JSON Rendering | `04646a89-996f-4ee7-878a-ffdbf1f0ef0d` |

### Rendering field IDs

| Field | ID |
|-------|-----|
| componentName | `037fe404-dd19-4bf7-8e30-4dadf68b27b0` |
| Datasource Template | `1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f` |
| Datasource Location | `b5b27af1-25ef-405c-87ce-369b3a004016` |
| Type (for fields) | `ab162cc0-dc80-4abf-8871-998ee5d7ba32` |

### YAML file path mapping

Files under `authoring/items/{module-items-path}/` map to Sitecore paths:
- `{module-items-path}/{include-name}/{last-seg-of-include-path}/{rest-of-sitecore-path}.yml`
- E.g., `basic-nextjs/templates/BasicNextjs/Card.yml` → `/sitecore/templates/Project/BasicNextjs/Card`

### Deployment

```bash
dotnet sitecore ser pull   # CMS → files (get existing items, fill in parent IDs)
dotnet sitecore ser push   # files → CMS (deploy new/updated items)
```

Requires: `dotnet sitecore login --client-credentials --client-id ... --client-secret ... --cm ... --allow-write`

## Pitfalls

1. **`@/` path alias not configured in basic-nextjs** — use `lib/component-props` not `@/lib/component-props`. Check tsconfig.json `paths`.
2. **CRLF in node_modules binary** — `sitecore-tools` CLI may have Windows line endings. Fix: `sed -i 's/\r$//' node_modules/@sitecore-content-sdk/cli/dist/cjs/bin/sitecore-tools.js`. Then use `node path/to/sitecore-tools.js ...` or the fixed binary.
3. **Datasource Location empty** — Rendering won't auto-create datasources. Set to `./Components`.
4. **Template field names case-sensitive** — Component expects `fields.title`, but CMS field named `Title` → mismatch. Fields must match exactly.
5. **Don't move `.env.local` without care** — it contains secrets and is git-ignored. When restructuring project, preserve it.
6. **After moving project root** — run `yarn install` to recreate node_modules.
