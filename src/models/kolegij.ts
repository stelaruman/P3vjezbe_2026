export interface Kolegij {
  sifra: number;
  naziv: string;
  brojECTS?: number | null;
  datumOd: string;
}

export interface KolegijDTO {
  naziv: string;
  brojECTS?: number;
  datumOd: string;
}

export interface KolegijStudent {
  sifra: number;
  ime: string;
  prezime: string;
  jmbag: string;
  slika?: string | null;
  datumDodavanja?: string;
}

export interface KolegijUpis {
  sifra: number;
  naziv: string;
  brojECTS?: number | null;
  datumOd: string;
  datumDodavanja?: string;
}
