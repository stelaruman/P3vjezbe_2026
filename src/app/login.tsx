import { useAuth } from '@/context/authContext';
import { useTheme } from '@/context/ThemeContext';
import { AuthService } from '@/services/authService';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Input } from '@/components/input';
import { ScreenContainer } from '@/components/screen-container';
import { ThemedText } from '@/components/themed-text';
import { Link, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type TextInputInstance,
  View,
} from 'react-native';

export default function LoginScreen() {
  const router = useRouter();
  const theme = useTheme();
  const passwordInput = useRef<TextInputInstance>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const { login } = useAuth();

  useEffect(() => {
    let active = true;
    AuthService.isAuthenticated()
      .then((authenticated) => {
        if (authenticated && active) router.replace('/(tabs)');
      })
      .catch((error: unknown) => {
        console.error('Unable to check authentication status.', error);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setMessage('Unesite korisničko ime i lozinku za prijavu.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      await login(username, password);
      router.replace('/(tabs)');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Prijava nije uspjela. Pokušajte ponovno.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <ThemedText type="overline" themeColor="accent.strong">
              P3 VJEŽBE
            </ThemedText>
            <ThemedText type="h1" style={styles.title}>Dobrodošli</ThemedText>
            <ThemedText themeColor="text.secondary">
              Prijavite se za nastavak.
            </ThemedText>

            <Card style={[styles.form, { backgroundColor: theme.surface.card }]}>
              <Input
                label="Korisničko ime"
                value={username}
                onChangeText={setUsername}
                placeholder="Unesite korisničko ime"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                returnKeyType="next"
                onSubmitEditing={() => passwordInput.current?.focus()}
              />
              <Input
                ref={passwordInput}
                label="Lozinka"
                value={password}
                onChangeText={setPassword}
                placeholder="Unesite lozinku"
                secureTextEntry
                autoComplete="current-password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              {message ? (
                <ThemedText
                  accessibilityLiveRegion="polite"
                  themeColor="status.error"
                  type="caption"
                >
                  {message}
                </ThemedText>
              ) : null}
              <Button
                title="Prijavi se"
                loading={loading}
                onPress={handleLogin}
                accessibilityHint="Prijavljuje vas u sustav za upravljanje osobama"
              />
            </Card>

            <View style={styles.registerRow}>
              <ThemedText themeColor="text.secondary">
                Nemate korisnički račun?
              </ThemedText>
              <Link href="/registracija" asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Registrirajte se"
                  accessibilityHint="Otvara obrazac za registraciju"
                  disabled={loading}
                  style={styles.link}
                >
                  <ThemedText type="linkPrimary" themeColor="accent.strong">
                    Registrirajte se
                  </ThemedText>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 12,
  },
  title: {
    marginTop: 8,
  },
  form: {
    marginTop: 16,
    padding: 20,
    gap: 18,
  },
  registerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  link: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});
