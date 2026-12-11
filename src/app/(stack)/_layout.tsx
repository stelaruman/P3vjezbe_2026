import { Stack } from 'expo-router';

import { useTheme } from '@/context/ThemeContext';

export default function StackLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: 'Natrag',
        headerStyle: { backgroundColor: theme.background.elevated },
        headerTintColor: theme.accent.strong,
        headerTitleStyle: {
          color: theme.text.primary,
          fontWeight: '700',
        },
        contentStyle: { backgroundColor: theme.background.primary },
      }}
    >
      <Stack.Screen name="osoba-add" options={{ title: 'Dodaj osobu' }} />
      <Stack.Screen name="osoba-edit" options={{ title: 'Uredi osobu' }} />
      <Stack.Screen name="kolegij-add" options={{ title: 'Dodaj kolegij' }} />
      <Stack.Screen name="kolegij-edit" options={{ title: 'Uredi kolegij' }} />
      <Stack.Screen name="kolegij-detail" options={{ title: 'Kolegij' }} />
    </Stack>
  );
}
