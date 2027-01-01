# Testing Strategy

## Current state

The repository has no application test suite or test dependencies. Static code quality is currently limited to TypeScript and ESLint:

- `npx --yes @expo/agent-cli@latest typecheck`
- `npx --yes @expo/agent-cli@latest lint`

Both are baseline checks, not behavioral coverage.

## Test layers

### Unit tests

Highest priority:

- Attendance status transitions
- Half-day, absent, present, and overtime calculations
- Effective wage-rule selection
- Period totals
- Rounding and currency formatting
- Date and timezone boundaries
- SQLite migrations and query transformations

Pure domain and utility functions should be tested before UI components.

### Component tests

Test important reusable behavior:

- Disabled and pending states
- Duplicate submission prevention
- Draft preservation after failure
- Loading, error, empty, and content states
- Accessibility labels and disabled/busy states
- Dynamic text and row reflow

### Integration tests

Test real boundaries:

- Attendance entry → persistence → reload
- Company assignment → attendance entry → report
- API mutation success and invalidation
- API mutation failure and retry
- Offline entry and later synchronization
- App hydration and route redirection
- Deep links and cold starts

### End-to-end tests

Cover critical user journeys once the app has functional workflows:

1. Open Attendance.
2. Select date and company.
3. Record present, absent, or half-day status.
4. Add overtime.
5. Verify today's entry and period total.
6. Restart the app and verify persisted data.
7. Exercise the failed-save and retry path.

## Device validation

Before each significant release:

- Run Android and iOS smoke checks.
- Verify safe areas and bottom tab height.
- Verify keyboard and form dismissal behavior.
- Verify back navigation.
- Test slow and unavailable networks.
- Test missing data and empty searches.
- Test large system text and long titles.

## Definition of done

A behavior change is complete only when:

- Targeted unit or integration tests pass.
- Typecheck passes.
- Lint passes.
- The route bundles and opens on a device.
- Loading, error, and empty states were exercised.
- The failure and recovery path was exercised.
- No uncaptured runtime errors remain.
