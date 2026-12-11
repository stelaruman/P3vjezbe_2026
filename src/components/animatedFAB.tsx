import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet } from 'react-native';
import { Href, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { ThemedText } from './themed-text';

// Definiramo props koje komponenta prima
export interface AnimatedFABProps {
  href: Href;
  text: string;
  icon?: string; // Opcionalni emoji ili ikona (default je '➕')
}

export function AnimatedFAB({ href, text, icon = '➕' }: AnimatedFABProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const tabBarHeight = Platform.OS === 'web' ? 64 : BottomTabInset;

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: Platform.OS !== 'web',
      speed: 10,
      bounciness: 10,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web',
      speed: 10,
      bounciness: 10,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.fabContainer,
        { right: insets.right + 20 },
        { bottom: insets.bottom + tabBarHeight + 16 },
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text}
        accessibilityHint="Otvara obrazac za dodavanje nove osobe"
        style={[styles.fab, {
          backgroundColor: theme.accent.primary,
          shadowColor: theme.accent.strong,
          borderColor: theme.text.inverse,
        }]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => {
          void Haptics.selectionAsync().catch((error: unknown) => {
            console.warn('Haptic feedback is unavailable.', error);
          });
          router.push(href);
        }}
      >
        <ThemedText accessible={false} themeColor="text.inverse" style={styles.fabIcon}>
          {icon}
        </ThemedText>
        <ThemedText themeColor="text.inverse" style={styles.fabText}>{text}</ThemedText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    zIndex: 99,
  },
  fab: {
    minHeight: 52,
    minWidth: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 30,
    elevation: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  fabIcon: {
    fontSize: 18,
    lineHeight: 22,
  },
  fabText: {
    fontSize: 15,
    fontWeight: '600',
  },
});