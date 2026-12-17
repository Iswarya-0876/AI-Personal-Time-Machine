# AI Personal Time Machine · Mobile

Native React Native / Expo app (Android first, iOS-compatible). It does not embed the web application. The existing Flutter `mobile/` directory is preserved.

## Requirements

- Node.js 20+
- Expo Go for a quick device preview, or Android Studio with an Android emulator for native builds
- FastAPI backend and PostgreSQL running as described in the repository README

## Configure the API address

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`.

- Android emulator: `http://10.0.2.2:8000` (maps to the host machine's localhost)
- Physical device: `http://<computer-LAN-IP>:8000`, with phone and computer on the same network and port 8000 reachable
- iOS simulator: `http://localhost:8000`

The backend must allow the device to reach port 8000. Use HTTPS for deployment; cleartext HTTP is enabled here only to support local development.

## Start the app

```sh
npm install
npm start
```

Press `a` to open the Android emulator. Or use `npm run android` with an emulator/device connected. For a physical Android device, scan the Expo QR code after setting the LAN API address.

## Create an APK

Install EAS CLI and authenticate, then build the preview profile:

```sh
npm install --global eas-cli
eas build:configure
eas build --platform android --profile preview
```

The preview profile in `eas.json` requests an installable APK. Builds require an EAS account and a configured Android build environment.

## Backend features used

Auth uses `/api/v1/auth/register` and OAuth2 form login `/api/v1/auth/login`; profile uses `/users/me`; assistant uses `/ai/chat`; predictions use `/ai/predict/{domain}`; timeline and scenario use `/ai/timeline/generate` and `/ai/simulation/scenario`; memories use `/ai/memory`; habit records use the user-scoped `/workspace/goals_tasks` collection. AI responses require the backend LLM provider key. Unsupported or under-validated prediction outcomes are displayed as unavailable.
