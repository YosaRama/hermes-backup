# Storr Website Project Reference

## Key Models (Prisma)

| Model | Table | Key Fields |
|-------|-------|------------|
| User | users | id, full_name, email, user_role_id |
| Creator | creators | id, user_id, name, bio, onboarding_completed, subscription_plan_id |
| CreatorStore | creator_stores | id, creator_id, slug, store_theme_id |
| SubscriptionPlan | subscription_plans | id, name, stripe_price_id, limits (Json), is_default |
| CreatorSubscription | creator_subscriptions | id, creator_id, stripe_subscription_id, status |
| MapGuideProduct | map_guide_products | id, creator_store_id, published, deleted |
| Affiliate | affiliates | id, creator_id, code (8-char), total_earned |
| AffiliateConversion | affiliate_conversions | id, affiliate_id, referred_creator_id, status |
| PlatformSetting | platform_settings | key (PK), value, value_type |

## Key Routes

| Route | Purpose |
|-------|---------|
| /creator/store | Store builder dashboard |
| /creator/subscription | Subscription plan selection |
| /creator/affiliate | Affiliate/referral page |
| /creator/settings | Account settings + Stripe Connect |
| /creator/orders | Order history |
| /creator/customers | Customer list |
| /stores/[slug] | Public creator storefront |

## Heavy Components (Performance-Sensitive)

- Map editor: src/contents/.../map-editor/ (TabContentSpot, SpotDetailForm, SortableSpotItem)
- Store displays: 4 variants in src/components/store-display/ (Minimal, Bold, Explorer, Spotlight)
- Theme previews: 4 variants in src/components/store-theme-preview/

## Fonts

- Inter (body, weights 400/500/600)
- Inter_Tight (headings)
- Space_Grotesk (display, weights 400/500/700)
- Poppins (theme font, weights 400/600)
- Outfit (theme font, weights 400/600)

## Stripe Integration

- Platform subscriptions: Storr's Stripe account (€29/mo for creators)
- Creator payouts: Stripe Connect (creator_payment_profiles.stripe_account_id)
- Affiliate payouts: Stripe Transfers from platform → creator Connect account
- Webhook: src/app/api/webhooks/stripe/route.ts (handles checkout, subscription lifecycle, invoices)
