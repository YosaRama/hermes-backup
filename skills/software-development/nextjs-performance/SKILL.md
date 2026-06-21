---
name: nextjs-performance
description: Audit and fix Next.js performance — memory leaks, bundle size, lazy loading, font optimization, component splitting. Use when diagnosing slow page loads, high memory usage, or large bundles in a Next.js project.
---

# Next.js Performance Audit & Optimization

Systematic methodology for diagnosing and fixing performance issues in Next.js applications (App Router, Ant Design, TanStack Query, map libraries, etc.).

---

## Audit Checklist (Run These First)

See `references/audit-commands.md` for copy-paste terminal commands.

1. **System memory check:** `free -h` — is swap being used? High swap = memory leak.
2. **Process check:** `ps aux | grep -i 'next|node'` — how many Node processes? What's their RSS?
3. **Codebase stats:** `find src -name "*.tsx" -o -name "*.ts" | xargs wc -l | tail -1` — total lines.
4. **'use client' count:** `grep -rn "'use client'" src/ | wc -l` — how much is client-hydrated.
5. **Font count:** Check `layout.tsx` for `next/font/google` imports — count weight variants.
6. **Heavy dependencies:** Look for mapbox-gl, maplibre-gl, three.js, chart libraries — are they lazy-loaded?
7. **Monolithic files:** `wc -l` on files > 400 lines — candidates for splitting.
8. **Global provider:** Check if `new QueryClient()` or similar is inside component body (memory leak).

---

## Critical Fix: TanStack QueryClient Memory Leak

**Symptom:** Memory grows over time, never stabilizes. Node process keeps expanding.

**Root cause:** `new QueryClient({...})` inside the component body of a global provider. Every re-render creates a new instance with its own cache that never gets garbage collected.

**Fix pattern:**

```tsx
// ❌ BROKEN — new instance on every render
export default function GlobalProvider({ children }) {
  const queryClient = new QueryClient({...})  // LEAK!
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

// ✅ FIXED — single instance via useState lazy init
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 2,       // aggressively free unused cache
        retry: 1,                     // was default 3
        refetchOnWindowFocus: false,  // reduce unnecessary refetches
      },
    },
  })
}

export default function GlobalProvider({ children }) {
  const [queryClient] = useState(makeQueryClient)
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
```

---

## Font Optimization

**Audit:** Count weight variants per font. Every weight is a separate download.

**Fix pattern:**
- Add `display: 'swap'` to ALL font declarations (text renders immediately in fallback font)
- Reduce weight variants: Inter 5 weights → 3 (400, 500, 600) is usually enough
- Theme-only fonts (creator-selectable): 2 weights (400, 600) instead of 5
- Remove fonts that are only used in isolated previews from root layout

**Before → After example:** 25 weight variants → 12 (~50% reduction in font bytes)

---

## Lazy Loading with next/dynamic

**Rule:** Any component >200 lines OR importing a heavy library (>200KB) should be `next/dynamic` with `ssr: false` if it's a map, chart, or editor.

**Pattern for maps (maplibre-gl, mapbox-gl, leaflet):**
```tsx
const MapComponent = dynamic(() => import('@/components/Map'), {
  ssr: false,
  loading: () => <Skeleton active />,
})
```

**Pattern for theme/display variants (switch-case renders):**
```tsx
// Instead of eager-importing all 4 variants:
const StoreDisplayBold = dynamic(() => import('./StoreDisplayBold'))
const StoreDisplayMinimal = dynamic(() => import('./StoreDisplayMinimal'))
// ... only the matched variant loads its JS
```

---

## Component Splitting

**Rule:** Files >400 lines should be split. Extract sub-components that:
- Are conditionally rendered (modals, drawers, side panels)
- Have their own state management
- Import heavy libraries

**Pattern:**
- Extract form/drawer content → `FeatureDetailForm.tsx` (only loads when drawer opens)
- Extract list item with drag-and-drop → `SortableItem.tsx` (uses @dnd-kit hooks)
- Main file becomes an orchestrator (imports + passes props)

---

## Verification After Fixes

After every batch of performance fixes, run these mandatory checks:

```bash
# Type check — must pass
yarn tsc --noEmit

# Lint check — must pass
yarn lint
```

Then monitor runtime behavior:

1. Run dev server → monitor `htop` for Node RSS over 5 minutes of navigation (RSS should stabilize, not grow)
2. Lighthouse Performance score — target >90
3. `yarn build` — check bundle sizes in `.next/` output

---

## Pitfalls

- **Don't blindly drop theme fonts from root layout** — if they're user-selectable for storefronts, they need to be available globally. Instead, reduce weight variants.
- **`next/dynamic` with `ssr: false`** means the component won't render on first paint. Always provide a skeleton `loading:` prop.
- **Type imports break with `next/dynamic`** — when converting an eager import to `const Component = dynamic(() => import('./Component'))`, keep the type import separate: `import type { ComponentProps } from './Component'`. Without it, TypeScript can't infer props types and callsites will error with \"does not exist on type IntrinsicAttributes\". Also: dynamic imports expose pre-existing prop mismatches — if the caller passes props not declared in the component's type, TypeScript will now catch it (eager imports silently hid this). Fix the component's props type to include any valid props the caller passes.
- **Type imports break with `next/dynamic`** — when you change an eager import to `const Component = dynamic(() => import('./Component'))`, keep the type import separate: `import type { ComponentProps } from './Component'`. Without it, TypeScript loses props type inference and callsites that pass props will error with "does not exist on type IntrinsicAttributes". Also check that all props passed to the component are actually declared in the props type — dynamic imports expose pre-existing mismatches that eager imports silently hide.
- **Check `display: 'swap'` works with Ant Design** — Antd's CSS may override font display. Test with Chrome DevTools → Rendering → disable cache.
- **After `npx prisma migrate dev`, the LSP may show stale errors** about new model properties not existing on `PrismaClient`. Run `npx prisma generate` and `npx tsc --noEmit` to verify — LSP-only errors about new models can be ignored.
