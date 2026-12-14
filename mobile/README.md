# Halo Mobile

Halo Mobile is one Expo / React Native application for Android and iOS. It connects to the existing Halo Next.js API; it does not bundle or replace the backend.

## Features

- Customer browsing, search, cart, checkout, order tracking, and cancellation
- Vendor order workflow, store availability, and adding menu items
- Rider online/offline, city selection, delivery actions, and handover-code confirmation
- Read-only operations overview for administrators
- Demo account sign-in and customer/vendor/rider registration
- Secure device storage for API session tokens and server URL

Payments are still choices recorded by the existing prototype API. No charge is created by the mobile application.

## API connection

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the reachable HTTPS origin of the Halo API.

The login screen also allows a server URL to be saved on-device. Android and iOS release builds require HTTPS; do not send bearer tokens over unencrypted HTTP.

## Run locally

```powershell
npm install
npm run start
```

Press `a` to open an Android emulator or `i` on macOS to open the iOS simulator. Android Studio / Android SDK is needed for local Android builds; Xcode is required for local iOS builds.

## Cloud builds

After authenticating with an Expo account and configuring the production HTTPS API URL:

```powershell
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
```

EAS will prompt for Android signing configuration and Apple Developer credentials when required. Never commit signing keys, provisioning profiles, or credentials.

For a directly installable test APK, use the `preview` profile:

```powershell
npx eas-cli build --platform android --profile preview
```

The Windows development environment cannot locally compile Android without an Android SDK or iOS without macOS/Xcode. No signed APK, AAB, IPA, or Xcode archive is included until the corresponding cloud/local builds complete. A release API must be deployed over HTTPS; the repository's JSON-backed API is not a production host.
