# Mission75

![Mission75 logo](assets/mission75-logo.png)

Mission75 is an iOS-first Expo/React Native tracker for completing the 75 Hard
challenge. It works fully offline: one active challenge, one daily checklist,
device-local storage, and a final-hour reminder.

## Quick start

Requirements: Node.js 22 or newer, npm, and either an iOS Simulator or an Expo
compatible physical device.

```bash
npm install
npm start
```

Use the Expo terminal shortcuts to open the iOS Simulator (`i`), Android (`a`),
or web preview (`w`). To start directly in iOS:

```bash
npm run ios
```

## Docker web preview

Docker runs the Expo tooling and serves the web preview. Simulators and
physical-device clients still run on the host.

```bash
docker compose up --build
```

Open [http://localhost:8081](http://localhost:8081) after the bundle is ready.

## Development checks

```bash
npm run typecheck
npm test
npm run lint
npm run format:check
```

## Challenge rules

A completed day requires diet compliance, one gallon of water, ten pages of
reading, a 45-minute indoor workout, a 45-minute outdoor workout, and a
progress photo. An incomplete day resets the challenge to Day 1 when the next
local day begins.

The app stores progress and local photo URIs with AsyncStorage. No account,
cloud backup, analytics, or social features are included.
