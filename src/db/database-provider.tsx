import { useCallback, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { initializeDatabase, WAGEBOOK_DATABASE_NAME } from './database';

export function DatabaseProvider({ children }: PropsWithChildren) {
  if (process.env.EXPO_OS === 'web') {
    return children;
  }

  return <NativeDatabaseProvider>{children}</NativeDatabaseProvider>;
}

function NativeDatabaseProvider({ children }: PropsWithChildren) {
  const [attempt, setAttempt] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const handleInit = useCallback(async (db: SQLiteDatabase) => {
    await initializeDatabase(db);
    setIsReady(true);
  }, []);

  const retryInitialization = () => {
    setError(null);
    setIsReady(false);
    setAttempt((currentAttempt) => currentAttempt + 1);
  };

  if (error) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-[#F6F7F4] px-6">
        <Text className="text-center text-[17px] font-semibold text-[#141916]">
          Could not open WageBook data
        </Text>
        <Text accessibilityRole="alert" className="text-center text-[13px] text-[#525B55]">
          {error.message}
        </Text>
        <Pressable
          accessibilityRole="button"
          className="min-h-[44px] items-center justify-center rounded-xl bg-[#0F6A4A] px-5"
          onPress={retryInitialization}
        >
          <Text className="text-[13px] font-semibold text-white">Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1">
      {!isReady ? (
        <View className="absolute inset-0 z-10 items-center justify-center gap-3 bg-[#F6F7F4]">
          <ActivityIndicator color="#0F6A4A" />
          <Text className="text-[13px] text-[#525B55]">Preparing local database...</Text>
        </View>
      ) : null}
      <SQLiteProvider
        key={attempt}
        databaseName={WAGEBOOK_DATABASE_NAME}
        onError={setError}
        onInit={handleInit}
      >
        {children}
      </SQLiteProvider>
    </View>
  );
}
