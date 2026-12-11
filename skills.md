# skills.md — Tehnička specifikacija i najbolje prakse za projekt `P3_2026` (Backend + Expo React Native Frontend)

Ovaj dokument definira cjelokupnu arhitekturu, konvencije imenovanja, tehnološki stog i stroga pravila razvoja za **full-stack sustav `P3_2026`** (kolegij *Programiranje 3*, FFOS), koji se sastoji od:
1. **Backend REST API-ja** (Java 25, Spring Boot 4.0.5, MariaDB, JPA, OpenAPI/Swagger)
2. **Frontend aplikacije** (Expo React Native + React Native Web, TypeScript, Facade arhitektura)

Svaka nova funkcionalnost, entitet, DTO, servis, kontroler, ekran ili komponenta mora se strogo pridržavati pravila iz oba dijela ove specifikacije.

---

# DIO I: BACKEND (Spring Boot REST API)

## 1. Tehnološki stog i okruženje (Backend)
- **Jezik:** Java 25 (`<maven.compiler.release>25</maven.compiler.release>`)
- **Framework:** Spring Boot `4.0.5` (`spring-boot-starter-parent`)
- **Baza podataka:** MariaDB (`jdbc:mariadb://127.0.0.1:3306/p3_jakopec_2026`, `spring.jpa.hibernate.ddl-auto=update`, UTF-8)
- **ORM / Pristup podacima:** Spring Data JPA (`JpaRepository`) + `EntityManager` (`@PersistenceContext`) za prilagođene JPQL upite i straničenje
- **Validacija:** Jakarta Bean Validation (`spring-boot-starter-validation`, `@Valid`, prilagođene anotacije u `ffos.validation`)
- **Dokumentacija API-ja:** Springdoc OpenAPI / Swagger UI (`2.8.5`, dostupno na root putanji `/`)
- **Generiranje testnih podataka:** JavaFaker (`1.0.2`)
- **Glavna klasa:** `ffos.Start`
- **Produkcijski URL:** `https://p3.iprzos.online` 

## 2. Struktura paketa (`src/main/java/ffos`)
- `ffos` — konfiguracija (`Start.java`, `MyConfiguration.java`)
- `ffos.model` — JPA entiteti i apstraktne bazne klase (`Entitet`, `Osoba`, `Student`, ...)
- `ffos.model.dto` — Java `record` objekti za prijenos i validaciju ulaznih podataka (`StudentDTO`, ...)
- `ffos.repository` — Spring Data JPA sučelja (`StudentRepository`, ...)
- `ffos.service` — poslovna logika i transakcije (`StudentService`, ...)
- `ffos.controller` — REST kontroleri s OpenAPI/Swagger anotacijama (`StudentController`, ...)
- `ffos.validation` — prilagođene Bean Validation anotacije i validatori (`Jmbag`, `JmbagValidator`, ...)
- `ffos.exception` — centralizirana obrada iznimki (`GlobalExceptionHandler`)

## 3. Arhitekturna pravila i konvencije koda (Backend)

### 3.1. Modeli (`ffos.model`)
- Svi entiteti moraju naslijediti baznu klasu `Entitet` (primarni ključ `private int sifra;` s `@Id` i `@GeneratedValue(strategy = GenerationType.IDENTITY)`).
- Ako entitet predstavlja osobu, nasljeđuje apstraktnu klasu `Osoba` (koja nasljeđuje `Entitet` i sadrži `ime` i `prezime`).
- Koristiti eksplicitne anotacije `@Entity(name = "NazivEntiteta")` i `@Table(name = "naziv_tablice_lowercase")`.
- Svaki entitet mora imati prazan konstruktor (`public Naziv() {}`), konstruktore s parametrima te standardne `get` i `set` metode (ne koristiti Lombok).
- Kod veza među entitetima (`@ManyToOne` / `@OneToMany`) spriječiti beskonačnu rekurziju kod JSON serijalizacije (npr. `@JsonIgnore`).

