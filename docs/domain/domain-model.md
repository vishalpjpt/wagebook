# Domain Model and Business Rules

## Current status

The repository currently contains presentation placeholders rather than implemented, authoritative domain rules. The values in [AttendanceScreen](../../src/components/AttendanceScreen.tsx) are illustrative and must not be treated as business requirements until product ownership confirms them.

Examples of prototype values:

- Monthly earnings: ₹27,568
- Worked days: 22
- Shree Infra Builders as a sample company
- Per-day wage: ₹750
- Half-day wage: ₹375
- Overtime wage: ₹120 per hour

The Attendance and Companies tabs use illustrative profiles and temporary in-memory state. Company edits and active-company selection are shared between the tabs; attendance logs start with generated sample history and an empty current day. Attendance supports daily present/half-day/absent entries with overtime, hourly shifts, piece counts, date selection, and entry editing/removal.

The overtime behavior mirrors the latest web prototype: daily overtime uses the company's configured hourly overtime rate; hourly overtime uses its configured rate when greater than zero, otherwise the normal hourly rate. Hourly entries record the effective overtime rate snapshot so later company-rate edits do not change the rate used by that entry. Daily and hourly amounts, sample records, and all edits remain prototype-only. State resets when the app restarts.

## Reports prototype

The Reports tab mirrors the web prototype using generated sample attendance rather than persisted or live attendance. Report totals, chart buckets, and exported CSV rows are therefore illustrative and must not be used for payroll decisions. Company names and active/archived filtering come from the in-memory company profiles.

The report supports one calendar month or a custom inclusive date range capped at 12 months. Attendance entries for absent days remain visible in the ledger and CSV but do not contribute to earned totals, worked days, hours, pieces, or chart buckets. Worked days count distinct dates, including multiple entries on a date only once; average earnings are total earnings divided by those worked dates. Shorter custom ranges group chart values by week, while ranges longer than 45 days group by month. Ledger rows open Attendance at the selected date and company. CSV export shares a generated file, and Copy Slip writes the current summary to the device clipboard.

## Backup prototype

The Backup & Sync tab follows the web screen's layout but does not claim to back up the mobile database: SQLite has no business tables yet, Attendance logs remain screen-local, and Google Drive authentication/upload is not configured. The JSON export contains the in-memory company profiles plus generated sample attendance logs, and is shared as a file; it is not a restorable SQLite snapshot. Backup history rows are illustrative and their restore action explains that no restore occurs. Reset Sample Data restores only the shared default company profiles; screen-local Attendance entries are not changed. Currency remains INR in the mobile prototype, and the ad-layout buttons change only their local preview state.

## Confirmed rules for future persistence

The following choices are confirmed for schema design, but are not implemented in the current database foundation:

- Persisted wage types are `daily`, `hourly`, and `piece`; attendance statuses are `present`, `half_day`, and `absent`.
- An assignment may have multiple attendance entries on the same local date, such as separate shifts. The future schema must not enforce one entry per assignment/date.
- Each attendance entry will retain a snapshot of the effective wage rate and unit so later company-rate changes do not rewrite historical earnings.
- Attendance dates are local calendar dates stored as `YYYY-MM-DD`; audit timestamps use UTC ISO timestamps.
- The currency is INR, stored as integer paise (two decimal places).
- SQLite persistence targets iOS and Android. Web persistence is not included in the initial setup.

The relationship rules for worker/company assignments, including concurrent assignments and overlap behavior, remain undecided. The basic database setup intentionally creates no business tables or constraints.

## Initial domain entities

The following entities should be modeled before production attendance workflows are implemented:

| Entity | Core responsibility |
|---|---|
| Worker | Worker identity and optional contact/profile data |
| Company | Employer or project for which work is recorded |
| Assignment | Active relationship between a worker and company |
| AttendanceEntry | Daily status and earnings contribution for one worker assignment |
| WageRule | Per-day, half-day, overtime, or other compensation rules |
| OvertimeEntry | Overtime quantity and compensation basis |
| ReportPeriod | Date range and report aggregation rules |

## Proposed attendance relationships

```text
Company 1 ──* Assignment *── 1 Worker
Assignment 1 ──* AttendanceEntry
AttendanceEntry 0..1 ──* OvertimeEntry
Company or Assignment 1 ──* WageRule
```

Exact assignment cardinality, effective dates, and wage-rule precedence must be confirmed before implementation.

## Business rules requiring confirmation

Before relying on real calculations, document decisions for:

- Whether one worker can work for multiple companies on the same date.
- How assignment history and overlapping worker/company assignments are represented.
- Whether half-day and overtime can be combined.
- Whether overtime is calculated per entry, per day, or per pay period.
- Whether wages use assignment-specific or company-wide rules.
- How absent, leave, holiday, and unpaid statuses differ.
- How edited historical entries are handled.
- How duplicate submissions and offline edits are resolved.
- Whether reports include unpaid, pending, rejected, or deleted entries.

## Calculation boundary

Wage calculations must be pure domain functions when implemented. UI components must not calculate and format business totals independently.

The domain layer should own:

- Status validation
- Effective wage-rule selection
- Half-day and overtime calculations
- Period totals
- Rounding and currency formatting policy
- Data required for reports

The UI should own only presentation and draft editing.
