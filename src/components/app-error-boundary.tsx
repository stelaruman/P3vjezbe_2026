import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface AppErrorBoundaryProps extends React.PropsWithChildren {
  backgroundColor: string;
  textColor: string;
  inverseTextColor: string;
  accentColor: string;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Unhandled application error.', error, errorInfo);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: this.props.backgroundColor }]}
      >
        <View style={styles.content}>
          <Text
            accessibilityRole="alert"
            allowFontScaling
            maxFontSizeMultiplier={1.35}
            style={[styles.title, { color: this.props.textColor }]}
          >
            Nešto je pošlo po zlu
          </Text>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={1.35}
            style={[styles.message, { color: this.props.textColor }]}
          >
            Aplikacija je naišla na neočekivanu pogrešku.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ponovno pokreni prikaz"
            onPress={() => this.setState({ error: null })}
            style={[styles.button, { backgroundColor: this.props.accentColor }]}
          >
            <Text
              allowFontScaling
              maxFontSizeMultiplier={1.35}
              style={[styles.buttonText, { color: this.props.inverseTextColor }]}
            >
              Pokušaj ponovno
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
  },
  button: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
