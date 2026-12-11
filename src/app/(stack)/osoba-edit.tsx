import { useLocalSearchParams } from 'expo-router';

import { PersonForm } from '@/components/person-form';

export default function EditPersonScreen() {
  const { sifra } = useLocalSearchParams<{ sifra?: string }>();
  const personId = sifra ? Number(sifra) : undefined;

  return <PersonForm mode="edit" personId={personId} />;
}
