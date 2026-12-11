import { useLocalSearchParams } from 'expo-router';

import { PersonForm } from '@/components/person-form';

export default function AddPersonScreen() {
  const { kolegijSifra } = useLocalSearchParams<{ kolegijSifra?: string }>();
  const kolegijId = kolegijSifra ? Number(kolegijSifra) : undefined;

  return <PersonForm mode="create" kolegijId={kolegijId} />;
}
