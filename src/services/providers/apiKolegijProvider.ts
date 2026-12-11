import { isAxiosError } from 'axios';

import { KOLEGIJ_API_URL } from '@/constants';
import type { Kolegij, KolegijDTO, KolegijStudent } from '@/models/kolegij';
import { apiClient } from '@/services/apiClient';

import type { IKolegijProvider } from './kolegijProvider.interface';

interface KolegijPageResponse {
  content: Kolegij[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

const toKolegij = (kolegij: Kolegij): Kolegij => ({
  ...kolegij,
  sifra: Number(kolegij.sifra),
});

function getErrorMessage(data: unknown): string {
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const messages = Object.values(data).filter(
      (value): value is string => typeof value === 'string'
    );
    if (messages.length) return messages.join('\n');
  }
  return 'Neispravni podaci.';
}

export class ApiKolegijProvider implements IKolegijProvider {
  private cachedKolegiji: Kolegij[] | null = null;

  async getKolegijiPage(
    page: number,
    size: number,
    search: string,
    refresh = false
  ): Promise<{ data: Kolegij[]; last: boolean }> {
    try {
      const response = await apiClient.get<KolegijPageResponse>(`${KOLEGIJ_API_URL}/page`, {
        params: { page, size, search },
      });

      return {
        data: response.data.content.map(toKolegij),
        last: response.data.last,
      };
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 404) throw error;

      if (refresh || !this.cachedKolegiji) {
        const response = await apiClient.get<Kolegij[]>(`${KOLEGIJ_API_URL}/get`);
        this.cachedKolegiji = response.data.map(toKolegij);
      }

      const normalizedSearch = search.trim().toLocaleLowerCase();
      const filtered = normalizedSearch
        ? this.cachedKolegiji.filter(({ naziv }) =>
            naziv.toLocaleLowerCase().includes(normalizedSearch)
          )
        : this.cachedKolegiji;
      const start = page * size;

      return {
        data: filtered.slice(start, start + size),
        last: start + size >= filtered.length,
      };
    }
  }

  async getKolegijBySifra(sifra: number): Promise<Kolegij | null> {
    const response = await apiClient.get<Kolegij>(`${KOLEGIJ_API_URL}/getBySifra`, {
      params: { sifra },
    });
    return response.status === 200 ? toKolegij(response.data) : null;
  }

  async getStudenti(sifraKolegij: number): Promise<KolegijStudent[]> {
    const response = await apiClient.get<KolegijStudent[]>(`${KOLEGIJ_API_URL}/getStudenti`, {
      params: { sifraKolegij },
    });
    return response.data.map((student) => ({
      ...student,
      sifra: Number(student.sifra),
    }));
  }

  async dodajStudenta(sifraKolegij: number, sifraStudent: number): Promise<boolean> {
    const response = await apiClient.post(
      `${KOLEGIJ_API_URL}/dodajStudenta`,
      null,
      {
        params: { sifraKolegij, sifraStudent },
        validateStatus: (status) => status < 500,
      }
    );
    if (response.status === 200 || response.status === 201) return true;
    throw new Error(getErrorMessage(response.data));
  }

  async ukloniStudenta(sifraKolegij: number, sifraStudent: number): Promise<boolean> {
    const response = await apiClient.delete(`${KOLEGIJ_API_URL}/obrisiStudenta`, {
      params: { sifraKolegij, sifraStudent },
      validateStatus: (status) => status < 500,
    });
    if (response.status === 200) return true;
    throw new Error(getErrorMessage(response.data));
  }

  async addKolegij(kolegij: KolegijDTO): Promise<Kolegij> {
    const response = await apiClient.post<Kolegij>(
      `${KOLEGIJ_API_URL}/post`,
      kolegij,
      {
        headers: {
          accept: 'application/json',
          'Content-Type': 'application/json',
        },
        validateStatus: (status) => status < 500,
      }
    );

    if (response.status === 200 || response.status === 201) {
      this.cachedKolegiji = null;
      return toKolegij(response.data);
    }
    if (response.status === 400) throw new Error(getErrorMessage(response.data));
    throw new Error(`Neočekivani odgovor poslužitelja (${response.status})`);
  }

  async updateKolegij(sifra: number, kolegij: KolegijDTO): Promise<boolean> {
    const response = await apiClient.put(`${KOLEGIJ_API_URL}/put`, kolegij, {
      params: { sifra },
      headers: {
        accept: 'text/plain',
        'Content-Type': 'application/json',
      },
    });
    if (response.status === 200) this.cachedKolegiji = null;
    return response.status === 200;
  }

  async deleteKolegij(sifra: number): Promise<boolean> {
    const response = await apiClient.delete(`${KOLEGIJ_API_URL}/delete`, {
      params: { sifra },
      headers: { accept: 'text/plain' },
    });
    if (response.status === 200) this.cachedKolegiji = null;
    return response.status === 200;
  }
}
