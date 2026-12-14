# Current Project Status

## Executive status

**DEMO-READY / NOT PRODUCTION-READY**

The Halo web application and shared Expo mobile source are usable as multi-role demonstrations. The system has no production database, real payment or OTP provider, or production-signed native release builds.

## Verified state

| Verification | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| `npm test` | 10 PASS |
| `npm run test:flow` | 5 PASS |
| `npm run build` | PASS |
| API health endpoint | PASS |
| Expo Android JavaScript export | PASS |
| Expo iOS JavaScript export | PASS |
| Customer-to-rider browser workflow | PASS |
| Android preview APK | PASS — ARM64, debug-key signed; shared city demo accounts included |
| Play Store-signed APK / AAB | NOT BUILT |
| Signed iOS archive / IPA | NOT BUILT |
| APK signature and package metadata | PASS — `app.halo.delivery` |
| APK installed and launched on device | NOT TESTED — no device/emulator connected |
| Android SDK | AVAILABLE — local ARM64 release build succeeded |
| macOS / Xcode | NOT AVAILABLE |
| EAS release build | BLOCKED: Expo account authentication required |

## Functional

- City and category browsing
- Demo email/password authentication
- Cart and order placement
- Shop accept/preparing/ready workflow
- Rider claim/pickup/en-route flow
- Customer handover code
- Shop and customer order isolation
- Vendor product add/edit/remove and shop open/close controls
- Mobile customer, vendor, rider, and read-only admin flows using the shared API
- Offline mobile demo mode for customer, vendor, rider, and admin; sample screens/actions do not require a server
- Shared demo data: 8 cities, 64 shops, 256 menu items, 25 role profiles, and 32 sample orders
- Shared category photos and city-specific role accounts in the web app and mobile APK
- Mobile menu item management and four-digit handover validation
- Browser end-to-end order flow: customer order, vendor accept/prepare/ready, rider claim/pickup/en-route, verified delivery
- Session expiry and same-origin API behavior
- Android preview APK: [`build/android/Halo-preview-arm64.apk`](../build/android/Halo-preview-arm64.apk), signed with the generated debug key; demo mode works offline while live account sign-in still requires a reachable HTTPS API URL

## UI-only or mocked

- Coupons
- Wishlist persistence
- Inbox and help
- Payment labels
- Live map data
- Polling-based “real-time” status
- Read-only admin counts
