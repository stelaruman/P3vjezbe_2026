import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ScreenContainer } from '@/components/screen-container';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/authContext';
import { useTheme } from '@/context/ThemeContext';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/login');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <ThemedText type="overline" themeColor="accent.strong">
            P3 VJEŽBE
          </ThemedText>
          <ThemedText type="display" style={styles.title}>
            Dobrodošli
          </ThemedText>
          <ThemedText themeColor="text.secondary" style={styles.subtitle}>
            Sustav za jednostavno upravljanje osobama.
          </ThemedText>

          <Card style={styles.featureCard}>
            <View style={styles.cardCopy}>
              <ThemedText type="h2">Vaši kontakti</ThemedText>
              <ThemedText themeColor="text.secondary">
                Pregledajte, dodajte i uredite osobe na jednom mjestu.
              </ThemedText>
            </View>
            <Button
              title="Otvori popis osoba"
              accessibilityHint="Otvara popis spremljenih osoba"
              onPress={() => router.push('/osoba-list')}
            />
          </Card>

          <Card style={styles.settingsCard}>
            <ThemeSwitcher />
          </Card>

          <Button
            title="Odjavi se"
            variant="danger"
            accessibilityHint="Odjavljuje vas iz aplikacije"
            onPress={handleLogout}
          />
        </View>
      </ScrollView>
      <View
        accessible={false}
        pointerEvents="none"
        style={[styles.accentOrb, { backgroundColor: theme.accent.muted }]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.four,
  },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
    paddingVertical: Spacing.four,
  },
  title: {
    marginTop: 4,
  },
  subtitle: {
    marginTop: -8,
    marginBottom: 8,
  },
  featureCard: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  cardCopy: {
    gap: Spacing.two,
  },
  settingsCard: {
    padding: Spacing.three,
  },
  accentOrb: {
    position: 'absolute',
    top: 20,
    right: -80,
    width: 180,
    height: 180,
    borderRadius: 90,
    zIndex: -1,
  },
});
