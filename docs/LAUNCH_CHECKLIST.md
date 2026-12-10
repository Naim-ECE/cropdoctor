# Launch checklist (Ship or Die $150K Hackathon, ends Dec 16, 2026 at 13:00 UTC)

Rules below were checked against the official Ship or Die pages and press coverage on Dec 6, 2026. Rules can change: re-read https://www.ship-or-die.com/100k-hackathon/rules yourself.

## 0. Originality: confirm these honestly BEFORE you go further
The business must start from zero **after** the launch (Nov 16, 13:00 UTC) **and after you accepted the rules**: no earlier code, prototypes, designs, landing pages or other work. Organizers review GitHub history, traffic sources and the domain's Wayback Machine history, and have already disqualified top entries over earlier code.
- [ ] I accepted the contest rules on the Ship or Die dashboard **before** I wrote any code for this business.
- [ ] Nothing for this business existed before that: no code, mockups, landing page, domain content or customers.
- [ ] The repo's first commit is after I accepted the rules, and the repo contains only this product. The domain is new (or has no previous content).
- [ ] My commits are real and chronological. Never backdate, squash everything into one dump, or rewrite history.
- If any answer is "not sure", ask the organizers in the hackathon Discord before launching.

## 1. What counts (from the official rules)
- Software, web apps, mobile apps, launch directories and marketplaces qualify. Courses, info products, agencies, consulting and **physical goods do not**.
- Solo only, one entry. Ranking is by **verified profit** = revenue minus refunds, chargebacks, payment fees and paid marketing.
- Revenue must be verified through **TrustMRR**. Supported providers listed in the rules: Stripe, Lemon Squeezy, Polar, Paddle Billing, Dodo Payments, RevenueCat, Superwall, App Store, Creem, Whop, Shopify, Razorpay.
- The **traffic tracker must be installed before any visitor or payment** and stay active.
- No self-purchases and no test transactions in live mode (test only in the Polar **sandbox**).

## 2. Payments: Polar
Follow [POLAR_SETUP.md](POLAR_SETUP.md). Start the production organization review and payout setup **today**; that is the step most likely to take days.

## 3. Ship or Die tracker
1. Dashboard > My Startup > traffic tracker: copy the **exact** snippet.
2. Put its script URL in `NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC` and any `data-*` attributes in `NEXT_PUBLIC_SHIPORDIE_TRACKER_ATTRS` as JSON. It is rendered in `src/app/layout.tsx` so it loads on every page. These are baked in at build time: redeploy after changing them.
3. Confirm in the page source that the script tag is present **before** you share the link anywhere.

## 4. Test in the Polar SANDBOX first (no real money)
- [ ] Sign in with an e-mail code.
- [ ] Upload a plant photo, see the locked preview.
- [ ] Buy a pack with the sandbox test card, return to /success, see credits arrive, unlock the report.
- [ ] In Polar's webhook delivery log, redeliver the event: credits must NOT double. Refund the sandbox order: credits must drop.
- [ ] A forged request to `/api/webhooks/payment` with a wrong signature returns 403.

## 5. Go live
1. Set production values (`POLAR_SERVER=production`, production token, secret and product ids) and redeploy.
2. `npm run check:launch -- --live` must pass.
3. Do **not** buy anything yourself in production.
4. Share the link only now.

## 6. Cost safety
Per-credit price ($0.95 / $0.49) is far above the capped per-call AI cost (output capped at 2,048 tokens, thinking budget 0, identical photos cached for 30 days, a global `DAILY_DIAGNOSIS_CAP`). Re-check Google's current pricing for your `GEMINI_MODEL`, and confirm the model id in Google AI Studio.

## 7. Distribution (this decides the result)
Post a short demo video on X every day with #shipordie, show real before/after diagnoses, and post in gardening, houseplant and small-farm communities. Organic traffic is free, so every sale is profit.
