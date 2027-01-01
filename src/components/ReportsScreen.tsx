import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { File, Paths } from 'expo-file-system';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppScreen from './AppScreen';
import { useCompanies } from '../context/companies-context';
import {
  createSampleAttendanceLogs,
  formatLongDate,
  formatMoney,
  formatMonthYear,
  formatShortDate,
  formatTime12h,
  parseDateKey,
  toDateKey,
  type AttendanceCompany,
  type AttendanceLog,
} from '../utils/attendance';
import {
  createEarningsBuckets,
  createReportCsv,
  createReportSlip,
  formatReportRange,
  summarizeReportLogs,
  validateReportDateRange,
  type ReportMode,
} from '../utils/reports';

const COLORS = {
  text: '#141916',
  mutedText: '#6E7771',
  green: '#0F6A4A',
};

let reportNavigationSequence = 0;

interface ReportSheetProps {
  children: ReactNode;
  onClose: () => void;
  title: string;
  visible: boolean;
}

function ReportSheet({ children, onClose, title, visible }: ReportSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 justify-end bg-black/40">
        <Pressable
          accessibilityLabel="Close dialog"
          accessibilityRole="button"
          className="absolute inset-0"
          onPress={onClose}
        />
        <View className="max-h-[88%] overflow-hidden rounded-t-3xl bg-white">
          <ScrollView
            contentContainerStyle={{
              gap: 14,
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: Math.max(insets.bottom, 16),
            }}
            showsVerticalScrollIndicator={false}
          >
            <View className="h-1 w-10 self-center rounded-full bg-[#D2D6CE]" />
            <View className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 text-[16px] font-semibold text-[#141916]">{title}</Text>
              <Pressable
                accessibilityLabel="Close dialog"
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full bg-[#F0F2EE]"
                hitSlop={6}
                onPress={onClose}
              >
                <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
              </Pressable>
            </View>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function getCalendarCells(month: { year: number; month: number }) {
  const firstDay = new Date(month.year, month.month, 1);
  const dayCount = new Date(month.year, month.month + 1, 0).getDate();
  const cells: ({ key: string; day: number } | null)[] = Array(firstDay.getDay()).fill(null);

  for (let day = 1; day <= dayCount; day += 1) {
    cells.push({
      key: toDateKey(new Date(month.year, month.month, day)),
      day,
    });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const rows: (typeof cells)[] = [];
  for (let index = 0; index < cells.length; index += 7) {
    rows.push(cells.slice(index, index + 7));
  }
  return rows;
}

function getLogDescription(log: AttendanceLog): string {
  if (log.status === 'absent') return 'Absent';
  if (log.wageType === 'hourly') {
    return `${formatTime12h(log.clockIn)}–${formatTime12h(log.clockOut)} · ${log.hoursWorked}h${
      log.overtimeHours > 0 ? ` · +${log.overtimeHours}h OT` : ''
    }`;
  }
  if (log.wageType === 'piece') return `${log.pieces} ${log.unitSnapshot}s`;
  return `${log.status === 'half_day' ? 'Half day' : 'Present'}${
    log.overtimeHours > 0 ? ` · +${log.overtimeHours}h OT` : ''
  }`;
}

function getCompanyLabel(
  selectedCompanyId: string,
  companies: AttendanceCompany[]
): string {
  return selectedCompanyId === 'all'
    ? 'All Companies Combined'
    : companies.find((company) => company.id === selectedCompanyId)?.name ?? 'Company';
}

export default function ReportsScreen() {
  const router = useRouter();
  const { companies, setActiveCompanyId } = useCompanies();
  const activeCompanies = useMemo(
    () => companies.filter((company) => !company.archived),
    [companies]
  );
  const logs = useMemo(() => createSampleAttendanceLogs(), []);
  const now = new Date();
  const [reportMode, setReportMode] = useState<ReportMode>('monthly');
  const [selectedCompanyId, setSelectedCompanyId] = useState('all');
  const [monthYear, setMonthYear] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [startDate, setStartDate] = useState(() =>
    toDateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1))
  );
  const [endDate, setEndDate] = useState(() => toDateKey(now));
  const [calendarField, setCalendarField] = useState<'start' | 'end' | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => ({
    year: now.getFullYear(),
    month: now.getMonth(),
  }));
  const [companyPickerOpen, setCompanyPickerOpen] = useState(false);
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const copiedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copiedTimeout.current) clearTimeout(copiedTimeout.current);
    },
    []
  );

  const rangeCheck = useMemo(
    () => validateReportDateRange(startDate, endDate),
    [startDate, endDate]
  );
  const activeRange = useMemo(() => {
    if (reportMode === 'monthly') {
      const start = toDateKey(new Date(monthYear.year, monthYear.month, 1));
      const end = toDateKey(new Date(monthYear.year, monthYear.month + 1, 0));
      return {
        startKey: start,
        endKey: end,
        label: formatMonthYear(monthYear.year, monthYear.month),
      };
    }

    return {
      startKey: startDate,
      endKey: endDate,
      label: formatReportRange(startDate, endDate),
    };
  }, [reportMode, monthYear, startDate, endDate]);
  const filteredLogs = useMemo(
    () =>
      (reportMode === 'custom' && !rangeCheck.valid
        ? []
        : logs.filter((log) => {
            if (selectedCompanyId !== 'all' && log.companyId !== selectedCompanyId) return false;
            return log.date >= activeRange.startKey && log.date <= activeRange.endKey;
          })
      ).sort((left, right) => right.date.localeCompare(left.date)),
    [logs, selectedCompanyId, activeRange, reportMode, rangeCheck.valid]
  );
  const summary = useMemo(() => summarizeReportLogs(filteredLogs), [filteredLogs]);
  const chartBuckets = useMemo(
    () => createEarningsBuckets(filteredLogs, reportMode, rangeCheck.dayCount),
    [filteredLogs, reportMode, rangeCheck.dayCount]
  );
  const maxChartAmount = Math.max(1, ...chartBuckets.map((bucket) => bucket.amount));
  const companyMap = useMemo(
    () => new Map(companies.map((company) => [company.id, company])),
    [companies]
  );
  const calendarRows = useMemo(() => getCalendarCells(calendarMonth), [calendarMonth]);
  const selectedDateKey = calendarField === 'start' ? startDate : endDate;

  const shiftMonth = (delta: number) => {
    const next = new Date(monthYear.year, monthYear.month + delta, 1);
    setMonthYear({ year: next.getFullYear(), month: next.getMonth() });
    setActiveBarIndex(null);
  };

  const openDatePicker = (field: 'start' | 'end') => {
    const selectedDate = parseDateKey(field === 'start' ? startDate : endDate);
    setCalendarMonth({ year: selectedDate.getFullYear(), month: selectedDate.getMonth() });
    setCalendarField(field);
  };

  const selectReportDate = (dateKey: string) => {
    if (calendarField === 'start') setStartDate(dateKey);
    if (calendarField === 'end') setEndDate(dateKey);
    setCalendarField(null);
  };

  const handleExportCsv = async () => {
    const companySlug =
      selectedCompanyId === 'all'
        ? 'all_companies'
        : (companyMap.get(selectedCompanyId)?.name ?? 'company')
            .toLowerCase()
            .replace(/\s+/g, '_');
    const fileName = `wagebook_${companySlug}_${activeRange.startKey}_to_${activeRange.endKey}.csv`;

    setIsExporting(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('The system share sheet is not available on this device.');
      }

      const file = new File(Paths.cache, fileName);
      file.create({ intermediates: true, overwrite: true });
      await file.write(createReportCsv(filteredLogs, companies));
      await Sharing.shareAsync(file.uri, {
        dialogTitle: 'Export report CSV',
        mimeType: 'text/csv',
        UTI: 'public.comma-separated-values-text',
      });
    } catch (error) {
      console.error('Report CSV export failed.', error);
      Alert.alert('Export failed', 'Unable to prepare the CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopySlip = async () => {
    try {
      await Clipboard.setStringAsync(
        createReportSlip(getCompanyLabel(selectedCompanyId, activeCompanies), activeRange.label, summary)
      );
      setCopied(true);
      if (copiedTimeout.current) clearTimeout(copiedTimeout.current);
      copiedTimeout.current = setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error('Report summary copy failed.', error);
      Alert.alert('Copy failed', 'Unable to copy the report summary. Please try again.');
    }
  };

  return (
    <AppScreen title="Reports">
      <ScrollView
        className="flex-1 bg-[#F6F7F4]"
        contentContainerStyle={{ gap: 16, padding: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-1">
          <Text className="text-[11px] font-medium text-[#525B55]">Company Profile</Text>
          <Pressable
            accessibilityLabel={`Company Profile, ${getCompanyLabel(selectedCompanyId, activeCompanies)}`}
            accessibilityRole="button"
            className="min-h-[48px] flex-row items-center justify-between rounded-xl border border-[#E0E4DD] bg-white px-3"
            onPress={() => setCompanyPickerOpen(true)}
          >
            <Text className="flex-1 text-[14px] font-medium text-[#141916]" numberOfLines={1}>
              {getCompanyLabel(selectedCompanyId, activeCompanies)}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={20} color={COLORS.mutedText} />
          </Pressable>
        </View>

        <View className="flex-row gap-1 rounded-xl bg-[#EAECE8] p-1">
          {(['monthly', 'custom'] as const).map((mode) => {
            const selected = reportMode === mode;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                className={`min-h-[40px] flex-1 items-center justify-center rounded-lg ${
                  selected ? 'bg-white' : ''
                }`}
                key={mode}
                onPress={() => {
                  setReportMode(mode);
                  setActiveBarIndex(null);
                }}
              >
                <Text
                  className={`text-[13px] font-semibold ${
                    selected ? 'text-[#141916]' : 'text-[#525B55]'
                  }`}
                >
                  {mode === 'monthly' ? 'Monthly' : 'Custom Range'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {reportMode === 'monthly' ? (
          <View className="min-h-[52px] flex-row items-center justify-between rounded-xl border border-[#E0E4DD] bg-white px-2 py-1.5">
            <Pressable
              accessibilityLabel="Previous month"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-lg"
              onPress={() => shiftMonth(-1)}
            >
              <MaterialCommunityIcons name="chevron-left" size={22} color={COLORS.text} />
            </Pressable>
            <Text className="text-[14px] font-semibold text-[#141916]">
              {formatMonthYear(monthYear.year, monthYear.month)}
            </Text>
            <Pressable
              accessibilityLabel="Next month"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-lg"
              onPress={() => shiftMonth(1)}
            >
              <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.text} />
            </Pressable>
          </View>
        ) : (
          <View className="gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-3.5">
            <View className="flex-row gap-2.5">
              {(['start', 'end'] as const).map((field) => {
                const date = field === 'start' ? startDate : endDate;
                return (
                  <View className="min-w-0 flex-1 gap-1" key={field}>
                    <Text className="text-[11px] text-[#525B55]">
                      {field === 'start' ? 'From' : 'To (max 12 mos)'}
                    </Text>
                    <Pressable
                      accessibilityLabel={`${field === 'start' ? 'From' : 'To'} date, ${formatLongDate(date)}`}
                      accessibilityRole="button"
                      className="min-h-[44px] flex-row items-center justify-between rounded-xl border border-[#E0E4DD] bg-[#F6F7F4] px-2.5"
                      onPress={() => openDatePicker(field)}
                    >
                      <Text className="text-[12px] font-medium text-[#141916]">
                        {formatShortDate(date)}
                      </Text>
                      <MaterialCommunityIcons
                        name="calendar-blank-outline"
                        size={17}
                        color={COLORS.mutedText}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>

            {!rangeCheck.valid ? (
              <View className="flex-row items-start gap-2.5 rounded-xl border border-[#F5D6A7] bg-[#FEF3E2] p-3">
                <MaterialCommunityIcons name="alert-outline" size={17} color="#9A4A06" />
                <View className="min-w-0 flex-1 gap-1.5">
                  <Text className="text-[12px] font-semibold text-[#9A4A06]">
                    {rangeCheck.reason === 'exceeds_12_months'
                      ? 'Range exceeds 12 months maximum'
                      : 'End date must be on or after start date'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    className="min-h-[36px] justify-center self-start"
                    onPress={() => setEndDate(rangeCheck.maxAllowedEndKey)}
                  >
                    <Text className="text-[12px] font-semibold text-[#0F6A4A] underline">
                      Clamp to {formatShortDate(rangeCheck.maxAllowedEndKey)}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Text className="text-[11px] tabular-nums text-[#6E7771]">
                {rangeCheck.dayCount} days selected · within 12-month limit
              </Text>
            )}
          </View>
        )}

        <View className="gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-4">
          <View className="flex-row items-start justify-between gap-2">
            <View className="min-w-0 flex-1">
              <Text className="text-[12px] text-[#525B55]">Total Earned</Text>
              <Text
                className="mt-0.5 text-[30px] font-semibold leading-tight text-[#141916]"
                style={{ fontVariant: ['tabular-nums'] }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatMoney(summary.totalEarned)}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-[12px] text-[#525B55]">Avg / day</Text>
              <Text
                className="mt-0.5 text-[15px] font-semibold text-[#0F6A4A]"
                style={{ fontVariant: ['tabular-nums'] }}
                numberOfLines={1}
              >
                {formatMoney(summary.avgPerDay)}
              </Text>
            </View>
          </View>

          <View className="flex-row flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#EBEEE9] pt-2.5">
            <Text className="text-[12px] tabular-nums text-[#525B55]">
              {summary.totalDays} days worked
            </Text>
            {summary.totalHours > 0 ? (
              <Text className="text-[12px] tabular-nums text-[#525B55]">
                · {summary.totalHours.toFixed(1)}h total
              </Text>
            ) : null}
            {summary.totalPieces > 0 ? (
              <Text className="text-[12px] tabular-nums text-[#525B55]">
                · {summary.totalPieces} pieces
              </Text>
            ) : null}
          </View>

          {chartBuckets.length > 0 ? (
            <View className="pt-2">
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-[11px] text-[#6E7771]">Breakdown</Text>
                {activeBarIndex !== null && chartBuckets[activeBarIndex] ? (
                  <Text
                    className="font-mono text-[11px] font-semibold text-[#0F6A4A]"
                    numberOfLines={1}
                  >
                    {chartBuckets[activeBarIndex].label}:{' '}
                    {formatMoney(chartBuckets[activeBarIndex].amount)}
                  </Text>
                ) : null}
              </View>
              <View className="h-[104px] flex-row items-end gap-2 px-1">
                {chartBuckets.map((bucket, index) => {
                  const percentage = Math.max(
                    8,
                    Math.round((bucket.amount / maxChartAmount) * 100)
                  );
                  const selected = activeBarIndex === index;
                  return (
                    <Pressable
                      accessibilityLabel={`${bucket.label}, ${formatMoney(bucket.amount)}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      className="h-full min-w-0 flex-1 items-center justify-end gap-1.5"
                      key={`${bucket.label}-${index}`}
                      onPress={() => setActiveBarIndex(selected ? null : index)}
                    >
                      <View className="w-full flex-1 items-center justify-end">
                        <View
                          className={`w-full max-w-[36px] rounded-t-md ${
                            selected ? 'bg-[#141916]' : 'bg-[#0F6A4A]/85'
                          }`}
                          style={{ height: `${percentage}%` }}
                        />
                      </View>
                      <Text className="max-w-full text-[10px] text-[#6E7771]" numberOfLines={1}>
                        {bucket.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View className="flex-row gap-2 border-t border-[#EBEEE9] pt-2">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: filteredLogs.length === 0 || isExporting }}
              className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-[#0F6A4A] px-2 ${
                filteredLogs.length === 0 || isExporting ? 'opacity-40' : ''
              }`}
              disabled={filteredLogs.length === 0 || isExporting}
              onPress={handleExportCsv}
            >
              {isExporting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <MaterialCommunityIcons name="download-outline" size={17} color="#FFFFFF" />
              )}
              <Text className="text-[13px] font-semibold text-white">
                {isExporting ? 'Preparing…' : 'Export CSV'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: filteredLogs.length === 0 }}
              className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-[#F4F6F3] px-2 ${
                filteredLogs.length === 0 ? 'opacity-40' : ''
              }`}
              disabled={filteredLogs.length === 0}
              onPress={handleCopySlip}
            >
              <MaterialCommunityIcons
                name={copied ? 'check' : 'content-copy'}
                size={16}
                color={copied ? COLORS.green : COLORS.text}
              />
              <Text className="text-[13px] font-semibold text-[#141916]">
                {copied ? 'Copied' : 'Copy Slip'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center justify-between px-0.5">
            <Text className="text-[13px] font-semibold text-[#141916]">Attendance Ledger</Text>
            <Text className="text-[11px] tabular-nums text-[#6E7771]">
              {filteredLogs.length} rows
            </Text>
          </View>
          {filteredLogs.length === 0 ? (
            <View className="items-center rounded-2xl border border-[#E0E4DD] bg-white p-6">
              <Text className="text-center text-[13px] text-[#6E7771]">
                {reportMode === 'custom' && !rangeCheck.valid
                  ? 'Adjust date range within 12 months to generate this report.'
                  : 'No attendance entries found for this period.'}
              </Text>
            </View>
          ) : (
            <View className="overflow-hidden rounded-2xl border border-[#E0E4DD] bg-white">
              {filteredLogs.slice(0, 30).map((log, index) => {
                const companyName = companyMap.get(log.companyId)?.name ?? 'Company';
                return (
                  <Pressable
                    accessibilityLabel={`Open ${formatShortDate(log.date)} attendance for ${companyName}`}
                    accessibilityRole="button"
                    className={`min-h-[64px] flex-row items-center justify-between gap-3 px-4 py-3 active:bg-[#F0F2EE] ${
                      index > 0 ? 'border-t border-[#EBEEE9]' : ''
                    }`}
                    key={log.id}
                    onPress={() => {
                      setActiveCompanyId(log.companyId);
                      reportNavigationSequence += 1;
                      router.navigate({
                          pathname: '/',
                          params: {
                            date: log.date,
                            reportNavigationId: String(reportNavigationSequence),
                          },
                      });
                    }}
                  >
                    <View className="min-w-0 flex-1">
                      <Text
                        className="text-[13px] font-semibold text-[#141916]"
                        numberOfLines={1}
                      >
                        {formatShortDate(log.date)} · {companyName}
                      </Text>
                      <Text
                        className="text-[11px] tabular-nums text-[#525B55]"
                        numberOfLines={1}
                      >
                        {getLogDescription(log)}
                        {log.note ? ` · ${log.note}` : ''}
                      </Text>
                    </View>
                    <View className="shrink-0 flex-row items-center gap-1.5">
                      <Text
                        className="font-mono text-[13px] font-semibold text-[#141916]"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {formatMoney(log.computedAmount)}
                      </Text>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={16}
                        color="#9AA29C"
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <ReportSheet
        onClose={() => setCompanyPickerOpen(false)}
        title="Select Company"
        visible={companyPickerOpen}
      >
        {[
          { id: 'all', name: 'All Companies Combined' },
          ...activeCompanies.map((company) => ({ id: company.id, name: company.name })),
        ].map((company) => {
          const selected = selectedCompanyId === company.id;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className="min-h-[52px] flex-row items-center justify-between gap-3 border-b border-[#EBEEE9] py-2"
              key={company.id}
              onPress={() => {
                setSelectedCompanyId(company.id);
                setActiveBarIndex(null);
                setCompanyPickerOpen(false);
              }}
            >
              <Text className="flex-1 text-[14px] font-medium text-[#141916]" numberOfLines={1}>
                {company.name}
              </Text>
              {selected ? (
                <MaterialCommunityIcons name="check" size={18} color={COLORS.green} />
              ) : null}
            </Pressable>
          );
        })}
      </ReportSheet>

      <ReportSheet
        onClose={() => setCalendarField(null)}
        title={calendarField === 'start' ? 'Choose Start Date' : 'Choose End Date'}
        visible={calendarField !== null}
      >
        <View className="min-h-[52px] flex-row items-center justify-between rounded-xl bg-[#F6F7F4] px-2 py-1.5">
          <Pressable
            accessibilityLabel="Previous month"
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-lg"
            onPress={() =>
              setCalendarMonth((month) => {
                const next = new Date(month.year, month.month - 1, 1);
                return { year: next.getFullYear(), month: next.getMonth() };
              })
            }
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={COLORS.text} />
          </Pressable>
          <Text className="text-[14px] font-semibold text-[#141916]">
            {formatMonthYear(calendarMonth.year, calendarMonth.month)}
          </Text>
          <Pressable
            accessibilityLabel="Next month"
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-lg"
            onPress={() =>
              setCalendarMonth((month) => {
                const next = new Date(month.year, month.month + 1, 1);
                return { year: next.getFullYear(), month: next.getMonth() };
              })
            }
          >
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.text} />
          </Pressable>
        </View>
        <View className="flex-row">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
            <View className="flex-1 items-center py-1" key={`${day}-${index}`}>
              <Text className="text-[11px] font-medium text-[#6E7771]">{day}</Text>
            </View>
          ))}
        </View>
        <View className="gap-1">
          {calendarRows.map((row, rowIndex) => (
            <View className="flex-row gap-1" key={`week-${rowIndex}`}>
              {row.map((cell, cellIndex) => {
                if (!cell) {
                  return (
                    <View className="h-[44px] flex-1" key={`empty-${rowIndex}-${cellIndex}`} />
                  );
                }
                const selected = cell.key === selectedDateKey;
                const today = cell.key === toDateKey(new Date());
                const isVisibleMonthDate =
                  cell.key.slice(0, 7) ===
                  toDateKey(new Date(calendarMonth.year, calendarMonth.month, 1)).slice(0, 7);
                return (
                  <Pressable
                    accessibilityLabel={formatLongDate(cell.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    className={`h-[44px] flex-1 items-center justify-center rounded-xl ${
                      selected ? 'bg-[#141916]' : today ? 'bg-[#E8F3EE]' : ''
                    }`}
                    key={cell.key}
                    onPress={() => selectReportDate(cell.key)}
                  >
                    <Text
                      className={`text-[13px] font-mono ${
                        selected
                          ? 'font-semibold text-white'
                          : today
                            ? 'font-semibold text-[#0F6A4A]'
                            : isVisibleMonthDate
                              ? 'text-[#141916]'
                              : 'text-[#9AA29C]'
                      }`}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          className="min-h-[40px] items-center justify-center rounded-lg bg-[#F0F2EE]"
          onPress={() => selectReportDate(toDateKey(new Date()))}
        >
          <Text className="text-[12px] font-semibold text-[#141916]">Today</Text>
        </Pressable>
      </ReportSheet>
    </AppScreen>
  );
}
