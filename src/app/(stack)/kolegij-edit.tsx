import { useLocalSearchParams } from 'expo-router';

import { KolegijForm } from '@/components/kolegij-form';

export default function EditKolegijScreen() {
  const { sifra } = useLocalSearchParams<{ sifra?: string }>();
  const kolegijId = sifra ? Number(sifra) : undefined;

  return <KolegijForm mode="edit" kolegijId={kolegijId} />;
}
