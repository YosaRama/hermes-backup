# Stripe Integration Patterns for Catatia

## Two Stripe Accounts

The platform uses two distinct Stripe concepts:

1. **Platform account** (`STRIPE_SECRET_KEY`) — Storr's own Stripe account
   - Receives creator subscription payments (€29/mo)
   - Holds affiliate liability funds
   - Used for Stripe Transfers to creators

2. **Creator Connect accounts** (`creator_payment_profiles.stripe_account_id`) — each creator's connected Stripe account
   - Receives customer product payments directly
   - Receives affiliate payouts via Stripe Transfers from platform

## Subscription Flow (existing)

```
Creator clicks subscribe
  → POST /api/v1/subscription/checkout
  → stripeClient.checkout.sessions.create({ mode: 'subscription', ... })
  → Stripe webhook: checkout.session.completed
  → UPSERT_CREATOR_SUBSCRIPTION()
```

Stripe webhook handler: `src/app/api/webhooks/stripe/route.ts`

## Affiliate Payout via Stripe Transfer

```
Creator clicks "Withdraw"
  → POST /api/v1/affiliate/withdraw
  → Check: balance >= withdrawal_min (platform_setting)
  → Check: creator has stripe_account_id (via creatorStoreProviderFindByCreatorID)
  → stripeClient.transfers.create({
      amount: amount_in_cents,
      currency: 'eur',
      destination: creator_payment_profile.stripe_account_id,
    })
  → On success: INSERT affiliate_payout (status: completed)
  → UPDATE affiliates.total_earned -= amount
```

**Important:** Stripe Transfers require the platform to hold a positive balance. The platform receives subscription payments, so funds are always available.

## Creator Payment Profile Access

The `creatorStoreProviderFindByCreatorID` function in `src/providers/creator-store.ts`:
- Default include: `storeThemeSettings: true`
- To access Stripe info, you need: `creator: { include: { paymentProfile: true } }`
- Then access: `store.creator.paymentProfile.stripe_account_id`

## Subscription Credit with Affiliate Balance

For applying affiliate balance toward subscription payments:

1. Before creating Stripe checkout session, check `affiliates.total_earned`
2. If balance >= plan amount: deduct from balance, skip Stripe (manual subscription extension)
3. If balance < plan amount: deduct available, charge remainder via Stripe

This integration is not yet implemented — the withdrawal path is the current MVP.
