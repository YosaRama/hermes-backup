# Composite Components — Correct Placeholder Pattern

Composite components (parent + child items like Accordion, Carousel, TabList) require
`<Placeholder>` from `@sitecore-content-sdk/nextjs` to render children. Without it, child
items never appear — the parent renders but its children are invisible.

## The Broken Pattern (what the generator currently produces)

```tsx
// PARENT — WRONG: no Placeholder, children never render
const Accordion = ({ fields }: AccordionProps): JSX.Element => {
  return (
    <div>
      <Text field={fields?.title} />
      <div>
        {/* Items are rendered by Sitecore's placeholder system */}
        <div>Add AccordionItem items via the placeholder in Pages editor</div>
        {/* ↑ This is just static text! No children rendered! */}
      </div>
    </div>
  );
};
```

And ImageGrid hardcodes children instead of using a placeholder:

```tsx
// PARENT — WRONG: hardcoded child, no dynamic children
const ImageGrid = ({ fields }: ImageGridProps): JSX.Element => {
  return (
    <div>
      <Text field={fields?.gridnumber} />
      <div className="grid grid-cols-2 gap-4">
        <GridItem />    {/* ← hardcoded, not dynamic! */}
      </div>
    </div>
  );
};
```

## The Correct Pattern

```tsx
'use client';

import React, { JSX } from 'react';
import {
  Field,
  Text,
  RichText,
  Image,
  ImageField,
  Placeholder,        // ← 1. Import Placeholder
  withDatasourceCheck,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

// ── Child Item ──

type AccordionItemProps = ComponentProps & {
  fields: {
    title: Field<string>;
    description: Field<string>;
    image: ImageField;
  };
};

const AccordionItem = ({ fields: itemFields }: AccordionItemProps): JSX.Element => (
  <div>
    <Text field={itemFields?.title} />
    <RichText field={itemFields?.description} />
    <Image field={itemFields?.image} width={400} height={200} />
  </div>
);

// ── Parent Container ──

type AccordionProps = ComponentProps & {
  fields: {
    title: Field<string>;
  };
  // NOTE: NO "items" field — children come via rendering.placeholders, not fields
};

const Accordion = ({ fields, rendering }: AccordionProps): JSX.Element => {
  // ↑ 2. Destructure `rendering` — needed by Placeholder

  return (
    <div>
      <Text field={fields?.title} />
      <div>
        {/* 3. Render children via Placeholder */}
        <Placeholder name="items" rendering={rendering} />
      </div>
    </div>
  );
};

export default withDatasourceCheck()<AccordionProps>(Accordion);
export { AccordionItem };
```

## CMS Requirements for Composite Components

In addition to the code-side Placeholder, the CMS must have:

### 1. Placeholder Settings Item
A placeholder settings item at:
```
/sitecore/layout/Placeholder Settings/Project/<Site>/<Category>/<ParentComponentName>
```
with `Placeholder Key` set to `"items"` (must match the `name` prop in `<Placeholder>`).

**YAML format** for serialization (replace IDs and names):

```yaml
---
ID: "<new-guid>"
Parent: "<placeholder-settings-folder-id>"
Template: "5c547d4e-7111-4995-95b0-6b561751bf2e"
Path: "/sitecore/layout/Placeholder Settings/Project/<Site>/<Category>/<placeholder-key>"
SharedFields:
- ID: "7256bdab-1fd2-49dd-b205-cb4873d2917c"
  Hint: Placeholder Key
  Value: "<placeholder-key>"          # must match <Placeholder name="...">
- ID: "e391b526-d0c5-439d-803e-17512eae6222"
  Hint: Allowed Controls
  Value: |
    {<child-rendering-id>}            # rendering ID of the child component
- ID: "dbbbeca1-21c7-4906-9dd2-493c1efa59a2"
  Hint: __Shared revision
  Value: "<any-guid>"
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

Key field GUIDs used above:
- Placeholder Settings template: `5c547d4e-7111-4995-95b0-6b561751bf2e`
- Placeholder Key field: `7256bdab-1fd2-49dd-b205-cb4873d2917c`
- Allowed Controls field: `e391b526-d0c5-439d-803e-17512eae6222`

The `Placeholder Key` value MUST match the string passed to `<Placeholder name="..." />` in the React component exactly (case-sensitive).

### 1b. Parent Rendering MUST reference placeholder settings

The parent component's **rendering YAML** needs a `Placeholders` field that links to
the placeholder settings item. Without it, the Pages editor does not know the component
has child slots — the "Add component" button never appears.

Add this field to the parent rendering YAML:

```yaml
- ID: "069a8361-b1cd-437c-8c32-a3be78941446"
  Hint: Placeholders
  Value: "{<placeholder-settings-id>}"
