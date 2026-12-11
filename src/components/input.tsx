import { forwardRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
  type TextInputProps,
} from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { radii, typography } from '@/theme/tokens';

export interface InputProps extends TextInputProps {
  label: string;
  error?: string;
}

export const Input = forwardRef<TextInputInstance, InputProps>(function Input(
  { label, error, style, onFocus, onBlur, ...props },
  ref
) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text
        allowFontScaling
        maxFontSizeMultiplier={1.35}
        style={[styles.label, { color: theme.text.primary }]}
      >
        {label}
      </Text>
      <TextInput
        ref={ref}
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        accessibilityHint={props.accessibilityHint ?? (error ? `Pogreška: ${error}` : undefined)}
        accessibilityState={{ disabled: props.editable === false }}
        allowFontScaling
        maxFontSizeMultiplier={1.35}
        placeholderTextColor={theme.text.secondary}
        style={[
          styles.input,
          {
            backgroundColor: theme.surface.input,
            borderColor: error ? theme.status.error : focused ? theme.border.focus : theme.border.subtle,
            borderWidth: focused ? 2 : 1,
            color: theme.text.primary,
          },
          style,
        ]}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
      />
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          allowFontScaling
          maxFontSizeMultiplier={1.35}
          style={[styles.error, { color: theme.status.error }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    ...typography.caption,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.medium,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...typography.body,
  },
  error: {
    ...typography.caption,
    fontWeight: '600',
  },
});
