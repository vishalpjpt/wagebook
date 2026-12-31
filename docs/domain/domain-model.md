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

Exact uniqueness, effective dates, and wage-rule precedence must be confirmed before implementation.

## Business rules requiring confirmation

Before relying on real calculations, document decisions for:

- Whether one worker can work for multiple companies on the same date.
- Whether a worker can have one or multiple attendance entries per assignment per date.
- Whether half-day and overtime can be combined.
- Whether overtime is calculated per entry, per day, or per pay period.
- Whether wages use assignment-specific or company-wide rules.
- Whether historical wage rules apply retroactively or remain tied to the entry date.
- How absent, leave, holiday, and unpaid statuses differ.
- How timezone, date-only fields, and edited historical entries are handled.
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
