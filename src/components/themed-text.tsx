import { StyleSheet, Text, type TextProps } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { typography, type ThemeColor } from '@/theme/tokens';

export type { ThemeColor } from '@/theme/tokens';

export type ThemedTextType =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'caption'
  | 'overline'
  | 'metric'
  | 'default'
  | 'title'
  | 'small'
  | 'smallBold'
  | 'subtitle'
  | 'link'
  | 'linkPrimary'
  | 'code';

export type ThemedTextProps = TextProps & {
  type?: ThemedTextType;
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = 'body',
  themeColor = 'text.primary',
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const colors: Record<ThemeColor, string> = {
    'text.primary': theme.text.primary,
    'text.secondary': theme.text.secondary,
    'text.inverse': theme.text.inverse,
    'accent.primary': theme.accent.primary,
    'accent.strong': theme.accent.strong,
    'status.success': theme.status.success,
    'status.warning': theme.status.warning,
    'status.error': theme.status.error,
    'status.info': theme.status.info,
  };
  const color = colors[themeColor];

  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.35}
      style={[
        { color },
        type === 'display' && styles.display,
        (type === 'h1' || type === 'title') && styles.h1,
        type === 'h2' && styles.h2,
        (type === 'h3' || type === 'subtitle') && styles.h3,
        (type === 'body' || type === 'default') && styles.body,
        (type === 'caption' || type === 'small') && styles.caption,
        (type === 'overline' || type === 'smallBold') && styles.overline,
        type === 'metric' && styles.metric,
        type === 'link' && styles.link,
        type === 'linkPrimary' && styles.linkPrimary,
        type === 'code' && styles.code,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  display: typography.display,
  h1: typography.h1,
  h2: typography.h2,
  h3: typography.h3,
  body: typography.body,
  caption: typography.caption,
  overline: {
    ...typography.overline,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  metric: {
    ...typography.body,
    fontVariant: ['tabular-nums'],
  },
  link: {
    ...typography.body,
    textDecorationLine: 'underline',
  },
  linkPrimary: {
    ...typography.body,
    fontWeight: '700',
  },
  code: {
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 18,
  },
});
