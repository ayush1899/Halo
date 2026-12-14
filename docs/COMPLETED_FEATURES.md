# Completed Features

## Verified complete in the current codebase

- Multi-role web navigation
- Demo customer, vendor, rider, and admin accounts
- Email/password account creation and login
- Customer shop and product discovery
- One-shop cart
- Address and payment-choice collection
- Order creation and price calculation
- Customer, vendor, rider, and admin catalogue payloads
- Role-filtered order lists
- Vendor accept, reject, preparing, and ready actions
- Rider claim, pickup, en-route, and delivery actions
- Four-digit handover-code delivery verification
- Handover-code redaction outside the customer
- Vendor product add, edit, hide, and remove operations
- Basic rider online/offline and city controls
- Shared Expo Android/iOS application with customer, vendor, rider, and read-only admin interfaces
- Mobile registration and sign-in against the existing API
- Mobile customer browsing, search, one-shop cart, checkout, order tracking, and cancellation
- Mobile vendor order handling, store availability, and menu item add/edit/hide/remove
- Mobile rider availability, city selection, delivery workflow, and handover confirmation
- SecureStore-backed mobile access token and HTTPS server configuration
- Halo app icons and splash-screen configuration for both platforms
- EAS build profiles for Android and iOS release builds
- Unit tests for geography, pricing, and order state
- HTTP tests for order isolation and handover verification

## Session changes

- API is configured for same-origin use instead of `Access-Control-Allow-Origin: *`
- Bearer sessions expire after seven days
- Expired sessions are removed on use
