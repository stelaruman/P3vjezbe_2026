import { IZVOR } from '@/constants';
import type { KolegijUpis } from '@/models/kolegij';
import { Osoba } from '../models/osoba';
import { ApiOsobaProvider } from './providers/apiOsobaProvider';
import type { OsobaPage } from './providers/apiOsobaProvider';
import { LocalOsobaProvider } from './providers/localOsobaProvider';
import { IOsobaProvider } from './providers/osobaProvider.interface';

class OsobaFacade {
  private apiProvider: ApiOsobaProvider;
  private localProvider: LocalOsobaProvider;

  constructor() {
    this.apiProvider = new ApiOsobaProvider();
    this.localProvider = new LocalOsobaProvider();
  }

  private async getProvider(): Promise<{ provider: IOsobaProvider; izvor: string }> {
    return { provider: this.apiProvider, izvor: IZVOR };
    // if (String(IZVOR) === 'lokalno') {
    //   return { provider: this.localProvider, izvor: Platform.OS === 'web' ? 'localStorage' : 'memorija' };
    // } else {
    //   return { provider: this.apiProvider, izvor: IZVOR };
    // }
  }


  async getOsobe(): Promise<{ izvor: string; data: Osoba[] }> {
    const { provider, izvor } = await this.getProvider();
    const data = await provider.getOsobe();
    return { izvor: izvor, data };
  }

  async getOsobePage(
    page: number,
    size: number,
    search: string,
    refresh = false
  ): Promise<OsobaPage> {
    return this.apiProvider.getOsobePage(page, size, search, refresh);
  }

  async addOsoba(osoba: Osoba): Promise<{ izvor: string; data: Osoba }> {
    const { provider, izvor } = await this.getProvider();
    const data = await provider.addOsoba(osoba);
    return { izvor: izvor, data };
  }

  async updateOsoba(osoba: Osoba): Promise<{ izvor: string; success: boolean }> {
    const { provider, izvor } = await this.getProvider();
    const success = await provider.updateOsoba(osoba);
    return { izvor: izvor, success };
  }

  async deleteOsoba(sifra: number): Promise<{ izvor: string; success: boolean }> {
    const { provider, izvor } = await this.getProvider();
    const success = await provider.deleteOsoba(sifra);
    return { izvor: izvor, success };
  }

  async reloadDataFromJSON(): Promise<void> {
    const { provider } = await this.getProvider();
    await provider.reloadDataFromJSON();
  }

  async getOsobaBySifra(sifra: number): Promise<{ izvor: string; data: Osoba | null }> {
    const { provider, izvor } = await this.getProvider();
    const data = await provider.getOsobaBySifra(sifra);
    return { izvor: izvor, data };
  }

  async getKolegijiStudenta(sifraStudent: number): Promise<KolegijUpis[]> {
    const { provider } = await this.getProvider();
    return provider.getKolegijiStudenta(sifraStudent);
  }

  async setOsobaSlika(sifra: number, slika: string): Promise<void> {
    const { provider } = await this.getProvider();
    await provider.setOsobaSlika(sifra, slika);
  }

}

export const osobaFacade = new OsobaFacade();