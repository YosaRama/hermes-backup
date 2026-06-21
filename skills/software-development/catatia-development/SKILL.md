---
name: catatia-development
description: Catatia/Storr Next.js development — conventions, workflows, feature implementation, admin patterns, Stripe integration, and architectural preferences. Load when working on any Catatia-templated Next.js project.
---

# Catatia / Storr Development Workflow

Use when working on the Storr website (~/Documents/catatia/storr-website) or any project built on the Catatia Next.js dashboard template.

## Pre-work: Read the Agent Docs

Before any implementation, read these files in `./agent/`:
- `spec.md` — what the project is about, features
- `tech-spec.md` — architecture, ERD, data flows
- `template.md` — Catatia conventions (folder structure, naming, patterns)

## Workflow: Plan First, Then Implement (On Request Only)

1. **Survey existing code** — check what already exists (Prisma models, providers, hooks, API routes, pages) before proposing any changes
2. **Write a plan** to `./.hermes/plans/<feature-name>.md`. Use the plan template from `references/plan-template.md`.
3. **Present the plan summary** inline in the terminal, but the full plan lives in the .md file
4. **Get user approval** before implementing
5. **WAIT for explicit "let's implement" or "execute"** — Do NOT start implementing without the user's explicit go-ahead. After presenting a plan, stop and wait. The user may want to review, modify, or reject it before execution begins.
6. **Implement** following the layered architecture below, working from the .md plan file
7. **Verify** with `yarn tsc --noEmit` AND `yarn lint` — both must pass with zero errors. Run after every batch of changes, not just at the end.

## Layered Architecture (Catatia Template)

Every feature follows this exact order of layers. New files go in these directories:

| Layer | Directory | Pattern |
|-------|-----------|---------|
| **Schema** | `prisma/schema.prisma` | Prisma models + enums, run `prisma migrate dev --name <name>` |
| **Seed** | `prisma/seeds/<feature>.ts` | Upsert seed data, wire into `prisma/seed.ts` |
| **Provider** | `src/providers/<feature>.tsx` | DB queries: `GET_X`, `CREATE_X`, `UPDATE_X`, `DELETE_X` (UPPER_SNAKE_CASE) |
| **Model** | `src/models/<feature>.tsx` | TypeScript interfaces: `<Feature>DataModel`, `<Feature>PayloadCreateModel` |
| **Hook** | `src/hooks/data/<feature>.tsx` | TanStack Query: `use<Feature>`, `use<Feature>s`, mutations |
| **API Route** | `src/app/api/v1/<feature>/route.ts` | Next.js route handlers: GET/POST/PATCH/DELETE |
| **Controller** | `src/controller/<feature>.tsx` | Business logic + trigger wiring. NOT optional — every feature with logic beyond pure CRUD needs one. Stripe webhook handlers, notification creation, plan enforcement all go here, never in providers. |
| **Content** | `src/contents/<path>/index.tsx` | Page JSX — keeps `app/` pages thin |
| **Page** | `src/app/<path>/page.tsx` | Just imports the content component |
| **Util** | `src/utils/<util>.ts` | Pure utility functions |

## Verification (MANDATORY)

After EVERY implementation run BOTH commands. Both must pass clean:

```bash
yarn tsc --noEmit    # TypeScript — zero errors
yarn lint            # ESLint — zero warnings, zero errors
```

Do NOT consider the task complete until both pass. Fix all errors immediately. Present the output.

## Key Conventions

- Files: `kebab-case` for files, `PascalCase` for components, `camelCase` for hooks/functions
- Provider functions: `UPPER_SNAKE_CASE` (e.g., `GET_CREATOR_BY_ID`)
- DB operations use `db` from `@/utils/db-connection` (Prisma singleton)
- Auth: `requiredAuth()` from `@/utils/required-auth` on protected routes
- API response shape: `{ success, message, result, total? }`
- Errors: `throw new GeneralError({ code, error, error_code, details })`
- Pagination: `parseSearchParams(req.nextUrl.searchParams)` for list endpoints
- Notifications: `useMainNotification()` for success/error feedback

## Stripe-Specific Pitfalls

