import { Tabs } from 'expo-router';
import { Image } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

export default function AppTabs() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent.strong,
        tabBarInactiveTintColor: theme.text.secondary,
        tabBarStyle: {
          backgroundColor: theme.background.elevated,
          borderTopColor: theme.border.subtle,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Početna',
          tabBarIcon: ({ color }) => (
            <Image
              accessible={false}
              importantForAccessibility="no"
              source={require('@/assets/images/tabIcons/home.png')}
              style={{ width: 24, height: 24, tintColor: color }}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="osoba-list"
        options={{
          title: 'Rad s listama',
          tabBarIcon: ({ color }) => (
            <Image
              accessible={false}
              importantForAccessibility="no"
              source={require('@/assets/images/tabIcons/explore.png')}
              style={{ width: 24, height: 24, tintColor: color }}
            />
          ),
        }}
      />
    </Tabs>
  );
}