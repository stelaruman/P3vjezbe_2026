import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

export type ThemeSurface =
  | 'background.primary'
  | 'background.elevated'
  | 'surface.card'
  | 'surface.input'
  | 'surface.modal'
  | 'accent.muted';

interface ThemedViewProps extends ViewProps {
  type?: ThemeSurface;
}

export function ThemedView({ style, type = 'background.primary', ...props }: ThemedViewProps) {
  const theme = useTheme();
  const backgrounds = {
    'background.primary': theme.background.primary,
    'background.elevated': theme.background.elevated,
    'surface.card': theme.surface.card,
    'surface.input': theme.surface.input,
    'surface.modal': theme.surface.modal,
    'accent.muted': theme.accent.muted,
  };
  const backgroundColor = backgrounds[type];

  return <View {...props} style={[{ backgroundColor }, style]} />;
}
