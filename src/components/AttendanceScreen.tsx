import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppScreen from './AppScreen';
import { useCompanies } from '../context/companies-context';
import {
  calculateHoursBetween,
  computeLogAmount,
  createLogMetadata,
  createSampleAttendanceLogs,
  formatLongDate,
  formatMoney,
  formatMonthYear,
  formatShortDate,
  formatTime12h,
  formatTimeLabel,
  getEffectiveHourlyOtRate,
  getTimerHours,
  getRateLabel,
  getWageTypeText,
  isValidClockTime,
  parseDateKey,
  toDateKey,
  type ActiveTimer,
  type AttendanceCompany,
  type AttendanceLog,
  type AttendanceStatus,
} from '../utils/attendance';

const COLORS = {
  background: '#F6F7F4',
  border: '#E0E4DD',
  divider: '#EBEEE9',
  text: '#141916',
  secondaryText: '#525B55',
  mutedText: '#6E7771',
  green: '#0F6A4A',
};

type LogDraft = Omit<AttendanceLog, 'id' | 'createdAt' | 'updatedAt'>;

interface AttendanceSheetProps {
  children: ReactNode;
  onClose: () => void;
  subtitle?: string;
  title: string;
  visible: boolean;
}

function AttendanceSheet({
  children,
  onClose,
  subtitle,
  title,
  visible,
}: AttendanceSheetProps) {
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
        <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
          <View className="max-h-[90%] overflow-hidden rounded-t-3xl bg-white">
            <ScrollView
              contentContainerStyle={{
                gap: 14,
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: Math.max(insets.bottom, 16),
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View className="h-1 w-10 self-center rounded-full bg-[#D2D6CE]" />
              <View className="flex-row items-center justify-between gap-3">
                <View className="min-w-0 flex-1">
                  <Text className="text-[16px] font-semibold text-[#141916]">{title}</Text>
                  {subtitle ? (
                    <Text className="mt-0.5 text-[12px] text-[#525B55]">{subtitle}</Text>
                  ) : null}
                </View>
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
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

interface FormFieldProps {
  keyboardType?: 'default' | 'numeric' | 'decimal-pad';
  label: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  value: string;
}

function FormField({
  keyboardType = 'default',
  label,
  onChangeText,
  placeholder,
  value,
}: FormFieldProps) {
  return (
    <View className="min-w-0 flex-1 gap-1">
      <Text className="text-[12px] text-[#525B55]">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        className="min-h-[44px] rounded-xl border border-[#E0E4DD] bg-[#F6F7F4] px-3 text-[14px] text-[#141916]"
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8A928C"
        value={value}
      />
    </View>
  );
}

function formatEntryDetails(log: AttendanceLog): string {
  if (log.status === 'absent') return 'Absent';
  if (log.wageType === 'hourly') {
    return `${formatTime12h(log.clockIn)} – ${formatTime12h(log.clockOut)} · ${log.hoursWorked}h${
      log.overtimeHours > 0 ? ` · +${log.overtimeHours}h OT` : ''
    }`;
  }
  if (log.wageType === 'piece') {
    return `${log.pieces} ${log.unitSnapshot}s · ${formatMoney(log.rateSnapshot)}/${log.unitSnapshot}`;
  }
  return `${log.status === 'half_day' ? 'Half day' : 'Full day'}${
    log.overtimeHours > 0 ? ` · +${log.overtimeHours}h OT` : ''
  }`;
}

interface AttendanceScreenProps {
  initialDate?: string;
  reportNavigationId?: string;
}

export default function AttendanceScreen({
  initialDate,
  reportNavigationId,
}: AttendanceScreenProps) {
  const router = useRouter();
  const todayKey = toDateKey(new Date());
  const { activeCompanyId, companies, setActiveCompanyId } = useCompanies();
  const [dateOverride, setDateOverride] = useState<{
    date: string;
    reportNavigationId?: string;
  } | null>(null);
  const selectedDate =
    dateOverride && dateOverride.reportNavigationId === reportNavigationId
      ? dateOverride.date
      : initialDate ?? todayKey;
  const setSelectedDate = (date: string) =>
    setDateOverride({ date, reportNavigationId });
  const [logs, setLogs] = useState<AttendanceLog[]>(createSampleAttendanceLogs);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [timerTick, setTimerTick] = useState(0);
  const [dailyOvertime, setDailyOvertime] = useState(0);
  const [pieceInput, setPieceInput] = useState('25');
  const [stopBreakInput, setStopBreakInput] = useState('30');
  const [stopOvertime, setStopOvertime] = useState('0');
  const [companyPickerOpen, setCompanyPickerOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const date = parseDateKey(todayKey);
    return { year: date.getFullYear(), month: date.getMonth() };
  });
  const [manualShiftOpen, setManualShiftOpen] = useState(false);
  const [manualClockIn, setManualClockIn] = useState('09:00');
  const [manualClockOut, setManualClockOut] = useState('17:30');
  const [manualBreak, setManualBreak] = useState('30');
  const [manualOvertime, setManualOvertime] = useState('0');
  const [manualNote, setManualNote] = useState('');
  const [manualError, setManualError] = useState('');
  const [editingLog, setEditingLog] = useState<AttendanceLog | null>(null);
  const [editError, setEditError] = useState('');

  const activeCompanies = useMemo(
    () => companies.filter((company) => !company.archived),
    [companies]
  );
  const activeCompany =
    activeCompanies.find((company) => company.id === activeCompanyId) ?? null;
  const isPastDate = selectedDate < todayKey;
  const selectedDateLogs = useMemo(
    () => logs.filter((log) => log.date === selectedDate),
    [logs, selectedDate]
  );
  const existingLog = selectedDateLogs.find((log) => log.companyId === activeCompanyId) ?? null;
  const companyMap = useMemo(
    () => new Map(activeCompanies.map((company) => [company.id, company])),
    [activeCompanies]
  );
  const selectedDayTotal = selectedDateLogs.reduce((sum, log) => sum + log.computedAmount, 0);

  const monthSummary = useMemo(() => {
    const prefix = selectedDate.slice(0, 7);
    const monthLogs = logs.filter(
      (log) => log.date.startsWith(prefix) && log.status !== 'absent'
    );
    return {
      earned: monthLogs.reduce((sum, log) => sum + log.computedAmount, 0),
      days: new Set(monthLogs.map((log) => log.date)).size,
    };
  }, [logs, selectedDate]);

  const loggedDates = useMemo(() => new Set(logs.map((log) => log.date)), [logs]);
  const dateStrip = useMemo(() => {
    const selected = parseDateKey(selectedDate);
    const today = parseDateKey(todayKey);
    const candidateEnd = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() + 4);
    const end = candidateEnd > today ? today : candidateEnd;
    return Array.from({ length: 11 }, (_, index) => {
      const date = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (10 - index));
      const key = toDateKey(date);
      return {
        key,
        day: date.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 1),
        number: date.getDate(),
        hasLog: loggedDates.has(key),
      };
    });
  }, [loggedDates, selectedDate, todayKey]);

  const calendarCells = useMemo(() => {
    const first = new Date(calendarMonth.year, calendarMonth.month, 1);
    const count = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
    const cells: ({ key: string; day: number } | null)[] = Array(first.getDay()).fill(null);
    for (let day = 1; day <= count; day += 1) {
      cells.push({
        key: toDateKey(new Date(calendarMonth.year, calendarMonth.month, day)),
        day,
      });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calendarMonth]);
  const calendarRows = useMemo(() => {
    const rows: (typeof calendarCells)[] = [];
    for (let index = 0; index < calendarCells.length; index += 7) {
      rows.push(calendarCells.slice(index, index + 7));
    }
    return rows;
  }, [calendarCells]);
  const today = parseDateKey(todayKey);
  const canGoNextMonth =
    calendarMonth.year < today.getFullYear() ||
    (calendarMonth.year === today.getFullYear() && calendarMonth.month < today.getMonth());

  const timerState = useMemo(() => {
    if (!activeTimer) return null;
    const elapsedSeconds = Math.max(
      0,
      Math.floor((timerTick - new Date(activeTimer.startedAtIso).getTime()) / 1000)
    );
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = elapsedSeconds % 60;
    const company = companyMap.get(activeTimer.companyId);
    return {
      formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
      accruing: company ? (elapsedSeconds / 3600) * company.rate : 0,
    };
  }, [activeTimer, companyMap, timerTick]);

  useEffect(() => {
    if (!activeTimer) return undefined;
    const intervalId = setInterval(() => setTimerTick(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, [activeTimer]);

  const upsertLog = (draft: LogDraft, existingId?: string) => {
    const newMetadata = createLogMetadata();
    setLogs((current) => {
      const existing = existingId
        ? current.find((log) => log.id === existingId)
        : undefined;
      if (existing) {
        return current.map((log) =>
          log.id === existingId
            ? {
                ...draft,
                id: existing.id,
                createdAt: existing.createdAt,
                updatedAt: newMetadata.updatedAt,
              }
            : log
        );
      }
      return [{ ...draft, ...newMetadata }, ...current];
    });
  };

  const makeBaseDraft = (
    company: AttendanceCompany,
    date: string,
    wageType: AttendanceLog['wageType']
  ): Omit<LogDraft, 'status' | 'computedAmount'> => ({
    companyId: company.id,
    date,
    wageType,
    clockIn: null,
    clockOut: null,
    breakMinutes: 0,
    hoursWorked: 0,
    overtimeHours: 0,
    pieces: 0,
    rateSnapshot: company.rate,
    unitSnapshot: company.unitName,
    note: '',
  });

  const handleQuickDaily = (status: AttendanceStatus) => {
    if (!activeCompany) return;
    const overtimeHours = status === 'absent' ? 0 : dailyOvertime;
    upsertLog(
      {
        ...makeBaseDraft(activeCompany, selectedDate, 'daily'),
        status,
        overtimeHours,
        computedAmount: computeLogAmount({
          wageType: 'daily',
          status,
          rate: activeCompany.rate,
          overtimeHours,
          overtimeRate: activeCompany.overtimeRate,
        }),
      },
      existingLog?.id
    );
    setDailyOvertime(0);
  };

  const addPieces = (quantity: number) => {
    if (!activeCompany || !Number.isFinite(quantity) || quantity <= 0) {
      Alert.alert('Enter a quantity', 'Enter a number greater than 0.');
      return;
    }
    const pieces = (existingLog?.pieces ?? 0) + quantity;
    upsertLog(
      {
        ...makeBaseDraft(activeCompany, selectedDate, 'piece'),
        status: 'present',
        pieces,
        computedAmount: computeLogAmount({
          wageType: 'piece',
          status: 'present',
          rate: activeCompany.rate,
          pieces,
        }),
        note: existingLog?.note ?? '',
      },
      existingLog?.id
    );
  };

  const openManualShift = () => {
    setManualClockIn(existingLog?.clockIn ?? '09:00');
    setManualClockOut(existingLog?.clockOut ?? '17:30');
    setManualBreak(String(existingLog?.breakMinutes ?? 30));
    setManualOvertime(String(existingLog?.overtimeHours ?? 0));
    setManualNote(existingLog?.note ?? '');
    setManualError('');
    setManualShiftOpen(true);
  };

  const saveManualShift = () => {
    if (!activeCompany) return;
    if (!isValidClockTime(manualClockIn) || !isValidClockTime(manualClockOut)) {
      setManualError('Enter clock-in and clock-out times in HH:MM format.');
      return;
    }
    const breakMinutes = Math.max(0, Number(manualBreak) || 0);
    const overtimeHours = Math.max(0, Number(manualOvertime) || 0);
    const hoursWorked = calculateHoursBetween(manualClockIn, manualClockOut, breakMinutes);
    const overtimeRate = getEffectiveHourlyOtRate(activeCompany.rate, activeCompany.overtimeRate);
    if (hoursWorked <= 0) {
      setManualError('The shift must have a positive duration after the break.');
      return;
    }
    upsertLog(
      {
        ...makeBaseDraft(activeCompany, selectedDate, 'hourly'),
        status: 'present',
        clockIn: manualClockIn,
        clockOut: manualClockOut,
        breakMinutes,
        hoursWorked,
        overtimeHours,
        overtimeRateSnapshot: overtimeRate,
        computedAmount: computeLogAmount({
          wageType: 'hourly',
          status: 'present',
          rate: activeCompany.rate,
          hoursWorked,
          overtimeHours,
          overtimeRate,
        }),
        note: manualNote.trim(),
      },
      existingLog?.id
    );
    setManualShiftOpen(false);
    setManualOvertime('0');
    setManualNote('');
  };

  const startTimer = () => {
    if (!activeCompany || activeTimer) return;
    const now = new Date();
    setActiveTimer({
      companyId: activeCompany.id,
      date: selectedDate,
      startedAtIso: now.toISOString(),
      clockInLabel: formatTimeLabel(now),
    });
    setStopOvertime('0');
  };

  const stopTimer = () => {
    if (!activeTimer) return;
    const company = companyMap.get(activeTimer.companyId);
    if (!company) return;
    const breakMinutes = Math.max(0, Number(stopBreakInput) || 0);
    const overtimeHours = Math.max(0, Number(stopOvertime) || 0);
    const overtimeRate = getEffectiveHourlyOtRate(company.rate, company.overtimeRate);
    const hoursWorked = getTimerHours(activeTimer.startedAtIso, breakMinutes);
    const clockOut = formatTimeLabel(new Date());
    const timerLog = logs.find(
      (log) => log.companyId === activeTimer.companyId && log.date === activeTimer.date
    );
    upsertLog(
      {
        ...makeBaseDraft(company, activeTimer.date, 'hourly'),
        status: 'present',
        clockIn: activeTimer.clockInLabel,
        clockOut,
        breakMinutes,
        hoursWorked,
        overtimeHours,
        overtimeRateSnapshot: overtimeRate,
        computedAmount: computeLogAmount({
          wageType: 'hourly',
          status: 'present',
          rate: company.rate,
          hoursWorked,
          overtimeHours,
          overtimeRate,
        }),
      },
      timerLog?.id
    );
    setActiveTimer(null);
    setStopOvertime('0');
  };

  const saveEditedLog = () => {
    if (!editingLog) return;
    const company = companyMap.get(editingLog.companyId);
    let hoursWorked = editingLog.hoursWorked;
    if (editingLog.wageType === 'hourly') {
      if (!isValidClockTime(editingLog.clockIn ?? '') || !isValidClockTime(editingLog.clockOut ?? '')) {
        setEditError('Enter clock-in and clock-out times in HH:MM format.');
        return;
      }
      hoursWorked = calculateHoursBetween(
        editingLog.clockIn ?? '',
        editingLog.clockOut ?? '',
        editingLog.breakMinutes
      );
      if (hoursWorked <= 0) {
        setEditError('The shift must have a positive duration after the break.');
        return;
      }
    }
    const overtimeRate =
      editingLog.wageType === 'hourly'
        ? editingLog.overtimeRateSnapshot && editingLog.overtimeRateSnapshot > 0
          ? editingLog.overtimeRateSnapshot
          : getEffectiveHourlyOtRate(editingLog.rateSnapshot, company?.overtimeRate)
        : company?.overtimeRate ?? 0;
    upsertLog(
      {
        companyId: editingLog.companyId,
        date: editingLog.date,
        wageType: editingLog.wageType,
        status: editingLog.status,
        clockIn: editingLog.clockIn,
        clockOut: editingLog.clockOut,
        breakMinutes: editingLog.breakMinutes,
        hoursWorked,
        overtimeHours: editingLog.overtimeHours,
        pieces: editingLog.pieces,
        rateSnapshot: editingLog.rateSnapshot,
        unitSnapshot: editingLog.unitSnapshot,
        computedAmount: computeLogAmount({
          wageType: editingLog.wageType,
          status: editingLog.status,
          rate: editingLog.rateSnapshot,
          hoursWorked,
          overtimeHours: editingLog.overtimeHours,
          overtimeRate,
          pieces: editingLog.pieces,
        }),
        overtimeRateSnapshot: overtimeRate,
        note: editingLog.note,
      },
      editingLog.id
    );
    setEditingLog(null);
    setEditError('');
  };

  const deleteLog = (log: AttendanceLog) => {
    Alert.alert('Delete attendance entry?', 'This sample entry will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => setLogs((current) => current.filter((entry) => entry.id !== log.id)),
      },
    ]);
  };

  const openCalendar = () => {
    const date = parseDateKey(selectedDate);
    setCalendarMonth({ year: date.getFullYear(), month: date.getMonth() });
    setCalendarOpen(true);
  };

  const shiftCalendarMonth = (amount: number) => {
    const date = new Date(calendarMonth.year, calendarMonth.month + amount, 1);
    setCalendarMonth({ year: date.getFullYear(), month: date.getMonth() });
  };

  return (
    <AppScreen title="WageBook">
      <ScrollView
        className="flex-1 bg-[#F6F7F4]"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 24,
          gap: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityLabel="View earnings report"
          accessibilityRole="button"
          className="flex-row items-center justify-between gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-4"
          onPress={() => router.navigate('/(tabs)/reports')}
        >
          <View className="min-w-0 flex-1">
            <Text className="text-[12px] font-medium text-[#525B55]">
              {parseDateKey(selectedDate).toLocaleDateString('en-IN', { month: 'long' })} earnings
            </Text>
            <Text className="mt-0.5 text-[28px] font-mono font-semibold leading-tight text-[#141916]" selectable>
              {formatMoney(monthSummary.earned)}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-[13px] font-mono font-medium text-[#0F6A4A]">
              {monthSummary.days} days
            </Text>
            <Text className="mt-1 text-[11px] text-[#6E7771]">View report →</Text>
          </View>
        </Pressable>

        <View>
          <View className="mb-2 flex-row items-center justify-between gap-2 px-0.5">
            <Text className={`flex-1 text-[12px] font-semibold ${
              isPastDate ? 'text-[#9A4A06]' : 'text-[#525B55]'
            }`}>
              {isPastDate ? formatLongDate(selectedDate) : 'Today'}
            </Text>
            <View className="flex-row items-center gap-2">
              {isPastDate ? (
                <Pressable
                  accessibilityRole="button"
                  className="min-h-[36px] justify-center px-1"
                  onPress={() => setSelectedDate(todayKey)}
                >
                  <Text className="text-[12px] font-semibold text-[#0F6A4A]">Today</Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                className="min-h-[36px] flex-row items-center gap-1.5 rounded-lg border border-[#E0E4DD] bg-white px-2.5"
                onPress={openCalendar}
              >
                <MaterialCommunityIcons name="calendar-month-outline" size={16} color={COLORS.green} />
                <Text className="text-[12px] font-medium text-[#141916]">Pick date</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={{ gap: 6, paddingBottom: 2, paddingHorizontal: 2 }}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {dateStrip.map((item) => {
              const isSelected = item.key === selectedDate;
              return (
                <Pressable
                  accessibilityLabel={formatLongDate(item.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  className={`h-[54px] w-[44px] items-center justify-center rounded-xl ${
                    isSelected ? 'bg-[#141916]' : 'border border-[#E0E4DD] bg-white'
                  }`}
                  key={item.key}
                  onPress={() => setSelectedDate(item.key)}
                >
                  <Text className={`text-[10px] font-medium ${
                    isSelected ? 'text-white/75' : 'text-[#6E7771]'
                  }`}>
                    {item.day}
                  </Text>
                  <Text className={`mt-0.5 text-[14px] font-mono font-semibold ${
                    isSelected ? 'text-white' : 'text-[#141916]'
                  }`}>
                    {item.number}
                  </Text>
                  <View className={`mt-1 h-1 w-1 rounded-full ${
                    item.hasLog ? (isSelected ? 'bg-[#6EE7B7]' : 'bg-[#0F6A4A]') : 'bg-transparent'
                  }`} />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {activeCompany ? (
          <View className="overflow-hidden rounded-2xl border border-[#E0E4DD] bg-white">
            <Pressable
              accessibilityLabel="Select company"
              accessibilityRole="button"
              className="min-h-[66px] flex-row items-center justify-between gap-3 border-b border-[#EBEEE9] px-4 py-3"
              onPress={() => setCompanyPickerOpen(true)}
            >
              <View className="min-w-0 flex-1 flex-row items-center gap-3">
                <View
                  className="h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: activeCompany.color }}
                >
                  <Text className="text-[13px] font-bold text-white">
                    {activeCompany.name.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-[15px] font-semibold text-[#141916]" numberOfLines={1}>
                    {activeCompany.name}
                  </Text>
                  <Text className="mt-0.5 text-[12px] text-[#525B55]" numberOfLines={1}>
                    {getWageTypeText(activeCompany.wageType)} · {getRateLabel(activeCompany)}
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons name="chevron-down" size={20} color={COLORS.secondaryText} />
            </Pressable>

            <View className="p-4">
              {activeCompany.wageType === 'daily' ? (
                <View className="gap-3">
                  {existingLog ? (
                    <View className="flex-row items-center justify-between gap-3 rounded-xl border border-[#C6E2D5] bg-[#E8F3EE] p-3.5">
                      <View className="flex-1">
                        <Text className="text-[13px] font-semibold text-[#0F6A4A]">
                          {existingLog.status === 'present'
                            ? 'Present logged'
                            : existingLog.status === 'half_day'
                              ? 'Half day logged'
                              : 'Marked absent'}
                        </Text>
                        <Text className="mt-0.5 text-[12px] text-[#355A4A]">
                          {formatMoney(existingLog.computedAmount)}
                          {existingLog.overtimeHours > 0
                            ? ` · incl. ${existingLog.overtimeHours}h OT`
                            : ''}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        className="min-h-[40px] justify-center rounded-lg border border-[#C6E2D5] bg-white px-3"
                        onPress={() => {
                          setEditingLog(existingLog);
                          setEditError('');
                        }}
                      >
                        <Text className="text-[12px] font-medium text-[#0F6A4A]">Edit</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[54px] flex-row items-center justify-center gap-2 rounded-xl bg-[#0F6A4A] px-4"
                      onPress={() => handleQuickDaily('present')}
                    >
                      <MaterialCommunityIcons name="check-circle-outline" size={20} color="#FFFFFF" />
                      <Text className="text-[15px] font-semibold text-white">
                        {isPastDate
                          ? `Log ${formatShortDate(selectedDate)} · ${formatMoney(activeCompany.rate)}`
                          : `Mark Present · ${formatMoney(activeCompany.rate)}`}
                      </Text>
                    </Pressable>
                  )}

                  <View className="flex-row gap-2">
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#F4F6F3] px-2"
                      onPress={() => handleQuickDaily('half_day')}
                    >
                      <Text className="text-center text-[13px] font-medium text-[#141916]">
                        Half Day · {formatMoney(activeCompany.rate * 0.5)}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#F4F6F3] px-2"
                      onPress={() => handleQuickDaily('absent')}
                    >
                      <Text className="text-[13px] font-medium text-[#525B55]">Mark Absent</Text>
                    </Pressable>
                  </View>

                  {activeCompany.overtimeRate > 0 ? (
                    <View className="flex-row items-center justify-between gap-2 border-t border-[#EBEEE9] pt-2">
                      <Text className="flex-1 text-[12px] text-[#525B55]">
                        Overtime hrs ({formatMoney(activeCompany.overtimeRate)}/hr)
                      </Text>
                      <Pressable
                        accessibilityLabel="Decrease overtime hours"
                        accessibilityRole="button"
                        className="h-9 w-9 items-center justify-center rounded-lg bg-[#F0F2EE]"
                        onPress={() => setDailyOvertime((hours) => Math.max(0, hours - 1))}
                      >
                        <MaterialCommunityIcons name="minus" size={16} color={COLORS.text} />
                      </Pressable>
                      <Text className="w-8 text-center font-mono text-[13px] font-semibold text-[#141916]">
                        {dailyOvertime}
                      </Text>
                      <Pressable
                        accessibilityLabel="Increase overtime hours"
                        accessibilityRole="button"
                        className="h-9 w-9 items-center justify-center rounded-lg bg-[#F0F2EE]"
                        onPress={() => setDailyOvertime((hours) => hours + 1)}
                      >
                        <MaterialCommunityIcons name="plus" size={16} color={COLORS.text} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {activeCompany.wageType === 'hourly' ? (
                <View className="gap-3">
                  {activeTimer?.companyId === activeCompany.id && timerState ? (
                    <View className="gap-3 rounded-xl border border-[#F5D6A7] bg-[#FEF3E2] p-4">
                      <View className="flex-row items-center justify-between">
                        <View>
                          <Text className="text-[11px] font-medium text-[#9A4A06]">
                            Clocked in at {formatTime12h(activeTimer.clockInLabel)}
                          </Text>
                          <Text className="mt-0.5 font-mono text-[30px] font-semibold leading-tight text-[#141916]">
                            {timerState.formatted}
                          </Text>
                        </View>
                        <View className="items-end">
                          <Text className="text-[11px] text-[#9A4A06]">Accruing</Text>
                          <Text className="font-mono text-[17px] font-semibold text-[#0F6A4A]">
                            {formatMoney(timerState.accruing, 2)}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row gap-2">
                        <FormField
                          keyboardType="numeric"
                          label="Unpaid break (min)"
                          onChangeText={setStopBreakInput}
                          value={stopBreakInput}
                        />
                        <FormField
                          keyboardType="decimal-pad"
                          label={`Overtime hrs (${formatMoney(
                            getEffectiveHourlyOtRate(activeCompany.rate, activeCompany.overtimeRate)
                          )}/hr)`}
                          onChangeText={setStopOvertime}
                          value={stopOvertime}
                        />
                      </View>
                      <FormField
                        keyboardType="decimal-pad"
                        label={`Overtime hrs (${formatMoney(
                          getEffectiveHourlyOtRate(activeCompany.rate, activeCompany.overtimeRate)
                        )}/hr)`}
                        onChangeText={setStopOvertime}
                        value={stopOvertime}
                      />
                      <View className="flex-row gap-2">
                        <Pressable
                          accessibilityRole="button"
                          className="min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-[#141916]"
                          onPress={stopTimer}
                        >
                          <MaterialCommunityIcons name="stop" size={16} color="#FFFFFF" />
                          <Text className="text-[13px] font-semibold text-white">
                            Clock Out & Save
                          </Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          className="min-h-[48px] justify-center rounded-xl border border-[#E0E4DD] bg-white px-3"
                          onPress={() => setActiveTimer(null)}
                        >
                          <Text className="text-[13px] font-medium text-[#525B55]">Cancel</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : isPastDate ? (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        className="min-h-[54px] flex-row items-center justify-center gap-2 rounded-xl bg-[#0F6A4A] px-4"
                        onPress={openManualShift}
                      >
                        <MaterialCommunityIcons name="clock-outline" size={17} color="#FFFFFF" />
                        <Text className="text-[14px] font-semibold text-white">
                          {existingLog
                            ? `Edit Shift · ${formatShortDate(selectedDate)}`
                            : `Log Past Shift · ${formatShortDate(selectedDate)}`}
                        </Text>
                      </Pressable>
                      {existingLog ? (
                        <Text className="text-center text-[12px] text-[#525B55]">
                          Saved: {formatTime12h(existingLog.clockIn)} – {formatTime12h(existingLog.clockOut)}
                          {' · '}{existingLog.hoursWorked}h ({formatMoney(existingLog.computedAmount)})
                        </Text>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        className={`min-h-[54px] flex-row items-center justify-center gap-2 rounded-xl px-4 ${
                          activeTimer ? 'bg-[#0F6A4A]/50' : 'bg-[#0F6A4A]'
                        }`}
                        disabled={Boolean(activeTimer)}
                        onPress={startTimer}
                      >
                        <MaterialCommunityIcons name="play" size={17} color="#FFFFFF" />
                        <Text className="text-[15px] font-semibold text-white">
                          Clock In Now · {formatTime12h(formatTimeLabel(new Date()))}
                        </Text>
                      </Pressable>
                      {activeTimer ? (
                        <Text className="text-center text-[12px] text-[#9A4A06]">
                          Timer running for {companyMap.get(activeTimer.companyId)?.name}. Clock out first.
                        </Text>
                      ) : null}
                      <Pressable
                        accessibilityRole="button"
                        className="min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#F4F6F3]"
                        onPress={openManualShift}
                      >
                        <MaterialCommunityIcons name="clock-outline" size={17} color={COLORS.secondaryText} />
                        <Text className="text-[13px] font-medium text-[#141916]">
                          Enter Shift Times Manually
                        </Text>
                      </Pressable>
                    </>
                  )}
                </View>
              ) : null}

              {activeCompany.wageType === 'piece' ? (
                <View className="gap-3">
                  <View className="flex-row items-center justify-between rounded-xl bg-[#F6F7F4] p-3.5">
                    <View>
                      <Text className="text-[11px] text-[#525B55]">
                        Logged for {activeCompany.unitName}s
                      </Text>
                      <Text className="font-mono text-[28px] font-semibold leading-tight text-[#141916]">
                        {existingLog?.pieces ?? 0}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-[11px] text-[#525B55]">
                        {isPastDate ? `Earned ${formatShortDate(selectedDate)}` : 'Earned today'}
                      </Text>
                      <Text className="font-mono text-[20px] font-semibold text-[#0F6A4A]">
                        {formatMoney(existingLog?.computedAmount ?? 0)}
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row gap-2">
                    {[10, 25, 50, 100].map((quantity) => (
                      <Pressable
                        accessibilityRole="button"
                        className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#0F6A4A]"
                        key={quantity}
                        onPress={() => addPieces(quantity)}
                      >
                        <Text className="font-mono text-[13px] font-semibold text-white">
                          +{quantity}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <View className="flex-row gap-2">
                    <TextInput
                      accessibilityLabel="Custom piece quantity"
                      className="min-h-[44px] flex-1 rounded-xl border border-[#E0E4DD] bg-[#F6F7F4] px-3 font-mono text-[14px] text-[#141916]"
                      keyboardType="numeric"
                      onChangeText={setPieceInput}
                      placeholder="Custom count"
                      placeholderTextColor="#8A928C"
                      value={pieceInput}
                    />
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[44px] justify-center rounded-xl bg-[#141916] px-4"
                      onPress={() => addPieces(Number(pieceInput))}
                    >
                      <Text className="text-[13px] font-semibold text-white">
                        Add {activeCompany.unitName}s
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        ) : (
          <View className="items-center gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-6">
            <Text className="text-[15px] font-semibold text-[#141916]">No company added yet</Text>
            <Text className="text-center text-[13px] text-[#525B55]">
              Register a company profile with an hourly, daily, or piece-rate wage to start logging attendance.
            </Text>
            <Pressable
              accessibilityRole="button"
              className="min-h-[44px] justify-center rounded-xl bg-[#0F6A4A] px-5"
              onPress={() => router.navigate('/(tabs)/companies')}
            >
              <Text className="text-[14px] font-semibold text-white">Add First Company</Text>
            </Pressable>
          </View>
        )}

        <View className="gap-2">
          <View className="flex-row items-center justify-between px-0.5">
            <Text className="text-[13px] font-semibold text-[#141916]">
              {selectedDate === todayKey ? "Today's Entries" : 'Entries for Day'}
            </Text>
            <Text className="font-mono text-[12px] font-semibold text-[#0F6A4A]">
              {formatMoney(selectedDayTotal)}
            </Text>
          </View>
          {selectedDateLogs.length === 0 ? (
            <View className="min-h-[54px] items-center justify-center rounded-2xl border border-[#E0E4DD] bg-white p-4">
              <Text className="text-center text-[13px] text-[#6E7771]">
                Nothing logged yet for this date.
              </Text>
            </View>
          ) : (
            <View className="overflow-hidden rounded-2xl border border-[#E0E4DD] bg-white">
              {selectedDateLogs.map((log, index) => (
                <View
                  className={`min-h-[60px] flex-row items-center justify-between gap-3 px-4 py-3 ${
                    index > 0 ? 'border-t border-[#EBEEE9]' : ''
                  }`}
                  key={log.id}
                >
                  <View className="min-w-0 flex-1">
                    <Text className="text-[14px] font-semibold text-[#141916]" numberOfLines={1}>
                      {companyMap.get(log.companyId)?.name ?? 'Company'}
                    </Text>
                    <Text className="text-[12px] text-[#525B55]" numberOfLines={1}>
                      {formatEntryDetails(log)}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Text className="mr-1 font-mono text-[14px] font-semibold text-[#141916]">
                      {formatMoney(log.computedAmount)}
                    </Text>
                    <Pressable
                      accessibilityLabel={`Edit ${companyMap.get(log.companyId)?.name ?? 'company'} entry`}
                      accessibilityRole="button"
                      className="h-9 w-9 items-center justify-center rounded-lg"
                      onPress={() => {
                        setEditingLog(log);
                        setEditError('');
                      }}
                    >
                      <MaterialCommunityIcons name="pencil-outline" size={15} color={COLORS.secondaryText} />
                    </Pressable>
                    <Pressable
                      accessibilityLabel={`Delete ${companyMap.get(log.companyId)?.name ?? 'company'} entry`}
                      accessibilityRole="button"
                      className="h-9 w-9 items-center justify-center rounded-lg"
                      onPress={() => deleteLog(log)}
                    >
                      <MaterialCommunityIcons name="trash-can-outline" size={15} color={COLORS.mutedText} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <AttendanceSheet
        onClose={() => setCompanyPickerOpen(false)}
        title="Select Company"
        visible={companyPickerOpen}
      >
        <View className="divide-y divide-[#EBEEE9]">
          {activeCompanies.map((company) => {
            const isSelected = company.id === activeCompanyId;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                className="min-h-[60px] flex-row items-center justify-between gap-3 py-2"
                key={company.id}
                onPress={() => {
                  setActiveCompanyId(company.id);
                  setCompanyPickerOpen(false);
                }}
              >
                <View className="min-w-0 flex-1 flex-row items-center gap-3">
                  <View
                    className="h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: company.color }}
                  >
                    <Text className="text-[13px] font-bold text-white">
                      {company.name.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-[14px] font-semibold text-[#141916]" numberOfLines={1}>
                      {company.name}
                    </Text>
                    <Text className="text-[12px] text-[#525B55]">
                      {getWageTypeText(company.wageType)} · {getRateLabel(company)}
                    </Text>
                  </View>
                </View>
                {isSelected ? (
                  <MaterialCommunityIcons name="check" size={18} color={COLORS.green} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          className="min-h-[46px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#F0F2EE]"
          onPress={() => {
            setCompanyPickerOpen(false);
            router.navigate('/(tabs)/companies');
          }}
        >
          <MaterialCommunityIcons name="plus" size={17} color={COLORS.text} />
          <Text className="text-[13px] font-semibold text-[#141916]">Register New Company</Text>
        </Pressable>
      </AttendanceSheet>

      <AttendanceSheet
        onClose={() => setManualShiftOpen(false)}
        subtitle={formatLongDate(selectedDate)}
        title={isPastDate ? 'Log Past Shift Hours' : 'Log Shift Hours'}
        visible={manualShiftOpen}
      >
        {manualError ? (
          <Text accessibilityRole="alert" className="rounded-xl bg-[#FEECEB] px-3 py-2 text-[12px] font-medium text-[#B42318]">
            {manualError}
          </Text>
        ) : null}
        <View className="flex-row gap-3">
          <FormField
            label="Clock In (HH:MM)"
            onChangeText={(value) => {
              setManualClockIn(value);
              setManualError('');
            }}
            placeholder="09:00"
            value={manualClockIn}
          />
          <FormField
            label="Clock Out (HH:MM)"
            onChangeText={(value) => {
              setManualClockOut(value);
              setManualError('');
            }}
            placeholder="17:30"
            value={manualClockOut}
          />
        </View>
        <View className="flex-row items-end gap-3">
          <FormField
            keyboardType="numeric"
            label="Break (min)"
            onChangeText={(value) => {
              setManualBreak(value);
              setManualError('');
            }}
            value={manualBreak}
          />
          <FormField
            keyboardType="decimal-pad"
            label={`Overtime hrs (${formatMoney(
              activeCompany
                ? getEffectiveHourlyOtRate(activeCompany.rate, activeCompany.overtimeRate)
                : 0
            )}/hr)`}
            onChangeText={setManualOvertime}
            value={manualOvertime}
          />
        </View>
        <View className="min-h-[46px] flex-row items-center justify-between gap-2 rounded-xl bg-[#E8F3EE] px-3.5">
          <Text className="font-mono text-[13px] font-semibold text-[#0F6A4A]">
            {calculateHoursBetween(manualClockIn, manualClockOut, Number(manualBreak) || 0)}h
            {Number(manualOvertime) > 0 ? ` + ${Number(manualOvertime)}h OT` : ''}
          </Text>
          <Text className="font-mono text-[13px] font-semibold text-[#0F6A4A]">
            {formatMoney(
              computeLogAmount({
                wageType: 'hourly',
                status: 'present',
                rate: activeCompany?.rate ?? 0,
                hoursWorked: calculateHoursBetween(
                  manualClockIn,
                  manualClockOut,
                  Number(manualBreak) || 0
                ),
                overtimeHours: Math.max(0, Number(manualOvertime) || 0),
                overtimeRate: activeCompany
                  ? getEffectiveHourlyOtRate(activeCompany.rate, activeCompany.overtimeRate)
                  : 0,
              })
            )}
          </Text>
        </View>
        <FormField
          label="Note (optional)"
          onChangeText={setManualNote}
          placeholder="e.g., unloading bay"
          value={manualNote}
        />
        <Pressable
          accessibilityRole="button"
          className="min-h-[48px] items-center justify-center rounded-xl bg-[#0F6A4A]"
          onPress={saveManualShift}
        >
          <Text className="text-[14px] font-semibold text-white">Save Shift</Text>
        </Pressable>
      </AttendanceSheet>

      <AttendanceSheet
        onClose={() => {
          setEditingLog(null);
          setEditError('');
        }}
        title="Edit Attendance"
        visible={editingLog !== null}
      >
        {editingLog ? (
          <>
            {editError ? (
              <Text accessibilityRole="alert" className="rounded-xl bg-[#FEECEB] px-3 py-2 text-[12px] font-medium text-[#B42318]">
                {editError}
              </Text>
            ) : null}
            {editingLog.wageType === 'daily' ? (
              <>
                <View className="flex-row gap-1.5 rounded-xl bg-[#F0F2EE] p-1">
                  {([
                    ['present', 'Present'],
                    ['half_day', 'Half Day'],
                    ['absent', 'Absent'],
                  ] as const).map(([status, label]) => {
                    const selected = editingLog.status === status;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        className={`min-h-[40px] flex-1 items-center justify-center rounded-lg ${
                          selected ? 'bg-white' : ''
                        }`}
                        key={status}
                        onPress={() => {
                          setEditingLog({ ...editingLog, status });
                          setEditError('');
                        }}
                      >
                        <Text className={`text-[12px] font-semibold ${
                          selected ? 'text-[#141916]' : 'text-[#525B55]'
                        }`}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <FormField
                  keyboardType="decimal-pad"
                  label={`Overtime Hours (${formatMoney(
                    companyMap.get(editingLog.companyId)?.overtimeRate ?? 0
                  )}/hr)`}
                  onChangeText={(value) => setEditingLog({
                    ...editingLog,
                    overtimeHours: Math.max(0, Number(value) || 0),
                  })}
                  value={String(editingLog.overtimeHours)}
                />
              </>
            ) : null}
            {editingLog.wageType === 'hourly' ? (
              <>
                <View className="flex-row gap-2">
                  <FormField
                    label="Clock In (HH:MM)"
                    onChangeText={(value) => {
                      setEditingLog({ ...editingLog, clockIn: value });
                      setEditError('');
                    }}
                    value={editingLog.clockIn ?? ''}
                  />
                  <FormField
                    label="Clock Out (HH:MM)"
                    onChangeText={(value) => {
                      setEditingLog({ ...editingLog, clockOut: value });
                      setEditError('');
                    }}
                    value={editingLog.clockOut ?? ''}
                  />
                  <FormField
                    keyboardType="numeric"
                    label="Break"
                    onChangeText={(value) => setEditingLog({
                      ...editingLog,
                      breakMinutes: Math.max(0, Number(value) || 0),
                    })}
                    value={String(editingLog.breakMinutes)}
                  />
                </View>
                <FormField
                  keyboardType="decimal-pad"
                  label={`Overtime Hours (${formatMoney(
                    editingLog.overtimeRateSnapshot && editingLog.overtimeRateSnapshot > 0
                      ? editingLog.overtimeRateSnapshot
                      : getEffectiveHourlyOtRate(
                          editingLog.rateSnapshot,
                          companyMap.get(editingLog.companyId)?.overtimeRate
                        )
                  )}/hr)`}
                  onChangeText={(value) => setEditingLog({
                    ...editingLog,
                    overtimeHours: Math.max(0, Number(value) || 0),
                  })}
                  value={String(editingLog.overtimeHours)}
                />
              </>
            ) : null}
            {editingLog.wageType === 'piece' ? (
              <FormField
                keyboardType="decimal-pad"
                label={`Pieces Completed (${editingLog.unitSnapshot})`}
                onChangeText={(value) => setEditingLog({
                  ...editingLog,
                  pieces: Math.max(0, Number(value) || 0),
                })}
                value={String(editingLog.pieces)}
              />
            ) : null}
            <FormField
              label="Note"
              onChangeText={(value) => setEditingLog({ ...editingLog, note: value })}
              placeholder="Add shift note"
              value={editingLog.note}
            />
            <Pressable
              accessibilityRole="button"
              className="min-h-[48px] items-center justify-center rounded-xl bg-[#0F6A4A]"
              onPress={saveEditedLog}
            >
              <Text className="text-[14px] font-semibold text-white">Update Entry</Text>
            </Pressable>
          </>
        ) : null}
      </AttendanceSheet>

      <AttendanceSheet
        onClose={() => setCalendarOpen(false)}
        title="Choose Any Past Date"
        visible={calendarOpen}
      >
        <View className="flex-row items-center justify-between rounded-xl bg-[#F6F7F4] px-2 py-1.5">
          <Pressable
            accessibilityLabel="Previous month"
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-lg"
            onPress={() => shiftCalendarMonth(-1)}
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={COLORS.text} />
          </Pressable>
          <Text className="text-[14px] font-semibold text-[#141916]">
            {formatMonthYear(calendarMonth.year, calendarMonth.month)}
          </Text>
          <Pressable
            accessibilityLabel="Next month"
            accessibilityRole="button"
            className={`h-10 w-10 items-center justify-center rounded-lg ${
              canGoNextMonth ? '' : 'opacity-30'
            }`}
            disabled={!canGoNextMonth}
            onPress={() => shiftCalendarMonth(1)}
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
                  return <View className="h-[42px] flex-1" key={`empty-${rowIndex}-${cellIndex}`} />;
                }
                const isFuture = cell.key > todayKey;
                const isSelected = cell.key === selectedDate;
                const isToday = cell.key === todayKey;
                const hasLog = loggedDates.has(cell.key);
                return (
                  <Pressable
                    accessibilityLabel={formatLongDate(cell.key)}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isFuture, selected: isSelected }}
                    className={`h-[42px] flex-1 items-center justify-center rounded-xl ${
                      isSelected
                        ? 'bg-[#141916]'
                        : isToday
                          ? 'bg-[#E8F3EE]'
                          : ''
                    } ${isFuture ? 'opacity-30' : ''}`}
                    disabled={isFuture}
                    key={cell.key}
                    onPress={() => {
                      setSelectedDate(cell.key);
                      setCalendarOpen(false);
                    }}
                  >
                    <Text className={`text-[13px] font-mono ${
                      isSelected
                        ? 'font-semibold text-white'
                        : isToday
                          ? 'font-semibold text-[#0F6A4A]'
                          : 'text-[#141916]'
                    }`}>
                      {cell.day}
                    </Text>
                    {hasLog ? (
                      <View className={`mt-0.5 h-1 w-1 rounded-full ${
                        isSelected ? 'bg-[#6EE7B7]' : 'bg-[#0F6A4A]'
                      }`} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        <View className="flex-row items-center justify-between border-t border-[#EBEEE9] pt-2">
          <View className="flex-row items-center gap-1.5">
            <View className="h-1.5 w-1.5 rounded-full bg-[#0F6A4A]" />
            <Text className="text-[11px] text-[#6E7771]">Already has attendance</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            className="min-h-[36px] justify-center rounded-lg bg-[#F0F2EE] px-3"
            onPress={() => {
              setSelectedDate(todayKey);
              setCalendarOpen(false);
            }}
          >
            <Text className="text-[12px] font-semibold text-[#141916]">Back to Today</Text>
          </Pressable>
        </View>
      </AttendanceSheet>
    </AppScreen>
  );
}
