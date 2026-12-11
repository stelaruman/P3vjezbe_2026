import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebBadge } from '@/components/web-badge';
import { Skeleton, SkeletonCard } from '@/components/skeleton';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

import { AnimatedFAB } from '@/components/animatedFAB';
import osobeJson from '@/data/osobe.json';
import { Osoba } from '@/models/osoba';
import { osobaFacade } from '@/services/osobaFacade';
import { getStudentImageUri } from '@/utils/studentImage';

export default function TabTwoScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const router = useRouter();

  const [osobe, setOsobe] = useState<Osoba[]>([]);
  const [izvor, setIzvor] = useState<string>('');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [screenFocused, setScreenFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedOsobaForDelete, setSelectedOsobaForDelete] = useState<Osoba | null>(null);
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
      if (!refresh) setOsobe([]);
    } else {
      loadingMoreRef.current = true;
      setLoadingMore(true);
    }

    const requestId = requestVersion.current;
    if (refresh) setRefreshing(true);
    setListError(null);
    try {
      const result = await osobaFacade.getOsobePage(page, 30, query, refresh);
      if (requestId !== requestVersion.current) return;
      setOsobe((previous) => {
        const merged = page === 0
          ? result.data
          : (() => {
              const existingIds = new Set(previous.map((osoba) => osoba.sifra));
              return [
                ...previous,
                ...result.data.filter((osoba) => !existingIds.has(osoba.sifra)),
              ];
            })();
        return merged.sort((a, b) =>
          a.prezime.localeCompare(b.prezime, 'hr')
          || a.ime.localeCompare(b.ime, 'hr')
        );
      });
      setIzvor('api');
      setHasMore(!result.last);
      nextPage.current = page + 1;
    } catch {
      if (requestId === requestVersion.current) {
        setListError('Greška pri dohvaćanju osoba. Pokušajte ponovno.');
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

  const handleRestoreFromJSONWeb = async () => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.localStorage.setItem('osobe', JSON.stringify(osobeJson));
        await loadPage(0, search, true);
      }
    } catch {
      setListError('Greška pri spremanju podataka.');
    }
  };

  const handleRestoreFromJSONMemorija = async () => {
    try {
      await osobaFacade.reloadDataFromJSON();
      await loadPage(0, search, true);
    } catch {
      setListError('Greška pri učitavanju podataka.');
    }
  };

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
      const odgovor = await osobaFacade.deleteOsoba(sifra);
      if (odgovor) {
        await loadPage(0, search, true);
      }
    } catch {
      setListError('Greška pri brisanju osobe. Pokušajte ponovno.');
    } finally {
      setSelectedOsobaForDelete(null);
    }
  };

  const contentPlatformStyle = Platform.select({
    android: {
      paddingBottom: insets.bottom + 80,
      paddingLeft: insets.left + Spacing.four,
      paddingRight: insets.right + Spacing.four,
    },
    web: {
      paddingBottom: Spacing.six,
      paddingHorizontal: Spacing.four,
    },
    ios: {
      paddingBottom: insets.bottom + 80,
      paddingLeft: insets.left + Spacing.four,
      paddingRight: insets.right + Spacing.four,
    },
  });

  return (
    <View style={[styles.mainContainer, { backgroundColor: theme.background.primary }]}>
      <ThemedView
        style={[
          styles.container,
          styles.listHeader,
          {
            paddingTop: insets.top,
            paddingLeft: insets.left + Spacing.four,
            paddingRight: insets.right + Spacing.four,
          },
        ]}
      >
        <View style={styles.titleContainer}>
          <ThemedText type="subtitle" style={styles.headerTitle}>
            Popis osoba
          </ThemedText>

          <View style={styles.headerRightActions}>
            {izvor ? (
              <View style={[styles.badgeContainer, { backgroundColor: theme.accent.muted }]}>
                <ThemedText themeColor="accent.strong" style={styles.badgeText}>
                  Izvor: {izvor}
                </ThemedText>
              </View>
            ) : null}

            {osobe.length === 0 && !isLoading && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Učitaj osobe iz JSON datoteke"
                accessibilityHint="Vraća početni popis osoba"
                style={[
                  styles.restoreButton,
                  {
                    backgroundColor: theme.status.successBackground,
                    borderColor: theme.status.success,
                  },
                ]}
                onPress={Platform.OS === 'web' ? handleRestoreFromJSONWeb : handleRestoreFromJSONMemorija}
              >
                <ThemedText themeColor="status.success" style={styles.restoreButtonText}>
                  Učitaj iz JSON
                </ThemedText>
              </Pressable>
            )}

            {Platform.OS === 'web' && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Osvježi popis osoba"
                style={[
                  styles.restoreButton,
                  {
                    backgroundColor: theme.status.successBackground,
                    borderColor: theme.status.success,
                  },
                ]}
                onPress={onRefresh}
              >
                <ThemedText themeColor="status.success" style={styles.restoreButtonText}>
                  Osvježi podatke
                </ThemedText>
              </Pressable>
            )}
          </View>
        </View>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Pretraži ime ili prezime"
          placeholderTextColor={theme.text.secondary}
          accessibilityLabel="Pretraži osobe"
          accessibilityHint="Filtrira popis prema imenu ili prezimenu"
          allowFontScaling
          maxFontSizeMultiplier={1.35}
          returnKeyType="search"
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.surface.input,
              borderColor: searchFocused ? theme.border.focus : theme.border.subtle,
              borderWidth: searchFocused ? 2 : 1,
              color: theme.text.primary,
            },
          ]}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
        {listError ? (
          <ThemedText
            accessibilityLiveRegion="polite"
            themeColor="status.error"
            style={styles.errorText}
          >
            {listError}
          </ThemedText>
        ) : null}
      </ThemedView>

      <FlatList
        data={osobe}
        keyExtractor={(osoba) => String(osoba.sifra)}
        renderItem={({ item: osoba }) => {
          const inicijali = `${osoba.ime?.[0] || ''}${osoba.prezime?.[0] || ''}`.toUpperCase();

          return (
            <View style={[styles.cardWrapper, { shadowColor: theme.text.primary }]}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface.card, borderColor: theme.border.subtle },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Uredi osobu ${osoba.ime} ${osoba.prezime}`}
                  accessibilityHint="Otvara obrazac za uređivanje"
                  style={styles.cardPressable}
                  onPress={() => {
                    router.push({
                      pathname: '/(stack)/osoba-edit',
                      params: { sifra: osoba.sifra },
                    });
                  }}
                >
                  {getStudentImageUri(osoba.slika) ? (
                    <Image
                      source={{ uri: getStudentImageUri(osoba.slika) ?? undefined }}
                      style={styles.avatar}
                      contentFit="cover"
                      accessible={false}
                    />
                  ) : (
                    <View
                      accessible={false}
                      style={[styles.avatar, { backgroundColor: theme.accent.muted }]}
                    >
                      <ThemedText accessible={false} themeColor="accent.strong" style={styles.avatarText}>
                        {inicijali}
                      </ThemedText>
                    </View>
                  )}

                  <View accessible={false} style={styles.cardInfo}>
                    <ThemedText accessible={false} style={styles.nameText} numberOfLines={2}>
                      {osoba.ime} {osoba.prezime}
                    </ThemedText>
                    <ThemedText
                      accessible={false}
                      type="metric"
                      themeColor="text.secondary"
                      style={styles.subText}
                    >
                      Šifra: #{osoba.sifra}
                    </ThemedText>
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Obriši osobu ${osoba.ime} ${osoba.prezime}`}
                  accessibilityHint="Traži potvrdu prije brisanja"
                  hitSlop={4}
                  style={[styles.deleteButton, { backgroundColor: theme.status.errorBackground }]}
                  onPress={(event) => {
                    event.stopPropagation();
                    setSelectedOsobaForDelete(osoba);
                  }}
                >
                  <ThemedText
                    accessible={false}
                    themeColor="status.error"
                    style={styles.deleteIconText}
                  >
                    ✕
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          );
        }}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.contentContainer, contentPlatformStyle]}
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshing={refreshing}
        onRefresh={onRefresh}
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
                Nema pronađenih osoba.
              </ThemedText>
            )}
          </View>
        }
        ListFooterComponent={
          <View style={styles.listFooter}>
            {loadingMore ? <Skeleton style={styles.loadingMore} /> : null}
            {Platform.OS === 'web' ? <WebBadge /> : null}
          </View>
        }
      />

      <AnimatedFAB href="/osoba-add" text="Dodaj osobu" icon="+" />

      <Modal
        transparent
        visible={!!selectedOsobaForDelete}
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setSelectedOsobaForDelete(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay.modal }]}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: theme.surface.modal },
            ]}
            accessibilityViewIsModal
          >
            <View style={[styles.modalIconContainer, { backgroundColor: theme.status.warningBackground }]}>
              <ThemedText accessible={false} style={styles.modalIcon}>⚠️</ThemedText>
            </View>

            <ThemedText accessibilityRole="header" style={styles.modalTitle}>
              Potvrda brisanja
            </ThemedText>
            
            <ThemedText themeColor="text.secondary" style={styles.modalMessage}>
              Jeste li sigurni da želite obrisati osobu{' '}
              <ThemedText style={{ fontWeight: 'bold' }}>
                {selectedOsobaForDelete?.ime} {selectedOsobaForDelete?.prezime}
              </ThemedText>
              ? Ova radnja se ne može poništiti.
            </ThemedText>

            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Odustani od brisanja"
                style={[
                  styles.modalButton,
                  { backgroundColor: theme.background.primary, borderColor: theme.border.subtle },
                ]}
                onPress={() => setSelectedOsobaForDelete(null)}
              >
                <ThemedText style={styles.cancelButtonText}>Odustani</ThemedText>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Potvrdi brisanje osobe"
                style={[
                  styles.modalButton,
                  { backgroundColor: theme.status.errorBackground, borderColor: theme.status.error },
                ]}
                onPress={() => {
                  if (selectedOsobaForDelete) {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
                      .catch((error: unknown) => {
                        console.warn('Haptic feedback is unavailable.', error);
                      });
                    executeDelete(selectedOsobaForDelete.sifra);
                  }
                }}
              >
                <ThemedText themeColor="status.error" style={styles.confirmButtonText}>
                  Obriši
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    position: 'relative',
  },
  scrollView: {
    alignSelf: 'center',
    flex: 1,
    maxWidth: MaxContentWidth,
    width: '100%',
  },
  contentContainer: {
    flexGrow: 1,
    alignItems: 'stretch',
    width: '100%',
  },
  container: {
    maxWidth: MaxContentWidth,
    width: '100%',
    paddingHorizontal: Spacing.four,
  },
  listHeader: {
    alignSelf: 'center',
    paddingTop: Spacing.four,
  },
  titleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  badgeContainer: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  restoreButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    minHeight: 48,
    minWidth: 48,
    borderWidth: 1,
    justifyContent: 'center',
    borderRadius: 12,
  },
  restoreButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardWrapper: {
    alignSelf: 'stretch',
    width: '100%',
    marginBottom: Spacing.three,
    borderRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  searchInput: {
    width: '100%',
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    marginBottom: Spacing.three,
  },
  errorText: {
    marginBottom: Spacing.three,
  },
  listFooter: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.four,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minHeight: 48,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.three,
  },
  avatarText: {
    fontWeight: '700',
    fontSize: 16,
  },
  cardInfo: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    justifyContent: 'center',
  },
  nameText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
    flexShrink: 1,
    minWidth: 0,
  },
  subText: {
    fontSize: 12,
    marginTop: 2,
  },
  deleteButton: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Spacing.two,
  },
  deleteIconText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyContainer: {
    paddingVertical: Spacing.six,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
  skeletonList: {
    width: '100%',
  },
  loadingMore: {
    width: 120,
    height: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: Spacing.five,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  modalIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  modalIcon: {
    fontSize: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  modalMessage: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.five,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.three,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontWeight: '600',
    fontSize: 14,
  },
  confirmButtonText: {
    fontWeight: '600',
    fontSize: 14,
  },
});