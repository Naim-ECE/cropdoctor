# Payments with Polar (step by step, for first-timers)

**What Polar is.** Polar is the online shop that charges your customers. As the *merchant of record* it takes the card payment, calculates and pays the sales tax, handles refunds and chargebacks, and pays the rest out to you. You never touch card data. Your app only (1) asks Polar for a checkout link and (2) receives a signed message (a *webhook*) saying "order paid", which adds credits.

**Why Polar.** Lemon Squeezy no longer accepts new stores, and Stripe Managed Payments is waitlist-only. Dodo Payments only onboards people whose government ID is from a listed country, and Bangladesh is not on that list (only old accounts are grandfathered). Polar's docs list Bangladesh among the countries it can pay out to, and Polar is one of the providers TrustMRR can verify for the contest.

Polar has two separate worlds: **sandbox** (fake money, for testing, `sandbox.polar.sh`) and **production** (real money, `polar.sh`). They have separate accounts' data, products, tokens and webhooks. You set everything up twice.

## A. Check you can be paid out (do this first)
Polar pays out through Stripe Connect Express. Open Stripe's page "required verification information" and set: Platform Country **United States**, Dashboard Type **express**, Service Agreement **recipient**, Capability **transfers**, Account Country **Bangladesh**. The Business Type list shows whether *individual* is supported. (This is the check Polar's own docs describe. If individuals are not supported for Bangladesh, you would need a company type, so find that out on day 1.)

## B. Sandbox (testing)
1. Go to **sandbox.polar.sh**, sign up, create an organization.
2. **Products → New product**, twice. Both **one-time**, fixed price, USD:
   - "CropDoctor Starter - 20 credits", **$19**
   - "CropDoctor Pro - 100 credits", **$49**
   Open each product and copy its **Product ID** (a UUID). These are `POLAR_PRODUCT_STARTER` and `POLAR_PRODUCT_PRO`.
3. **Settings → Developers → New access token**. Give it the `checkouts:write` scope. Copy it once: this is `POLAR_ACCESS_TOKEN`.
4. **Settings → Webhooks → Add endpoint**:
   - URL: `https://YOUR-SITE/api/webhooks/payment` (for local tests use the Polar CLI to forward, or test on your deployed site)
   - Format: **Raw**
   - Events: **order.paid** and **order.refunded**
   - Copy the **secret** it shows: this is `POLAR_WEBHOOK_SECRET`.
5. Put the five values in the environment: `POLAR_ACCESS_TOKEN`, `POLAR_SERVER=sandbox`, `POLAR_WEBHOOK_SECRET`, `POLAR_PRODUCT_STARTER`, `POLAR_PRODUCT_PRO`. Redeploy.
6. Test: sign in, click **Get 20 credits**, pay with Polar's sandbox test card (a Stripe test card such as `4242 4242 4242 4242`, any future date, any CVC), return to /success and watch the credits appear. In Polar's webhook **Deliveries** log, **Redeliver** the event: credits must not double. Refund the order in the dashboard: credits must go back down.

## C. Production (real money)
1. At **polar.sh** (not sandbox) create the organization, finish its verification and **connect your payout account** (Stripe Connect Express). Polar reviews new organizations, so start this early.
2. Recreate the two products, the access token and the webhook endpoint (same URL, events **order.paid** and **order.refunded**). New product IDs, a new token and a new secret.
3. In the environment set `POLAR_SERVER=production` plus the new token, secret and product IDs. Redeploy.
4. In TrustMRR, connect the Polar account (follow TrustMRR's instructions for Polar).
5. Run `npm run check:launch -- --live`. It must pass.
6. **Do not buy anything yourself in production.** Test only in sandbox.

## D. Troubleshooting
| Symptom | Likely cause |
|---|---|
| Checkout button says "not available" | `POLAR_ACCESS_TOKEN` or a product id is missing |
| Checkout fails with 401/404 in the server log | token is from the other environment (sandbox token with `POLAR_SERVER=production`, or the reverse) |
| Polar delivery log shows 403 | wrong `POLAR_WEBHOOK_SECRET` (each endpoint and each environment has its own) or the request body was altered |
| Delivery log shows 202 "unknown product" | the order's product id does not match `POLAR_PRODUCT_STARTER/PRO` |
| Credits arrive late | the webhook can take a few seconds; /success polls for about 30 s |
