# Stripe v2 Connect — Critical Pitfalls

## v2 Webhook Events Are Structurally Different

Stripe accounts created via the **v2 API** (`stripeClient.v2.core.accounts.create`) emit **completely different webhook events** than classic v1 accounts.

| | v1 (classic) | v2 (Connect v2 API) |
|---|---|---|
| Event object | `Stripe.Event` | `v2.core.event` |
| Event type format | `account.updated` | `v2.core.account[configuration.merchant].capability_status_updated` |
| `charges_enabled` | Top-level boolean | Does NOT exist — buried in `configuration.merchant.capabilities.stripe_balance.payouts.status` |
| `payouts_enabled` | Top-level boolean | Same — derived from capability statuses |
| `requirements` | Top-level array | Differs per capability |

### Consequence

A webhook handler checking `event.type === 'account.updated'` and reading `account.charges_enabled` will **NEVER fire** for v2 Connect accounts. The handler silently does nothing — no error, no DB update.

### Real v2 event example

```json
{
  "id": "evt_test_...",
  "object": "v2.core.event",
  "type": "v2.core.account[configuration.merchant].capability_status_updated",
  "data": {
    "updated_capability": "stripe_balance.payouts"
  },
  "related_object": {
    "id": "acct_1Te...",
    "type": "v2.core.account",
    "url": "/v2/core/accounts/acct_1Te..."
  },
  "changes": {
    "before": { "configuration": { "merchant": { "capabilities": { "stripe_balance": { "payouts": { "status": "pending" } } } } } },
    "after":  { "configuration": { "merchant": { "capabilities": { "stripe_balance": { "payouts": { "status": "active" } } } } } }
  }
}
```

## Fix: Pull-Based Sync (Not Webhooks)

Since v2 webhook events are incompatible with the classic event handler, use **pull-based sync** instead:

```ts
// Use v1 retrieve API — works for v2 accounts and returns simplified fields
const account = await stripeClient.accounts.retrieve(stripeAccountId)

// These fields ARE populated even for v2 accounts
account.charges_enabled   // ✅ works
account.payouts_enabled   // ✅ works
account.requirements      // ✅ works
account.country           // ✅ works
account.default_currency  // ✅ works
```

### Where to sync

1. **On every refresh/onboarding link generation** — `stripeControllerCreateAccountOnboardingLink` calls sync before returning URL
2. **On initial connect** — `stripeControllerConnectAccount` calls sync after creating payment profile
3. **On-demand via API** — `POST /api/creator/v1/payment-profile/sync` for manual refresh from UI

### Sync function pattern

```ts
export async function syncPaymentProfileFromStripe(stripeAccountId: string): Promise<void> {
  const account = await stripeClient.accounts.retrieve(stripeAccountId)
  // ... check requirements, charges_enabled, payouts_enabled
  // ... update creator_payment_profiles + creator_store.can_accept_payments
}
```

### UI Pattern: "Refresh Status" button

Add a button on the settings page that calls the sync API without redirecting to Stripe. Only show "Continue Onboarding" (redirect) as a fallback when sync reveals pending requirements.
