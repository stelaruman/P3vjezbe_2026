import { useLocalSearchParams } from 'expo-router';

import { PersonForm } from '@/components/person-form';

export default function EditPersonScreen() {
  const { sifra, kolegijSifra } = useLocalSearchParams<{
    sifra?: string;
    kolegijSifra?: string;
  }>();
  const personId = sifra ? Number(sifra) : undefined;
  const kolegijId = kolegijSifra ? Number(kolegijSifra) : undefined;

  return <PersonForm mode="edit" personId={personId} kolegijId={kolegijId} />;
}
