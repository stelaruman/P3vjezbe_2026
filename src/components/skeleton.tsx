import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { radii } from '@/theme/tokens';

export function Skeleton({ style, ...props }: ViewProps) {
  const theme = useTheme();

  return (
    <View
      {...props}
      accessible={false}
      importantForAccessibility="no"
      style={[
        styles.skeleton,
        { backgroundColor: theme.accent.muted },
        style,
      ]}
    />
  );
}

export function SkeletonCard() {
  return (
    <View accessible={false} importantForAccessibility="no" style={styles.card}>
      <Skeleton style={styles.avatar} />
      <View style={styles.lines}>
        <Skeleton style={styles.primaryLine} />
        <Skeleton style={styles.secondaryLine} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    borderRadius: radii.small,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 76,
    padding: 16,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  lines: {
    flex: 1,
    gap: 10,
  },
  primaryLine: {
    width: '62%',
    height: 14,
  },
  secondaryLine: {
    width: '38%',
    height: 12,
  },
});
