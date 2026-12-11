import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { radii } from '@/theme/tokens';

export function Card({ style, ...props }: ViewProps) {
  const theme = useTheme();

  return (
    <View
      {...props}
      style={[
        styles.card,
        {
          backgroundColor: theme.surface.card,
          borderColor: theme.border.subtle,
          shadowColor: theme.text.primary,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.large,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
});
