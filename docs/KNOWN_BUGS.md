# Known Bugs and Risks

## P0

- JSON persistence is unsafe for concurrent processes and crashes
- Sessions are stored in browser localStorage
- Handover codes have no attempt-rate limiting
- Payment processing is simulated; no money is captured

## P1

- Catalogue and radius filtering are partially client-side
- Categories, cities, and delivery fees are compiled constants
- Coupon and notification screens do not perform real operations
- Admin cannot approve, suspend, refund, or configure categories
- Vendor-managed delivery is not implemented
- Existing seeded demo passwords must not be deployed

## P2

- No lint configuration
- No browser E2E test suite
- Remote catalogue images are not owned or validated
- Polling replaces real-time delivery infrastructure
- No audit or request tracing
