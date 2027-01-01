# Project Overview

## Context

WageBook is an Expo and React Native mobile application for wage and attendance management. The repository currently demonstrates the attendance and companies experiences, a sample-data reports screen, and a placeholder backup/sync screen.

The application is in prototype stage:

- Attendance provides an interactive local prototype for date selection, company selection, daily/hourly/piece-rate entries, overtime, entry editing, and removal. It starts with illustrative history and an empty current day; logs and calculations are in-memory only.
- The Companies tab provides an interactive local prototype for browsing, adding, editing, selecting, and removing sample company profiles, including daily and hourly overtime rates. Company profiles are shared with Attendance in memory; changes are not persisted.
- Reports now provide a local demo summary, period/company filters, earnings chart, CSV/share and copy actions, and a sample attendance ledger. Report records are illustrative and are not connected to saved attendance.
- Backup & Sync provides a demo-data JSON export and prototype controls; it does not upload to Google Drive or restore persisted attendance.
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
- Attendance screen with a selectable date strip and calendar
- Local monthly earnings summary and per-date attendance ledger
- Company selector and wage-type-specific attendance controls
- Daily presence, half-day, absence, and overtime controls
- Timed/manual hourly shifts and piece-rate quantity entries
- Attendance entry editing and removal

### Not yet implemented

- Worker and company CRUD
- Attendance persistence
- Wage calculations from real data
- Overtime calculation and editing
- Production backup, restore, and synchronization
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
