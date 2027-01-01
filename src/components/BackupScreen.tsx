import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import AppScreen from './AppScreen';
import { useCompanies } from '../context/companies-context';
import {
  createSampleAttendanceLogs,
  SAMPLE_ATTENDANCE_COMPANIES,
  toDateKey,
} from '../utils/attendance';

const COLORS = {
  text: '#141916',
  secondaryText: '#525B55',
  mutedText: '#6E7771',
  green: '#0F6A4A',
};

type AdPreviewMode = 'recommended' | 'bottom-banner' | 'none';

interface BackupRecord {
  id: string;
  timestamp: string;
  fileName: string;
  sizeBytes: number;
  companiesCount: number;
  logsCount: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function formatRelativeTime(value: string): string {
  const date = new Date(value);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function createExampleHistory(companiesCount: number, logsCount: number): BackupRecord[] {
  const now = Date.now();
  const yesterday = new Date(now - 26 * 60 * 60 * 1000);
  const lastWeek = new Date(now - 6 * 24 * 60 * 60 * 1000);

  return [
    {
      id: 'example-backup-1',
      timestamp: yesterday.toISOString(),
      fileName: `wagebook_backup_${toDateKey(yesterday)}.sqlite`,
      sizeBytes: 28_416,
      companiesCount,
      logsCount: Math.max(1, logsCount - 2),
    },
    {
      id: 'example-backup-2',
      timestamp: lastWeek.toISOString(),
      fileName: `wagebook_backup_${toDateKey(lastWeek)}.sqlite`,
      sizeBytes: 22_180,
      companiesCount,
      logsCount: Math.max(1, logsCount - 7),
    },
  ];
}

export default function BackupScreen() {
  const { companies, setCompanies, setActiveCompanyId } = useCompanies();
  const logs = useMemo(() => createSampleAttendanceLogs(), []);
  const [isExporting, setIsExporting] = useState(false);
  const [adPreviewMode, setAdPreviewMode] = useState<AdPreviewMode>('recommended');
  const activeCompaniesCount = companies.filter((company) => !company.archived).length;
  const backupHistory = useMemo(
    () => createExampleHistory(activeCompaniesCount, logs.length),
    [activeCompaniesCount, logs.length]
  );
  const estimatedBytes =
    JSON.stringify({ companies, logs }).length + 12_400;

  const handleSyncPress = () => {
    Alert.alert(
      'Google Drive is not connected',
      'This mobile prototype can share a sample JSON backup, but it does not upload data to Google Drive.'
    );
  };

  const handleExportJson = async () => {
    const exportedAt = new Date();
    const fileName = `wagebook_sqlite_backup_${toDateKey(exportedAt)}.json`;
    const payload = {
      schema: 'wagebook_sqlite_v1',
      exportedAt: exportedAt.toISOString(),
      companies,
      attendance_logs: logs,
    };

    setIsExporting(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Sharing unavailable', 'This device cannot share the JSON backup file.');
        return;
      }

      const file = new File(Paths.cache, fileName);
      file.create({ intermediates: true, overwrite: true });
      await file.write(JSON.stringify(payload, null, 2));
      await Sharing.shareAsync(file.uri, {
        dialogTitle: 'Share WageBook JSON backup',
        mimeType: 'application/json',
        UTI: 'public.json',
      });
    } catch (error) {
      console.error('Sample backup export failed.', error);
      Alert.alert('Export failed', 'Unable to prepare the JSON backup. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRestorePress = (record: BackupRecord) => {
    Alert.alert(
      'Restore unavailable',
      `${record.fileName} is an example history entry, not a stored backup. No app data was changed.`
    );
  };

  const handleResetPress = () => {
    Alert.alert(
      'Reset sample data?',
      'This restores the default company profiles. Attendance entries are screen-local and will not be changed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setCompanies(SAMPLE_ATTENDANCE_COMPANIES.map((company) => ({ ...company })));
            setActiveCompanyId(SAMPLE_ATTENDANCE_COMPANIES[0].id);
            Alert.alert(
              'Company profiles restored',
              'Default sample profiles are back. Attendance entries were left unchanged.'
            );
          },
        },
      ]
    );
  };

  const handleCurrencyInfo = () => {
    Alert.alert(
      'Currency fixed to INR',
      'The mobile prototype currently supports Indian Rupees only, matching its wage and storage model.'
    );
  };