### 3.2. DTO objekti (`ffos.model.dto`)
- DTO-ovi za `POST` i `PUT` zahtjeve pišu se isključivo kao **Java `record`** klase (npr. `public record EntitetDTO(...) {}`).
- Poljima unutar `record`-a pristupa se bez prefiksa `get` (`dto.ime()`, `dto.prezime()`).
- Na komponente `record`-a obavezno dodati Jakarta validacijske anotacije (`@NotBlank`, `@NotNull`, `@Size`, prilagođene `@Jmbag` itd.) s jasnom porukom na hrvatskom jeziku (`message = "..."`) te Swagger `@Schema(example = "...")` anotacije.

### 3.3. Validacija i obrada grešaka (`ffos.validation` i `ffos.exception`)
- Prilagođene validacije sastoje se od anotacije (`@Constraint(validatedBy = ...)` s `@Target({ElementType.FIELD, ElementType.RECORD_COMPONENT, ElementType.PARAMETER})`) i klase koja implementira `ConstraintValidator<Anotacija, Tip>`.
- U validatoru prvo provjeriti `if (vrijednost == null || vrijednost.isBlank()) return true;` kako bi se provjera praznih vrijednosti prepustila `@NotBlank` / `@NotNull` anotacijama.
- `GlobalExceptionHandler` (`@RestControllerAdvice`) automatski hvata `MethodArgumentNotValidException` i vraća HTTP `400 Bad Request` s JSON mapom `{ "polje": "poruka greške" }`.
- U kontrolerima na `POST` i `PUT` metodama obavezno staviti `@Valid @RequestBody(required = true)`.

### 3.4. Repozitoriji (`ffos.repository`)
- Sučelje nasljeđuje `JpaRepository<NazivEntiteta, Integer>`.

### 3.5. Servisi (`ffos.service`)
- Anotirati s `@Service`, injektirati repozitorij putem konstruktora, a za složenije JPQL upite i straničenje koristiti `@PersistenceContext private EntityManager entityManager;`.
- Sve metode koje mijenjaju stanje u bazi (`post`, `put`, `delete`, `masovnoDodavanje`) obavezno označiti s `@Transactional`.
- Standardne metode u servisu: `getAll()`, `getBySifra(int sifra)`, `post(TDTO dto)`, `put(int sifra, TDTO dto)`, `delete(int sifra)`, `getTrazilica(String uvjet)`, `getStranicenje(int stranica, int poStranici, String uvjet)`, `getCount()`, `masovnoDodavanje(int broj)` (pomoću `com.github.javafaker.Faker`).

### 3.6. Kontroleri (`ffos.controller`)
- Anotirati s `@Tag`, `@RestController` i `@RequestMapping("/api/v1/entitet")` (ruta u jednini, malim slovima).
- **Konvencija ruta i HTTP statusa:**
  - `GET /get` → `200 OK` (lista) ili `500`
  - `GET /getCount` → `200 OK` (`Long`) ili `500`
  - `GET /getBySifra?sifra=...` → `400` (`sifra <= 0`), `204 NO_CONTENT` (ne postoji), `200 OK` (entitet)
  - `GET /getBy...` (tražilica) → `400` (prazan uvjet), `200 OK` (lista)
  - `GET /getBy...Stranicenje?stranica=...&poStranici=...&uvjet=...` → `400` (neispravni parametri), `200 OK` (lista)
  - `POST /post` → prima `@Valid @RequestBody(required = true) EntitetDTO dto`, vraća `201 CREATED` s kreiranim entitetom ili `400`
  - `POST /masovnoDodavanje?broj=...` → `200 OK` (`"Uspješno dodano"`) ili `400`
  - `PUT /put?sifra=...` → prima `@RequestParam int sifra` i `@Valid @RequestBody(required = true) EntitetDTO dto`, vraća `200 OK` (`"Promijenjeno"`) ili `400`
  - `DELETE /delete?sifra=...` → briše i vraća `200 OK` (`"Obrisano"`) ili `400`
