# Next.js Performance — Audit Commands & Patterns

Quick-reference commands for auditing a Next.js codebase from the terminal.

---

## Audit Commands

### System health
```bash
free -h                                    # Memory pressure check
ps aux | grep -i 'next\|node' | grep -v grep | head -20  # Node processes
du -sh .next/cache/ 2>/dev/null            # Build cache size
```

### Codebase metrics
```bash
# Total lines of TypeScript
find src -name "*.tsx" -o -name "*.ts" | xargs wc -l | tail -1

# Count 'use client' boundaries
grep -rn "'use client'" src/ | wc -l

# Find heavy components (>400 lines)
find src -name "*.tsx" -exec wc -l {} + | sort -rn | head -20

# Find all barrel imports from a heavy library
grep -rn "import.*from 'antd'" src/ | wc -l
```

### Dependency check
```bash
# Find map library imports
grep -rn "maplibre-gl\|mapbox-gl\|leaflet\|react-map-gl" src/

# Find heavy dependencies in package.json
grep -E "puppeteer|chromium|three|chart" package.json
```

### Font audit
```bash
# Check root layout for fonts
grep -A5 "next/font/google" src/app/layout.tsx

# Count weight variants per font
grep -oP "weight: \['[^']*'\]" src/app/layout.tsx
```

---

## Fix Patterns

### TanStack QueryClient — useState lazy init (CRITICAL)

**File:** `src/components/container/global-provider/index.tsx`

The fix:
1. Extract `new QueryClient(...)` into a `makeQueryClient()` function outside the component
2. Use `const [queryClient] = useState(makeQueryClient)` inside the component
3. Add `gcTime`, `retry: 1`, `refetchOnWindowFocus: false`

### Fonts — display:swap + reduce weights

**File:** `src/app/layout.tsx`

Steps:
1. Add `display: 'swap'` to every `next/font/google` declaration
2. Reduce weight arrays: `['300','400','500','600','700']` → `['400','500','600']`
3. For theme-only fonts: `['400','600']` (2 weights)
4. Check if any fonts are only used in preview contexts — consider moving them

### Map components — next/dynamic with ssr:false

```tsx
import dynamic from 'next/dynamic'

const MapGuideProductMap = dynamic(
  () => import('@/components/product/map-guide/Map'),
  {
    ssr: false,
    loading: () => <div style={{ width: '100%', height: 800 }}><Skeleton active /></div>,
  }
)
```

### Variant components — dynamic import

For switch-case render patterns (4+ variants eagerly imported):
```tsx
const StoreDisplayBold = dynamic(() => import('@/components/store-display/StoreDisplayBold'))
const StoreDisplayMinimal = dynamic(() => import('@/components/store-display/StoreDisplayMinimal'))
// ... etc. Only the matched variant loads its JS.
```

### Monolith splitting

For files >400 lines:
1. Identify sub-components with their own state/imports
2. Extract to separate files in same directory
3. Update imports in the main file
4. The main file becomes an orchestrator (state + composition)

---

## Real-World Results (Storr Website)

| Metric | Before | After |
|--------|--------|-------|
| Font weight variants | ~20 | ~12 |
| QueryClient instances | Per-render | Single |
| Map loading | ~1MB eager | ~1MB on-demand |
| TabContentSpot.tsx | 620 lines | Split into 3 files |
| Store display load | 4 variants eager | 1 variant on-demand |

Files changed:
- `src/components/container/global-provider/index.tsx` — QueryClient leak fix
- `src/app/layout.tsx` — Font optimization
- `src/contents/authenticated/creator/store/products/map-guide/map-editor/TabContentSpot.tsx` — Dynamic map + split
- `src/contents/public/map-product/index.tsx` — Dynamic customer map
- `src/contents/authenticated/customer/creator-store/index.tsx` — Dynamic store displays
- `src/components/store-preview/index.tsx` — Dynamic theme previews
- `src/contents/.../map-editor/SpotDetailForm.tsx` — NEW extracted
- `src/contents/.../map-editor/SortableSpotItem.tsx` — NEW extracted
