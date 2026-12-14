# Project audit

Date: 14 December 2026. Scope: the workspace `Delivery App`, compared with the master brief for a multi-category hyperlocal platform in India.

## Repository map

| Area | What exists | What does not |
| --- | --- | --- |
| Root | `web/` and this `docs/` folder | No monorepo, no mobile apps, no infra, no README |
| Customer web | Next.js routes under `web/app/c` | No separate design-system package |
| Vendor | `web/app/v` | No vendor mobile app |
| Delivery partner | `web/app/r` in the browser | No Android or iOS app |
| Admin | `web/app/a`, read-only | No role editor, refunds, disputes, or audit log |
| Backend | `web/app/api/[...path]/route.ts` | No separate service, no queue, no websocket |
| Database | `web/data/db.json` | No Postgres, no migrations, no geospatial index |
| Auth | Email, scrypt password, bearer token | No OTP, no refresh rotation, no httpOnly cookie |
| Tests | `web/lib/logic.test.ts`, `web/lib/flow.test.ts` | No browser E2E suite, no lint |
| Deploy | `npm run dev`, `npm run build`, `npm start` | No Docker, CI, or cloud config |
| Env | None | No `.env`. Maps, SMS, and payments have no keys because they are not integrated |

External calls that do exist: browser geolocation, BigDataCloud reverse geocode in `web/components/halo.tsx`, Unsplash cover images, and a Google Maps directions link for riders.

## Architecture that is actually running

Roles are `customer`, `vendor`, `rider`, and `admin`. One in-process queue in `withDb` serializes writes. Customers see only their orders. Vendors see only their shop’s orders. Riders see their own trips plus ready, unassigned orders in their city. Admins see every order and a public user list. Shops and products are returned to every signed-in role because the customer catalogue is the same payload.

Money is calculated in `priceOrder`: item total, the shop’s delivery fee, and a flat ₹9 platform fee. Rider pay is delivery fee plus ₹18. Nothing is captured by a payment provider. UPI, card, and cash are labels stored on the order.

Location uses city centres for eight cities, plus device GPS when the browser allows it. Nearby filtering (`DELIVERY_RADIUS_KM = 8`) runs in the browser, not in the API.

## Requirement judgment

Statuses used below are defined in `FEATURE_COMPLETION_MATRIX.md`.

The product can demonstrate a neighbourhood order moving from customer to shop to rider on the web. It cannot be deployed as the platform described in the master brief. The largest absences are native apps, a real database, phone OTP, payments and refunds, KYC, stock quantities, configurable categories, and vendor-managed delivery.

## Failures found

No P0 functional break was left open in the order path that was executed.

These are real gaps, not crashes:

1. Handover had no code. Fixed in this session and covered by `npm run test:flow`.
2. The dev server and a production build share `web/.next`, so `next build` was not run while the server was up.
3. There is no lint command.
4. Seed resets when `SEED_VERSION` changes, which deletes local orders. That happened when the seed moved to version 4 so handover codes could be generated for demo orders.
5. `/api` sends `Access-Control-Allow-Origin: *` with bearer tokens. Any website can call the API if it has a token.
6. Sessions live in `localStorage` and are not expired.
7. Catalogue polling every 3 seconds is the only “live” update. It is not a push channel.

## What not to treat as done

Screens that render are not the same as regulated pharmacy fulfilment, real-time GPS tracking, or a payment. The pharmacy category is a normal shop menu. The tracking screen is a status list. The map link opens Google Maps in a new tab. Offers do not change the price.
