# Halo

Halo is a hyperlocal commerce prototype with one Next.js web application and one Expo / React Native mobile application for Android and iOS.

## Project layout

- `web/` — customer, vendor, rider, and admin web experiences plus the API
- `mobile/` — shared Android/iOS application using the existing API
- `docs/` — audit, feature status, known gaps, and recovery notes

## Run the web app

On Windows, double-click [`Start-Halo.bat`](./Start-Halo.bat) to start the web app and open it in your browser. The first run installs web dependencies if they are missing; Node.js is required.

Or run it manually:

```powershell
cd web
npm install
npm run dev
```

The web development server is available at `http://localhost:3000`.

## Run the mobile app

Web and mobile demos use the same eight-city catalogue, category photos, shop menus, role profiles, and sample order history. Choose a city and role on the web sign-in screen; in the APK, choose a demo city and tap a role to open its local interface without a server. Live sign-in requires a reachable HTTPS API. Read [mobile/README.md](./mobile/README.md) for mobile setup.

## Checks

```powershell
cd web
npm test
npm run test:flow
npm run build
```

```powershell
cd mobile
npm run typecheck
npx expo-doctor
npx expo export --platform android
npx expo export --platform ios
```

## Important limitations

The current API persists to a local JSON file. Payments, OTP, push notifications, and GPS tracking are not production integrations. Do not use the seeded demo accounts or the prototype data store for a production deployment.
