import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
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
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import type { KolegijUpis } from '@/models/kolegij';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getStudentImageUri } from '@/utils/studentImage';
import { useTheme } from '@/hooks/use-theme';
import { osobaFacade } from '@/services/osobaFacade';
import { kolegijFacade } from '@/services/kolegijFacade';

interface PersonFormProps {
  mode: 'create' | 'edit';
  personId?: number;
  kolegijId?: number;
}

export function PersonForm({ mode, personId, kolegijId }: PersonFormProps) {
  const router = useRouter();
  const theme = useTheme();
  const nameInput = useRef<TextInputInstance>(null);
  const surnameInput = useRef<TextInputInstance>(null);
  const descriptionInput = useRef<TextInputInstance>(null);
  const cameraRef = useRef<CameraView>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [ime, setIme] = useState('');
  const [prezime, setPrezime] = useState('');
  const [kratkiOpis, setKratkiOpis] = useState('');
  const [photoData, setPhotoData] = useState<string | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [message, setMessage] = useState(
    mode === 'edit' && !personId ? 'Osoba nije pronađena.' : ''
  );
  const [nameError, setNameError] = useState('');
  const [surnameError, setSurnameError] = useState('');
  const [jmbagError, setJmbagError] = useState('');
  const [isLoading, setIsLoading] = useState(mode === 'edit' && !!personId);
  const [isSaving, setIsSaving] = useState(false);
  const [createdStudentId, setCreatedStudentId] = useState<number | null>(null);
  const [kolegiji, setKolegiji] = useState<KolegijUpis[]>([]);
  const [isLoadingKolegiji, setIsLoadingKolegiji] = useState(mode === 'edit' && !!personId);
  const [kolegijiError, setKolegijiError] = useState('');
  const [kolegijiReload, setKolegijiReload] = useState(0);
  const returnTo = () => {
    if (kolegijId) {
      router.replace({
        pathname: '/(stack)/kolegij-detail',
        params: { sifra: String(kolegijId) },
      });
    } else {
      router.replace('/osoba-list');
    }
  };

  useEffect(() => {
    if (mode !== 'edit' || !personId) return;

    let active = true;
    osobaFacade.getOsobaBySifra(personId)
      .then(({ data }) => {
        if (!active) return;
        if (!data) {
          setMessage('Osoba nije pronađena.');
          return;
        }
        setIme(data.ime);
        setPrezime(data.prezime);
        setKratkiOpis(data.kratkiOpis || '');
        setPhotoData(data.slika ?? null);
      })
      .catch(() => {
        if (active) setMessage('Greška pri učitavanju podataka osobe. Pokušajte ponovno.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode, personId]);

  useEffect(() => {
    if (mode !== 'edit' || !personId) return;

    let active = true;
    osobaFacade.getKolegijiStudenta(personId)
      .then((result) => {
        if (active) {
          setKolegiji(result);
          setKolegijiError('');
        }
      })
      .catch(() => {
        if (active) setKolegijiError('Greška pri dohvaćanju upisanih kolegija.');
      })
      .finally(() => {
        if (active) setIsLoadingKolegiji(false);
      });

    return () => {
      active = false;
    };
  }, [mode, personId, kolegijiReload]);

  const formatName = (value: string) => {
    const trimmed = value.trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase() : '';
  };

  const captureSelfie = async () => {
    if (!cameraRef.current || !cameraReady || isCapturing) return;
    setIsCapturing(true);
    setCameraError('');
    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (!picture?.uri) throw new Error('Kamera nije vratila fotografiju.');
      const scale = Math.min(1, 720 / Math.max(picture.width, picture.height));
      const context = ImageManipulator.manipulate(picture.uri);
      let image: Awaited<ReturnType<typeof context.renderAsync>> | null = null;
      try {
        image = await context.resize({
          width: Math.round(picture.width * scale),
          height: Math.round(picture.height * scale),
        }).renderAsync();
        const png = await image.saveAsync({ format: SaveFormat.PNG, base64: true });
        if (!png.base64) throw new Error('Fotografiju nije moguće pripremiti za spremanje.');
        const dataUri = `data:image/png;base64,${png.base64}`;
        setPendingPhoto(dataUri);
        setPhotoData(dataUri);
        setCameraVisible(false);
      } finally {
        image?.release();
        context.release();
      }
    } catch (error) {
      setCameraError(
        error instanceof Error && error.message
          ? error.message
          : 'Greška pri snimanju fotografije. Pokušajte ponovno.'
      );
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    setNameError('');
    setSurnameError('');
    setJmbagError('');
    setMessage('');

    if (!ime.trim()) {
      setNameError('Unesite ime.');
      nameInput.current?.focus();
      return;
    }
    if (/^\d+$/.test(ime.trim())) {
      setNameError('Ime ne smije sadržavati samo brojeve.');
      nameInput.current?.focus();
      return;
    }
    if (!prezime.trim()) {
      setSurnameError('Unesite prezime.');
      surnameInput.current?.focus();
      return;
    }
    if (/^\d+$/.test(prezime.trim())) {
      setSurnameError('Prezime ne smije sadržavati samo brojeve.');
      surnameInput.current?.focus();
      return;
    }
    if (!kratkiOpis.trim()) {
      setJmbagError('Unesite JMBAG studenta.');
      descriptionInput.current?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const person = {
        sifra: mode === 'edit' ? personId ?? 0 : 0,
        ime: formatName(ime),
        prezime: formatName(prezime),
        kratkiOpis: kratkiOpis.trim(),
        slika: photoData ?? undefined,
      };

      if (mode === 'create') {
        let studentId = createdStudentId;
        if (studentId) {
          const updated = await osobaFacade.updateOsoba({ ...person, sifra: studentId });
          if (!updated.success) throw new Error('Student nije pronađen. Promjene nisu spremljene.');
        } else {
          const addedStudent = await osobaFacade.addOsoba(person);
          studentId = addedStudent.data.sifra;
          setCreatedStudentId(studentId);
        }
        if (pendingPhoto) {
          await osobaFacade.setOsobaSlika(studentId, pendingPhoto);
          setPendingPhoto(null);
        }
        if (kolegijId) {
          try {
            await kolegijFacade.dodajStudenta(kolegijId, studentId);
          } catch (error) {
            const details = error instanceof Error && error.message ? ` ${error.message}` : '';
            setMessage(
              `Student je spremljen, ali nije upisan na kolegij. Pokušajte ponovno ili ga naknadno odaberite s popisa.${details}`
            );
            return;
          }
        }
      } else {
        const updated = await osobaFacade.updateOsoba(person);
        if (!updated.success) {
          setMessage('Osoba nije pronađena. Promjene nisu spremljene.');
          return;
        }
        if (pendingPhoto && personId) {
          await osobaFacade.setOsobaSlika(personId, pendingPhoto);
          setPendingPhoto(null);
        }
      }

      returnTo();
    } catch (error) {
      setMessage(
        error instanceof Error && error.message
          ? error.message
          : mode === 'create'
            ? 'Došlo je do pogreške pri dodavanju osobe.'
            : 'Došlo je do pogreške pri ažuriranju osobe.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <View style={styles.loading}>
          <Skeleton style={styles.loadingLine} />
          <Skeleton style={styles.loadingCard} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <ThemedText type="h1">
              {mode === 'create'
                ? kolegijId
                  ? 'Dodaj studenta na kolegij'
                  : 'Dodaj osobu'
                : 'Uredi studenta'}
            </ThemedText>
            <ThemedText themeColor="text.secondary">
              Unesite ime, prezime i JMBAG studenta.
            </ThemedText>

            <Card style={styles.form}>
              <Input
                ref={nameInput}
                label="Ime"
                value={ime}
                error={nameError}
                placeholder="Unesite ime"
                autoCapitalize="words"
                returnKeyType="next"
                onChangeText={(value) => {
                  setIme(value);
                  setNameError('');
                }}
                onSubmitEditing={() => surnameInput.current?.focus()}
              />
              <Input
                ref={surnameInput}
                label="Prezime"
                value={prezime}
                error={surnameError}
                placeholder="Unesite prezime"
                autoCapitalize="words"
                returnKeyType="next"
                onChangeText={(value) => {
                  setPrezime(value);
                  setSurnameError('');
                }}
                onSubmitEditing={() => descriptionInput.current?.focus()}
              />
              <Input
                ref={descriptionInput}
                label="JMBAG"
                value={kratkiOpis}
                error={jmbagError}
                placeholder="Unesite JMBAG studenta"
                style={styles.description}
                onChangeText={(value) => {
                  setKratkiOpis(value);
                  setJmbagError('');
                }}
              />

              <View style={styles.photoSection}>
                <ThemedText type="h3">Fotografija studenta</ThemedText>
                <View style={styles.photoRow}>
                  {getStudentImageUri(pendingPhoto ?? photoData) ? (
                    <Image
                      source={{ uri: getStudentImageUri(pendingPhoto ?? photoData) ?? undefined }}
                      style={styles.studentPhoto}
                      contentFit="cover"
                      accessibilityLabel={`Fotografija studenta ${ime} ${prezime}`}
                    />
                  ) : (
                    <View style={[styles.studentPhoto, styles.photoPlaceholder, { backgroundColor: theme.accent.muted }]}>
                      <ThemedText themeColor="accent.strong" type="h2">+</ThemedText>
                    </View>
                  )}
                  <View style={styles.photoActions}>
                    <Button
                      title="Snimi fotografiju"
                      variant="secondary"
                      onPress={() => {
                        setCameraError('');
                        setCameraReady(false);
                        setCameraVisible(true);
                      }}
                    />
                    {pendingPhoto ? (
                      <ThemedText themeColor="text.secondary" type="caption">
                        Nova fotografija sprema se uz podatke studenta.
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
              </View>

              {mode === 'edit' ? (
                <View style={styles.enrollments}>
                  <View style={styles.enrollmentsHeading}>
                    <ThemedText type="h3">Upisani kolegiji</ThemedText>
                    {!isLoadingKolegiji && !kolegijiError ? (
                      <ThemedText themeColor="text.secondary" type="caption">
                        {kolegiji.length}
                      </ThemedText>
                    ) : null}
                  </View>
                  {isLoadingKolegiji ? (
                    <ThemedText themeColor="text.secondary" type="caption">
                      Učitavanje kolegija…
                    </ThemedText>
                  ) : kolegijiError ? (
                    <View style={styles.enrollmentError}>
                      <ThemedText themeColor="status.error" type="caption">
                        {kolegijiError}
                      </ThemedText>
                      <Button
                        title="Pokušaj ponovno"
                        variant="secondary"
                        onPress={() => {
                          setIsLoadingKolegiji(true);
                          setKolegijiReload((version) => version + 1);
                        }}
                      />
                    </View>
                  ) : kolegiji.length ? (
                    kolegiji.map((kolegij) => (
                      <Pressable
                        key={kolegij.sifra}
                        accessibilityRole="button"
                        accessibilityLabel={`Otvori kolegij ${kolegij.naziv}`}
                        accessibilityHint="Prikazuje detalje kolegija i upisane studente"
                        style={[styles.enrollment, { borderColor: theme.border.subtle }]}
                        onPress={() => {
                          router.push({
                            pathname: '/(stack)/kolegij-detail',
                            params: { sifra: String(kolegij.sifra) },
                          });
                        }}
                      >
                        <View style={styles.enrollmentInfo}>
                          <ThemedText style={styles.enrollmentName}>
                            {kolegij.naziv}
                          </ThemedText>
                          <ThemedText themeColor="text.secondary" type="caption">
                            {kolegij.brojECTS != null ? `${kolegij.brojECTS} ECTS · ` : ''}
                            Početak: {kolegij.datumOd}
                          </ThemedText>
                        </View>
                        <ThemedText themeColor="accent.strong" style={styles.enrollmentArrow}>
                          ›
                        </ThemedText>
                      </Pressable>
                    ))
                  ) : (
                    <ThemedText themeColor="text.secondary" type="caption">
                      Student nije upisan ni na jedan kolegij.
                    </ThemedText>
                  )}
                </View>
              ) : null}

              {message ? (
                <ThemedText
                  accessibilityLiveRegion="polite"
                  themeColor="status.error"
                  type="caption"
                >
                  {message}
                </ThemedText>
              ) : null}

              <View style={styles.actions}>
                <Button
                  title="Nazad"
                  variant="secondary"
                  onPress={returnTo}
                />
                <Button
                  title={
                    mode === 'create'
                      ? createdStudentId && kolegijId
                        ? 'Pokušaj upis ponovno'
                        : createdStudentId
                          ? 'Pokušaj ponovno spremiti'
                          : kolegijId
                            ? 'Dodaj i upiši'
                            : 'Dodaj osobu'
                      : 'Spremi promjene'
                  }
                  loading={isSaving}
                  onPress={handleSave}
                />
              </View>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        visible={cameraVisible}
        animationType="slide"
        onRequestClose={() => setCameraVisible(false)}
      >
        <View style={[styles.cameraScreen, { backgroundColor: theme.background.primary }]}>
          <ThemedText type="h2">Snimite selfie</ThemedText>
          {cameraPermission?.granted ? (
            <CameraView
              ref={cameraRef}
              style={styles.cameraPreview}
              facing="front"
              mirror
              onCameraReady={() => setCameraReady(true)}
              onMountError={(event) => setCameraError(event.message)}
            />
          ) : (
            <View style={styles.permissionMessage}>
              <ThemedText themeColor="text.secondary">
                {cameraPermission
                  ? 'Za snimanje selfie fotografije potrebno je dopustiti pristup kameri.'
                  : 'Provjera dozvole za kameru…'}
              </ThemedText>
              {cameraPermission ? (
                <Button
                  title="Dopusti kameru"
                  onPress={() => {
                    void requestCameraPermission().then((result) => {
                      if (!result.granted) {
                        setCameraError('Dozvola za kameru nije odobrena.');
                      }
                    }).catch((error: unknown) => {
                      setCameraError(
                        error instanceof Error && error.message
                          ? error.message
                          : 'Greška pri traženju dozvole za kameru.'
                      );
                    });
                  }}
                />
              ) : null}
            </View>
          )}
          {cameraError ? (
            <ThemedText accessibilityLiveRegion="polite" themeColor="status.error" type="caption">
              {cameraError}
            </ThemedText>
          ) : null}
          <View style={styles.cameraActions}>
            <Button
              title="Odustani"
              variant="secondary"
              onPress={() => setCameraVisible(false)}
            />
            {cameraPermission?.granted ? (
              <Button
                title="Snimi fotografiju"
                loading={isCapturing}
                disabled={!cameraReady}
                onPress={() => void captureSelfie()}
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.four,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  form: {
    marginTop: Spacing.two,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  description: {
    minHeight: 25,
  },
  photoSection: {
    gap: Spacing.two,
    paddingTop: Spacing.one,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  photoActions: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.one,
  },
  studentPhoto: {
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraScreen: {
    flex: 1,
    padding: Spacing.four,
    paddingTop: Spacing.six,
    gap: Spacing.three,
  },
  cameraPreview: {
    flex: 1,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  permissionMessage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  cameraActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
  enrollments: {
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  enrollmentsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  enrollment: {
    minHeight: 64,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  enrollmentInfo: {
    flex: 1,
    gap: Spacing.one,
  },
  enrollmentName: {
    fontWeight: '700',
  },
  enrollmentArrow: {
    fontSize: 24,
    fontWeight: '700',
  },
  enrollmentError: {
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'flex-end',
  },
  loading: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  loadingLine: {
    width: '60%',
    height: 28,
  },
  loadingCard: {
    height: 280,
  },
});
