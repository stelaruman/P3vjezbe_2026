import { Link, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type TextInputInstance,
  View,
} from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Input } from '@/components/input';
import { ScreenContainer } from '@/components/screen-container';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/context/ThemeContext';
import { AuthService, RegistrationError, type RegisterCredentials } from '@/services/authService';

type RegisterField = keyof RegisterCredentials;

const fields: { key: RegisterField; label: string; placeholder: string }[] = [
  { key: 'ime', label: 'Ime', placeholder: 'Unesite ime' },
  { key: 'prezime', label: 'Prezime', placeholder: 'Unesite prezime' },
  { key: 'korisnickoIme', label: 'Korisničko ime', placeholder: 'Odaberite korisničko ime' },
  { key: 'lozinka', label: 'Lozinka', placeholder: 'Odaberite lozinku' },
];

export default function RegistrationScreen() {
  const router = useRouter();
  const theme = useTheme();
  const inputRefs = useRef<Partial<Record<RegisterField, TextInputInstance | null>>>({});
  const [values, setValues] = useState<RegisterCredentials>({
    ime: '',
    prezime: '',
    korisnickoIme: '',
    lozinka: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RegisterField, string>>>({});
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [registered, setRegistered] = useState(false);

  const handleRegister = async () => {
    Keyboard.dismiss();
    setFieldErrors({});
    setMessage('');
    setIsLoading(true);

    try {
      await AuthService.register(values);
      setRegistered(true);
    } catch (error) {
      if (error instanceof RegistrationError) {
        const validFieldErrors = Object.fromEntries(
          Object.entries(error.fieldErrors).filter(([field]) =>
            fields.some(({ key }) => key === field)
          )
        ) as Partial<Record<RegisterField, string>>;
        setFieldErrors(validFieldErrors);
        if (Object.keys(validFieldErrors).length === 0) setMessage(error.message);
      } else {
        setMessage('Registracija nije uspjela. Pokušajte ponovno.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (registered) {
    return (
      <ScreenContainer style={styles.successScreen}>
        <View style={styles.successContent}>
          <ThemedText type="h1">Registracija uspješna</ThemedText>
          <ThemedText themeColor="text.secondary">
            Sada se možete prijaviti svojim korisničkim imenom i lozinkom.
          </ThemedText>
          <Button title="Idi na prijavu" onPress={() => router.replace('/login')} />
        </View>
      </ScreenContainer>
    );
  }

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
            <ThemedText type="h1">Registracija</ThemedText>
            <ThemedText themeColor="text.secondary">
              Kreirajte korisnički račun.
            </ThemedText>

            <Card style={[styles.form, { backgroundColor: theme.surface.card }]}>
              {fields.map(({ key, label, placeholder }, index) => {
                const nextField = fields[index + 1]?.key;
                return (
                  <Input
                    key={key}
                    ref={(ref) => {
                      inputRefs.current[key] = ref;
                    }}
                    label={label}
                    value={values[key]}
                    error={fieldErrors[key]}
                    onChangeText={(value) => {
                      setValues((current) => ({ ...current, [key]: value }));
                      setFieldErrors((current) => ({ ...current, [key]: undefined }));
                      setMessage('');
                    }}
                    placeholder={placeholder}
                    autoCapitalize={key === 'korisnickoIme' || key === 'lozinka' ? 'none' : 'words'}
                    autoCorrect={false}
                    secureTextEntry={key === 'lozinka'}
                    textContentType={key === 'lozinka' ? 'newPassword' : 'none'}
                    autoComplete={
                      key === 'lozinka' ? 'new-password' :
                        key === 'korisnickoIme' ? 'username' : 'off'
                    }
                    returnKeyType={nextField ? 'next' : 'done'}
                    onSubmitEditing={() => {
                      if (nextField) inputRefs.current[nextField]?.focus();
                      else handleRegister();
                    }}
                    editable={!isLoading}
                  />
                );
              })}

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
                title="Registriraj se"
                loading={isLoading}
                onPress={handleRegister}
                accessibilityHint="Stvara novi korisnički račun"
              />
            </Card>

            <View style={styles.loginRow}>
              <ThemedText themeColor="text.secondary">Već imate račun?</ThemedText>
              <Link href="/login" asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Prijavite se"
                  accessibilityHint="Otvara obrazac za prijavu"
                  style={styles.link}
                >
                  <ThemedText type="linkPrimary" themeColor="accent.strong">
                    Prijavite se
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
  form: {
    marginTop: 16,
    padding: 20,
    gap: 16,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  link: {
    minHeight: 48,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  successScreen: {
    justifyContent: 'center',
  },
  successContent: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 20,
    gap: 20,
  },
});
