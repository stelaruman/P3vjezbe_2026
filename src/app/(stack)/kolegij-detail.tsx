import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/button';
import { ScreenContainer } from '@/components/screen-container';
import { Skeleton, SkeletonCard } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { Kolegij, KolegijStudent } from '@/models/kolegij';
import type { Osoba } from '@/models/osoba';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';
import { kolegijFacade } from '@/services/kolegijFacade';
import { osobaFacade } from '@/services/osobaFacade';
import { getStudentImageUri } from '@/utils/studentImage';

export default function KolegijDetailScreen() {
  const { sifra } = useLocalSearchParams<{ sifra?: string }>();
  const kolegijId = sifra ? Number(sifra) : undefined;
  const router = useRouter();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [kolegij, setKolegij] = useState<Kolegij | null>(null);
  const [studenti, setStudenti] = useState<KolegijStudent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<Osoba[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [modalError, setModalError] = useState('');
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [addingStudentId, setAddingStudentId] = useState<number | null>(null);
  const [selectedStudentForRemoval, setSelectedStudentForRemoval] =
    useState<KolegijStudent | null>(null);
  const requestVersion = useRef(0);

  const loadData = useCallback(async (refresh = false) => {
    if (!kolegijId || !Number.isInteger(kolegijId) || kolegijId <= 0) {
      setListError('Kolegij nije pronađen.');
      setIsLoading(false);
      return;
    }

    const requestId = ++requestVersion.current;
    setListError('');
    if (refresh) setRefreshing(true);
    else setIsLoading(true);
    try {
      const [course, students] = await Promise.all([
        kolegijFacade.getKolegijBySifra(kolegijId),
        kolegijFacade.getStudenti(kolegijId),
      ]);
      if (requestId !== requestVersion.current) return;
      if (!course) {
        setListError('Kolegij nije pronađen.');
        return;
      }
      setKolegij(course);
      setStudenti(
        [...students].sort((a, b) =>
          a.prezime.localeCompare(b.prezime, 'hr')
          || a.ime.localeCompare(b.ime, 'hr')
        )
      );
    } catch {
      if (requestId === requestVersion.current) {
        setListError('Greška pri dohvaćanju kolegija i studenata. Pokušajte ponovno.');
      }
    } finally {
      if (requestId === requestVersion.current) {
        setIsLoading(false);
        setRefreshing(false);
      }
    }
  }, [kolegijId]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
      return () => {
        requestVersion.current += 1;
      };
    }, [loadData])
  );

  useEffect(() => {
    if (!showAddModal) return;

    let active = true;
    osobaFacade.getOsobe()
      .then(({ data }) => {
        if (active) setAvailableStudents(data);
      })
      .catch(() => {
        if (active) setModalError('Greška pri dohvaćanju studenata. Pokušajte ponovno.');
      })
      .finally(() => {
        if (active) setIsLoadingCandidates(false);
      });

    return () => {
      active = false;
    };
  }, [showAddModal]);

  const enrolledIds = useMemo(
    () => new Set(studenti.map((student) => student.sifra)),
    [studenti]
  );
  const candidates = useMemo(() => {
    const query = studentSearch.trim().toLocaleLowerCase();
    return availableStudents.filter((student) => {
      if (enrolledIds.has(student.sifra)) return false;
      if (!query) return true;
      return `${student.ime} ${student.prezime} ${student.kratkiOpis ?? ''}`
        .toLocaleLowerCase()
        .includes(query);
    });
  }, [availableStudents, enrolledIds, studentSearch]);

  const addStudent = async (studentId: number) => {
    if (!kolegijId) return;
    setAddingStudentId(studentId);
    setModalError('');
    try {
      await kolegijFacade.dodajStudenta(kolegijId, studentId);
      setAvailableStudents((previous) =>
        previous.filter((student) => student.sifra !== studentId)
      );
      setShowAddModal(false);
      setStudentSearch('');
      await loadData(true);
    } catch (error) {
      setModalError(
        error instanceof Error && error.message
          ? error.message
          : 'Greška pri upisu studenta na kolegij.'
      );
    } finally {
      setAddingStudentId(null);
    }
  };

  const removeStudent = async () => {
    if (!kolegijId || !selectedStudentForRemoval) return;
    const student = selectedStudentForRemoval;
    setListError('');
    try {
      await kolegijFacade.ukloniStudenta(kolegijId, student.sifra);
      setSelectedStudentForRemoval(null);
      await loadData(true);
    } catch (error) {
      setListError(
        error instanceof Error && error.message
          ? error.message
          : 'Greška pri uklanjanju studenta s kolegija.'
      );
      setSelectedStudentForRemoval(null);
    }
  };

  const openAddModal = () => {
    setModalError('');
    setIsLoadingCandidates(true);
    setShowAddModal(true);
  };

  if (isLoading && !kolegij) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <View style={styles.loading}>
          <Skeleton style={styles.loadingLine} />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['left', 'right', 'bottom']}>
      <View style={styles.container}>
        <FlatList
          data={studenti}
          keyExtractor={(student) => String(student.sifra)}
          refreshing={refreshing}
          onRefresh={() => void loadData(true)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.header}>
              {kolegij ? (
                <>
                  <ThemedText type="h1">{kolegij.naziv}</ThemedText>
                  <ThemedText themeColor="text.secondary">
                    Šifra: #{kolegij.sifra}
                    {kolegij.brojECTS != null ? ` · ${kolegij.brojECTS} ECTS` : ''}
                  </ThemedText>
                  <ThemedText themeColor="text.secondary">
                    Početak: {kolegij.datumOd}
                  </ThemedText>
                  <Button
                    title="Uredi kolegij"
                    variant="secondary"
                    onPress={() => {
                      router.push({
                        pathname: '/(stack)/kolegij-edit',
                        params: { sifra: String(kolegij.sifra) },
                      });
                    }}
                  />
                </>
              ) : null}
              <View style={styles.studentsHeading}>
                <ThemedText type="h2">Studenti</ThemedText>
                <ThemedText themeColor="text.secondary" type="caption">
                  {studenti.length} upisanih
                </ThemedText>
              </View>
              <ThemedText themeColor="text.secondary" type="caption">
                Uređivanje mijenja profil studenta, a uklanjanje ga samo ispisuje s ovog kolegija.
              </ThemedText>
              <Button
                title="Dodaj studenta"
                onPress={openAddModal}
                disabled={!kolegij}
              />
              {listError ? (
                <ThemedText
                  accessibilityLiveRegion="polite"
                  themeColor="status.error"
                  type="caption"
                >
                  {listError}
                </ThemedText>
              ) : null}
            </View>
          }
          renderItem={({ item: student }) => (
            <View style={[styles.studentCard, { backgroundColor: theme.surface.card, borderColor: theme.border.subtle }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Uredi studenta ${student.ime} ${student.prezime}`}
                accessibilityHint="Otvara obrazac za pregled i uređivanje podataka studenta"
                style={styles.studentPressable}
                onPress={() => {
                  if (!kolegijId) return;
                  router.push({
                    pathname: '/(stack)/osoba-edit',
                    params: {
                      sifra: String(student.sifra),
                      kolegijSifra: String(kolegijId),
                    },
                  });
                }}
              >
                {getStudentImageUri(student.slika) ? (
                  <Image
                    source={{ uri: getStudentImageUri(student.slika) ?? undefined }}
                    style={styles.studentAvatar}
                    contentFit="cover"
                    accessible={false}
                  />
                ) : (
                  <View style={[styles.studentAvatar, styles.studentAvatarFallback, { backgroundColor: theme.accent.muted }]}>
                    <ThemedText themeColor="accent.strong" type="h3">
                      {`${student.ime[0] ?? ''}${student.prezime[0] ?? ''}`.toUpperCase()}
                    </ThemedText>
                  </View>
                )}
                <View style={styles.studentInfo}>
                  <ThemedText type="h3" numberOfLines={2}>
                    {student.ime} {student.prezime}
                  </ThemedText>
                  <ThemedText themeColor="text.secondary" type="caption">
                    Šifra: #{student.sifra} · JMBAG: {student.jmbag}
                  </ThemedText>
                  {student.datumDodavanja ? (
                    <ThemedText themeColor="text.secondary" type="caption">
                      Upisan: {new Date(student.datumDodavanja).toLocaleDateString()}
                    </ThemedText>
                  ) : null}
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ukloni ${student.ime} ${student.prezime} s kolegija`}
                accessibilityHint="Uklanja upis na ovaj kolegij, ali ne briše studenta"
                hitSlop={6}
                style={[styles.removeButton, { backgroundColor: theme.status.errorBackground }]}
                onPress={() => setSelectedStudentForRemoval(student)}
              >
                <ThemedText themeColor="status.error" style={styles.removeText}>
                  ✕
                </ThemedText>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            !isLoading ? (
              <ThemedText themeColor="text.secondary" style={styles.emptyText}>
                Nema upisanih studenata.
              </ThemedText>
            ) : undefined
          }
          ListFooterComponent={
            <View style={styles.listFooter}>
              {refreshing ? <Skeleton style={styles.loadingMore} /> : null}
              <Button
                title="Nazad"
                variant="secondary"
                onPress={() => router.replace('/kolegij-list')}
              />
            </View>
          }
        />
      </View>

      <Modal
        transparent
        visible={showAddModal}
        animationType={reduceMotion ? 'none' : 'slide'}
        onRequestClose={() => {
          setShowAddModal(false);
          setStudentSearch('');
        }}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay.modal }]}>
          <View
            style={[styles.pickerModal, { backgroundColor: theme.surface.modal }]}
            accessibilityViewIsModal
          >
            <ThemedText accessibilityRole="header" type="h2">
              Dodaj studenta
            </ThemedText>
            <ThemedText themeColor="text.secondary" type="caption">
              Odaberite postojećeg studenta za upis na ovaj kolegij ili kreirajte novog.
            </ThemedText>
            <TextInput
              value={studentSearch}
              onChangeText={setStudentSearch}
              placeholder="Pretraži studente"
              placeholderTextColor={theme.text.secondary}
              accessibilityLabel="Pretraži studente za upis"
              returnKeyType="search"
              style={[
                styles.searchInput,
                {
                  backgroundColor: theme.surface.input,
                  borderColor: theme.border.subtle,
                  color: theme.text.primary,
                },
              ]}
            />
            {modalError ? (
              <ThemedText
                accessibilityLiveRegion="polite"
                themeColor="status.error"
                type="caption"
              >
                {modalError}
              </ThemedText>
            ) : null}
            <Button
              title="Kreiraj novog studenta"
              variant="secondary"
              onPress={() => {
                if (!kolegijId) return;
                setShowAddModal(false);
                router.push({
                  pathname: '/(stack)/osoba-add',
                  params: { kolegijSifra: String(kolegijId) },
                });
              }}
            />
            <FlatList
              data={candidates}
              keyExtractor={(student) => String(student.sifra)}
              keyboardShouldPersistTaps="handled"
              style={styles.candidateList}
              renderItem={({ item: student }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Upiši ${student.ime} ${student.prezime}`}
                  accessibilityState={{ disabled: addingStudentId === student.sifra }}
                  disabled={addingStudentId !== null}
                  style={[
                    styles.candidateRow,
                    { borderBottomColor: theme.border.subtle },
                  ]}
                  onPress={() => void addStudent(student.sifra)}
                >
                  {getStudentImageUri(student.slika) ? (
                    <Image
                      source={{ uri: getStudentImageUri(student.slika) ?? undefined }}
                      style={styles.candidateAvatar}
                      contentFit="cover"
                      accessible={false}
                    />
                  ) : null}
                  <View style={styles.candidateInfo}>
                    <ThemedText type="h3">
                      {student.ime} {student.prezime}
                    </ThemedText>
                    <ThemedText themeColor="text.secondary" type="caption">
                      JMBAG: {student.kratkiOpis || 'Nije naveden'}
                    </ThemedText>
                  </View>
                  <ThemedText themeColor="accent.strong" type="caption">
                    {addingStudentId === student.sifra ? 'Upisuje…' : 'Upiši'}
                  </ThemedText>
                </Pressable>
              )}
              ListEmptyComponent={
                <ThemedText themeColor="text.secondary" style={styles.emptyCandidates}>
                  {isLoadingCandidates
                    ? 'Učitavanje studenata…'
                    : 'Nema dostupnih studenata za upis.'}
                </ThemedText>
              }
            />
            <Button
              title="Zatvori"
              variant="secondary"
              onPress={() => {
                setShowAddModal(false);
                setStudentSearch('');
              }}
            />
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        visible={!!selectedStudentForRemoval}
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setSelectedStudentForRemoval(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay.modal }]}>
          <View
            style={[styles.confirmModal, { backgroundColor: theme.surface.modal }]}
            accessibilityViewIsModal
          >
            <ThemedText accessibilityRole="header" type="h3">
              Ukloni studenta s kolegija?
            </ThemedText>
            <ThemedText themeColor="text.secondary">
              {selectedStudentForRemoval?.ime} {selectedStudentForRemoval?.prezime} bit će uklonjen
              samo s ovog kolegija. Njegov studentski zapis ostaje sačuvan.
            </ThemedText>
            <View style={styles.modalActions}>
              <Button
                title="Odustani"
                variant="secondary"
                onPress={() => setSelectedStudentForRemoval(null)}
              />
              <Button
                title="Ukloni s kolegija"
                variant="danger"
                onPress={() => {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
                    .catch((error: unknown) => {
                      console.warn('Haptic feedback is unavailable.', error);
                    });
                  void removeStudent();
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  loadingLine: {
    width: '65%',
    height: 32,
  },
  listContent: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.two,
  },
  header: {
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  studentsHeading: {
    marginTop: Spacing.three,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  studentCard: {
    minHeight: 92,
    borderWidth: 1,
    borderRadius: 16,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  studentInfo: {
    flex: 1,
    minHeight: 60,
    justifyContent: 'center',
    gap: Spacing.one,
  },
  studentPressable: {
    flex: 1,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  studentAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  studentAvatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: Spacing.five,
  },
  loadingMore: {
    alignSelf: 'center',
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  listFooter: {
    gap: Spacing.two,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  pickerModal: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    borderRadius: 20,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  confirmModal: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 20,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  searchInput: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  candidateList: {
    minHeight: 120,
    flexGrow: 0,
  },
  candidateRow: {
    minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  candidateInfo: {
    flex: 1,
    gap: Spacing.one,
  },
  candidateAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  emptyCandidates: {
    textAlign: 'center',
    paddingVertical: Spacing.four,
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
});
