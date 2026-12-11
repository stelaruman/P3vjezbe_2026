import type { Kolegij, KolegijDTO, KolegijStudent } from '@/models/kolegij';

export interface IKolegijProvider {
  getKolegijiPage(page: number, size: number, search: string, refresh?: boolean): Promise<{
    data: Kolegij[];
    last: boolean;
  }>;
  getKolegijBySifra(sifra: number): Promise<Kolegij | null>;
  getStudenti(sifraKolegij: number): Promise<KolegijStudent[]>;
  dodajStudenta(sifraKolegij: number, sifraStudent: number): Promise<boolean>;
  ukloniStudenta(sifraKolegij: number, sifraStudent: number): Promise<boolean>;
  addKolegij(kolegij: KolegijDTO): Promise<Kolegij>;
  updateKolegij(sifra: number, kolegij: KolegijDTO): Promise<boolean>;
  deleteKolegij(sifra: number): Promise<boolean>;
}
