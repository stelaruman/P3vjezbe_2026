import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { radii, typography } from '@/theme/tokens';

interface ButtonProps extends Omit<PressableProps, 'style'> {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
  onPress,
  style,
  accessibilityLabel,
  accessibilityHint,
  onFocus,
  onBlur,
  ...props
}: ButtonProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const isDisabled = disabled || loading;
  const backgroundColor = variant === 'primary'
    ? theme.accent.primary
    : variant === 'danger'
      ? theme.status.errorBackground
      : theme.surface.card;
  const foregroundColor = variant === 'primary'
    ? theme.text.inverse
    : variant === 'danger'
      ? theme.status.error
      : theme.text.primary;
  const borderColor = variant === 'secondary'
    ? theme.border.subtle
    : variant === 'danger'
      ? theme.status.error
      : theme.text.inverse;

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onPress={(event) => {
        if (isDisabled || !onPress) return;
        void Haptics.selectionAsync().catch((error: unknown) => {
          console.warn('Haptic feedback is unavailable.', error);
        });
        onPress(event);
      }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor,
          borderWidth: focused ? 2 : 1,
          opacity: isDisabled ? 0.56 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      <Text
        allowFontScaling
        maxFontSizeMultiplier={1.35}
        style={[styles.label, { color: foregroundColor }]}
      >
        {loading ? 'U tijeku…' : title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: radii.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.body,
    fontWeight: '700',
    textAlign: 'center',
  },
});
