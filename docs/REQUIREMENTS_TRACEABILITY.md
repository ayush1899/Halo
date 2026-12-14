# Requirements traceability

Each row is a requirement from the master brief. “Current” is what the code does today. Priorities: P0 breaks trust, money, or isolation. P1 is required for a real pilot. P2 improves the product. P3 is the broader platform.

## P0

| Requirement | Current | Missing | Cause | Dependency | Next step | How to verify |
| --- | --- | --- | --- | --- | --- | --- |
| Shop data isolation | Vendor orders are filtered. Product edits check `shopId` | A vendor still downloads the public catalogue, which is acceptable. They must not receive other shops’ orders or handover codes | Catalogue payload is shared | None | Keep order redaction in `visibleOrder` | `npm run test:flow` |
| Handover proof | Four-digit code, hidden from rider and shop | Code is not rotated, and there is no attempt limit | Added in this audit as the minimum safe handover | None | Rate-limit wrong codes | Flow test plus the tracking screen |
| Customer cannot cancel someone else’s order | `availableActions` checks `customerId`. `test:flow` registers a second customer, cancels Aanya’s placed order, and gets 400. The order stays `placed` | Attempt limiting and session expiry are still open | The check lives in the state machine | None | Keep the flow test | `npm run test:flow` |

## P1

| Requirement | Current | Missing | Cause | Dependency | Next step | How to verify |
| --- | --- | --- | --- | --- | --- | --- |
| Phone OTP login | Email and password | SMS OTP and verified phone | No SMS provider | SMS credentials | Add a provider behind an interface. Do not fake delivery | A test number receives a code |
| Payments | UPI, card, and cash labels | Capture, failure, and refund | No gateway | Razorpay or equivalent, Indian merchant account | Record payment intent and webhook status on the order | A test payment in the gateway dashboard |
| Stock | `available` boolean | Quantity, low-stock, oversell protection | Product type has no stock field | None for a simple counter | Decrement stock inside `placeOrder` | Two concurrent orders cannot pass zero |
| Persistent database | JSON file, one process | Migrations, backups, more than one server | Prototype choice | Postgres | Move users, shops, products, orders, sessions | Two app instances see one order |
| Server-side delivery radius | Browser filters to 8 km | API still returns every shop | Discovery was built in the client | Shop coordinates, which already exist | Filter in `catalog` by customer origin | A shop 20 km away is absent from the response |
| Vendor KYC and bank details | Shop is created already open | Documents, review, rejection, settlement account | No verification workflow | File storage | Hold new shops closed until an admin approves | Unapproved shop cannot receive `placed` orders |
| Rider verification | Any registration can go online | Documents and approval | Same gap | File storage | `online` stays false until approved | Unapproved rider `claim` returns 400 |
| Operating hours | Open boolean | Weekly hours | Not modeled | None | Store hours and derive `open` | A shop after close rejects checkout |
| Order notifications | Inbox is a list of orders | Push to customer, shop, and rider | No push service | FCM or APNs, which also needs mobile apps | On status change, write a notification row and send push when a device token exists | Status change creates a row |
| Cancellation after accept | Customer can cancel only while `placed` | Policy for later cancellation and refund | No refund ledger | Payments | Define which statuses are cancellable and record the refund | Cancel from `accepted` follows the written rule |
| Categories the brief named | Eight seeded categories | Electronics, fashion, beauty, home, and admin-created categories | `CategoryId` is compiled in | Database | Store categories as data, not a union | Admin adds a category and a shop can select it without a deploy |
| Vendor-managed delivery | Platform rider only | Shop can deliver itself | Not in the state machine | None | A shop flag skips `claim` and lets the vendor mark en route and delivered with the same code | Order never appears in the rider queue |

## P2

| Requirement | Current | Missing | Cause | Next step | How to verify |
| --- | --- | --- | --- | --- | --- |
| Search suggestions | Query filters shops and products | Recent searches, suggestions, filters beyond sort | Client-only query string | Debounced suggestions from the catalogue | Typing “marg” shows the pizza before submit |
| Multiple addresses | One `user.address` | A list with a selected default | Single object | `addresses: Address[]` | Checkout can switch between Home and Work |
| Wishlist on the server | `localStorage` | Survives a new device | No API | `POST /api/saved` | A second browser shows the same hearts |
| Reviews | Seeded `rating` and `reviews` | Customer submission and shop reply | No review collection | One review per delivered order | Rating changes only after delivery |
| Rider incentives | Earnings are fee + ₹18 | Campaigns and bonuses | Not modeled | An incentive rule evaluated at deliver | A qualifying trip shows a bonus line |
| Admin operations | Read-only table | Suspend user, refund, coupon, dispute, audit | No write APIs for admin | Start with suspend and an audit row per admin write | A suspended user receives 401 |
| Coupons | Static offer cards | Code entry and a discounted total | Would lie if the client discounted and the server did not | Server computes the discount | Wrong code is rejected and the total matches the API |
| Maps in the rider UI | External Google link | In-app route and live location | No map SDK and no rider coordinate stream | Store rider lat/lng on a timer | Customer tracking shows a moving point |
| Staff accounts for a shop | One vendor user per shop | Roles inside the shop | Single `shopId` | Invite users with a shop role | Staff cannot edit bank details |
| Accessibility and mobile web | Focus rings and a bottom dock | No mobile-width pass, product images have empty alt text | Audit time was spent on the order path | Give product images a name and retest at 390px | VoiceOver or a mobile viewport snapshot |

## P3

| Requirement | Current | Missing | Next step |
| --- | --- | --- | --- |
| Native customer, vendor, and rider apps | Not started | Entire clients | Share the existing HTTP API. Do not fork business rules into the apps |
| SEO storefront for every shop | `/` lists shop names from the database | No per-shop public URL | `/shop/[id]` as a server page |
| Pharmacy compliance | Same catalogue as food | Prescription checks, licence numbers | A category flag that blocks checkout without a pharmacist step |
| Analytics and reports | Counts on the admin desk | Exports, cohorts, city comparisons | Query the order table once it is in a database |
| Multi-city expansion tooling | Eight cities are hard-coded in `CITIES` | An admin city form | Cities become rows with a centre and a service polygon |
| CI and deployment | npm scripts only | Pipeline, preview, backups | Run `tsc`, `npm test`, and `test:flow` on every push |

## Screens from the customer brief

| Screen | Status |
| --- | --- |
| Splash, onboarding | PARTIAL, seen at `/enter` |
| Location permission and selection | PARTIAL, city control on the customer header. GPS not granted in this run |
| Home | PARTIAL, seen and used |
| Category discovery, category, nearby, shop, product | PARTIAL, routes and links exist. Not each opened in this run |
| Search | PARTIAL, the field is on every customer page |
| Cart and checkout | PARTIAL, both used. Payment is mocked |
| Address management | PARTIAL, one address |
| Order confirmation and tracking | PARTIAL, seen for `HL-1846`, including the handover code |
| History, wishlist, offers, notifications, help, profile | PARTIAL or UI ONLY. Account was opened. The other five routes were not clicked |
