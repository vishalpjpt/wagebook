# Implementation Roadmap

## Phase 1 — Correctness foundation

1. Confirm the authoritative business rules for wages and attendance.
2. Define domain models and validation rules.
3. Add SQLite persistence or define the remote API contract.
4. Replace static AttendanceScreen values with real models.
5. Add an application error boundary.
6. Repeatedly verify Android startup and route rendering.

**Exit criterion:** a real attendance entry can be created, persisted, reopened, edited, and included in a total.

## Phase 2 — Core workflows

1. Implement worker and company management.
2. Implement attendance status entry.
3. Implement overtime editing and wage calculations.
4. Implement today's entries and attendance history.
5. Implement a basic report.
6. Add functional press states and accessible actions.

**Exit criterion:** all primary attendance tasks work without placeholder handlers or static totals.

## Phase 3 — Design system

1. Add centralized color, spacing, typography, radius, and shadow tokens.
2. Add shared text and button primitives.
3. Replace custom title and row implementations where navigation or native controls should own chrome.
4. Remove repeated hardcoded values gradually.
5. Verify light/dark, accessibility text, and smaller screen behavior.

**Exit criterion:** new screens can reuse visual primitives without inventing another styling convention.

## Phase 4 — Reliability and delivery

1. Configure an authoritative test suite.
2. Add typed API and persistence error handling.
3. Add structured logging and crash reporting.
4. Configure an EAS project ID, Android package, and runtime version.
5. Configure OTA update channels and release workflows.
6. Add CI checks for typecheck, lint, tests, and smoke builds.

**Exit criterion:** changes can be built, tested, released, and diagnosed without manual environment guesswork.

## Phase 5 — Scale

1. Introduce React Query for server state only after an API exists.
2. Add pagination and virtualized histories.
3. Add offline mutation queuing if the product requires field use without connectivity.
4. Add conflict resolution and synchronization status.
5. Evaluate native tabs and other SDK-native navigation patterns after workflow stability.

**Exit criterion:** the application remains responsive and predictable as companies, workers, and attendance history grow.
