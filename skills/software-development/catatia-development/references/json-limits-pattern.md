# JSON Limits Pattern

When a model needs multiple configurable limits that may grow over time, use a JSON column instead of individual columns.

## Schema

```prisma
model SubscriptionPlan {
  limits Json? @db.JsonB  // {"max_products":5,"max_spots":30,"max_images":10}
}
```

## TypeScript Type

```ts
// src/models/subscription.tsx
export type PlanLimits = {
  max_products: number | null   // null = unlimited
  max_spots: number | null
  max_images: number | null
  max_storage_mb: number | null
}
```

## Safe Parser Utility

```ts
// src/utils/plan-limits.ts
import type { PlanLimits } from '@/models/subscription'
import type { Prisma } from '@prisma/client'

export function parsePlanLimits(raw: Prisma.JsonValue | null | undefined): PlanLimits {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { max_products: null, max_spots: null, max_images: null, max_storage_mb: null }
  }
  const obj = raw as Record<string, unknown>
  return {
    max_products: typeof obj.max_products === 'number' ? obj.max_products : null,
    max_spots: typeof obj.max_spots === 'number' ? obj.max_spots : null,
    max_images: typeof obj.max_images === 'number' ? obj.max_images : null,
    max_storage_mb: typeof obj.max_storage_mb === 'number' ? obj.max_storage_mb : null,
  }
}
```

## Usage in API Route

```ts
const limits = parsePlanLimits(creator?.subscriptionPlan?.limits ?? null)
if (limits.max_products !== null && currentCount >= limits.max_products) {
  throw new GeneralError({ code: 403, error_code: 'PLAN_LIMIT_REACHED', ... })
}
```

## Adding a New Limit

1. Add field to the TypeScript type
2. Add parsing in the utility function
3. Update seed data JSON
4. Add enforcement check in the relevant API route

No migration needed — it's just a JSON field.
