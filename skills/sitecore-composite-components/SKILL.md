---
name: sitecore-composite-components
description: Create Sitecore XM Cloud parent-child components (Accordion/AccordionItem pattern) with Placeholder rendering, codegen-safe registration, and CMS wiring.
---

# Sitecore XM Cloud Composite Component Pattern

## When to load

- Creating parent-child Sitecore components (Accordion+AccordionItem, ImageGrid+GridItem, etc.)
- Child components not appearing in Pages editor or Content Editor
- "Placeholder not found" warnings in browser console
- Codegen overwrites manual component-map entries
- Need to wire placeholder settings to renderings in CMS

## Codegen-safe registration

The codegen scans `src/components/` and creates ONE component map entry per FILE. Named exports from a file are NOT picked up. **Rule: one component = one file.** Child components MUST be standalone `.tsx` files with their own default export.

## React: Placeholder for child rendering

Import `Placeholder` from `@sitecore-content-sdk/nextjs`. The parent must destructure `rendering` from props and pass it to `<Placeholder>`.

## CMS wiring (3 items)

1. **Placeholder Settings item**: Template `5c547d4e-...`, Placeholder Key field `7256bdab-...`, Allowed Controls field `e391b526-...`
2. **Parent Rendering**: Placeholders field `069a8361-b1cd-437c-8c32-a3be78941446` with placeholder settings ID
3. **Child Rendering + Template**: Standard items

## Common issues

| Symptom | Fix |
|---|---|
| Placeholder warning | Add children or Placeholders field on rendering |
| Child not in component map | Extract to standalone file with default export |
| No child slots in Content Editor | Placeholders field missing on parent rendering |
| Codegen overwrites manual map | Use standalone child files |

## Generator wiring

1. `writePlaceholderSettings` returns its ID
2. `yamlRendering` accepts `placeholdersId`, emits Placeholders field
3. Generate placeholder settings FIRST, pass ID to parent rendering
4. `generateTSX` returns `{ parent, child }` for composites (separate files)
