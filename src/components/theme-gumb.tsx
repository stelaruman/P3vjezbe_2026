import { Pressable, PressableProps, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from './themed-text';

export interface ThemeGumbProps extends PressableProps {
  title: string;
}

export function ThemeGumb({
  title,
  style,
  accessibilityRole,
  accessibilityLabel,
  ...props
}: ThemeGumbProps) {
  const theme = useTheme();

  return (
    <Pressable
      style={(state) => [
        styles.gumb,
        { backgroundColor: theme.accent.primary },
        state.pressed && styles.pressed,
        typeof style === 'function' ? style(state) : style,
      ]}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityLabel={accessibilityLabel ?? title}
      {...props}
    >
      <ThemedText themeColor="text.inverse" style={styles.tekst}>{title}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gumb: {
    minHeight: 48,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  tekst: {
    fontSize: 16,
    fontWeight: '600',
  },
});