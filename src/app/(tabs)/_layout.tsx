import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompaniesProvider } from '../../context/companies-context';

const COLORS = {
  active: '#0F6A4A',
  inactive: '#6E7771',
  border: '#E4E7E1',
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <CompaniesProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: COLORS.active,
          tabBarInactiveTintColor: COLORS.inactive,
          tabBarHideOnKeyboard: true,
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '500',
            marginBottom: 1,
          },
          tabBarIconStyle: {
            marginTop: 3,
          },
          tabBarItemStyle: {
            minHeight: 44,
          },
          tabBarStyle: {
            height: 64 + insets.bottom,
            paddingTop: 5,
            paddingBottom: Math.max(insets.bottom, 6),
            backgroundColor: '#FFFFFF',
            borderTopColor: COLORS.border,
            borderTopWidth: 1,
            elevation: 8,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Attendance',
            tabBarLabel: 'Attendance',
            tabBarAccessibilityLabel: 'Attendance tab',
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="calendar-check-outline"
                color={color?.toString() ?? COLORS.active}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="companies"
          options={{
            title: 'Companies',
            tabBarLabel: 'Companies',
            tabBarAccessibilityLabel: 'Companies tab',
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="domain"
                color={color?.toString() ?? COLORS.active}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: 'Reports',
            tabBarLabel: 'Reports',
            tabBarAccessibilityLabel: 'Reports tab',
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="chart-box-outline"
                color={color?.toString() ?? COLORS.active}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="backup"
          options={{
            title: 'Backup & Sync',
            tabBarLabel: 'Backup',
            tabBarAccessibilityLabel: 'Backup tab',
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="cloud-outline"
                color={color?.toString() ?? COLORS.active}
                size={size}
              />
            ),
          }}
        />
      </Tabs>
    </CompaniesProvider>
  );
}
