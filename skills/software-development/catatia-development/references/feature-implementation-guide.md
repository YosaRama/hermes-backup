# Feature Implementation Guide (Step-by-Step)

The Catatia dashboard template enforces a strict layered architecture. Every new feature follows this exact sequence.

## Architecture Layers (Top to Bottom)

```
app/api/v1/<feature>/route.ts     ← HTTP handlers (thin, just wires layers)
    ↓ calls
controller/<feature>.tsx          ← business logic (server-only)
    ↓ calls
providers/<feature>.tsx           ← Prisma DB queries (CRUD per entity)
    ↓ queried by
hooks/data/<feature>.tsx          ← TanStack Query hooks (client-side)
    ↓ used by
contents/<feature>/index.tsx      ← Page UI (JSX lives here)
    ↓ rendered by
app/(group)/<feature>/page.tsx    ← App Router page (thin wrapper)
```

**The rule:** `providers/` (direct DB queries) are ONLY called inside API controllers or public-facing pages for SEO. Inside the authenticated dashboard, everything MUST be client-side via TanStack Query hooks.

## Step 1: Prisma Schema

Add models, enums, and relations:

| Concept | Convention | Example |
|---------|-----------|---------|
| Model name | PascalCase | `Affiliate` |
| Table map | snake_case | `@@map("affiliates")` |
| Enum name | PascalCase | `AffiliateRewardType` |
| Enum value | PascalCase | `Flat` |
| Enum map | snake_case | `@map("flat")` |
| Field name | camelCase (Prisma) | `creatorId` |
| DB column | snake_case (via @map) | `@map("creator_id")` |

**Pitfall:** Prisma relation fields need matching `@relation("name")` on BOTH sides.

After schema change: `npx prisma migrate dev --name add_feature_name && npx prisma generate`

## Step 2: Platform Settings

Use the general-purpose `platform_settings` table for configurable values — never create feature-specific settings tables. See `references/platform-settings.md`.

## Step 3: Provider Layer (`src/providers/<feature>.tsx`)

One file per entity. Function naming: `VERB_ENTITY` (UPPER_SNAKE_CASE). Providers are raw DB queries ONLY — no business logic.

## Step 4: Models (`src/models/<feature>.tsx`)

TypeScript interfaces matching the API response shape. One file per entity.

## Step 5: Controller Layer (`src/controller/<feature>.ts`)

**NOT optional.** For any feature with business logic beyond pure CRUD:
- Validates input
- Orchestrates multiple providers
- Handles trigger wiring (webhook → notification, etc.)
- Returns structured results

## Step 6: Hooks (`src/hooks/data/<feature>.tsx`)

TanStack Query hooks. Two exports per file: `use<Features>` (list) and `use<Feature>` (single). Use `useMainNotification()` for success/error feedback.

## Step 7: Content Page (`src/contents/<feature>/index.tsx`)

All JSX lives here. `app/` pages are thin wrappers.

## Step 8: App Page (`src/app/(authenticated)/creator/(main)/<feature>/page.tsx`)

Thin wrapper that just imports the content component.

## Step 9: Sidebar Entry

Add to `src/data/sidebar-data.tsx` with Link, icon.

## Step 10: Seed Data

Add seed file in `prisma/seeds/<feature>.ts` and import in `prisma/seed.ts`. Seed function receives `tx: Prisma.TransactionClient`.

## Pitfalls

1. **Creator model field names:** Uses `name` not `full_name`. Use nested `user.full_name` for display.
2. **useMainNotification import:** Named export, not default.
3. **Prisma relation naming:** Both sides must have matching `@relation("name")`.
4. **creatorStoreProviderFindByCreatorID:** Does NOT include `paymentProfile` by default.
5. **LSP stale types:** After prisma migrate, LSP may show errors. Run `npx prisma generate && npx tsc --noEmit`.
6. **Transaction client in seeds:** Use `tx` not `db` inside transactions.
7. **`.next/types` cache:** After deleting route files, run `rm -rf .next/types`.
8. **Route group conflicts:** Pages at `src/app/dashboard/page.tsx` and `src/app/(authenticated)/dashboard/page.tsx` cannot co-exist.
9. **`authUser.role_name`** not `authUser.role`: Admin checks use `authUser.role_name === 'administrator'`.
10. **Prisma JSON casting:** `Record<string, unknown>` → `as unknown as Prisma.InputJsonValue`.
11. **Admin audit logging is mandatory:** Every admin mutation must call `CREATE_AUDIT_LOG`. See `references/admin-crud-pattern.md`.
12. **Stripe Connect return URL:** Must match actual route: `/creator/settings`.
13. **Stripe Connect refresh does NOT sync DB:** Use pull-based sync. See `references/stripe-v2-connect-pitfalls.md`.
