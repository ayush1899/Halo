# Technical debt

Ordered by the damage it does if the prototype is treated as production.

## P0

**Bearer tokens in localStorage, with no expiry.** `halo.tsx` stores `halo_token`. Any script on the page can read it. Sessions in `db.json` are removed only on logout. A stolen token works until the file is reset.

**CORS allows every origin.** `web/app/api/[...path]/route.ts` sets `Access-Control-Allow-Origin: *` and allows `Authorization`. A malicious page can reuse a token the browser is willing to attach. The header is not a cookie today, so a random site cannot read `localStorage`, but the API is still an open relay for anyone who has a token.

**The database is a JSON file in the web process.** `withDb` keeps one in-memory copy and writes `web/data/db.json`. Two Node processes will overwrite each other. A crash during `writeFile` can leave a partial file. Seed version bumps delete whatever was saved. This is acceptable for a demo and unsafe for orders.

**Handover codes have no attempt limit.** A wrong code returns 400 and the order stays put. A rider who can call the API can try all 10,000 codes. The code is hidden from the rider payload, which stops casual copying, not brute force.

## P1

**Business rules are split between the client and the server.** Radius, sort, search, and the wishlist run in the browser. Price, stock availability, and order status run on the server. A client can display a shop the API would still deliver from, because the API does not receive the customer coordinate on `POST /api/orders`.

**Categories, cities, and fees are compiled into TypeScript.** Adding electronics or a new city requires a code change and a new seed. That contradicts the brief’s “configurable without a major release.”

**Payments are labels.** `payment` is `upi`, `card`, or `cash`. The total is stored. No provider id, no captured amount, no refund.

**Polling is the live system.** Every signed-in page calls `/api/catalog` every 3 seconds. That will not scale, and a rider’s location is never sent.

**Admin is the same client with a wider read.** There is no permission table. `role === "admin"` is the only check, and admin has almost no write API. That is safer than a half-built admin, and it is not an operations console.

**Images are remote and decorative.** Covers come from Unsplash. Product cards use an empty `alt`. If the image host fails, the tint remains and the photo disappears. There is no owned media store.

## P2

**No lint and no end-to-end runner.** TypeScript and node:test cover money, the state machine, and three HTTP flows. They do not click the UI. The browser check in this audit was manual.

**Demo accounts and the password `halo123` are seeded in source.** Fine for a prototype. They must not ship.

**`next.config.ts` ignores ESLint during build.** Combined with no ESLint config, a production build would not catch lint issues even after one is added.

**Client catalogue includes every city’s shops.** The home screen filters by `cityId`. The network response does not. That is extra data, not another shop’s orders.

## P3

**No mobile shell.** A later Android or iOS app can call this HTTP API. The business rules that still live in React (`useNearby`, wishlist, search) would be reimplemented incorrectly unless they move to the API first.

**No observability.** Failures log with `console.error` in the API catch. There is no request id, metric, or audit trail.

## Do not “fix” by rewriting

The order state machine in `web/lib/logic.ts`, the role filters in the API, and the customer, vendor, and rider pages are the working core. Replace the JSON file and the payment label when those projects start. Do not replace the UI to make the matrix look finished.
