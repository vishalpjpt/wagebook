import { Text, View } from 'react-native';
import AppScreen from './AppScreen';

interface PlaceholderScreenProps {
  title: string;
}

export default function PlaceholderScreen({ title }: PlaceholderScreenProps) {
  return (
    <AppScreen title={title}>
      <View className="flex-1 items-center justify-center px-8">
        <Text className="text-[16px] font-semibold text-[#141916]">{title}</Text>
        <Text className="mt-2 text-center text-[13px] text-[#6E7771]">
          This section is a UI placeholder for now.
        </Text>
      </View>
    </AppScreen>
  );
}
