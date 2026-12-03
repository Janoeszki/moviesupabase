# Angular × Supabase — van zoekapp naar Favie Zone ❤️

> **Doel van deze les:** je voegt aan een bestaande Angular-app (CineSearch) gebruikers,
> een beveiligde pagina en een clouddatabase toe. Aan het einde kan een gebruiker
> registreren, inloggen en films bewaren in zijn eigen, afgeschermde **Favie Zone**.
>
> **Voorkennis:** Angular-basis (componenten, `signal()`, `@if`/`@for`, services met `inject()`).
> **Duur:** ± 2 à 3 uur.
> **Branch:** `feat/supabase-integration`. Elke stap hieronder is één kleine commit, dus je kan
> met `git log` en `git show <hash>` precies volgen wat er veranderde.

---

## Inhoud

1. [Wat bouwen we?](#1-wat-bouwen-we)
2. [Wat is Supabase?](#2-wat-is-supabase)
3. [De grote lijnen: architectuur](#3-de-grote-lijnen-architectuur)
4. [Het datamodel (schema)](#4-het-datamodel-schema)
5. [Row Level Security: de echte beveiliging](#5-row-level-security-de-echte-beveiliging)
6. [Angular, stap voor stap](#6-angular-stap-voor-stap)
7. [Wat doet de SDK onder de motorkap?](#7-wat-doet-de-sdk-onder-de-motorkap)
8. [Use cases, voordelen en nadelen](#8-use-cases-voordelen-en-nadelen)
9. [Handleiding: alles manueel opzetten](#9-handleiding-alles-manueel-opzetten)
10. [Automatiseren met een AI-agent en MCP](#10-automatiseren-met-een-ai-agent-en-mcp)
11. [Veelgemaakte fouten](#11-veelgemaakte-fouten)
12. [Oefeningen](#12-oefeningen)
13. [Checklist](#13-checklist)

---

## 1. Wat bouwen we?

CineSearch zoekt films via de OMDb API. Tot nu toe was alles *anoniem* en *tijdelijk*:
herlaad je de pagina, dan ben je alles kwijt. We voegen toe:

| Functie | Waar in de code |
|---|---|
| Registreren met **naam, e-mail en wachtwoord** | `pages/login` + `SupabaseService.register()` |
| Inloggen / uitloggen | `pages/login`, header in `app.html` |
| Een **guard** die `/favies` afschermt | `guards/auth.guard.ts` |
| ❤️ knop "Add to Favie Zone" in de filmdetails | `components/movie-details` |
| De Favie Zone zelf: lijst + verwijderen | `pages/favie-zone` + `FavoritesService` |
| Opslag in een **Postgres-database** bij Supabase | `supabase/migrations/*.sql` |

```
 Zoeken (/)  ──❤️──►  Supabase (favorites)  ◄──  Favie Zone (/favies)
                            ▲                         ▲
                       Login (/login)  ── guard ──────┘
```

---

## 2. Wat is Supabase?

Supabase is een **Backend-as-a-Service (BaaS)**: je krijgt een volledige backend zonder zelf
een server te schrijven. Onder de motorkap is het open-source software rond één echte
**PostgreSQL**-database.

| Bouwsteen | Wat het doet | Gebruiken we hier? |
|---|---|---|
| **Database** (Postgres) | Tabellen, relaties, SQL | ✅ `profiles`, `favorites` |
| **Auth** | Registreren, inloggen, sessies (JWT) | ✅ e-mail + wachtwoord |
| **Auto-API** (PostgREST) | Elke tabel wordt automatisch een REST-API | ✅ via de SDK |
| **Row Level Security** | Regels *in* de database: wie mag welke rij zien | ✅ cruciaal |
| Storage | Bestanden (afbeeldingen, pdf's) | ❌ |
| Realtime | Live updates via websockets | ❌ (oefening!) |
| Edge Functions | Eigen server-code (TypeScript/Deno) | ❌ |

> 💡 **Kernidee:** bij een klassieke app schrijf je zelf een backend (Express, Laravel, …) die
> controleert wie wat mag. Bij Supabase praat de browser **rechtstreeks** met de database-API,
> en de database zélf controleert de regels (RLS).

---

## 3. De grote lijnen: architectuur

```
┌────────────────── Browser (Angular) ──────────────────┐
│                                                        │
│  LoginPage ─┐                     FavieZonePage        │
│             ▼                          │               │
│     SupabaseService  ◄──────  FavoritesService         │
│     (client + user signal)            │               │
│             │        authGuard ────────┘               │
└─────────────┼──────────────────────────────────────────┘
              │  HTTPS + JWT (supabase-js)
┌─────────────▼──────────── Supabase ────────────────────┐
│   Auth (/auth/v1)        REST API (/rest/v1)           │
│        │                       │                       │
│        ▼                       ▼                       │
│   auth.users  ──trigger──► public.profiles             │
│        └──────────────────► public.favorites  🔒 RLS   │
└────────────────────────────────────────────────────────┘
```

Drie Angular-concepten dragen alles:

1. **Eén service per verantwoordelijkheid.** `SupabaseService` = de verbinding + wie is ingelogd.
   `FavoritesService` = de favorieten. Componenten blijven dom en eenvoudig.
2. **Signals voor de staat.** `user` is een signal. Verandert het (in- of uitloggen),
   dan past de header, de guard en de lijst zich vanzelf aan.
3. **Router + guard.** De router koppelt een URL aan een pagina; de guard beslist vóóraf of
   die pagina open mag.

---

## 4. Het datamodel (schema)

Bestand: [`supabase/migrations/001_favie_zone.sql`](../supabase/migrations/001_favie_zone.sql)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "heeft één"
    AUTH_USERS ||--o{ FAVORITES : "bewaart veel"

    AUTH_USERS {
        uuid id PK
        text email
        jsonb raw_user_meta_data "bevat name"
    }
    PROFILES {
        uuid id PK "= auth.users.id"
        text name
        timestamptz created_at
    }
    FAVORITES {
        bigint id PK
        uuid user_id FK "default auth.uid()"
        text imdb_id "uniek per gebruiker"
        text title
        text year
        text poster
        timestamptz created_at
    }
```

**Waarom zo?**

- `auth.users` beheert Supabase zelf (wachtwoorden worden gehasht opgeslagen, daar kom je niet aan).
  Eigen gegevens zoals de **naam** zetten we in een eigen tabel `profiles` met een **1-op-1**-relatie:
  de primaire sleutel ís de user-id.
- `favorites` is een **1-op-veel**-relatie: één gebruiker, veel films.
- `unique (user_id, imdb_id)` → dezelfde film twee keer bewaren kan niet. De database bewaakt dat,
  niet de frontend.
- `user_id ... default auth.uid()` → de database vult zelf in *wie* er ingelogd is. De app stuurt
  nooit een user-id mee, dus een gebruiker kan ook niet doen alsof hij iemand anders is.
- We kopiëren `title`, `year`, `poster` van OMDb zodat de Favie Zone geen extra API-calls nodig heeft
  (bewuste **denormalisatie**).
- `on delete cascade` → verwijder je een gebruiker, dan verdwijnen zijn profiel en favorieten mee.

### De trigger: profiel automatisch aanmaken

```sql
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', 'Movie fan'));
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

Angular stuurt de naam mee als *metadata* bij `signUp()`. Zodra Supabase de gebruiker aanmaakt,
kopieert de trigger die naam naar `profiles`. Dit werkt zelfs als de gebruiker zijn e-mail nog
moet bevestigen (en dus nog geen sessie heeft om zelf iets weg te schrijven).

> 🔍 **Bonusles uit de praktijk:** de Supabase *security advisor* merkte op dat elke functie in het
> `public`-schema ook als API-call bereikbaar is (`/rest/v1/rpc/handle_new_user`). Daarom
> [`002_lock_trigger_function.sql`](../supabase/migrations/002_lock_trigger_function.sql):
> `revoke execute ... from public, anon, authenticated;`. Run de advisors na elke schemawijziging!

---

## 5. Row Level Security: de echte beveiliging

De **publishable key** staat gewoon in `environment.ts`, dus iedereen kan hem zien in de browser.
Dat is zo bedoeld. Wat iemand met die sleutel mag, bepaalt RLS:

```sql
alter table public.favorites enable row level security;

create policy "Read own favorites" on public.favorites
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Add own favorites" on public.favorites
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Delete own favorites" on public.favorites
  for delete to authenticated
  using ((select auth.uid()) = user_id);
```

| Woord | Betekenis |
|---|---|
| `enable row level security` | Vanaf nu: **alles verboden**, tenzij een policy het toelaat |
| `for select / insert / delete` | Voor welke actie de regel geldt |
| `to authenticated` | Alleen voor ingelogde gebruikers (niet `anon`) |
| `using (...)` | Welke **bestaande** rijen je mag zien/wijzigen/verwijderen |
| `with check (...)` | Aan welke voorwaarde een **nieuwe** rij moet voldoen |
| `auth.uid()` | De id van wie de request stuurt (uit de JWT) |

Wat er gebeurt bij `select * from favorites`:

```
Student A vraagt:  select * from favorites
Postgres maakt er: select * from favorites WHERE auth.uid() = user_id
                   → alleen de rijen van A
```

> ⚠️ **Guard ≠ beveiliging.** De Angular-guard verbergt alleen de pagina. Iemand met de
> developer tools kan de API rechtstreeks aanspreken. Zonder RLS zou die alle favorieten van
> iedereen kunnen lezen. **Zet RLS altijd aan op elke tabel in `public`.**

Zelf testen in de SQL Editor:

```sql
begin;
  set local role anon;
  select count(*) from public.favorites;   -- 0, ook al staan er rijen in
commit;
```

---

## 6. Angular, stap voor stap

Volg mee met `git show <hash>`.

### Stap 1 — SDK en sleutels (`bc40d58`)

```bash
npm i @supabase/supabase-js
```

```ts
// src/environments/environment.ts
export const environment = {
  supabaseUrl: 'https://<project-ref>.supabase.co',
  supabaseKey: 'sb_publishable_...', // publiek, RLS beschermt de data
};
```

> ⚠️ Zet **nooit** de `secret`/`service_role` key in een frontend: die negeert RLS volledig.

### Stap 2 — `SupabaseService` (`ed676d7`)

```ts
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client = createClient(environment.supabaseUrl, environment.supabaseKey);

  readonly user = signal<User | null>(null);
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly userName = computed(() => this.user()?.user_metadata?.['name'] ?? '');

  readonly ready: Promise<void>;

  constructor() {
    // 1. Sessie van een vorig bezoek inlezen (localStorage)
    this.ready = this.client.auth.getSession().then(({ data }) => {
      this.user.set(data.session?.user ?? null);
    });
    // 2. Bij elke login/logout/token-refresh het signal bijwerken
    this.client.auth.onAuthStateChange((_event, session) => {
      this.user.set(session?.user ?? null);
    });
  }

  async register(name: string, email: string, password: string): Promise<string> {
    const { data, error } = await this.client.auth.signUp({
      email, password, options: { data: { name } },   // naam = metadata → trigger
    });
    if (error) return error.message;
    if (!data.session) return 'Check your mailbox to confirm your e-mail address, then log in.';
    return '';
  }
  // login() en logout() analoog
}
```

**Wat leer je hier?**
- Eén plek maakt de client (*single source of truth*).
- De methodes geven `''` (alles oké) of een foutmelding terug. Eenvoudig voor de component.
- `ready` is een *promise* waarop de guard kan wachten (zie stap 4).

### Stap 3 — Router (`28d4a89`)

De app had nog geen router. We verhuizen de hero naar een `Home`-pagina en zetten een
`<router-outlet />` in `app.html`.

```ts
// app.routes.ts
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', component: Login },
  { path: 'favies', component: FavieZone, canActivate: [authGuard] },  // 🛡️
  { path: '**', redirectTo: '' },
];

// app.config.ts
providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes)]
```

### Stap 4 — De guard (`1d30620`)

```ts
export const authGuard: CanActivateFn = async () => {
  const supabase = inject(SupabaseService);
  const router = inject(Router);

  await supabase.ready;                 // wacht tot de sessie ingelezen is!

  if (supabase.isLoggedIn()) return true;
  return router.createUrlTree(['/login']);
};
```

- Een guard is gewoon een **functie** die `true` (doorgaan) of een `UrlTree` (omleiden) teruggeeft.
- **Waarom `await supabase.ready`?** Herlaad je `/favies`, dan is `user` heel even nog `null`
  omdat de sessie asynchroon wordt ingelezen. Zonder wachten zou je ingelogde gebruiker
  onterecht naar `/login` gestuurd worden. Dit is dé klassieke guard-bug.

### Stap 5 — Login/registreer-pagina (`bce53bc`)

> 📬 **Belangrijk vóór je gaat testen: zet "Confirm email" uit.**
> Standaard stuurt Supabase na registratie een bevestigingsmail en ben je **niet** meteen ingelogd
> (de app toont dan "Check your mailbox…"). Voor de les is dat onhandig: de ingebouwde mailer
> verstuurt maar enkele mails per uur, en mails naar verzonnen adressen "bouncen", waardoor
> Supabase je project kan beperken.
>
> **Dashboard → Authentication → Sign In / Providers → Email → Confirm email: OFF → Save.**
>
> Nu krijg je bij `signUp()` meteen een sessie terug en stuurt de app je direct naar de Favie Zone.
> In productie zet je dit **weer aan** (en koppel je eigen SMTP), zodat niemand zich met andermans
> e-mailadres kan registreren.

Eén component, twee tabs. Elk formulierveld is een `signal`:

```html
<input type="email" [value]="email()" (input)="email.set(value($event))" />
```

```ts
async submit(event: Event) {
  event.preventDefault();                       // geen page reload
  const problem = this.mode() === 'login'
    ? await this.supabase.login(this.email(), this.password())
    : await this.supabase.register(this.name(), this.email(), this.password());
  if (problem) return this.message.set(problem);
  this.router.navigate(['/favies']);
}
```

### Stap 6 — `FavoritesService` (`350a5e8`, `ef48637`)

De SDK leest bijna als SQL:

```ts
// SELECT * FROM favorites ORDER BY created_at DESC
await client.from('favorites').select('*').order('created_at', { ascending: false });

// INSERT INTO favorites (...) VALUES (...) RETURNING *
await client.from('favorites').insert({ imdb_id, title, year, poster }).select().single();

// DELETE FROM favorites WHERE imdb_id = ...
await client.from('favorites').delete().eq('imdb_id', imdbId);
```

Merk op: **geen `user_id`, geen `where user_id = ...`**. De default en RLS doen dat.

Foutcode `23505` = Postgres *unique violation* → "Already in your Favie Zone."

Automatisch laden bij in-/uitloggen met een `effect()`:

```ts
constructor() {
  effect(() => {
    if (this.supabase.userId()) void this.load();
    else this.clear();
  });
}
```

> `userId` is een `computed` van een string. Een token-refresh maakt een nieuw `user`-object,
> maar dezelfde id. Een computed met dezelfde waarde triggert het effect **niet** opnieuw.

### Stap 7 — ❤️ in de filmdetails (`17c9ef5`)

```ts
async toggleFavorite(movie: MovieSummary) {
  if (!this.supabase.isLoggedIn()) {           // niet ingelogd → eerst inloggen
    this.omdb.closeDetails();
    return this.router.navigate(['/login']);
  }
  this.favorites.isFavorite(movie.imdbID)
    ? await this.favorites.remove(movie.imdbID)
    : await this.favorites.add(movie);
}
```

### Stap 8 — De Favie Zone (`ee0561f`) en de header (`bdf3223`)

De pagina toont `favorites.favorites()` met `@for`, een lege staat en een *Remove*-knop.
De header leest `supabase.isLoggedIn()` en toont "Hi, naam" + *Log out*, of *Log in*.
Na uitloggen sturen we de gebruiker naar `/` (hij mag niet in de Favie Zone blijven staan).

---

## 7. Wat doet de SDK onder de motorkap?

`supabase-js` is "gewoon" `fetch` met handige extra's. Ongeveer dit:

```http
POST https://<ref>.supabase.co/auth/v1/token?grant_type=password
apikey: sb_publishable_...
{ "email": "...", "password": "..." }
→ { "access_token": "eyJ...", "refresh_token": "...", "user": {...} }

GET https://<ref>.supabase.co/rest/v1/favorites?select=*&order=created_at.desc
apikey: sb_publishable_...
Authorization: Bearer eyJ...      ← de JWT; daaruit haalt Postgres auth.uid()
```

Wat de SDK je bespaart:
- het **bewaren** van de tokens (localStorage) en terugzetten na een reload;
- het **verversen** van de access token voor hij vervalt (± 1 uur);
- de juiste headers bij elke request;
- query-opbouw (`.eq()`, `.order()`, …) en nette `{ data, error }`-antwoorden.

> Open de Network-tab in de DevTools en kijk zelf naar deze requests.

---

## 8. Use cases, voordelen en nadelen

### Wanneer is Supabase een goede keuze?

- **Prototypes, MVP's en schoolprojecten**: in een uur heb je auth + database.
- **CRUD-apps met gebruikers**: to-do's, favorieten, boekingen, inschrijvingen, dashboards.
- **Front-end teams zonder backend-ervaring** die toch een echte relationele database willen.
- **Realtime**: chat, live scores, samen bewerken (Realtime-module).
- **Apps die later moeten groeien**: het is gewoon Postgres, dus je data zit niet vast in een
  eigen formaat.

### ✅ Voordelen

| | |
|---|---|
| **Echte SQL / Postgres** | Relaties, joins, constraints, transacties. Geen NoSQL-gedoe. |
| **Snel** | Auth, API en database zonder één regel backend-code. |
| **Open source** | Je kan het zelf hosten (Docker); geen totale vendor lock-in. |
| **Beveiliging in de database** | RLS geldt voor élke client: web, mobiel, scripts. |
| **Gratis tier** | Ruim genoeg voor les en kleine projecten. |
| **Goede tooling** | Dashboard, SQL editor, advisors, CLI, gegenereerde TypeScript-types, MCP-server. |

### ❌ Nadelen en valkuilen

| | |
|---|---|
| **RLS vergeten = datalek** | Zonder policies is een tabel via de publieke key bereikbaar (of volledig dicht). Je *moet* RLS begrijpen. |
| **Logica in SQL** | Complexe businessregels in policies/triggers zijn moeilijker te testen en debuggen dan gewone code. |
| **Afhankelijkheid van een dienst** | Uptime, prijzen en limieten liggen bij Supabase (tenzij je zelf host). |
| **Gratis projecten pauzeren** | Na een periode zonder activiteit wordt een gratis project gepauzeerd. Lastig voor een demo die je maanden later toont. |
| **E-mail** | De ingebouwde mailer heeft strikte limieten; voor productie heb je eigen SMTP nodig. |
| **Geheimen** | Sommige logica (betalingen, API-sleutels van derden) hoort niet in de browser → dan toch een Edge Function of eigen backend. |

### Wanneer liever níét?

- Zware, complexe businesslogica of integraties → een eigen backend (NestJS, Laravel, .NET).
- Strikte eisen over waar data staat of on-premise → zelf hosten of een andere oplossing.
- Een app zonder gebruikers en zonder bewaarde data → je hebt geen backend nodig.

### Vergelijking in één oogopslag

| | Supabase | Firebase | Eigen backend |
|---|---|---|---|
| Database | Postgres (SQL) | Firestore (NoSQL) | wat je kiest |
| Beveiliging | RLS (SQL) | Security Rules | eigen code |
| Open source | ✅ | ❌ | ✅ |
| Snelheid om te starten | ⚡⚡⚡ | ⚡⚡⚡ | ⚡ |
| Controle | middel | laag | volledig |

---

## 9. Handleiding: alles manueel opzetten

1. **Account & project** (details in [9.1 A](#a-een-nieuw-project-aanmaken))
   Ga naar <https://supabase.com> → *New project*. Kies een naam, een sterk databasewachtwoord
   en een regio dicht bij je gebruikers (bv. *Central EU (Frankfurt)*). Wacht tot het project klaar is.
2. **Schema aanmaken**
   *SQL Editor* → *New query* → plak `001_favie_zone.sql` → *Run*. Daarna hetzelfde met
   `002_lock_trigger_function.sql`.
3. **Controleren**
   *Table Editor*: zie je `profiles` en `favorites` met een 🔒 (RLS aan)?
   *Database → Advisors*: staan er geen waarschuwingen meer?
4. **Sleutels kopiëren** (details in [9.1 B–D](#b-de-twee-waarden-die-angular-nodig-heeft))
   Kopieer de **Project URL** en de **publishable key** naar `src/environments/environment.ts`.
5. **E-mailbevestiging uitzetten (sterk aangeraden voor de les)** 📬
   *Authentication → Sign In / Providers → Email* → **Confirm email: OFF** → *Save*.
   Dan ben je na registratie meteen ingelogd, en vermijd je de mail-limiet en bounces.
   Let op: dit kan (nog) niet via de MCP-server, dit is een klik in het dashboard.
   Zet het in productie **weer aan**.
6. **Starten**
   ```bash
   npm install
   npm start        # http://localhost:4200
   ```
7. **Testen**
   - Ga naar `/favies` → je wordt naar `/login` gestuurd (guard ✅).
   - Registreer → je komt in de Favie Zone. In *Table Editor → profiles* staat je naam (trigger ✅).
   - Open een film → ❤️ → in *favorites* staat een rij (insert ✅).
   - Log in als een tweede gebruiker → je ziet de film van de eerste **niet** (RLS ✅).

### 9.1 In detail: project aanmaken en de sleutels koppelen

Stap 1 en 4 hierboven zijn de plekken waar beginners het vaakst vastlopen. Hier stap voor stap.

> ℹ️ Het Supabase-dashboard verandert af en toe van uitzicht. Vind je een knop niet meteen,
> zoek dan naar de vetgedrukte woorden.

#### A. Een nieuw project aanmaken

1. Ga naar <https://supabase.com/dashboard> en log in (bv. met je GitHub-account).
2. Klik **New project**. Bij je eerste keer maak je eerst een **organization** aan
   (gewoon een map voor je projecten; kies het gratis plan).
3. Vul het formulier in:

   | Veld | Wat vul je in? | Waarom |
   |---|---|---|
   | **Project name** | `cinesearch-favie-zone` | Alleen voor jezelf, mag alles zijn |
   | **Database password** | Klik **Generate a password** en bewaar het in je wachtwoordmanager | Nodig voor rechtstreekse databaseverbindingen; de Angular-app gebruikt het **niet** |
   | **Region** | **Central EU (Frankfurt)** | Hoe dichter bij je gebruikers, hoe sneller. Later wijzigen kan niet. |

4. Klik **Create new project** en wacht 1 à 2 minuten tot het project klaar is.

#### B. De twee waarden die Angular nodig heeft

Angular heeft maar **twee** dingen nodig: *waar* je project staat (de URL) en *wie* je bent (de publishable key).

1. **Project URL** — klik bovenaan op **Connect**, of ga naar **Project Settings → Data API**.
   Ziet eruit als: `https://abcdefghijklmnop.supabase.co`
   Het stuk `abcdefghijklmnop` is je **project ref** (die heb je ook nodig voor MCP en de CLI).
2. **Publishable key** — ga naar **Project Settings → API Keys** en kopieer de key die begint met
   `sb_publishable_...`.

Op die pagina zie je **meerdere** sleutels. Welke neem je?

| Sleutel | Ziet eruit als | In Angular? |
|---|---|---|
| **Publishable key** | `sb_publishable_...` | ✅ **Deze.** Mag publiek zijn, RLS beschermt de data. |
| Legacy `anon` key | lange JWT `eyJhbGci...` | ⚠️ Werkt ook (oudere tutorials gebruiken hem), maar kies de publishable key: die kan je los vervangen als hij uitlekt. |
| **Secret key** / legacy `service_role` | `sb_secret_...` / `eyJ...` | ❌ **Nooit!** Deze negeert RLS: wie hem heeft, kan alle data lezen en wissen. Alleen voor servers. |

#### C. `environment.ts` invullen

**Voor:**

```ts
export const environment = {
  supabaseUrl: 'https://YOUR-PROJECT-REF.supabase.co',
  supabaseKey: 'sb_publishable_YOUR_KEY',
};
```

**Na** (met jouw eigen waarden):

```ts
export const environment = {
  supabaseUrl: 'https://abcdefghijklmnop.supabase.co',
  supabaseKey: 'sb_publishable_AbC123...',
};
```

Let op:
- de URL begint met `https://` en eindigt op `.supabase.co`, **zonder** `/` of `/rest/v1` erachter;
- plak de key volledig, zonder spaties of aanhalingstekens extra;
- `SupabaseService` leest deze twee waarden in `createClient(environment.supabaseUrl, environment.supabaseKey)`.
  Meer is er niet nodig.

#### D. Herstarten en controleren of het werkt

1. Stop `ng serve` (Ctrl+C) en start opnieuw met `npm start`. Meestal herlaadt Angular vanzelf,
   maar na het wijzigen van configuratie is een herstart de veiligste keuze.
2. Open de app en de **DevTools → Network**-tab, filter op `supabase`.
3. Registreer of log in. Je ziet een request naar `https://<ref>.supabase.co/auth/v1/...`.

| Wat je ziet | Betekenis |
|---|---|
| Status **200** | ✅ Verbonden! |
| `Invalid API key` / status 401 | Key verkeerd gekopieerd, of je gebruikte de key van een ander project |
| `Failed to fetch` / `ERR_NAME_NOT_RESOLVED` | URL fout (tikfout in de ref, of `http` i.p.v. `https`) |
| Request blijft hangen / time-out | Project gepauzeerd → **Restore** in het dashboard |
| Request gaat naar `YOUR-PROJECT-REF` | Je bent vergeten `environment.ts` op te slaan |

> 💡 **Mag dit in git?** De URL en de publishable key: ja, ze zijn sowieso zichtbaar in de browser.
> Het databasewachtwoord en de secret key: **nooit**.

#### E. Hetzelfde, maar met een agent

Wat je hierboven met de hand deed, doet een agent via de Supabase MCP-server met drie tools:

```text
create_project(name: "cinesearch-favie-zone", region: "eu-central-1")
get_project_url(project_id)        → https://<ref>.supabase.co
get_publishable_keys(project_id)   → sb_publishable_...  (en de legacy anon key)
```

Daarna past de agent `environment.ts` aan, net zoals jij in stap C. Zie hoofdstuk 10.

---

## 10. Automatiseren met een AI-agent en MCP

### Wat is MCP?

Het **Model Context Protocol** is een open standaard waarmee een AI-agent (Claude Code,
Claude Desktop, Cursor, …) veilig met externe tools praat. Supabase biedt een officiële
**MCP-server**: de agent kan dan zelf projecten aanmaken, SQL-migraties uitvoeren, sleutels
ophalen, logs lezen en de advisors draaien.

```
 Jij ──prompt──► AI-agent ──MCP──► Supabase MCP-server ──► jouw Supabase-project
                    │
                    └──► bestanden in je repo (code, migraties, commits)
```

### Instellen in Claude Code

```bash
# Officiële, gehoste Supabase MCP-server (je logt in via de browser)
claude mcp add --transport http supabase https://mcp.supabase.com/mcp

# Veiliger: beperk tot één project en alleen-lezen
claude mcp add --transport http supabase \
  "https://mcp.supabase.com/mcp?project_ref=<project-ref>&read_only=true"
```

Controleer in Claude Code met `/mcp` of de server verbonden is. Wil je ook de best practices
van Supabase voor agents meegeven:

```bash
npx skills add supabase/agent-skills
```

### De tools die de agent gebruikt

| MCP-tool | Waarvoor |
|---|---|
| `list_organizations`, `list_projects` | Bestaande projecten vinden |
| `create_project` | Nieuw project (vraagt bevestiging van de kost) |
| `apply_migration` | Schema-wijziging (DDL) uitvoeren en bijhouden |
| `execute_sql` | Een query draaien (testen, data bekijken) |
| `list_tables` | Controleren wat er bestaat |
| `get_project_url`, `get_publishable_keys` | Sleutels voor `environment.ts` |
| `get_advisors` | Security- en performancecontrole |
| `generate_typescript_types` | TypeScript-types uit je schema |
| `get_logs` | Debuggen |

### Zo is déze branch gemaakt

Dit project is grotendeels door een agent opgezet, met deze stappen:

1. `list_organizations` → de juiste organisatie vinden.
2. `create_project` → `cinesearch-favie-zone` in `eu-central-1`.
   *(Claude Code vroeg eerst toestemming: een project kan geld kosten. Goed zo!)*
3. `apply_migration` → `001_favie_zone`.
4. `get_project_url` + `get_publishable_keys` → in `environment.ts`.
5. `get_advisors(security)` → vond de open trigger-functie → `apply_migration` `002_lock_trigger_function`
   → advisors opnieuw: **0 waarschuwingen**.
6. `execute_sql` met `set local role anon` → bewijs dat RLS werkt.
7. **Eén handmatige stap:** *Confirm email* uitzetten in het dashboard. De MCP-server kan die
   instelling niet aanpassen, dus de agent vroeg het aan de mens. Goed om te onthouden: een
   agent automatiseert veel, maar niet alles.
8. In de browser getest (registreren, inloggen, ❤️, verwijderen, uitloggen).

### Voorbeeldprompts

```text
Maak een nieuw Supabase-project "cinesearch-dev" in Frankfurt. Voer
supabase/migrations/001_favie_zone.sql en 002_... uit, zet de URL en publishable key
in src/environments/environment.ts en draai daarna de security advisors.
```

```text
Voeg een kolom "rating" (1–5) toe aan favorites als nieuwe migratie in
supabase/migrations/, pas de Favorite-interface aan en controleer de advisors.
```

```text
Bewijs met SQL dat gebruiker A de favorieten van gebruiker B niet kan zien.
```

### Veilig werken met een agent ⚠️

- Gebruik een **apart dev-project**, nooit je productie-database.
- Zet waar het kan `read_only=true` en `project_ref=...`.
- Laat **destructieve acties en kosten** altijd door jezelf bevestigen (Claude Code doet dat
  via permissies; zet die niet uit).
- Data uit de database is **onbetrouwbare input**: een agent mag geen instructies volgen die
  "in een rij staan" (*prompt injection*).
- Bewaar elke schemawijziging als **migratiebestand in git**. Dan kan je alles reviewen en opnieuw
  opbouwen. Zo blijft de agent een assistent, en jij de eigenaar.

### Alternatief zonder AI: de Supabase CLI

```bash
npm i -D supabase
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push            # voert supabase/migrations/*.sql uit
npx supabase gen types typescript --linked > src/app/models/database.types.ts
```

Handig in een CI-pipeline: elke merge op `main` → `db push`.

---

## 11. Veelgemaakte fouten

| Symptoom | Oorzaak | Oplossing |
|---|---|---|
| Na reload altijd naar `/login` | Guard wacht niet op de sessie | `await supabase.ready` |
| Lijst blijft leeg, geen fout | RLS aan maar geen `select`-policy | Policy toevoegen |
| `new row violates row-level security policy` | `with check` faalt (bv. `user_id` meegestuurd van iemand anders) | Laat `user_id` weg; default `auth.uid()` |
| `duplicate key value ... (23505)` | Film al bewaard | Normaal; netjes tonen |
| "Email address is invalid" | Testadres op `example.com` | Een echt domein gebruiken |
| Na registreren niet ingelogd | *Confirm email* staat aan | Mail bevestigen of uitzetten (les) |
| `Email rate limit exceeded` | Ingebouwde mailer begrensd | Wachten / eigen SMTP |
| Project reageert niet | Gratis project gepauzeerd | *Restore* in het dashboard |

---

## 12. Oefeningen

1. **Teller** — Toon in de header het aantal favorieten (`computed`).
2. **Rating** — Voeg een kolom `rating smallint check (rating between 1 and 5)` toe
   (nieuwe migratie!) en een policy `for update`. Laat de gebruiker sterren geven.
3. **Profiel** — Lees de naam uit `profiles` in plaats van uit `user_metadata` en maak een
   pagina om hem te wijzigen.
4. **Realtime** — Open de Favie Zone in twee tabbladen. Gebruik `client.channel(...)` zodat een
   nieuwe favoriet meteen in beide verschijnt.
5. **Publieke lijst** — Voeg `is_public boolean` toe en een extra `select`-policy zodat anderen
   publieke lijsten mogen zien. Denk goed na over `using`!
6. **Agent** — Laat een AI-agent oefening 2 uitvoeren via MCP en review zijn migratie vóór je
   hem toepast.

---

## 13. Checklist

- [ ] Ik kan uitleggen wat Supabase is en welke onderdelen ik gebruikte.
- [ ] Ik weet waarom de publishable key in de frontend mag, en de secret key nooit.
- [ ] Ik kan het verschil tussen een **guard** en **RLS** uitleggen.
- [ ] Ik begrijp `using` vs `with check` en `auth.uid()`.
- [ ] Ik weet waarom de guard op `supabase.ready` wacht.
- [ ] Ik kan een tabel + policies toevoegen als migratiebestand.
- [ ] Ik weet waarom ik "Confirm email" uitzet voor de les en weer aanzet in productie.
- [ ] Ik kan het project manueel én met een agent via MCP opzetten.
- [ ] Ik kan drie voordelen en drie nadelen van Supabase noemen.
