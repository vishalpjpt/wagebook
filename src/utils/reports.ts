import {
  formatMoney,
  formatShortDate,
  getWageTypeText,
  parseDateKey,
  toDateKey,
  type AttendanceCompany,
  type AttendanceLog,
} from './attendance';

export type ReportMode = 'monthly' | 'custom';

export interface ReportSummary {
  totalEarned: number;
  totalDays: number;
  totalHours: number;
  totalPieces: number;
  avgPerDay: number;
  logCount: number;
}

export interface EarningsBucket {
  label: string;
  amount: number;
  count: number;
}

export interface ReportRangeCheck {
  valid: boolean;
  reason: 'ok' | 'inverted' | 'exceeds_12_months';
  dayCount: number;
  maxAllowedEndKey: string;
}

export function validateReportDateRange(
  startKey: string,
  endKey: string
): ReportRangeCheck {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const maxEnd = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate());
  maxEnd.setDate(maxEnd.getDate() - 1);
  const maxAllowedEndKey = toDateKey(maxEnd);

  if (end < start) {
    return { valid: false, reason: 'inverted', dayCount: 0, maxAllowedEndKey };
  }

  const dayCount = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (end > maxEnd) {
    return { valid: false, reason: 'exceeds_12_months', dayCount, maxAllowedEndKey };
  }

  return { valid: true, reason: 'ok', dayCount, maxAllowedEndKey };
}

export function summarizeReportLogs(logs: AttendanceLog[]): ReportSummary {
  const workedLogs = logs.filter((log) => log.status !== 'absent');
  const totalEarned = workedLogs.reduce((sum, log) => sum + log.computedAmount, 0);
  const totalDays = new Set(workedLogs.map((log) => log.date)).size;
  const totalHours = workedLogs.reduce(
    (sum, log) => sum + log.hoursWorked + log.overtimeHours,
    0
  );
  const totalPieces = workedLogs.reduce((sum, log) => sum + log.pieces, 0);

  return {
    totalEarned,
    totalDays,
    totalHours,
    totalPieces,
    avgPerDay: totalDays > 0 ? totalEarned / totalDays : 0,
    logCount: workedLogs.length,
  };
}

export function createEarningsBuckets(
  logs: AttendanceLog[],
  mode: ReportMode,
  rangeDayCount: number
): EarningsBucket[] {
  const map = new Map<string, EarningsBucket>();
  const byMonth = mode === 'custom' && rangeDayCount > 45;
  const sortedLogs = logs.slice().sort((left, right) => left.date.localeCompare(right.date));

  for (const log of sortedLogs) {
    if (log.status === 'absent') continue;

    const date = parseDateKey(log.date);
    const weekNumber = Math.ceil(date.getDate() / 7);
    const key = byMonth
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-W${weekNumber}`;
    const label = byMonth
      ? date.toLocaleDateString('en-IN', { month: 'short' })
      : mode === 'monthly'
        ? `Wk ${weekNumber}`
        : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const current = map.get(key) ?? { label, amount: 0, count: 0 };
    map.set(key, {
      label: current.label,
      amount: current.amount + log.computedAmount,
      count: current.count + 1,
    });
  }

  return Array.from(map.values()).slice(-8);
}

export function createReportCsv(
  logs: AttendanceLog[],
  companies: AttendanceCompany[]
): string {
  const companyMap = new Map(companies.map((company) => [company.id, company]));
  const headers = [
    'Date',
    'Company',
    'Rate Type',
    'Status',
    'Clock In',
    'Clock Out',
    'Hours',
    'Overtime Hrs',
    'Pieces',
    'Rate (INR)',
    'Earned (INR)',
    'Note',
  ];
  const escape = (value: string | number | null) => {
    const text = value == null ? '' : String(value);
    return text.includes(',') || text.includes('"') || text.includes('\n')
      ? `"${text.replace(/"/g, '""')}"`
      : text;
  };
  const rows = logs
    .slice()
    .sort((left, right) => left.date.localeCompare(right.date))
    .map((log) => {
      const company = companyMap.get(log.companyId);
      return [
        log.date,
        company?.name || 'Unknown',
        getWageTypeText(log.wageType),
        log.status === 'half_day' ? 'Half Day' : log.status === 'absent' ? 'Absent' : 'Present',
        log.clockIn || '',
        log.clockOut || '',
        log.hoursWorked || '',
        log.overtimeHours || '',
        log.pieces || '',
        log.rateSnapshot,
        log.computedAmount,
        log.note,
      ]
        .map(escape)
        .join(',');
    });

  return [headers.join(','), ...rows].join('\n');
}

export function createReportSlip(
  companyLabel: string,
  periodLabel: string,
  summary: ReportSummary
): string {
  return [
    `WageBook Summary - ${companyLabel}`,
    `Period: ${periodLabel}`,
    `Days Worked: ${summary.totalDays}`,
    summary.totalHours > 0 ? `Hours / OT: ${summary.totalHours.toFixed(1)}h` : null,
    summary.totalPieces > 0 ? `Pieces Logged: ${summary.totalPieces}` : null,
    `Total Earned: ${formatMoney(summary.totalEarned)}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}

export function formatReportRange(startKey: string, endKey: string): string {
  return `${formatShortDate(startKey)} – ${formatShortDate(endKey)}`;
}
