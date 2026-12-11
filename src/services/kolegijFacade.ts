import { ApiKolegijProvider } from '@/services/providers/apiKolegijProvider';
import type { IKolegijProvider } from '@/services/providers/kolegijProvider.interface';
import type { Kolegij, KolegijDTO, KolegijStudent } from '@/models/kolegij';

class KolegijFacade {
  private readonly provider: IKolegijProvider;

  constructor() {
    this.provider = new ApiKolegijProvider();
  }

  getKolegijiPage(page: number, size: number, search: string, refresh = false) {
    return this.provider.getKolegijiPage(page, size, search, refresh);
  }

  getKolegijBySifra(sifra: number): Promise<Kolegij | null> {
    return this.provider.getKolegijBySifra(sifra);
  }

  getStudenti(sifraKolegij: number): Promise<KolegijStudent[]> {
    return this.provider.getStudenti(sifraKolegij);
  }

  dodajStudenta(sifraKolegij: number, sifraStudent: number): Promise<boolean> {
    return this.provider.dodajStudenta(sifraKolegij, sifraStudent);
  }

  ukloniStudenta(sifraKolegij: number, sifraStudent: number): Promise<boolean> {
    return this.provider.ukloniStudenta(sifraKolegij, sifraStudent);
  }

  addKolegij(kolegij: KolegijDTO): Promise<Kolegij> {
    return this.provider.addKolegij(kolegij);
  }

  updateKolegij(sifra: number, kolegij: KolegijDTO): Promise<boolean> {
    return this.provider.updateKolegij(sifra, kolegij);
  }

  deleteKolegij(sifra: number): Promise<boolean> {
    return this.provider.deleteKolegij(sifra);
  }
}

export const kolegijFacade = new KolegijFacade();