- **Stripe v2 Connect webhooks are incompatible with classic handlers.** Accounts created via `stripeClient.v2.core.accounts.create` emit `v2.core.event` objects (not `Stripe.Event`). The event type is `v2.core.account[configuration.merchant].capability_status_updated`, not `account.updated`. A handler checking `event.type === 'account.updated'` will **never fire** for v2 accounts. Fix: use pull-based sync via `stripeClient.accounts.retrieve()` (v1 API, works for v2 accounts). See `references/stripe-v2-connect-pitfalls.md` for full details and code patterns.
- **Refresh/Create-onboarding-link does NOT update the database.** The controllers `stripeControllerConnectAccount` and `stripeControllerCreateAccountOnboardingLink` only create/return onboarding URLs from Stripe's API. They should call `syncPaymentProfileFromStripe()` to pull current status and update the DB proactively. Without this, the DB stays stale forever if webhooks don't fire.
- **Stripe Connect return URL typo:** The `onboardingReturnURL` in `src/controller/stripe.ts` redirects creators back after Stripe onboarding. Verify it matches the actual settings page route: `/creator/settings` (not `/creator/store/setting`).
- **Multiple Stripe webhook endpoints:** The project has Stripe Connect API routes (`/api/v2/stripe/account/connections`, `/api/v2/stripe/account/connections/refresh`) which are frontend-facing endpoints for initiating Stripe onboarding — these are NOT webhook receivers. The webhook receiver is `/api/webhooks/stripe`. Don't confuse the two.
- **Stripe webhook verification methods:** `constructEvent` (classic, used for checkout/subscription/connect events) and `parseEventNotification` (thin v2 webhook, different signing). If consolidating webhooks, try `constructEvent` first, fall back to `parseEventNotification` for thin events. Each needs its own signing secret.

- **Controller vs Provider separation:** Providers are raw DB queries ONLY — single Prisma calls, no business logic, no validation, no orchestration. Controllers own ALL business logic: building notification messages, resolving rewards, enforcing plan limits, wiring trigger points (webhook → notification, affiliate → notification). Never put trigger wiring or business logic in providers. The Stripe webhook and API routes call controllers; controllers call providers. This is per `agent/template.md`.
- Prisma model names become camelCase on the client (e.g., `model PlatformSetting` → `db.platformSetting`)
- Creator model has `name` (not `full_name`); User model has `full_name`
- When adding relations, both sides need `@relation("name")` matching — Prisma will reject one-sided relations
- LSP diagnostics are often stale after `prisma generate` — run `yarn tsc --noEmit` for ground truth
- Transaction clients (`tx` parameter in seeds/controllers) have the same API as `db` but must be used within `db.$transaction()`
- When adding new fields to an existing model, search for ALL object literals that create that model (not just providers) — e.g. `authentication.ts` creates a full Creator object, seed files create Users. Every creation site must include the new field or TypeScript will reject.
- Seed order matters: plans must be seeded before users who reference plan IDs. Dependencies first.
- **`.next/types` cache causes stale TS errors after deleting route files.** After removing route files (e.g., deleting old webhook endpoints), `yarn tsc --noEmit` may report `Cannot find module` for the deleted files. Fix: `rm -rf .next/types` to clear Next.js's generated type cache.

## Architectural Preferences

The user consistently prefers general/extensible solutions over narrow ones. Follow these defaults unless told otherwise:

- **General tables over narrow ones**: Use key-value `platform_settings` for global configs, not dedicated tables per feature (e.g., don't create `affiliate_settings` — add rows to `platform_settings`)
- **JSON columns over individual columns**: When a feature needs multiple configurable limits, use a `Json?` column with a typed `parseX()` utility instead of adding `max_products Int?`, `max_spots Int?`, etc. This avoids migrations when new limits are added.
- **Stripe owns billing**: The DB stores Stripe product/price IDs as references. Stripe handles charges, invoices, subscription lifecycle. Free/default tiers have null Stripe IDs.

- `references/stripe-webhook-consolidation.md` — consolidate multiple Stripe webhook endpoints into one
- `references/stripe-v2-connect-pitfalls.md` — Stripe v2 Connect webhook event incompatibility and pull-based sync fix

## Feature Implementation Guide

For step-by-step feature development (Prisma schema → providers → controllers → hooks → content → page → sidebar → seed), see `references/feature-implementation-guide.md`. This covers the full 10-step sequence with naming conventions and common pitfalls.

## Admin Dashboard Patterns

For admin CRUD features (audit logging, role checks, sidebar branching, JSON casting), see `references/admin-crud-pattern.md`. The pattern covers: API routes → providers → content pages → audit logs → sidebar branching.

## Platform Settings

For the general-purpose key-value settings table used instead of feature-specific tables, see `references/platform-settings.md`.

## Stripe Integration

For Stripe subscription flow, Connect accounts, affiliate payout via Stripe Transfer, and payment profile access patterns, see `references/stripe-integration.md`.

## Linked References

- `references/feature-implementation-guide.md` — complete step-by-step feature development sequence
- `references/admin-crud-pattern.md` — admin CRUD pattern with audit logging, role checks, sidebar branching
- `references/platform-settings.md` — key-value platform settings table pattern
- `references/stripe-integration.md` — Stripe subscription, Connect, and affiliate payout patterns
- `references/json-limits-pattern.md` — reusable pattern for JSON config columns with typed parsers
- `references/stripe-v2-connect-pitfalls.md` — Stripe v2 Connect webhook event incompatibility and pull-based sync fix
- `references/stripe-webhook-consolidation.md` — consolidate multiple Stripe webhook endpoints into one
- `references/storr-project-reference.md` — Storr-specific project reference
- `references/plan-template.md` — plan template for new features
