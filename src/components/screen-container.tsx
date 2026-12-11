import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { StyleSheet, type ViewProps } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

interface ScreenContainerProps extends ViewProps {
  edges?: Edge[];
}

export function ScreenContainer({ edges, style, ...props }: ScreenContainerProps) {
  const theme = useTheme();

  return (
    <SafeAreaView
      {...props}
      edges={edges}
      style={[styles.container, { backgroundColor: theme.background.primary }, style]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
