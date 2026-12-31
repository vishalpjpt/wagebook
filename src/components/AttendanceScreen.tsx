import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ScrollView, Text, View } from 'react-native';
import AppScreen from './AppScreen';

const DATE_ITEMS = [
  { day: 'M', date: 21 },
  { day: 'T', date: 22 },
  { day: 'W', date: 23 },
  { day: 'T', date: 24 },
  { day: 'F', date: 25 },
  { day: 'S', date: 26 },
  { day: 'S', date: 27 },
];

export default function AttendanceScreen() {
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
        <View className="flex-row items-center justify-between gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-4">
          <View className="min-w-0 flex-1">
            <Text className="text-[12px] font-medium text-[#525B55]">December earnings</Text>
            <Text className="mt-0.5 text-[28px] font-mono font-semibold leading-tight text-[#141916]">
              ₹27,568
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-[13px] font-mono font-medium text-[#0F6A4A]">22 days</Text>
            <Text className="mt-1 text-[11px] text-[#6E7771]">View report →</Text>
          </View>
        </View>

        <View>
          <View className="mb-2 flex-row items-center justify-between gap-2 px-0.5">
            <Text className="flex-1 text-[12px] font-semibold text-[#525B55]">Today</Text>
            <View className="min-h-[36px] flex-row items-center gap-1.5 rounded-lg border border-[#E0E4DD] bg-white px-2.5">
              <MaterialCommunityIcons name="calendar-month-outline" size={16} color="#0F6A4A" />
              <Text className="text-[12px] font-medium text-[#141916]">Pick date</Text>
            </View>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6, paddingBottom: 2 }}
          >
            {DATE_ITEMS.map((item, index) => (
              <View
                key={`${item.day}-${index}`}
                className="h-[54px] w-[44px] items-center justify-center rounded-xl border border-[#E0E4DD] bg-white"
              >
                <Text className="text-[10px] font-medium text-[#6E7771]">{item.day}</Text>
                <Text className="mt-0.5 text-[14px] font-mono font-semibold text-[#141916]">
                  {item.date}
                </Text>
                <View className="mt-1 h-1 w-1 rounded-full bg-[#0F6A4A]" />
              </View>
            ))}
          </ScrollView>
        </View>

        <View className="overflow-hidden rounded-2xl border border-[#E0E4DD] bg-white">
          <View className="min-h-[66px] flex-row items-center justify-between gap-3 border-b border-[#EBEEE9] px-4 py-3">
            <View className="flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#0F6A4A]">
                <Text className="text-[14px] font-bold text-white">S</Text>
              </View>
              <View>
                <Text className="text-[15px] font-semibold text-[#141916]">
                  Shree Infra Builders
                </Text>
                <Text className="mt-0.5 text-[12px] text-[#525B55]">Per Day · ₹750/day</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-down" size={20} color="#525B55" />
          </View>

          <View className="p-4">
            <View className="min-h-[54px] flex-row items-center justify-center gap-2 rounded-xl bg-[#0F6A4A] px-4">
              <MaterialCommunityIcons name="check-circle-outline" size={20} color="#FFFFFF" />
              <Text className="text-[15px] font-semibold text-white">Mark Present · ₹750</Text>
            </View>
            <View className="mt-2 flex-row gap-2">
              <View className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#F4F6F3] px-2">
                <Text className="text-[13px] font-medium text-[#141916]">Half Day · ₹375</Text>
              </View>
              <View className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#F4F6F3] px-2">
                <Text className="text-[13px] font-medium text-[#525B55]">Mark Absent</Text>
              </View>
            </View>
            <View className="mt-3 flex-row items-center justify-between gap-2 border-t border-[#EBEEE9] pt-2">
              <Text className="flex-1 text-[12px] text-[#525B55]">Overtime hrs (₹120/hr)</Text>
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-[#F0F2EE]">
                <Text className="text-[18px] text-[#141916]">−</Text>
              </View>
              <Text className="w-8 text-center text-[13px] font-mono font-semibold text-[#141916]">
                0
              </Text>
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-[#F0F2EE]">
                <Text className="text-[18px] text-[#141916]">+</Text>
              </View>
            </View>
          </View>
        </View>

        <View>
          <View className="mb-2 flex-row items-center justify-between px-0.5">
            <Text className="text-[13px] font-semibold text-[#141916]">Today&apos;s Entries</Text>
            <Text className="text-[12px] font-mono font-semibold text-[#0F6A4A]">₹0</Text>
          </View>
          <View className="min-h-[54px] items-center justify-center rounded-2xl border border-[#E0E4DD] bg-white p-4">
            <Text className="text-center text-[13px] text-[#6E7771]">
              Nothing logged yet for this date.
            </Text>
          </View>
        </View>
      </ScrollView>
    </AppScreen>
  );
}
