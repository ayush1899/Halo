# Feature completion matrix

Statuses:

- COMPLETE: implemented and checked in this audit
- PARTIAL: some of the behavior works
- UI ONLY: screen exists, the action does not persist or does not do what the brief asks
- MOCKED: demo data or a label standing in for a real system
- NOT STARTED: no meaningful implementation
- BLOCKED: needs an external account or credential that is not in the repo
- FAILED: the implementation was exercised and did not work

Nothing below is COMPLETE unless this session ran it or a test in the repo asserts it.

## Platforms

| Requirement | Status | Evidence |
| --- | --- | --- |
| Customer web, desktop and mobile layout | PARTIAL | `/c` rendered in the browser. Responsive CSS exists. A phone-sized viewport was not exercised. |
| Customer Android | NOT STARTED | No Android project |
| Customer iOS | NOT STARTED | No iOS project |
| Vendor web | PARTIAL | `/v` rendered with live orders and menu controls |
| Vendor mobile app | NOT STARTED | The vendor page is only a responsive web page |
| Delivery partner Android / iOS | NOT STARTED | `/r` is a web page |
| Admin web | PARTIAL | `/a` lists orders and shops. It cannot change them. |
| Shared backend | PARTIAL | One Next.js route file |
| Production database | NOT STARTED | `web/data/db.json` |
| Real-time delivery | MOCKED | 3 second catalogue poll. No sockets, no rider GPS stream |

## Customer

| Requirement | Status | Evidence |
| --- | --- | --- |
| Splash and onboarding | PARTIAL | `/enter` showed three slides and Skip. Not shown again after `halo_onboarded` |
| Email registration and login | PARTIAL | Demo login reached `/c`. A new customer was registered by `test:flow`. No email verification |
| OTP authentication | NOT STARTED | Passwords only |
| Location permission and city choice | PARTIAL | City sheet and geolocation code in `halo.tsx`. This browser session did not grant GPS. Denial copy exists and was not triggered |
| Nearby shops and radius | PARTIAL | Bengaluru home listed 8 shops with km and minutes. Radius filter is client-side |
| Categories in the brief | PARTIAL | Food, books, stationery, gifts, grocery, pharmacy, flowers, bakery. Electronics, fashion, beauty, and home are absent |
| Admin-defined categories | NOT STARTED | `CategoryId` is a TypeScript union |
| Search | PARTIAL | Header search filters the home list in the client. Suggestions were not typed in this session |
| Sort | PARTIAL | For you, nearest, rating, fastest, popular are on the home screen |
| Shop and product pages | PARTIAL | Routes exist. Add-to-cart was used from the home card, not from the shop page |
| Variants, tax, weight, SKU | NOT STARTED | A product is name, price, blurb, available |
| Cart, one shop at a time | PARTIAL | Cart total ₹387. Switching shops shows a confirm dialog in code; that dialog was not opened |
| Multi-shop cart | NOT STARTED | Intentionally one shop per cart |
| Address book | PARTIAL | One saved address on the user. Checkout and account edit that single address |
| Checkout and payment choice | MOCKED | UPI was stored on order `HL-1846`. No charge was made |
| Coupons | UI ONLY | `/c/offers` is editorial copy. Prices do not change |
| Order placement | COMPLETE | Browser placed `HL-1846` for ₹387. `POST /api/orders` returned 200 |
| Order history and tracking | PARTIAL | Tracking page showed the step list and the new order. History list was not opened |
| Cancellation | PARTIAL | Cancel is offered while status is `placed`. The button was not pressed. The state machine test covers the rule |
| Refunds | NOT STARTED | No refund record or action |
| Wishlist | UI ONLY | Hearts write product ids to `localStorage`. Not verified in the browser |
| Reviews | NOT STARTED | Shops have a seeded rating number. Customers cannot submit a review |
| Notifications | MOCKED | `/c/inbox` repeats order headlines. No push provider |
| Support | UI ONLY | `/c/help` is static copy and `care@halo.app` |

## Vendor

| Requirement | Status | Evidence |
| --- | --- | --- |
| Registration | PARTIAL | The create-account form collects shop name, category, city, and area. Not submitted in the browser |
| KYC, documents, bank account | NOT STARTED | No fields or file upload |
| Shop open and close | PARTIAL | Toggle is on `/v`. Not clicked this session. API `PATCH /api/shop` exists |
| Hours | NOT STARTED | Open is a boolean |
| Map pin | NOT STARTED | New shops are offset from the city centre in code |
| Products | PARTIAL | Add, hide, and remove controls rendered. Not submitted this session |
| Variants, stock counts, discounts | NOT STARTED | `available` is a boolean. No quantity, no sale price |
| Accept, reject, preparing, ready | PARTIAL | Accept and Decline rendered. Unit tests cover the state machine. Buttons were not clicked |
| Vendor-managed delivery | NOT STARTED | Only platform riders |
| Sales and commission | PARTIAL | Delivered item sales and the ₹9 fee are summed in the vendor desk from orders the API already returned |
| Settlements and staff | NOT STARTED | No payout records, no staff accounts |
| Isolation from other shops | COMPLETE | `test:flow` patched another shop’s product and received 404. Vendor catalogue orders are filtered by `shopId` |

## Delivery partner

| Requirement | Status | Evidence |
| --- | --- | --- |
| Registration | PARTIAL | Form asks for city and bike, scooter, or cycle. Not submitted in the browser |
| Documents and verification | NOT STARTED | No upload or approval state |
| Online / offline and city | PARTIAL | `/r` showed Go offline and a Bengaluru select. Not changed this session |
| Request list | PARTIAL | “1 ready to collect” and Take this delivery rendered |
| Accept / reject request | PARTIAL | Claim exists. Reject of a request does not. A rider who is already on a trip cannot claim another (`updateOrder`) |
| Navigation | PARTIAL | Navigate opens Google Maps directions for the drop-off text |
| Customer contact | PARTIAL | Phone number is shown as text. No in-app call |
| Pickup and en route | PARTIAL | Actions exist in `availableActions`. Not clicked |
| OTP handover | COMPLETE | Code hidden from the rider payload. `test:flow` walks a new order to the door, rejects `0000`, and delivers with the real code. Customer tracking showed `5808` for `HL-1846` |
| Earnings | PARTIAL | Today and all-time figures use `riderPayout`. Incentives do not exist |
| Ratings | NOT STARTED | No rider rating |

## Admin and platform

| Requirement | Status | Evidence |
| --- | --- | --- |
| Overview counts | PARTIAL | `/a` shows orders, revenue, people, and catalogue from the JSON file |
| Live monitoring | MOCKED | The table refreshes on the 3 second poll. No map |
| Vendor, customer, rider management | UI ONLY | Lists only. No suspend, approve, or edit |
| Commission configuration | UI ONLY | ₹9 is hard-coded in `priceOrder` and described on the desk |
| Coupons, disputes, reports, audit log, roles | NOT STARTED | No models |
| Category configuration | NOT STARTED | Categories ship in `web/lib/catalog.ts` |

## Security notes that affect status

Passwords are scrypt hashes. Tokens are 24 random bytes. Those parts are real. Authorization on the order state machine is real and unit-tested. Session storage, CORS `*`, missing expiry, and the JSON file on disk keep the system out of a production-COMPLETE security rating. See `TECHNICAL_DEBT.md`.
