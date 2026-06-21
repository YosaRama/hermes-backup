# Stripe Webhook Consolidation Pattern

When a project accumulates multiple Stripe webhook endpoints, consolidate them into one unified handler.

## Problem

Over time, projects may end up with 2-3 webhook endpoints:
- `/api/v1/stripe/events` — Connect account events (`account.updated`)
- `/api/v2/stripe/events` — Thin/lightweight events (v2 API, `parseEventNotification`)
- `/api/webhooks/stripe` — Checkout + subscription events

Each with its own signing secret and Stripe Dashboard configuration.

## Solution: Unified Webhook

Consolidate into a single `/api/webhooks/stripe` with fallback verification.

**Verification fallback pattern:**
1. Try `constructEvent` with main secret (handles checkout, subscription, Connect events)
2. On failure, try `parseEventNotification` with thin secret (just logs v2 events)
3. On second failure, return 400

## Key Points

- `constructEvent` and `parseEventNotification` use DIFFERENT signing mechanisms
- Thin webhook (v2 API) should only be logged, not used for business events
- After consolidation, configure ONE webhook endpoint in Stripe Dashboard with ALL event types
- Delete old endpoint files, remove unused env vars
- The unified handler imports the existing `stripeControllerHandleEvent` for `account.updated`
