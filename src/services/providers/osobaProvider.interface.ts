import { Osoba } from '../../models/osoba';

export interface IOsobaProvider {
  getOsobe(): Promise<Osoba[]>;
  getOsobaBySifra(sifra: number): Promise<Osoba | null>;
  addOsoba(osoba: Osoba): Promise<Osoba>;
  updateOsoba(osoba: Osoba): Promise<boolean>;
  deleteOsoba(sifra: number): Promise<boolean>;
  reloadDataFromJSON(): Promise<void>;
}