- Sve metode kontrolera moraju imati potpune Swagger anotacije (`@Operation`, `@Parameter`, `@ApiResponses`, `@ApiResponse`) na hrvatskom jeziku.

---

# DIO II: FRONTEND (Expo React Native + React Native Web)

## 4. Tehnološki stog i okruženje (Frontend)
- **Framework:** Expo (Expo Router — file-based routing u `app/`) + React Native + React Native Web
- **Jezik:** TypeScript (`strict: true`, zabranjeno korištenje `any`)
- **HTTP klijent:** `axios` (konfigurirana instanca s `baseURL`, timeoutom i centraliziranom obradom statusa)
- **Lokalna pohrana i izvori podataka:** Facade arhitekturni obrazac koji apstrahira izvor podataka (REST API, lokalni JSON u memoriji, `localStorage` na webu / `AsyncStorage` ili SQLite na mobilnim uređajima)
- **Stiliziranje:** Isključivo standardni React Native `StyleSheet.create(...)` i centralizirane teme/konstante (`constants/theme.ts`). **ZABRANJENO** koristiti Tailwind CSS, NativeWind ili slične utility-first CSS biblioteke.
- **Lokalni resursi:** Fontovi, ikone i animacije (Lottie/Rive) spremaju se i učitavaju lokalno unutar projekta (`assets/`), bez oslanjanja na vanjske CDN-ove.

## 5. Struktura direktorija (Frontend)
- `app/` — Expo Router ekrani i navigacija (`_layout.tsx`, tabovi, modalni ekrani)
- `assets/` — lokalni fontovi, slike, ikone
- `components/` — višekratno upotrebljive UI komponente (forme, kartice, tablice, paginacija, loader)
- `constants/` — boje, tipografija, API URL-ovi i konfiguracija okruženja
- `models/` — TypeScript sučelja (`Entitet.ts`, `Osoba.ts`, `Student.ts`) i DTO tipovi
- `services/` — sloj za rad s podacima:
  - `services/api/` — Axios konfiguracija i API provideri (npr. `ApiStudentProvider.ts`)
  - `services/local/` — lokalni/mock provideri (npr. `LocalStudentProvider.ts`, JSON podaci)
  - `services/facades/` — fasade koje UI komponente pozivaju (npr. `StudentFacade.ts`)
- `hooks/` — prilagođeni React hookovi za dohvat i mutacije stanja (npr. `useStudenti.ts`)
- `utils/` — pomoćne funkcije (validacija JMBAG-a, formatiranje, obrada API grešaka)

## 6. Arhitektura podataka: Facade obrazac
UI komponente i ekrani **nikada** ne smiju izravno pozivati `axios`, `fetch` ili čitati lokalni JSON. Sva komunikacija ide kroz **Facade sloj**:
1. **Sučelje providera (`IStudentProvider`):** Definira operacije usklađene s backendom (`getAll`, `getBySifra`, `getStranicenje`, `getCount`, `post`, `put`, `delete`, `masovnoDodavanje`).
2. **Konkretne implementacije:**
   - `ApiStudentProvider` — komunicira s Spring Boot backendom (`/api/v1/student/...`).
   - `LocalStudentProvider` — radi s podacima u memoriji / lokalnoj pohrani (za rad bez mreže i testiranje).
3. **Facade klasa (`StudentFacade`):** Drži referencu na aktivni provider i omogućuje promjenu izvora podataka na jednom mjestu bez izmjene UI komponenti.

