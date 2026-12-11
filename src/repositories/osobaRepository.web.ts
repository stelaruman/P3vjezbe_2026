// Ovaj repozitorij mora biti da bi radilo na webu jer mi osobaRepozitorij radi s SQLlite koji može raditi na mobitelu ali ne i u pregledniku
import { MEMORIJA_PODACI_LS_LJUC } from '@/constants';
import { Osoba } from '../models/osoba';


class OsobaRepositoryWeb {

  async getAll(): Promise<Osoba[]> {
    return localStorage.getItem(MEMORIJA_PODACI_LS_LJUC) 
      ? JSON.parse(localStorage.getItem(MEMORIJA_PODACI_LS_LJUC)!) 
      : [];
  }

  async add(osoba: Osoba): Promise<Osoba> {
    const osobe = localStorage.getItem(MEMORIJA_PODACI_LS_LJUC) 
      ? JSON.parse(localStorage.getItem(MEMORIJA_PODACI_LS_LJUC)!) as Osoba[]
      : [] as Osoba[];
    const sifra = osobe.length > 0 
      ? Math.max(...osobe.map(o => o.sifra)) + 1 
      : 1;
    
    const novaOsoba: Osoba = {
      sifra: sifra,
      ime: osoba.ime,
      prezime: osoba.prezime,
      kratkiOpis: osoba.kratkiOpis || ''
    };

    osobe.push(novaOsoba);
    localStorage.setItem(MEMORIJA_PODACI_LS_LJUC, JSON.stringify(osobe));
    return novaOsoba;
  }

  async update(osoba: Osoba): Promise<boolean> {
    const osobe = localStorage.getItem(MEMORIJA_PODACI_LS_LJUC) 
      ? JSON.parse(localStorage.getItem(MEMORIJA_PODACI_LS_LJUC)!) as Osoba[]
      : [] as Osoba[];
    const index = osobe.findIndex(o => o.sifra === osoba.sifra);
    if (index !== -1) {
      osobe[index] = osoba;
      localStorage.setItem(MEMORIJA_PODACI_LS_LJUC, JSON.stringify(osobe));
      return true;
    }
    return false;
  }

  async delete(sifra: number): Promise<boolean> {
    const osobe = localStorage.getItem(MEMORIJA_PODACI_LS_LJUC) 
      ? JSON.parse(localStorage.getItem(MEMORIJA_PODACI_LS_LJUC)!) as Osoba[]
      : [] as Osoba[];
    const index = osobe.findIndex(o => o.sifra === sifra);
    if (index !== -1) {
      osobe.splice(index, 1);
      localStorage.setItem(MEMORIJA_PODACI_LS_LJUC, JSON.stringify(osobe));
      return true;
    }
    return false;
  }

  async reloadDataFromJSON(): Promise<void> {
    // kasnije implementirati ako bude potrebno, za sada ne treba jer se podaci iz JSON datoteke učitavaju u memoriju prilikom pokretanja aplikacije
  }

  async getOsobaBySifra(sifra: number): Promise<Osoba | null> {
    const osobe = localStorage.getItem(MEMORIJA_PODACI_LS_LJUC) 
      ? JSON.parse(localStorage.getItem(MEMORIJA_PODACI_LS_LJUC)!) as Osoba[]
      : [] as Osoba[];
    const osoba = osobe.find(o => o.sifra === sifra);
    return osoba || null;
  }
}



export const osobaRepository = new OsobaRepositoryWeb();