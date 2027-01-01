# Application Architecture

## Runtime entry point

Expo Router is the application entry point:

- [package.json](../../package.json) declares `expo-router/entry`.
- [src/app/_layout.tsx](../../src/app/_layout.tsx) defines the root stack.
- [src/app/(tabs)/_layout.tsx](../../src/app/(tabs)/_layout.tsx) defines the tab navigator.

[App.tsx](../../App.tsx) and [index.ts](../../index.ts) are legacy entry artifacts and are not used by the Expo Router entry point.

## Navigation

The current route hierarchy is:

```text
Root Stack
└── (tabs)
    ├── index: Attendance
    ├── companies: Companies
    ├── reports: Reports
    └── backup: Backup & Sync
```

Typed routes are enabled by the Expo experiment configuration. The `wagebook://` scheme is registered for future deep links.

### Navigation decisions

- Keep Expo Router for file-based routing and deep-link support.
- Keep route files thin and delegate screen composition to components under `src/components/`.
- Use route layouts for navigation chrome.
- Avoid direct imports from React Navigation in SDK 58 and later.
- Add deeper routes for companies, worker detail, attendance history, and reports when those features become real.

The tab implementation currently uses Expo Router's JavaScript `Tabs` navigator. A native-tab migration should be considered only as a UX enhancement after core workflows are stable.

## Screens and components

- [AppScreen](../../src/components/AppScreen.tsx) provides the top safe-area wrapper and custom title bar.
- [AttendanceScreen](../../src/components/AttendanceScreen.tsx) contains the interactive attendance prototype, with calculations in [attendance utilities](../../src/utils/attendance.ts).
- [CompaniesScreen](../../src/components/CompaniesScreen.tsx) contains the interactive companies prototype.
- [ReportsScreen](../../src/components/ReportsScreen.tsx) contains a local, sample-data reports prototype; period and company controls, chart selection, export, copy, and ledger navigation are screen-local.
- [BackupScreen](../../src/components/BackupScreen.tsx) exports generated sample data as JSON; cloud sync and snapshot restore remain informational because neither is connected to real persisted data.
- [CompaniesProvider](../../src/context/companies-context.tsx) shares in-memory company profiles and the active company between the Attendance and Companies tabs.
- [DatabaseProvider](../../src/db/database-provider.tsx) opens and configures the native SQLite database before rendering routes.
- [PlaceholderScreen](../../src/components/PlaceholderScreen.tsx) provides placeholder content for incomplete tabs.

Route files remain one-step delegates. This separation makes route names and reusable screen implementations easy to evolve.

## State management

The application currently has no application state system.

Static presentation values live in constants or JSX. Company profiles and active-company selection are shared in tab-scoped memory so Companies edits (including overtime rates) immediately affect Attendance. Attendance logs, timer state, and date selection remain screen-local and are not persisted. The Reports and Backup prototypes use generated sample logs and do not read or modify Attendance's current in-memory log state. Backup JSON exports include the current in-memory company profiles and generated demo logs; Google Drive sync and history restore are not implemented. The attendance controls mirror the web prototype's daily, hourly, and piece-rate interactions, but remain demonstrative rather than production workflows. State ownership should follow the data boundary:

| Data | Recommended owner |
|---|---|
| Draft form values | Screen or form state |
| Attendance and company records | Local persistence |
| Remote server cache | React Query or an equivalent server-state library |
| Authentication credentials | SecureStore |
| App-wide feature preferences | A small persisted store |

Do not introduce a global state library until duplicated state, cross-screen synchronization, or complex asynchronous cache behavior creates a concrete need.

## Persistence and API

The app has a basic local SQLite foundation on iOS and Android. The root [DatabaseProvider](../../src/db/database-provider.tsx) opens `wagebook.db`, enables WAL mode and foreign-key enforcement, and blocks route rendering until connection setup succeeds. Initialization failures are shown with a retry action; the database is never deleted or recreated as a fallback.

No schema, tables, migration registry, or production persistence feature has been added. The database remains at SQLite `user_version = 0`, and the current company and attendance prototypes continue to use in-memory state and illustrative data. The provider is intentionally bypassed on web; web persistence requires separate setup and is out of scope.

SQLite is the preferred candidate for structured attendance, company, worker, and report data because the application needs relationships and queryable history. AsyncStorage is not appropriate for sensitive credentials or relational wage data.

When remote data is introduced:

- Prefer the native `fetch` API.
- Centralize request URLs and environment configuration.
- Preserve typed API errors and HTTP status codes.
- Use React Query for server-state caching, deduplication, mutations, and invalidation.
- Keep secrets outside `EXPO_PUBLIC_*` variables.

## Styling

NativeWind and Tailwind utility classes provide styling. The styling implementation is currently ad hoc:

- Colors and spacing are repeated throughout JSX.
- No centralized theme entry point exists.
- Typography, radius, and shadows are not represented as reusable tokens.
- There are no shared Button, Text, EmptyState, or form primitives.

Before adding more screens, create one design-system source of truth and promote repeated values and components gradually. NativeWind should remain a convenience for layout and existing utility conventions; the reusable primitives should expose variants and accessibility contracts rather than expose implementation styles.

## Error handling

No application root error boundary or crash-reporting integration exists. The SQLite bootstrap has its own loading, initialization-error, and retry states. Before real persistence or API synchronization, add:

- A root error boundary
- Screen-level loading, error, empty, and content states
- Typed API and persistence errors
- Inline mutation errors that preserve drafts
- Structured local logging
- Optional crash reporting for production builds

## Performance and scalability

Current scale is small enough for static components and `ScrollView`. Before data-driven catalogs or histories are added:

- Use `FlatList` or `SectionList` for large or unknown-length datasets.
- Use stable keys and pre-sized row layouts where practical.
- Memoize derived report and wage calculations.
- Virtualize worker and attendance histories.
- Split routes and domain modules before a monolithic screen grows further.
