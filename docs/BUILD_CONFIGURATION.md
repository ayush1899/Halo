# Build Configuration

## Web

From the repository root:

```powershell
cd web
npm.cmd install
npm.cmd run build
npm.cmd start
```

The application listens on `0.0.0.0:3000`.

## Environment

The current application does not require secrets for demo execution. External integrations require secrets to be supplied through the deployment platform and never committed to source.

The following variables are reserved for future integrations:

- `DATABASE_URL`
- `SMS_PROVIDER_API_KEY`
- `PAYMENT_PROVIDER_KEY_ID`
- `PAYMENT_PROVIDER_KEY_SECRET`
- `PAYMENT_WEBHOOK_SECRET`
- `FCM_SERVICE_ACCOUNT`
- `APNS_KEY_ID`
- `MAPS_API_KEY`
- `S3_*` or equivalent object-storage variables

## Android and iOS

The shared native source is in `mobile/`. The package identifier is `app.halo.delivery` for both platforms. See `mobile/README.md` for development and EAS build commands.

The JavaScript bundles were verified for Android and iOS. The web order flow was run end-to-end through customer checkout, vendor preparation, and rider delivery-code confirmation.

An ARM64 Android preview APK is available at `build/android/Halo-preview-arm64.apk`. It is signed with the generated Android debug key, so it is installable for testing but is not suitable for Play Store distribution. The APK signature and `app.halo.delivery` package identifier were verified; no physical Android device or emulator was connected for install/launch testing.

The local Android build used JDK 17, Android platform 37.2, Build Tools 37.0.0, and NDK 27.1.12297006. No AAB, `.xcarchive`, or IPA has been generated. The Android EAS build was attempted and stopped because no Expo account is authenticated; local iOS builds require macOS/Xcode. EAS release builds require an authenticated Expo account, Android signing configuration, Apple Developer credentials for iOS, and a deployed production HTTPS API URL. The current API is a local JSON-file prototype and is not deployed, so the APK needs a reachable HTTPS API URL configured before app sign-in can work.