```

Full rendering YAML example for a parent component:

```yaml
---
ID: "<rendering-guid>"
Parent: "<renderings-folder-id>"
Template: "04646a89-996f-4ee7-878a-ffdbf1f0ef0d"
Path: "/sitecore/layout/Renderings/Project/<Site>/<Category>/<ParentName>"
SharedFields:
- ID: "037fe404-dd19-4bf7-8e30-4dadf68b27b0"
  Hint: componentName
  Value: <ParentName>
- ID: "069a8361-b1cd-437c-8c32-a3be78941446"
  Hint: Placeholders
  Value: "{<placeholder-settings-id>}"       # ← THIS LINE is critical
- ID: "1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f"
  Hint: Datasource Template
  Value: "/sitecore/templates/Project/<Site>/<Category>/<ParentName>"
- ID: "b5b27af1-25ef-405c-87ce-369b3a004016"
  Hint: Datasource Location
  Value: ./Components
Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "25bed78c-4957-4165-998a-ca1b52f67497"
      Hint: __Created
      Value: 20250610T000000Z
```

### 2. Child Component Registered in Component Map (STANDALONE FILE)

**CRITICAL:** The component map is auto-generated by `sitecore-tools generate-map --watch`
(runs on every `yarn dev`). Manual edits are **overwritten** — the codegen regenerates the
entire file whenever it detects a change in `src/components/`.

**The codegen creates ONE entry per `.tsx` file**, using the filename (without extension) as
the component key. Named exports inside a parent file are NOT discovered.

**Solution: each child component must be its own `.tsx` file with a default export.**

```
src/components/
├── Accordion.tsx         → codegen creates 'Accordion' entry
└── AccordionItem.tsx     → codegen creates 'AccordionItem' entry  ✅
```

The parent file imports and re-exports:
```tsx
// Accordion.tsx
import AccordionItem from './AccordionItem';
// ... parent component code ...
export { AccordionItem };
```

**Wrong approach (gets overwritten):**
```ts
// ❌ NEVER do this — codegen will overwrite it:
import AccordionDefault, { AccordionItem } from 'src/components/Accordion';
['AccordionItem', { default: AccordionItem, componentType: 'client' }],
```

### 3. Child Template + Rendering YAMLs
The child item (AccordionItem) needs its own template and rendering YAMLs under
`authoring/items/<module>/templates/.../` and `renderings/.../`.

### 4. Allowed Controls on Parent Placeholder
The parent's placeholder settings item must list the child rendering in "Allowed Controls"
for the Pages editor to offer it as an insert option.

## Pitfall: `items` in fields type

Do NOT put `items: Field<string>` in the parent's fields type. Children are NOT regular
fields — they arrive through `rendering.placeholders`, not `fields`. The only fields
on the parent should be its own content fields (title, heading, etc.).

## Verification

After implementing the Placeholder pattern:
1. `yarn dev` — component should compile without errors
2. Place parent on a page in Pages editor
3. Click "Add here" on the placeholder zone — should show child component as insert option
4. Add child items — they should render inside the parent
