export type WageType = 'hourly' | 'daily' | 'piece';
export type AttendanceStatus = 'present' | 'half_day' | 'absent';

export interface AttendanceCompany {
  id: string;
  name: string;
  siteLabel: string;
  wageType: WageType;
  rate: number;
  unitName: string;
  overtimeRate: number;
  color: string;
  archived?: boolean;
}

export interface AttendanceLog {
  id: string;
  companyId: string;
  date: string;
  wageType: WageType;
  status: AttendanceStatus;
  clockIn: string | null;
  clockOut: string | null;
  breakMinutes: number;
  hoursWorked: number;
  overtimeHours: number;
  pieces: number;
  rateSnapshot: number;
  overtimeRateSnapshot?: number;
  unitSnapshot: string;
  computedAmount: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveTimer {
  companyId: string;
  date: string;
  startedAtIso: string;
  clockInLabel: string;
}

let nextLogSequence = 0;

export function createLogMetadata(): Pick<AttendanceLog, 'id' | 'createdAt' | 'updatedAt'> {
  const now = new Date();
  nextLogSequence += 1;
  return {
    id: `log-${now.getTime()}-${nextLogSequence}`,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

export function getTimerHours(startedAtIso: string, breakMinutes: number): number {
  const elapsedHours = Math.max(
    0,
    (Date.now() - new Date(startedAtIso).getTime()) / 3_600_000 - breakMinutes / 60
  );
  return elapsedHours < 0.05
    ? Math.max(0.25, Math.round(elapsedHours * 100) / 100)
    : elapsedHours;
}

export const SAMPLE_ATTENDANCE_COMPANIES: AttendanceCompany[] = [
  {
    id: 'cmp_metro_build',
    name: 'Shree Infra Builders',
    siteLabel: 'Sector 18 Site',
    wageType: 'daily',
    rate: 750,
    unitName: 'day',
    overtimeRate: 120,
    color: '#0F6A4A',
  },
  {
    id: 'cmp_swift_log',
    name: 'Apex Cold Logistics',
    siteLabel: 'Night Loading Bay',
    wageType: 'hourly',
    rate: 125,
    unitName: 'hr',
    overtimeRate: 0,
    color: '#2E5B7C',
  },
  {
    id: 'cmp_narmada_tex',
    name: 'Narmada Garment Unit',
    siteLabel: 'Stitching Line 3',
    wageType: 'piece',
    rate: 18,
    unitName: 'piece',
    overtimeRate: 0,
    color: '#8C5A2B',
  },
];

export function getEffectiveHourlyOtRate(rate: number, overtimeRate?: number): number {
  return overtimeRate && overtimeRate > 0 ? overtimeRate : rate;
}

export function createSampleAttendanceLogs(): AttendanceLog[] {
  const now = new Date();
  const logs: AttendanceLog[] = [];

  const addLog = (values: Omit<AttendanceLog, 'createdAt' | 'updatedAt'>, date: Date) => {
    logs.push({
      ...values,
      createdAt: date.toISOString(),
      updatedAt: date.toISOString(),
    });
  };

  for (let offset = 1; offset <= 24; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const dateKey = toDateKey(date);
    const dayOfWeek = date.getDay();

    if (dayOfWeek !== 0 && offset % 5 !== 0) {
      const company = SAMPLE_ATTENDANCE_COMPANIES[0];
      const isHalfDay = offset === 6 || offset === 17;
      const overtimeHours = !isHalfDay && offset % 4 === 1 ? 2 : 0;
      const status: AttendanceStatus = isHalfDay ? 'half_day' : 'present';
      addLog(
        {
          id: `sample-daily-${offset}`,
          companyId: company.id,
          date: dateKey,
          wageType: 'daily',
          status,
          clockIn: null,
          clockOut: null,
          breakMinutes: 0,
          hoursWorked: 0,
          overtimeHours,
          pieces: 0,
          rateSnapshot: company.rate,
          unitSnapshot: 'day',
          computedAmount: computeLogAmount({
            wageType: 'daily',
            status,
            rate: company.rate,
            overtimeHours,
            overtimeRate: company.overtimeRate,
          }),
          note: overtimeHours > 0 ? 'Sample overtime' : isHalfDay ? 'Sample half day' : '',
        },
        date
      );
    }

    if (offset % 3 === 0 || dayOfWeek === 0) {
      const company = SAMPLE_ATTENDANCE_COMPANIES[1];
      const hoursWorked = offset % 2 === 0 ? 7.5 : 8.5;
      const clockOut = offset % 2 === 0 ? '16:00' : '17:00';
      addLog(
        {
          id: `sample-hourly-${offset}`,
          companyId: company.id,
          date: dateKey,
          wageType: 'hourly',
          status: 'present',
          clockIn: '08:00',
          clockOut,
          breakMinutes: 30,
          hoursWorked,
          overtimeHours: 0,
          pieces: 0,
          rateSnapshot: company.rate,
          unitSnapshot: 'hr',
          computedAmount: computeLogAmount({
            wageType: 'hourly',
            status: 'present',
            rate: company.rate,
            hoursWorked,
          }),
          note: 'Sample shift',
        },
        date
      );
    }

    if (offset % 4 === 2 && dayOfWeek !== 0) {
      const company = SAMPLE_ATTENDANCE_COMPANIES[2];
      const pieces = 38 + ((offset * 7) % 24);
      addLog(
        {
          id: `sample-piece-${offset}`,
          companyId: company.id,
          date: dateKey,
          wageType: 'piece',
          status: 'present',
          clockIn: null,
          clockOut: null,
          breakMinutes: 0,
          hoursWorked: 0,
          overtimeHours: 0,
          pieces,
          rateSnapshot: company.rate,
          unitSnapshot: company.unitName,
          computedAmount: computeLogAmount({
            wageType: 'piece',
            status: 'present',
            rate: company.rate,
            pieces,
          }),
          note: 'Sample batch',
        },
        date
      );
    }
  }

  logs.sort((left, right) => right.date.localeCompare(left.date));
  return logs;
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatShortDate(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatLongDate(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthYear(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatMoney(amount: number, decimals = 0): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function getWageTypeText(wageType: WageType): string {
  if (wageType === 'hourly') return 'Per Hour';
  if (wageType === 'daily') return 'Per Day';
  return 'Piece-Rate';
}

export function getRateLabel(company: AttendanceCompany): string {
  const rate = formatMoney(company.rate);
  const unit =
    company.wageType === 'hourly'
      ? 'hr'
      : company.wageType === 'daily'
        ? 'day'
        : company.unitName || 'unit';
  return `${rate}/${unit}`;
}

export function calculateHoursBetween(clockIn: string, clockOut: string, breakMinutes = 0): number {
  const inMinutes = parseClockTime(clockIn);
  const outMinutes = parseClockTime(clockOut);
  if (inMinutes === null || outMinutes === null) return 0;

  let totalMinutes = outMinutes - inMinutes;
  if (totalMinutes < 0) totalMinutes += 24 * 60;
  const netMinutes = Math.max(0, totalMinutes - Math.max(0, breakMinutes));
  return Math.round((netMinutes / 60) * 100) / 100;
}

export function isValidClockTime(value: string): boolean {
  return parseClockTime(value) !== null;
}

function parseClockTime(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function computeLogAmount(params: {
  wageType: WageType;
  status: AttendanceStatus;
  rate: number;
  hoursWorked?: number;
  overtimeHours?: number;
  overtimeRate?: number;
  pieces?: number;
}): number {
  if (params.status === 'absent') return 0;
  if (params.wageType === 'hourly') {
    const regularPay = (params.hoursWorked || 0) * params.rate;
    const overtimePay =
      (params.overtimeHours || 0) *
      getEffectiveHourlyOtRate(params.rate, params.overtimeRate);
    return Math.round((regularPay + overtimePay) * 100) / 100;
  }
  if (params.wageType === 'piece') {
    return Math.round((params.pieces || 0) * params.rate * 100) / 100;
  }
  const dailyPay = params.status === 'half_day' ? params.rate * 0.5 : params.rate;
  const overtimePay = (params.overtimeHours || 0) * (params.overtimeRate || 0);
  return Math.round((dailyPay + overtimePay) * 100) / 100;
}

export function formatTimeLabel(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatTime12h(value: string | null): string {
  if (!value || !isValidClockTime(value)) return '--:--';
  const [hour, minute] = value.split(':').map(Number);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}
