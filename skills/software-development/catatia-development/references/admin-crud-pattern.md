# Admin CRUD Pattern

When building admin dashboard CRUD features for the Catatia template, follow this pattern for every entity (customers, creators, orders, affiliates, etc.).

## Architecture

```
src/app/api/v1/admin/<entity>/route.ts        → GET list, POST create
src/app/api/v1/admin/<entity>/[id]/route.ts    → GET detail, PATCH update, DELETE/refund
src/providers/admin-<entity>.tsx               → Raw DB queries
src/contents/authenticated/admin/<entity>/index.tsx  → List page UI
src/contents/authenticated/admin/<entity>/detail.tsx → Detail page UI
src/app/(authenticated)/dashboard/<entity>/page.tsx  → List route
src/app/(authenticated)/dashboard/<entity>/[id]/page.tsx → Detail route
```

## Access Control

All admin API routes AND the layout must check `authUser.role_name === 'administrator'`. **Pitfall:** `AuthUser` has `role_name` (string), not `role.name`. Using `authUser.role?.name` fails at type-check.

```ts
// Correct
const { authUser } = await requiredAuth()
if (authUser.role_name !== 'administrator') {
  throw new GeneralError({ code: 403, error: 'FORBIDDEN', ... })
}
```

Layout check (`src/app/(authenticated)/dashboard/layout.tsx`):
```ts
const session = await auth()
if (session?.user?.role?.name !== 'administrator') {
  redirect('/login')
}
```

## Audit Logging

Every destructive or mutation admin action MUST be logged:
```ts
import { CREATE_AUDIT_LOG } from '@/providers/admin-audit'

await CREATE_AUDIT_LOG({
  admin_user_id: authUser.id,
  action: 'update_customer',
  target_type: 'user',
  target_id: id,
  metadata: { before: oldValue, after: newValue },
})
```

The `AdminAuditLog` table:
```prisma
model AdminAuditLog {
  id            String    @id @default(dbgenerated("uuidv7()")) @db.Uuid
  admin_user_id String    @db.Uuid
  action        String    @db.VarChar(100)
  target_type   String    @db.VarChar(100)
  target_id     String?   @db.VarChar(255)
  metadata      Json?     @db.JsonB
  created_at    DateTime  @db.Timestamptz()
  adminUser     User      @relation(fields: [admin_user_id], references: [id])
  @@map("admin_audit_logs")
}
```

## JSON Metadata in Prisma

When storing `Record<string, unknown>` in a Prisma `Json?` field, TypeScript requires explicit casting:
```ts
metadata: params.metadata ? (params.metadata as unknown as Prisma.InputJsonValue) : undefined,
```

## Sidebar Branching

Admin and creator see different sidebars. Check `session.user.role.name === 'administrator'` to branch:
```tsx
const { data: session } = useSession()
const isAdmin = session?.user?.role?.name === 'administrator'

if (isAdmin) return adminMenu()
return creatorMenu()
```

## API Response Shapes

- List: `{ success: true, message: 'OK', result: items[], total: number }`
- Single: `{ success: true, message: 'OK', result: item }`
- Mutation: `{ success: true, message: 'Created/Updated/Deleted', result?: item }`

## Ant Design Table Patterns

When using nested dataIndex (e.g., `creator.user.email`):
```tsx
{ title: 'Email', dataIndex: ['user', 'email'], key: 'email' }
```

Table render functions with `Record<string, unknown>`:
```tsx
render: (v: number, r: Record<string, unknown>) => `${(r.currency as string)?.toUpperCase()} ${v.toFixed(2)}`
```

Row click navigation:
```tsx
onRow={(r: { id: string }) => ({ onClick: () => router.push(`/dashboard/customers/${r.id}`), style: { cursor: 'pointer' } })}
```
