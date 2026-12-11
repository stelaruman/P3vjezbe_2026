import { Osoba } from '../../models/osoba';
import { osobaRepository } from '../../repositories/osobaRepository';
import { IOsobaProvider } from './osobaProvider.interface';

export class LocalOsobaProvider implements IOsobaProvider {
  async getOsobe(): Promise<Osoba[]> {
    return await osobaRepository.getAll();
  }

   async getOsobaBySifra(sifra: number): Promise<Osoba | null> {
    const osobe = await osobaRepository.getAll();
    const osoba = osobe.find(o => o.sifra === sifra);
    return osoba || null;
  }

  async addOsoba(osoba: Osoba): Promise<Osoba> {
    return await osobaRepository.add(osoba);
  }

  async updateOsoba(osoba: Osoba): Promise<boolean> {
    return await osobaRepository.update(osoba);
  }

  async deleteOsoba(sifra: number): Promise<boolean> {
    return await osobaRepository.delete(sifra);
  }

  async reloadDataFromJSON(): Promise<void> {
    await osobaRepository.reloadDataFromJSON();
  }
 
}