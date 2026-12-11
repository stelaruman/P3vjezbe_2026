import { Osoba } from '../models/osoba';

class OsobaRepository {
  
  private podaci: Osoba[] = [];

  constructor() {
    this.podaci = [...require('../data/osobe.json') as Osoba[]];
  }

  async getAll(): Promise<Osoba[]> {
    return this.podaci;
  }

  async add(osoba: Osoba): Promise<Osoba> {
    const osobe = await this.getAll();
    const sifra = osobe.length > 0 
      ? Math.max(...osobe.map(o => o.sifra)) + 1 
      : 1;
    
    const novaOsoba: Osoba = {
      sifra: sifra,
      ime: osoba.ime,
      prezime: osoba.prezime,
      kratkiOpis: osoba.kratkiOpis || ''
    };

    this.podaci.push(novaOsoba);
    
    // Note: In a real app, this would actually persist the data to the data source
    // For now, we just return the new person with a generated ID
    
    return novaOsoba;
  }
  async update(osoba: Osoba): Promise<boolean> {
    const index = this.podaci.findIndex(o => o.sifra === osoba.sifra);
    if (index !== -1) {
      this.podaci[index] = osoba;
      return true;
    }
    return false;
  }

  async delete(sifra: number): Promise<boolean> {
    const index = this.podaci.findIndex(o => o.sifra === sifra);
    if (index !== -1) {
      this.podaci.splice(index, 1);
      return true;
    }
    return false;
  } 

  async reloadDataFromJSON(): Promise<void> {
    this.podaci = [...require('../data/osobe.json') as Osoba[]];
    console.log('Podaci su ponovno učitani iz JSON datoteke:', this.podaci);
  }

  async getOsobaBySifra(sifra: number): Promise<Osoba | null> {
    const osoba = this.podaci.find(o => o.sifra === sifra);
    return osoba || null;
  }

}

export const osobaRepository = new OsobaRepository();