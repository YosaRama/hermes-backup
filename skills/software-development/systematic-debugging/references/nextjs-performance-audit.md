# Next.js Performance Audit Checklist

Reference for the performance-specific quick-start in SKILL.md Phase 1.

---

## Step 1: System State

```bash
free -h                                    # RAM + swap
ps aux --sort=-%mem | head -10             # top memory consumers
du -sh .next/cache/ 2>/dev/null            # build cache size
find src -name "*.tsx" | xargs wc -l | tail -1  # total frontend LOC
```

Red flags: swap usage > 20% of RAM, node process > 1GB resident, `.next/cache` > 500MB.

---

## Step 2: Bundle Anatomy

```bash
# Count client boundaries (every 'use client' is a hydration boundary)
grep -rn "'use client'" src/ | wc -l

# Measure largest components
find src -name "*.tsx" -exec wc -l {} + | sort -rn | head -15

# Count UI library imports (barrel imports de-optimize tree-shaking)
grep -rn "from 'antd'" src/ | wc -l
grep -rn "from '@mui/" src/ | wc -l

# Find heavy dependencies (map libs, chart libs, animation)
grep -rn "maplibre-gl\|mapbox-gl\|d3-\|three\|framer-motion" src/
```

Red flags: >30 'use client' directives, components >500 lines, barrel imports of UI libs, multiple map/chart libraries imported eagerly.

---

## Step 3: Architectural Red Flags

Check each of these:

### 3a. QueryClient / TanStack Query memory leak
```tsx
// BAD — new QueryClient on every render
export default function Provider({ children }) {
  const queryClient = new QueryClient({...})  // LEAK
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

// GOOD — lazy init via useState
function makeQueryClient() { return new QueryClient({...}) }
export default function Provider({ children }) {
  const [queryClient] = useState(makeQueryClient)
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
```

### 3b. Missing `gcTime` (garbage collection time)
TanStack Query v5 renamed `cacheTime` to `gcTime`. Default is 5 min — every query's result stays in memory for 5 minutes after last use. For dashboard apps with many pages, this piles up.

```tsx
// BAD — accepts 5 min default, cache grows unbounded
new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60 * 5 } }
})

// BETTER — shorter gcTime, less retry, no refetch on focus
new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,       // 5 min
      gcTime: 1000 * 60 * 2,           // 2 min (clear unused faster)
      retry: 1,                         // was default 3
      refetchOnWindowFocus: false,
    },
  },
})
```

### 3c. No code splitting / lazy loading
Search for `next/dynamic` or `React.lazy`. If absent and there are components >300 lines or heavy deps like maps, it's a red flag.

```tsx
// GOOD — lazy load heavy components
import dynamic from 'next/dynamic'
const MapComponent = dynamic(() => import('@/components/Map'), {
  ssr: false,                           // map libs need browser APIs
  loading: () => <Skeleton />
})
```

### 3d. Too many fonts, no `display: 'swap'`
Each font variant is a separate network request. Without `display: 'swap'`, text is invisible until the font loads (FOIT).

```tsx
// BAD — 5 fonts, none with display:swap
const font1 = Inter({ subsets: ['latin'] })
const font2 = Poppins({ subsets: ['latin'] })
// ... 3 more

// GOOD — max 2-3 fonts, all with display:swap (default in next/font)
const body = Inter({ subsets: ['latin'], display: 'swap' })
const heading = Inter_Tight({ subsets: ['latin'], display: 'swap' })
```

### 3e. Map libraries: no cleanup on unmount
maplibre-gl / mapbox-gl hold WebGL contexts. If the map component doesn't destroy its instance on unmount, each navigation to a map page leaks GPU memory.

```tsx
// GOOD — cleanup on unmount
const mapRef = useRef<MapRef>(null)
useEffect(() => {
  return () => { mapRef.current?.getMap()?.remove() }
}, [])
```

### 3f. Puppeteer/Chromium for PDF generation
Check if `@sparticuz/chromium` or `puppeteer` are in dependencies. Each PDF generation launches a headless Chrome (~500MB). Ensure the browser instance is properly closed after each job.

---

## Step 4: Impact Quantification Table

Produce a table like this to communicate findings:

| # | Issue | Impact | Effort | Category |
|---|-------|--------|--------|----------|
| 1 | QueryClient leak | Memory leak (grows unbounded) | 5 min | CRITICAL |
| 2 | 5 Google Fonts | ~500KB first load | 3 min | MAJOR |
| 3 | maplibre-gl eager | ~1MB bundle, no cleanup | 10 min | MAJOR |
| 4 | No next/dynamic | All variants bundled together | 20 min | MAJOR |
| 5 | No gcTime set | Cache grows with navigation | 2 min | HIGH |

---

## Step 5: Plan Structure

The plan should follow this shape:

1. **Root Causes** — categorized by severity (CRITICAL / MAJOR / HIGH / MODERATE)
2. **Implementation Phases** — Phase 1: stop the bleeding (critical fixes), Phase 2: reduce bundle size, Phase 3: architectural improvements, Phase 4: monitoring
3. **Quick Wins Table** — actions that take <30 min total with biggest impact
4. **Verification Steps** — what to measure after each phase (yarn build, htop, DevTools Performance)
5. **Risk Notes** — what could break (font layout shift, SSR fallback for lazy-loaded components)
