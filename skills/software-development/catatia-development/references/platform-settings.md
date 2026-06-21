# Platform Settings Pattern

The Catatia template uses a single `platform_settings` key-value table instead of feature-specific settings tables. This avoids schema migrations when adding new configurable values.

## Schema

```prisma
model PlatformSetting {
  key         String    @id @db.VarChar(100)
  value       String    @db.Text
  value_type  String    @db.VarChar(50)  // 'string' | 'number' | 'boolean' | 'json'
  description String?   @db.VarChar(500)
  updated_at  DateTime? @updatedAt
  @@map("platform_settings")
}
```

## Provider

`src/providers/platform-setting.tsx` provides:

- `GET_PLATFORM_SETTING(key)` → raw string value or null
- `GET_PLATFORM_SETTINGS(keys[])` → { [key]: value | null }
- `GET_PLATFORM_SETTING_PARSED<T>(key)` → parsed value (number/boolean/json)
- `GET_PLATFORM_SETTINGS_PARSED<T>(keys[])` → parsed values map
- `SET_PLATFORM_SETTING(key, value, type, description?)` → upsert

## Usage Pattern

```tsx
// Reading a numeric setting
const settings = await GET_PLATFORM_SETTINGS_PARSED<number>([
  'affiliate_reward_amount',
  'affiliate_withdrawal_min',
])
const reward = settings.affiliate_reward_amount ?? 5    // default 5
const min = settings.affiliate_withdrawal_min ?? 20       // default 20

// Reading a string setting
const type = (await GET_PLATFORM_SETTING_PARSED<string>('affiliate_reward_type')) ?? 'flat'
```

## Default Seed Data

`prisma/seeds/platform-setting.ts` — seeded inside `prisma/seed.ts` transaction:

```ts
const settings = [
  { key: 'affiliate_reward_amount', value: '5.00', value_type: 'number', description: 'Reward per referral (EUR)' },
  { key: 'affiliate_reward_type', value: 'flat', value_type: 'string', description: 'flat or percent' },
  { key: 'affiliate_withdrawal_min', value: '20.00', value_type: 'number', description: 'Minimum to withdraw' },
]

for (const s of settings) {
  await tx.platformSetting.upsert({
    where: { key: s.key },
    update: { value: s.value, value_type: s.value_type, description: s.description },
    create: s,
  })
}
```

## Why Not Feature-Specific Settings Tables?

- Adding a new setting = insert a row, no migration
- Single source of truth for all configs
- Admin dashboard can show all settings in one table
- No per-feature table bloat
- Same provider works for any setting

If a feature later needs complex structured config (e.g., JSON schema for template layouts), use `value_type: 'json'` and store JSON in the value field.
