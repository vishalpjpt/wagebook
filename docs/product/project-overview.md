# Project Overview

## Context

WageBook is an Expo and React Native mobile application for wage and attendance management. The repository currently demonstrates the attendance experience and placeholder screens for companies, reports, and backup/sync.

The application is in prototype stage:

- Attendance UI is implemented with static values.
- Company, report, and backup sections are placeholders.
- No remote API or local persistence is implemented.
- No application state library or server-state library is configured.
- Automated application tests do not exist.

## Technology

- Expo SDK 58.1.5
- React 19.3.0
- React Native 0.88.2
- Expo Router 58.1.2
- TypeScript with strict mode
- NativeWind 4.2.7
- React Native Reanimated 4.7.1
- React Native Safe Area Context 5.11.1

The app uses Continuous Native Generation and Expo Go compatibility. No committed `ios/` or `android/` directory is currently present.

## Main features

### Implemented

- Four-tab navigation: Attendance, Companies, Reports, and Backup & Sync
- Attendance screen shell
- Static date strip
- Static monthly earnings summary
- Static company assignment card
- Static attendance action controls
- Today's entries empty state

### Not yet implemented

- Worker and company CRUD
- Attendance persistence
- Wage calculations from real data
- Overtime calculation and editing
- Reports
- Backup and synchronization
- Authentication
- Remote API integration
- Offline support

## Run locally

```bash
npm install
npx --yes @expo/agent-cli@latest dev --android
```

For a bundle and runtime smoke check:

```bash
npx --yes @expo/agent-cli@latest smoke --android
```
