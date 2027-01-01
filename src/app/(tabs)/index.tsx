import { useLocalSearchParams } from 'expo-router';
import AttendanceScreen from '../../components/AttendanceScreen';
import { parseDateKey, toDateKey } from '../../utils/attendance';

export default function AttendanceRoute() {
  const { date, reportNavigationId } = useLocalSearchParams<{
    date?: string;
    reportNavigationId?: string;
  }>();
  const initialDate =
    date &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    toDateKey(parseDateKey(date)) === date
      ? date
      : undefined;

  return (
    <AttendanceScreen initialDate={initialDate} reportNavigationId={reportNavigationId} />
  );
}
