import { API_URL } from '@/constants';
import type { KolegijUpis } from '@/models/kolegij';
import { apiClient } from '@/services/apiClient';
import { isAxiosError } from 'axios';
import { Osoba } from '../../models/osoba';
import { IOsobaProvider } from './osobaProvider.interface';

interface StudentResponse {
  sifra: number;
  ime: string;
  prezime: string;
  jmbag: string;
  slika?: string | null;
}

export interface OsobaPage {
  data: Osoba[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

interface StudentPageResponse {
  content: StudentResponse[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

const toOsoba = (student: StudentResponse): Osoba => ({
  sifra: Number(student.sifra),
  ime: student.ime,
  prezime: student.prezime,
  kratkiOpis: student.jmbag,
  slika: student.slika,
});

function getErrorMessage(data: unknown): string {
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const messages = Object.values(data).filter(
      (value): value is string => typeof value === 'string'
    );
    if (messages.length) return messages.join('\n');
  }
  return 'Nije moguće spremiti sliku studenta.';
}

export class ApiOsobaProvider implements IOsobaProvider {
  private legacyStudents: StudentResponse[] | null = null;

  async getOsobe(): Promise<Osoba[]> {
    const response = await apiClient.get<StudentResponse[]>(`${API_URL}/get`);
    return response.data.map(toOsoba);
  }

  async getOsobePage(
    page: number,
    size: number,
    search: string,
    refresh = false
  ): Promise<OsobaPage> {
    try {
      const response = await apiClient.get<StudentPageResponse>(`${API_URL}/page`, {
        params: { page, size, search },
      });

      return {
        data: response.data.content.map(toOsoba),
        page: response.data.number,
        size: response.data.size,
        totalElements: response.data.totalElements,
        totalPages: response.data.totalPages,
        last: response.data.last,
      };
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 404) {
        throw error;
      }

      if (refresh || !this.legacyStudents) {
        this.legacyStudents = (
          await apiClient.get<StudentResponse[]>(`${API_URL}/get`)
        ).data;
      }
      const normalizedSearch = search.trim().toLocaleLowerCase();
      const filtered = normalizedSearch
        ? this.legacyStudents.filter(({ ime, prezime }) =>
            ime.toLocaleLowerCase().includes(normalizedSearch)
            || prezime.toLocaleLowerCase().includes(normalizedSearch)
          )
        : this.legacyStudents;

      return {
        data: filtered.map(toOsoba),
        page: 0,
        size: filtered.length,
        totalElements: filtered.length,
        totalPages: filtered.length ? 1 : 0,
        last: true,
      };
    }
  }

  async getOsobaBySifra(sifra: number): Promise<Osoba | null> {
    const response = await apiClient.get<StudentResponse>(`${API_URL}/getBySifra`, {
      params: { sifra },
    });
    return response.status === 200 ? toOsoba(response.data) : null;
  }

  async getKolegijiStudenta(sifraStudent: number): Promise<KolegijUpis[]> {
    const response = await apiClient.get<KolegijUpis[]>(`${API_URL}/getKolegiji`, {
      params: { sifraStudent },
    });
    return response.data.map((kolegij) => ({
      ...kolegij,
      sifra: Number(kolegij.sifra),
    }));
  }

  async setOsobaSlika(sifra: number, slika: string): Promise<void> {
    const response = await apiClient.put<unknown>(
      `${API_URL}/slika`,
      { slika },
      {
        params: { sifra },
        headers: {
          accept: 'application/json',
          'Content-Type': 'application/json',
        },
        validateStatus: (status) => status < 500,
      }
    );

    if (response.status >= 200 && response.status < 300) {
      this.legacyStudents = null;
      return;
    }
    if (response.status === 400 || response.status === 404) {
      throw new Error(getErrorMessage(response.data));
    }
    throw new Error(`Neočekivani odgovor poslužitelja (${response.status})`);
  }

  async addOsoba(osoba: Osoba): Promise<Osoba> {
    const response = await apiClient.post(
      `${API_URL}/post`,
      {
        ime: osoba.ime,
        prezime: osoba.prezime,
        jmbag: osoba.kratkiOpis,
      },
      {
        headers: {
          accept: 'application/json',
          'Content-Type': 'application/json',
        },
        validateStatus: (status) => status < 500,
      }
    );

    if (response.status === 200 || response.status === 201) {
      this.legacyStudents = null;
      return {
        ...osoba,
        sifra: Number(response.data.sifra ?? response.data),
      };
    }

    if (response.status === 400) {
      const poruka =
        typeof response.data === 'string'
          ? response.data
          : response.data?.jmbag ||
            Object.values(response.data || {}).join('\n') ||
            'Neispravni podaci.';
      throw new Error(poruka);
    }

    throw new Error(`Neočekivani odgovor poslužitelja (${response.status})`);
  }

  async updateOsoba(osoba: Osoba): Promise<boolean> {
    const { sifra } = osoba;
    const response = await apiClient.put(
      `${API_URL}/put`,
      {
        ime: osoba.ime,
        prezime: osoba.prezime,
        jmbag: osoba.kratkiOpis,
      },
      {
        params: { sifra },
        headers: {
          accept: 'text/html',
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.status === 200) this.legacyStudents = null;
    return response.status === 200;
  }

  async deleteOsoba(sifra: number): Promise<boolean> {
    const response = await apiClient.delete(`${API_URL}/delete`, {
      params: { sifra },
      headers: { accept: 'text/html' },
    });

    if (response.status === 200) this.legacyStudents = null;
    return response.status === 200;
  }

  async reloadDataFromJSON(): Promise<void> {
    // API provider has no local data to reload.
  }
}
