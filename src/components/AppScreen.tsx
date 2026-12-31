import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface AppScreenProps {
  title: string;
  children: ReactNode;
}

export default function AppScreen({ title, children }: AppScreenProps) {
  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <View className="h-[54px] flex-row items-center justify-between gap-3 border-b border-[#E4E7E1] bg-white px-4">
        <Text className="flex-1 text-[18px] font-bold tracking-tight text-[#141916]" numberOfLines={1}>
          {title}
        </Text>
      </View>
      {children}
    </SafeAreaView>
  );
}
