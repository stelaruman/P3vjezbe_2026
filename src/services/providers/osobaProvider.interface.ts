import { Osoba } from '../../models/osoba';
import type { KolegijUpis } from '@/models/kolegij';

export interface IOsobaProvider {
  getOsobe(): Promise<Osoba[]>;
  getOsobaBySifra(sifra: number): Promise<Osoba | null>;
  getKolegijiStudenta(sifraStudent: number): Promise<KolegijUpis[]>;
  setOsobaSlika(sifra: number, slika: string): Promise<void>;
  addOsoba(osoba: Osoba): Promise<Osoba>;
  updateOsoba(osoba: Osoba): Promise<boolean>;
  deleteOsoba(sifra: number): Promise<boolean>;
  reloadDataFromJSON(): Promise<void>;
}