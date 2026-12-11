import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/authContext';
import { useTheme } from '@/context/ThemeContext';

export default function TabLayout() {
  const { isAuthenticated } = useAuth();
  const theme = useTheme();

  if (isAuthenticated === null) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.background.primary }]}>
        <Skeleton style={styles.loader} />
        <ThemedText type="caption">Provjeravam autentifikaciju…</ThemedText>
      </View>
    );
  }

  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent.strong,
        tabBarInactiveTintColor: theme.text.secondary,
        tabBarStyle: {
          minHeight: 64,
          paddingTop: 8,
          backgroundColor: theme.background.elevated,
          borderTopColor: theme.border.subtle,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Početna',
          tabBarAccessibilityLabel: 'Početna kartica',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              accessible={false}
              name="home-outline"
              size={size}
              color={typeof color === 'number' ? theme.text.secondary : color ?? theme.text.secondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="osoba-list"
        options={{
          title: 'Osobe',
          tabBarAccessibilityLabel: 'Popis osoba',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              accessible={false}
              name="people-outline"
              size={size}
              color={typeof color === 'number' ? theme.text.secondary : color ?? theme.text.secondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="kolegij-list"
        options={{
          title: 'Kolegiji',
          tabBarAccessibilityLabel: 'Popis kolegija',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              accessible={false}
              name="book-outline"
              size={size}
              color={typeof color === 'number' ? theme.text.secondary : color ?? theme.text.secondary}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loader: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
});
