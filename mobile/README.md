# Halo Mobile

Halo Mobile is one Expo / React Native application for Android and iOS. It connects to the existing Halo Next.js API; it does not bundle or replace the backend.

## Features

- Customer browsing, search, cart, checkout, order tracking, and cancellation
- Vendor order workflow, store availability, and adding menu items
- Rider online/offline, city selection, delivery actions, and handover-code confirmation
- Read-only operations overview for administrators
- Demo account sign-in and customer/vendor/rider registration
- Offline local demo accounts for customer, vendor, rider, and admin screens
- Secure device storage for API session tokens and server URL

Payments are still choices recorded by the existing prototype API. No charge is created by the mobile application.

Choose one of the eight cities and tap a demo role to enter immediately without entering an email, password, or server URL. Each city has its own sample customer, shop, and rider, plus shared local shop menus and order examples; the admin sees every city. The same catalogue, photo URLs, and demo accounts seed the web experience. Browsing and sample UI actions do not require an API; photos load from Unsplash when an internet connection is available. Edits reset when leaving demo mode. Regular account sign-in and registration still require a reachable HTTPS API.

## API connection

For live accounts, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the reachable HTTPS origin of the Halo API.

The login screen has optional server settings for live accounts and also allows a server URL to be saved on-device. Android and iOS release builds require HTTPS; do not send bearer tokens over unencrypted HTTP.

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

## Local Android preview APK

The checked-in [`ARM64 preview APK`](../build/android/Halo-preview-arm64.apk) was built locally on Windows with JDK 17, Android platform 37.2, Build Tools 37.0.0, and NDK 27.1.12297006. To rebuild after generating the native project:

```powershell
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon --console=plain
```

The generated release variant uses the Android debug key. It is suitable for preview installation, not Play Store distribution; configure a private release keystore before producing a production release. Local demo accounts work without an API; live account sign-in needs a reachable HTTPS API URL configured through `EXPO_PUBLIC_API_URL` or the login screen. Device/emulator installation and launch have not been tested.

For a directly installable test APK, use the `preview` profile:

```powershell
npx eas-cli build --platform android --profile preview
```

Local Android builds require an Android SDK; local iOS builds still require macOS/Xcode. No AAB, IPA, or Xcode archive is included. A release API must be deployed over HTTPS; the repository's JSON-backed API is not a production host.