  return (
    <AppScreen title="Backup & Sync">
      <ScrollView
        className="flex-1 bg-[#F6F7F4]"
        contentContainerStyle={{ gap: 16, padding: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-4 rounded-2xl border border-[#E0E4DD] bg-white p-4">
          <View className="flex-row items-start gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3EE]">
              <MaterialCommunityIcons name="cloud-outline" size={21} color={COLORS.green} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-[15px] font-semibold text-[#141916]">
                Google Drive Backup
              </Text>
              <Text className="mt-0.5 text-[12px] text-[#525B55]">
                Last synced: {formatRelativeTime(backupHistory[0].timestamp)} · example
              </Text>
            </View>
          </View>

          <Text className="text-[12px] leading-5 text-[#525B55]">
            Google Drive sync is not configured. Export a sample JSON backup below to share the
            current demo profiles and generated attendance history.
          </Text>

          <Pressable
            accessibilityRole="button"
            className="min-h-[50px] flex-row items-center justify-center gap-2 rounded-xl bg-[#0F6A4A] px-4"
            onPress={handleSyncPress}
          >
            <MaterialCommunityIcons name="cloud-upload-outline" size={18} color="#FFFFFF" />
            <Text className="text-[14px] font-semibold text-white">
              Sync to Google Drive Now
            </Text>
          </Pressable>
        </View>

        <View className="gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-4">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <MaterialCommunityIcons
                name="database-outline"
                size={17}
                color={COLORS.secondaryText}
              />
              <Text className="text-[14px] font-semibold text-[#141916]">
                On-Device SQLite
              </Text>
            </View>
            <Text className="font-mono text-[12px] tabular-nums text-[#525B55]">
              ~{formatBytes(estimatedBytes)}
            </Text>
          </View>

          <Text className="text-[11px] leading-4 text-[#6E7771]">
            Preview estimate only. Attendance and company data are not stored in SQLite yet.
          </Text>

          <View className="flex-row gap-2">
            {[
              { label: 'Companies', value: activeCompaniesCount },
              { label: 'Logs', value: logs.length },
              { label: 'Backups', value: backupHistory.length },
            ].map((item) => (
              <View
                className="min-w-0 flex-1 items-center rounded-xl bg-[#F6F7F4] p-2.5"
                key={item.label}
              >
                <Text
                  className="font-mono text-[18px] font-semibold text-[#141916]"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {item.value}
                </Text>
                <Text className="text-[11px] text-[#525B55]">{item.label}</Text>
              </View>
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isExporting }}
            className={`min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#F4F6F3] ${
              isExporting ? 'opacity-60' : ''
            }`}
            disabled={isExporting}
            onPress={handleExportJson}
          >
            {isExporting ? (
              <ActivityIndicator color={COLORS.green} size="small" />
            ) : (
              <MaterialCommunityIcons
                name="download-outline"
                size={17}
                color={COLORS.text}
              />
            )}
            <Text className="text-[13px] font-medium text-[#141916]">
              {isExporting ? 'Preparing backup…' : 'Download Raw Backup (JSON)'}
            </Text>
          </Pressable>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center justify-between px-0.5">
            <Text className="text-[13px] font-semibold text-[#141916]">Drive Backup History</Text>
            <Text className="text-[11px] text-[#6E7771]">Examples</Text>
          </View>
          <View className="overflow-hidden rounded-2xl border border-[#E0E4DD] bg-white">
            {backupHistory.map((record, index) => (
              <View
                className={`min-h-[68px] flex-row items-center justify-between gap-2 px-4 py-3 ${
                  index > 0 ? 'border-t border-[#EBEEE9]' : ''
                }`}
                key={record.id}
              >
                <View className="min-w-0 flex-1">
                  <Text
                    className="font-mono text-[12px] font-medium text-[#141916]"
                    numberOfLines={1}
                  >
                    {record.fileName}
                  </Text>
                  <Text className="mt-0.5 text-[11px] tabular-nums text-[#525B55]">
                    {formatRelativeTime(record.timestamp)} · {record.logsCount} logs ·{' '}
                    {formatBytes(record.sizeBytes)}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel={`Mark ${record.fileName} restored`}
                  accessibilityRole="button"
                  className="min-h-[38px] shrink-0 justify-center rounded-lg bg-[#F4F6F3] px-2.5"
                  onPress={() => handleRestorePress(record)}
                >
                  <Text className="text-[11px] font-semibold text-[#141916]">Mark Restored</Text>
                </Pressable>
              </View>
            ))}
          </View>
          <Text className="px-0.5 text-[11px] leading-4 text-[#6E7771]">
            These example snapshots are not stored Drive backups and cannot restore app data.
          </Text>
        </View>

        <View className="gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-4">
          <Text className="text-[14px] font-semibold text-[#141916]">Preferences</Text>

          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-[13px] text-[#525B55]">Currency</Text>
            <Pressable
              accessibilityLabel="Currency, Indian Rupee, fixed in this prototype"
              accessibilityRole="button"
              className="min-h-[40px] flex-row items-center gap-2 rounded-lg border border-[#E0E4DD] bg-[#F6F7F4] px-2.5"
              onPress={handleCurrencyInfo}
            >
              <Text className="text-[13px] text-[#141916]">Indian Rupee (₹)</Text>
              <MaterialCommunityIcons
                name="information-outline"
                size={16}
                color={COLORS.mutedText}
              />
            </Pressable>
          </View>

          <View className="gap-2 border-t border-[#EBEEE9] pt-3">
            <Text className="text-[12px] text-[#525B55]">AdMob Layout Preview</Text>
            <View className="flex-row gap-1 rounded-xl bg-[#F0F2EE] p-1">
              {(
                [
                  ['recommended', 'Recommended'],
                  ['bottom-banner', 'Bottom'],
                  ['none', 'Off'],
                ] as [AdPreviewMode, string][]
              ).map(([mode, label]) => {
                const selected = adPreviewMode === mode;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    className={`min-h-[36px] flex-1 items-center justify-center rounded-lg ${
                      selected ? 'bg-white' : ''
                    }`}
                    key={mode}
                    onPress={() => setAdPreviewMode(mode)}
                  >
                    <Text
                      className={`text-[11px] font-semibold ${
                        selected ? 'text-[#141916]' : 'text-[#525B55]'
                      }`}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text className="text-[11px] leading-4 text-[#6E7771]">
              {adPreviewMode === 'none'
                ? 'Ad preview is off.'
                : `Preview only: ${
                    adPreviewMode === 'recommended' ? 'in-feed' : 'bottom banner'
                  } placement. No ad is loaded.`}
            </Text>
          </View>

          <View className="border-t border-[#EBEEE9] pt-3">
            <Pressable
              accessibilityRole="button"
              className="min-h-[42px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#F4F6F3]"
              onPress={handleResetPress}
            >
              <MaterialCommunityIcons name="restore" size={16} color={COLORS.mutedText} />
              <Text className="text-[12px] font-medium text-[#525B55]">Reset Sample Data</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </AppScreen>
  );
}
