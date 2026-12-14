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

The JavaScript bundles were verified for Android and iOS. This Windows host has no Android SDK and no macOS/Xcode environment; no APK, AAB, `.xcarchive`, or IPA has been generated. EAS release builds require an authenticated Expo account, Android signing configuration, Apple Developer credentials for iOS, and a production HTTPS API URL.