## 7. Usklađenost modela i komunikacije s Backendom
- **TypeScript modeli (`models/`):** Moraju točno odgovarati JSON strukturi backenda (`Entitet` sadrži `sifra: number`; `Osoba extends Entitet` sadrži `ime: string`, `prezime: string`; `Student extends Osoba` sadrži `jmbag: string`; `StudentDTO` sadrži `ime`, `prezime`, `jmbag` bez `sifra`).
- **Base URL:** `https://p3.iprzos.online/api/v1` (produkcija) ili `http://localhost:8080/api/v1` (lokalni razvoj; za Android emulator koristiti LAN IP umjesto `localhost`).
- **Obrada HTTP statusa (bez rušenja aplikacije na `400 Bad Request`):**
  - `200 OK` / `201 Created`: Vratiti podatke (`response.data`).
  - `204 No Content`: Vratiti `null` umjesto bacanja iznimke.
  - `400 Bad Request`: Konfigurirati `validateStatus: (status) => status < 500` na `axios` pozivima ili obraditi oba formata koje backend vraća:
    1. **Validacijske greške polja** iz `GlobalExceptionHandler` kao JSON objekt `{ "jmbag": "Neispravan JMBAG...", "ime": "Ime obavezno" }` — mapirati izravno ispod odgovarajućih polja u formi.
    2. **Poslovne/parametarske greške** kao običan tekst (`string`, npr. `"Šifra mora biti veća od nule"`).
  - `500 Internal Server Error` ili mrežna greška: Prikazati korisniku jasnu poruku na hrvatskom jeziku.

## 8. UI/UX i React Native najbolje prakse
1. **Stanja sučelja:** Svaki ekran koji dohvaća podatke mora imati eksplicitna stanja: `ucitavanje` (`ActivityIndicator`), `greska` (poruka + gumb *"Pokušaj ponovno"*), `prazno` (poruka *"Nema pronađenih zapisa"*) i prikaz podataka.
2. **Liste i performanse:** Za dinamičke liste koristiti `FlatList` s `keyExtractor={(item) => item.sifra.toString()}` i *pull-to-refresh* (`refreshing` + `onRefresh`).
3. **Forme i unos:** Koristiti `KeyboardAvoidingView` i `ScrollView` s `keyboardShouldPersistTaps="handled"`. Brojčana polja (npr. JMBAG) imaju `keyboardType="numeric"` i `maxLength={10}`. Onemogućiti gumb za spremanje (`disabled={spremanje}`) dok traje zahtjev.
4. **Cross-platform kompatibilnost (iOS, Android, Web):**
   - Potvrda brisanja mora raditi i na mobitelu i na webu (`Platform.OS === 'web' ? window.confirm(...) : Alert.alert(...)` ili vlastita modalna komponenta).
   - Koristiti `SafeAreaView` (`react-native-safe-area-context`) i ograničiti maksimalnu širinu sadržaja na velikim ekranima (`maxWidth: 900`, `alignSelf: 'center'`, `width: '100%'`).

---

# DIO III: ZAJEDNIČKA KONTROLNA LISTA ZA AGENTA

Prije završetka svakog zadatka (bilo na backendu, frontendu ili oba sloja) provjeri sljedeće:
1. Jesu li svi nazivi metoda, ruta, poruka validacije i tekstova sučelja napisani na **hrvatskom jeziku** i 100% usklađeni između backenda i frontenda?
2. **Backend:** Koristi li se čista Java 25 / Spring Boot 4.0.5 bez Lomboka i bez `javax.*` importa, s `record` DTO-ovima i `@Valid` anotacijama?
3. **Frontend:** Prolazi li svaki novi entitet kroz cijeli lanac `models/` → `services/api/` + `services/local/` → `services/facades/` → `hooks/` → `components/` → `app/`?
4. **Frontend:** Koristi li se isključivo `StyleSheet.create` (bez Tailwinda) i strogi TypeScript bez `any`?
5. Na kraju odgovora uvijek ispiši kompletan kod svih novokreiranih i izmijenjenih datoteka s njihovom točnom relativnom putanjom.