import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AnimatedFAB } from '@/components/animatedFAB';
import { ScreenContainer } from '@/components/screen-container';
import { Skeleton, SkeletonCard } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { Kolegij } from '@/models/kolegij';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';
import { kolegijFacade } from '@/services/kolegijFacade';

const PAGE_SIZE = 30;

export default function KolegijListScreen() {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const [kolegiji, setKolegiji] = useState<Kolegij[]>([]);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [screenFocused, setScreenFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedKolegijForDelete, setSelectedKolegijForDelete] = useState<Kolegij | null>(null);
  const nextPage = useRef(0);
  const requestVersion = useRef(0);
  const loadingMoreRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      return () => setScreenFocused(false);
    }, [])
  );

  const loadPage = useCallback(async (page: number, query: string, refresh = false) => {
    if (page > 0 && loadingMoreRef.current) return;
    if (page === 0) {
      requestVersion.current += 1;
      setIsLoading(!refresh);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      setHasMore(true);
      if (!refresh) setKolegiji([]);
    } else {
      loadingMoreRef.current = true;
      setLoadingMore(true);
    }

    const requestId = requestVersion.current;
    if (refresh) setRefreshing(true);
    setListError(null);
    try {
      const result = await kolegijFacade.getKolegijiPage(page, PAGE_SIZE, query, refresh);
      if (requestId !== requestVersion.current) return;
      setKolegiji((previous) => {
        const merged = page === 0
          ? result.data
          : (() => {
              const existingIds = new Set(previous.map((kolegij) => kolegij.sifra));
              return [
                ...previous,
                ...result.data.filter((kolegij) => !existingIds.has(kolegij.sifra)),
              ];
            })();
        return merged.sort((a, b) =>
          (b.brojECTS ?? -1) - (a.brojECTS ?? -1)
          || a.naziv.localeCompare(b.naziv, 'hr')
        );
      });
      setHasMore(!result.last);
      nextPage.current = page + 1;
    } catch {
      if (requestId === requestVersion.current) {
        setListError('Greška pri dohvaćanju kolegija. Pokušajte ponovno.');
      }
    } finally {
      loadingMoreRef.current = false;
      if (requestId === requestVersion.current) {
        setIsLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!screenFocused) return;
    const timeout = setTimeout(() => {
      void loadPage(0, search);
    }, search ? 300 : 0);
    return () => clearTimeout(timeout);
  }, [screenFocused, search, loadPage]);

  const onRefresh = useCallback(async () => {
    await loadPage(0, search, true);
  }, [loadPage, search]);

  const loadMore = useCallback(() => {
    if (hasMore && !isLoading && !loadingMoreRef.current) {
      void loadPage(nextPage.current, search);
    }
  }, [hasMore, isLoading, loadPage, search]);

  const executeDelete = async (sifra: number) => {
    try {
      const deleted = await kolegijFacade.deleteKolegij(sifra);
      if (deleted) await loadPage(0, search, true);
      else setListError('Kolegij nije pronađen i nije obrisan.');
    } catch {
      setListError('Greška pri brisanju kolegija. Pokušajte ponovno.');
    } finally {
      setSelectedKolegijForDelete(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right']}>
      <View style={styles.mainContainer}>
        <View style={[styles.header, { borderBottomColor: theme.border.subtle }]}>
          <ThemedText type="h2">Popis kolegija</ThemedText>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Pretraži naziv kolegija"
            placeholderTextColor={theme.text.secondary}
            accessibilityLabel="Pretraži kolegije"
            accessibilityHint="Filtrira popis prema nazivu kolegija"
            allowFontScaling
            maxFontSizeMultiplier={1.35}
            returnKeyType="search"
            style={[
              styles.searchInput,
              {
                backgroundColor: theme.surface.input,
                borderColor: searchFocused ? theme.border.focus : theme.border.subtle,
                color: theme.text.primary,
                borderWidth: searchFocused ? 2 : 1,
              },
            ]}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Osvježi popis kolegija"
            onPress={() => void onRefresh()}
            style={styles.refreshButton}
          >
            <ThemedText themeColor="accent.strong" type="caption">
              Osvježi podatke
            </ThemedText>
          </Pressable>
        </View>

        <FlatList
          data={kolegiji}
          keyExtractor={(kolegij) => String(kolegij.sifra)}
          renderItem={({ item: kolegij }) => (
            <View style={[styles.card, { backgroundColor: theme.surface.card, borderColor: theme.border.subtle }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Otvori kolegij ${kolegij.naziv}`}
                accessibilityHint="Prikazuje podatke i popis upisanih studenata"
                style={styles.cardContent}
                onPress={() => {
                  router.push({
                    pathname: '/(stack)/kolegij-detail',
                    params: { sifra: String(kolegij.sifra) },
                  });
                }}
              >
                <ThemedText type="h3" numberOfLines={2}>
                  {kolegij.naziv}
                </ThemedText>
                <ThemedText themeColor="text.secondary" type="caption">
                  Šifra: #{kolegij.sifra}
                  {kolegij.brojECTS != null ? ` · ${kolegij.brojECTS} ECTS` : ''}
                </ThemedText>
                <ThemedText themeColor="text.secondary" type="caption">
                  Početak: {kolegij.datumOd}
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Obriši kolegij ${kolegij.naziv}`}
                accessibilityHint="Traži potvrdu prije brisanja"
                hitSlop={6}
                style={[styles.deleteButton, { backgroundColor: theme.status.errorBackground }]}
                onPress={() => setSelectedKolegijForDelete(kolegij)}
              >
                <ThemedText themeColor="status.error" style={styles.deleteText}>
                  ✕
                </ThemedText>
              </Pressable>
            </View>
          )}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={7}
          keyboardShouldPersistTaps="handled"
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              {isLoading ? (
                <View style={styles.skeletonList}>
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </View>
              ) : (
                <ThemedText themeColor="text.secondary" style={styles.emptyText}>
                  Nema pronađenih kolegija.
                </ThemedText>
              )}
            </View>
          }
          ListFooterComponent={
            loadingMore ? <Skeleton style={styles.loadingMore} /> : undefined
          }
        />

        <AnimatedFAB href="/(stack)/kolegij-add" text="Dodaj kolegij" icon="+" />

        <Modal
          transparent
          visible={!!selectedKolegijForDelete}
          animationType={reduceMotion ? 'none' : 'fade'}
          onRequestClose={() => setSelectedKolegijForDelete(null)}
        >
          <View style={[styles.modalOverlay, { backgroundColor: theme.overlay.modal }]}>
            <View
              style={[styles.modalContent, { backgroundColor: theme.surface.modal }]}
              accessibilityViewIsModal
            >
              <ThemedText accessibilityRole="header" type="h3">
                Potvrda brisanja
              </ThemedText>
              <ThemedText themeColor="text.secondary">
                Jeste li sigurni da želite obrisati kolegij{' '}
                <ThemedText style={styles.bold}>
                  {selectedKolegijForDelete?.naziv}
                </ThemedText>
                ? Ova radnja se ne može poništiti.
              </ThemedText>
              <View style={styles.modalActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Odustani od brisanja"
                  style={[styles.modalButton, { borderColor: theme.border.subtle }]}
                  onPress={() => setSelectedKolegijForDelete(null)}
                >
                  <ThemedText>Odustani</ThemedText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Potvrdi brisanje kolegija"
                  style={[
                    styles.modalButton,
                    { backgroundColor: theme.status.errorBackground, borderColor: theme.status.error },
                  ]}
                  onPress={() => {
                    if (!selectedKolegijForDelete) return;
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
                      .catch((error: unknown) => {
                        console.warn('Haptic feedback is unavailable.', error);
                      });
                    void executeDelete(selectedKolegijForDelete.sifra);
                  }}
                >
                  <ThemedText themeColor="status.error" style={styles.bold}>
                    Obriši
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  header: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: Spacing.four,
    gap: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  refreshButton: {
    alignSelf: 'flex-end',
    minHeight: 32,
    justifyContent: 'center',
  },
  list: {
    alignSelf: 'center',
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  listContent: {
    flexGrow: 1,
    gap: Spacing.two,
    padding: Spacing.four,
    paddingBottom: 120,
  },
  card: {
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 16,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  cardContent: {
    flex: 1,
    gap: Spacing.one,
    justifyContent: 'center',
    minHeight: 64,
  },
  deleteButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: Spacing.four,
  },
  emptyText: {
    textAlign: 'center',
  },
  skeletonList: {
    gap: Spacing.two,
  },
  loadingMore: {
    alignSelf: 'center',
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  modalContent: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 20,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  modalButton: {
    minWidth: 96,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
  },
  bold: {
    fontWeight: '700',
  },
});
