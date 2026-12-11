import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { useThemeContext } from '@/context/ThemeContext';
import type { ThemePreference } from '@/theme/tokens';
import { radii, typography } from '@/theme/tokens';

const options: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Sustav' },
  { value: 'light', label: 'Svijetla' },
  { value: 'dark', label: 'Tamna' },
];

export function ThemeSwitcher() {
  const { preference, setPreference, storageError, palette: theme } = useThemeContext();
  const [focusedPreference, setFocusedPreference] = useState<ThemePreference | null>(null);

  return (
    <View>
      <ThemedText type="h3" style={styles.heading}>Izgled</ThemedText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Odabir izgleda aplikacije"
        style={styles.options}
      >
        {options.map(({ value, label }) => {
          const selected = preference === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={`${label} tema`}
              accessibilityHint="Odabire temu aplikacije"
              accessibilityState={{ selected }}
              onFocus={() => setFocusedPreference(value)}
              onBlur={() => setFocusedPreference(null)}
              onPress={() => {
                void Haptics.selectionAsync().catch((error: unknown) => {
                  console.warn('Haptic feedback is unavailable.', error);
                });
                void setPreference(value).catch(() => undefined);
              }}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: selected ? theme.accent.primary : theme.background.elevated,
                  borderColor: selected || focusedPreference === value
                    ? theme.border.focus
                    : theme.border.subtle,
                  borderWidth: selected || focusedPreference === value ? 2 : 1,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <ThemedText
                type="caption"
                style={{
                  color: selected ? theme.text.inverse : theme.text.primary,
                  fontWeight: selected ? '700' : '600',
                }}
              >
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {storageError ? (
        <ThemedText
          accessibilityLiveRegion="polite"
          themeColor="status.error"
          type="caption"
          style={styles.error}
        >
          {storageError}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginBottom: 12,
  },
  options: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  error: {
    ...typography.caption,
    marginTop: 8,
  },
});
