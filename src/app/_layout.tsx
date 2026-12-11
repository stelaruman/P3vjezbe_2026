import '@/global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider as RouterThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import { StyleSheet, View } from 'react-native';

import { AppErrorBoundary } from '@/components/app-error-boundary';
import { ThemedText } from '@/components/themed-text';
import { AuthProvider } from '@/context/authContext';
import { ThemeProvider, useThemeContext } from '@/context/ThemeContext';

function AppNavigator() {
  const { palette, isDark, isReady } = useThemeContext();
  const navigationBase = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...navigationBase,
    colors: {
      ...navigationBase.colors,
      primary: palette.accent.strong,
      background: palette.background.primary,
      card: palette.background.elevated,
      text: palette.text.primary,
      border: palette.border.subtle,
      notification: palette.status.error,
    },
  };

  if (!isReady) {
    return (
      <View style={[styles.loading, { backgroundColor: palette.background.primary }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ThemedText type="caption">Pripremam izgled aplikacije…</ThemedText>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationBar style={isDark ? 'dark' : 'light'} />
      <RouterThemeProvider value={navigationTheme}>
        <AuthProvider>
          <AppErrorBoundary
            backgroundColor={palette.background.primary}
            textColor={palette.text.primary}
            inverseTextColor={palette.text.inverse}
            accentColor={palette.accent.primary}
          >
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: palette.background.primary },
              }}
            >
              <Stack.Screen name="login" />
              <Stack.Screen name="registracija" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="(stack)" />
            </Stack>
          </AppErrorBoundary>
        </AuthProvider>
      </RouterThemeProvider>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AppNavigator />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
