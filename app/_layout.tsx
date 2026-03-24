import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { SelectKidScreen } from '@/components/select-kid-screen';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAllowanceStore } from '@/store/useAllowanceStore';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const selectedKidId = useAllowanceStore((s) => s.selectedKidId);

  if (selectedKidId === null) {
    return (
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <SelectKidScreen />
        <StatusBar style="auto" />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Add Expense' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
