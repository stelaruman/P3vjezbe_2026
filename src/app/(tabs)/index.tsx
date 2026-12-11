import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ScreenContainer } from '@/components/screen-container';
import { Skeleton } from '@/components/skeleton';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/authContext';
import { useTheme } from '@/context/ThemeContext';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { Osoba } from '@/models/osoba';
import { osobaFacade } from '@/services/osobaFacade';
import { getStudentImageUri } from '@/utils/studentImage';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { logout } = useAuth();
  const [studentsWithPhotos, setStudentsWithPhotos] = useState<Osoba[]>([]);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(true);
  const [photosError, setPhotosError] = useState('');

  const fetchStudentPhotos = useCallback(async () => {
    const { data } = await osobaFacade.getOsobe();
    return data
      .filter((student) => !!getStudentImageUri(student.slika))
      .sort((a, b) =>
        a.prezime.localeCompare(b.prezime, 'hr')
        || a.ime.localeCompare(b.ime, 'hr')
      );
  }, []);

  useEffect(() => {
    let active = true;
    fetchStudentPhotos()
      .then((students) => {
        if (active) setStudentsWithPhotos(students);
      })
      .catch(() => {
        if (active) setPhotosError('Fotografije studenata trenutno nije moguće učitati.');
      })
      .finally(() => {
        if (active) setIsLoadingPhotos(false);
      });

    return () => {
      active = false;
    };
  }, [fetchStudentPhotos]);

  const retryStudentPhotos = async () => {
    setIsLoadingPhotos(true);
    setPhotosError('');
    try {
      setStudentsWithPhotos(await fetchStudentPhotos());
    } catch {
      setPhotosError('Fotografije studenata trenutno nije moguće učitati.');
    } finally {
      setIsLoadingPhotos(false);
    }
  };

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

          <Card style={styles.galleryCard}>
            <View style={styles.galleryHeading}>
              <View style={styles.cardCopy}>
                <ThemedText type="h2">Studenti</ThemedText>
                <ThemedText themeColor="text.secondary">
                  {studentsWithPhotos.length
                    ? `${studentsWithPhotos.length} studenata s fotografijom`
                    : 'Studenti s fotografijama'}
                </ThemedText>
              </View>
              <Button
                title="Prikaži sve"
                variant="secondary"
                onPress={() => router.push('/osoba-list')}
              />
            </View>
            {isLoadingPhotos ? (
              <View style={styles.galleryLoading}>
                <Skeleton style={styles.photoSkeleton} />
                <Skeleton style={styles.photoSkeleton} />
                <Skeleton style={styles.photoSkeleton} />
              </View>
            ) : photosError ? (
              <View style={styles.galleryEmpty}>
                <ThemedText themeColor="status.error" type="caption">
                  {photosError}
                </ThemedText>
                <Button
                  title="Pokušaj ponovno"
                  variant="secondary"
                  onPress={() => void retryStudentPhotos()}
                />
              </View>
            ) : studentsWithPhotos.length ? (
              <FlatList
                horizontal
                data={studentsWithPhotos}
                keyExtractor={(student) => String(student.sifra)}
                showsHorizontalScrollIndicator
                contentContainerStyle={styles.galleryList}
                initialNumToRender={5}
                maxToRenderPerBatch={5}
                windowSize={5}
                renderItem={({ item: student }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Otvori profil studenta ${student.ime} ${student.prezime}`}
                    style={styles.galleryStudent}
                    onPress={() => router.push({
                      pathname: '/(stack)/osoba-edit',
                      params: { sifra: String(student.sifra) },
                    })}
                  >
                    <Image
                      source={{ uri: getStudentImageUri(student.slika) ?? undefined }}
                      style={styles.galleryPhoto}
                      contentFit="cover"
                      transition={180}
                      accessibilityLabel={`Fotografija studenta ${student.ime} ${student.prezime}`}
                    />
                    <ThemedText
                      style={styles.galleryStudentName}
                      numberOfLines={1}
                    >
                      {student.ime} {student.prezime}
                    </ThemedText>
                  </Pressable>
                )}
              />
            ) : (
              <View style={styles.galleryEmpty}>
                <ThemedText themeColor="text.secondary" type="caption">
                  Još nema studenata s fotografijama.
                </ThemedText>
              </View>
            )}
          </Card>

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
  galleryCard: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  galleryHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  galleryLoading: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  photoSkeleton: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  galleryList: {
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  galleryStudent: {
    width: 104,
    alignItems: 'center',
    gap: Spacing.one,
  },
  galleryPhoto: {
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  galleryStudentName: {
    width: '100%',
    textAlign: 'center',
    fontWeight: '600',
  },
  galleryEmpty: {
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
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
