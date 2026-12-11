import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { kolegijFacade } from '@/services/kolegijFacade';

const MONTHS = [
  'Siječanj',
  'Veljača',
  'Ožujak',
  'Travanj',
  'Svibanj',
  'Lipanj',
  'Srpanj',
  'Kolovoz',
  'Rujan',
  'Listopad',
  'Studeni',
  'Prosinac',
];
const WEEKDAYS = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned'];

interface KolegijFormProps {
  mode: 'create' | 'edit';
  kolegijId?: number;
}

function parseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return isValidDate(value) ? date : null;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCalendarDays(month: Date): (Date | null)[] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDayOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;

  return Array.from({ length: totalCells }, (_, index) => {
    const day = index - firstDayOffset + 1;
    return day > 0 && day <= daysInMonth ? new Date(year, monthIndex, day) : null;
  });
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.getFullYear() === year
    && date.getMonth() === month
    && date.getDate() === day;
}

export function KolegijForm({ mode, kolegijId }: KolegijFormProps) {
  const router = useRouter();
  const theme = useTheme();
  const nazivInput = useRef<TextInputInstance>(null);
  const ectsInput = useRef<TextInputInstance>(null);
  const [naziv, setNaziv] = useState('');
  const [brojECTS, setBrojECTS] = useState('');
  const [datumOd, setDatumOd] = useState('');
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [message, setMessage] = useState(
    mode === 'edit' && !kolegijId ? 'Kolegij nije pronađen.' : ''
  );
  const [isLoading, setIsLoading] = useState(mode === 'edit' && !!kolegijId);
  const [isSaving, setIsSaving] = useState(false);
  const calendarDays = useMemo(() => getCalendarDays(calendarMonth), [calendarMonth]);
  const selectedDate = parseDate(datumOd);
  const today = formatDate(new Date());

  const openCalendar = () => {
    setCalendarMonth(parseDate(datumOd) ?? new Date());
    setIsCalendarVisible(true);
  };

  const selectDate = (date: Date) => {
    setDatumOd(formatDate(date));
    setMessage('');
    setIsCalendarVisible(false);
  };

  useEffect(() => {
    if (mode !== 'edit' || !kolegijId) return;

    let active = true;
    kolegijFacade.getKolegijBySifra(kolegijId)
      .then((kolegij) => {
        if (!active) return;
        if (!kolegij) {
          setMessage('Kolegij nije pronađen.');
          return;
        }
        setNaziv(kolegij.naziv);
        setBrojECTS(kolegij.brojECTS == null ? '' : String(kolegij.brojECTS));
        setDatumOd(kolegij.datumOd);
      })
      .catch(() => {
        if (active) setMessage('Greška pri učitavanju kolegija. Pokušajte ponovno.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode, kolegijId]);

  const handleSave = async () => {
    Keyboard.dismiss();
    setMessage('');

    if (!naziv.trim()) {
      setMessage('Unesite naziv kolegija.');
      nazivInput.current?.focus();
      return;
    }
    if (brojECTS && (!/^\d+$/.test(brojECTS) || Number(brojECTS) < 1 || Number(brojECTS) > 60)) {
      setMessage('Broj ECTS bodova mora biti cijeli broj od 1 do 60.');
      ectsInput.current?.focus();
      return;
    }
    if (!datumOd.trim()) {
      setMessage('Unesite datum početka kolegija.');
      openCalendar();
      return;
    }
    if (!isValidDate(datumOd.trim())) {
      setMessage('Odaberite ispravan datum početka kolegija.');
      openCalendar();
      return;
    }

    setIsSaving(true);
    try {
      const kolegij = {
        naziv: naziv.trim(),
        ...(brojECTS ? { brojECTS: Number(brojECTS) } : {}),
        datumOd: datumOd.trim(),
      };

      if (mode === 'create') {
        await kolegijFacade.addKolegij(kolegij);
      } else {
        if (!kolegijId || !(await kolegijFacade.updateKolegij(kolegijId, kolegij))) {
          setMessage('Kolegij nije pronađen. Promjene nisu spremljene.');
          return;
        }
      }

      router.replace('/kolegij-list');
    } catch (error) {
      setMessage(
        error instanceof Error && error.message
          ? error.message
          : mode === 'create'
            ? 'Došlo je do pogreške pri dodavanju kolegija.'
            : 'Došlo je do pogreške pri ažuriranju kolegija.'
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
              {mode === 'create' ? 'Dodaj kolegij' : 'Uredi kolegij'}
            </ThemedText>
            <ThemedText themeColor="text.secondary">
              Unesite naziv i datum početka kolegija. ECTS bodovi nisu obavezni.
            </ThemedText>

            <Card style={styles.form}>
              <Input
                ref={nazivInput}
                label="Naziv kolegija"
                value={naziv}
                placeholder="Unesite naziv"
                autoCapitalize="words"
                returnKeyType="next"
                onChangeText={setNaziv}
                onSubmitEditing={() => ectsInput.current?.focus()}
              />
              <Input
                ref={ectsInput}
                label="Broj ECTS bodova (neobavezno)"
                value={brojECTS}
                placeholder="Npr. 6"
                keyboardType="number-pad"
                returnKeyType="next"
                onChangeText={setBrojECTS}
                onSubmitEditing={openCalendar}
              />
              <View style={styles.dateFieldContainer}>
                <ThemedText style={styles.dateLabel}>Datum početka</ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    datumOd ? `Datum početka, ${datumOd}. Otvori kalendar.` : 'Odaberi datum početka'
                  }
                  accessibilityHint="Otvara kalendar za odabir datuma"
                  style={[
                    styles.dateField,
                    {
                      backgroundColor: theme.surface.input,
                      borderColor: theme.border.subtle,
                    },
                  ]}
                  onPress={openCalendar}
                >
                  <ThemedText themeColor={datumOd ? 'text.primary' : 'text.secondary'}>
                    {datumOd || 'Odaberite datum'}
                  </ThemedText>
                  <ThemedText themeColor="accent.strong" style={styles.calendarIcon}>
                    ▦
                  </ThemedText>
                </Pressable>
              </View>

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
                  onPress={() => router.replace('/kolegij-list')}
                />
                <Button
                  title={mode === 'create' ? 'Dodaj kolegij' : 'Spremi promjene'}
                  loading={isSaving}
                  onPress={() => void handleSave()}
                />
              </View>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        transparent
        visible={isCalendarVisible}
        animationType="fade"
        onRequestClose={() => setIsCalendarVisible(false)}
      >
        <View style={[styles.calendarOverlay, { backgroundColor: theme.overlay.modal }]}>
          <View
            style={[styles.calendarModal, { backgroundColor: theme.surface.modal }]}
            accessibilityViewIsModal
          >
            <ThemedText accessibilityRole="header" type="h2">
              Odaberite datum
            </ThemedText>
            <View style={styles.monthNavigation}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Prethodni mjesec"
                hitSlop={8}
                style={[styles.monthButton, { borderColor: theme.border.subtle }]}
                onPress={() => setCalendarMonth((month) =>
                  new Date(month.getFullYear(), month.getMonth() - 1, 1)
                )}
              >
                <ThemedText themeColor="accent.strong" style={styles.monthArrow}>‹</ThemedText>
              </Pressable>
              <ThemedText type="h3">
                {MONTHS[calendarMonth.getMonth()]} {calendarMonth.getFullYear()}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sljedeći mjesec"
                hitSlop={8}
                style={[styles.monthButton, { borderColor: theme.border.subtle }]}
                onPress={() => setCalendarMonth((month) =>
                  new Date(month.getFullYear(), month.getMonth() + 1, 1)
                )}
              >
                <ThemedText themeColor="accent.strong" style={styles.monthArrow}>›</ThemedText>
              </Pressable>
            </View>
            <View style={styles.calendarGrid}>
              {WEEKDAYS.map((weekday) => (
                <View key={weekday} style={styles.calendarCell}>
                  <ThemedText
                    themeColor="text.secondary"
                    type="caption"
                    style={styles.weekdayText}
                  >
                    {weekday}
                  </ThemedText>
                </View>
              ))}
              {calendarDays.map((date, index) => {
                if (!date) {
                  return <View key={`empty-${index}`} style={styles.calendarCell} />;
                }

                const dateValue = formatDate(date);
                const isSelected = selectedDate !== null && dateValue === datumOd;
                const isToday = dateValue === today;
                return (
                  <View key={dateValue} style={styles.calendarCell}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={date.toLocaleDateString('hr-HR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.dayButton,
                        isToday && { borderColor: theme.accent.strong, borderWidth: 1 },
                        isSelected && { backgroundColor: theme.accent.primary },
                      ]}
                      onPress={() => selectDate(date)}
                    >
                      <ThemedText
                        themeColor={isSelected ? 'text.inverse' : 'text.primary'}
                        style={styles.dayText}
                      >
                        {date.getDate()}
                      </ThemedText>
                    </Pressable>
                  </View>
                );
              })}
            </View>
            <View style={styles.calendarActions}>
              <Button
                title="Odustani"
                variant="secondary"
                onPress={() => setIsCalendarVisible(false)}
              />
              <Button
                title="Danas"
                onPress={() => selectDate(new Date())}
              />
            </View>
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
    maxWidth: 520,
    alignSelf: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  form: {
    marginTop: Spacing.two,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  dateFieldContainer: {
    gap: 6,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  dateField: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calendarIcon: {
    fontSize: 20,
  },
  calendarOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  calendarModal: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrow: {
    fontSize: 28,
    lineHeight: 32,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.one,
  },
  calendarCell: {
    width: '13.5%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  dayButton: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontWeight: '600',
  },
  calendarActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: Spacing.two,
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
