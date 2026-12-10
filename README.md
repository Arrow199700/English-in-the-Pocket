# English in the Pocket

Piccolo sito statico per consultare espressioni inglesi di tutti i giorni, divise in 8 sezioni.
Funziona senza installazioni: basta aprire `index.html` oppure pubblicarlo con GitHub Pages.

## Cosa fa
- 8 sezioni espandibili (circa 200 espressioni), con piccoli sottotitoli all'interno.
- Ricerca in italiano e inglese (ignora gli accenti).
- Preferiti, salvati nel browser.
- Pulsante 🔊 per ascoltare la frase, se il browser lo supporta.
- Tema chiaro/scuro automatico e layout pensato per il telefono.
- Accesso facoltativo via email (link magico) per sincronizzare i preferiti.

## Provarlo in locale
Apri `index.html` con doppio clic. Per un test più fedele:

    python -m http.server 8000

poi vai su http://localhost:8000

## Pubblicarlo con GitHub Pages
1. Crea un nuovo repository (separato da quello dei rifiuti), per esempio `english-in-the-pocket`.
2. Carica questi file nella cartella principale.
3. Su GitHub: Settings -> Pages -> Build and deployment -> Source: Deploy from a branch -> Branch: `main`, cartella `/ (root)` -> Save.
4. Dopo uno o due minuti il sito sarà all'indirizzo `https://TUOUSERNAME.github.io/english-in-the-pocket/`.

## Come lavorare con Git

**Idea di base:** `main` è la versione pubblica del sito. Per provare modifiche senza rischi si lavora su un ramo (branch) separato e poi lo si unisce a `main`.

## Comandi Git di tutti i giorni

### Il ciclo normale

1. Modifica i file e provali in locale (Go Live in VS Code).
2. Salva (Ctrl+S).
3. `git status` per vedere cosa è cambiato.
4. `git add .` per preparare i file.
5. `git commit -m "Cosa ho fatto"` per salvare lo scatto sul computer.
6. `git push` per inviarlo a GitHub: il sito si aggiorna in 1-2 minuti.

In VS Code i passi 4-6 sono: **+**, messaggio con la spunta, poi **Sync Changes**.

### I comandi

| Comando | Cosa fa | Quando |
|---|---|---|
| `git status` | Mostra i file modificati e se sei avanti rispetto a GitHub | Prima di ogni commit, o quando non sei sicuro |
| `git add .` | Prepara tutti i file modificati per il commit | Prima di `commit` |
| `git commit -m "…"` | Salva lo scatto in locale | Dopo `add` |
| `git push` | Invia i commit a GitHub (pubblica) | Quando il lavoro è pronto |
| `git pull origin main` | Scarica da GitHub le novità | Se hai modificato da un altro computer o dal sito di GitHub |
| `git log --oneline` | Elenca i commit passati | Per vedere la cronologia |
| `git restore nome-file` | Annulla le modifiche non ancora salvate in un commit | Se hai rotto un file e vuoi tornare indietro |

### Cosa ricordarsi

- **Push = pubblicazione.** Finché non lo fai, nulla cambia per gli altri.
- **Prova sempre prima in locale** e controlla in console (F12) che non ci siano errori.
- **Dopo il push** aspetta 1-2 minuti e ricarica con Ctrl+F5. Sull'iPhone, chiudi e riapri la pagina.
- **Nel repository pubblico** non vanno mai chiavi segrete (`service_role`, `sb_secret`). La chiave pubblica di Supabase in `config.js` va bene.
- **Prima di modificare**, se hai toccato i file da un altro posto (altro PC o editor su GitHub), fai `git pull origin main`.
- **Messaggi di commit** brevi e chiari (per esempio "Aggiungo modi di dire"): fra un mese ti servono per ritrovare cosa hai cambiato.

## Come aggiungere o modificare frasi
Apri `data_eng.js` o altri es.  `data_de.js`. Le frasi sono raggruppate in sotto-liste (`CATEGORIES`); in fondo al file, `SECTIONS` le riunisce in 8 sezioni. Ogni frase ha questa forma:

    ["inglese", "italiano", "esempio inglese", "esempio italiano", "nota facoltativa"]

Esempio e nota possono essere stringhe vuote `""`.
Per non perdere i preferiti già salvati, aggiungi le nuove frasi in fondo alla sotto-lista: l'identificativo di ogni frase dipende dalla sua posizione.

## Attivare l'accesso facoltativo (Supabase)
Senza questa parte il sito funziona già, con preferiti salvati solo nel browser.

1. Crea un progetto gratuito su https://supabase.com
2. Nel progetto apri SQL Editor ed esegui:

        create table public.favorites (
          user_id uuid not null references auth.users(id) on delete cascade,
          phrase_id text not null,
          created_at timestamptz not null default now(),
          primary key (user_id, phrase_id)
        );

        alter table public.favorites enable row level security;

        create policy "legge solo le proprie preferite"
          on public.favorites for select using (auth.uid() = user_id);
        create policy "aggiunge solo le proprie preferite"
          on public.favorites for insert with check (auth.uid() = user_id);
        create policy "aggiorna solo le proprie preferite"
          on public.favorites for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
        create policy "elimina solo le proprie preferite"
          on public.favorites for delete using (auth.uid() = user_id);

3. In Authentication -> URL Configuration imposta Site URL sull'indirizzo del sito
   (e aggiungi lo stesso indirizzo tra i Redirect URLs).
4. In Project Settings -> API copia Project URL e la chiave anon / public, poi incollale in `config.js`.

La chiave `anon` è fatta per essere pubblica: la protezione dei dati è affidata alle regole RLS dell'SQL qui sopra.
**Non inserire mai** nel repository la chiave `service_role`.

## Nota sulle traduzioni
Le traduzioni indicano il significato naturale nel contesto, non sempre la corrispondenza parola per parola.



## Nuove modifiche applicabili (aggiornato al 10 dicembre 2026)

- **Pulsanti-etichetta per saltare ai gruppi.** Se un giorno le frasi diventassero molte di più (diverse centinaia), una soluzione più comoda di un secondo livello di toggle sarebbe una fila di piccoli pulsanti-etichetta ("Organizzarsi", "Accettare", "Futuro") sotto la barra di ricerca, per saltare direttamente al gruppo. Con la quantità attuale (circa 230 frasi) sarebbe già troppo.
- **Altri verbi dall'Oxford 3000:**
- **Sezione "Parole" (portafoglio, foglie)** e, se i dati crescono molto, il passaggio a Supabase: idee future, non urgenti. nuovi gruppi, per esempio comunicazione, spostamenti e soldi.

- **Modi di dire:** arricchire i dati con parole italiane per la ricerca, altri modi di dire e note più complete. fatta ✅

- **Altri verbi dall'Oxford 3000:** nuovi gruppi, per esempio comunicazione, spostamenti e soldi.

- **Irregolari:** restano come sono, finché non diventano un problema.

- **Sezione Chip del filtro per argomento:** in pausa (il codice è pronto, con il bordo tratteggiato).
  Idea in valutazione: mettere i filtri dentro la barra di ricerca, allineati a destra.
  Consiglio di Claude: non mettere tutti i 9 chip nella barra, perché su telefono non c'entrano.
  Al loro posto, un'icona filtro a destra nella barra (accanto alla ✕) che apre i chip sotto la barra.
  Quando un argomento è attivo, compare come piccolo chip dentro la barra, a sinistra della ✕.
  aggiungere vicino alla barra di ricerca, il tag da assegnarci (per esempio se sto cercando qualcosa inerente al Lavoro allora vorrei già filtrare per argomento "Lavoro💼")

- **Lingue multiple con le bandiere: in pausa.**  fatta ✅

- **migliorare logica di ricerca. con tag nascosti e altra logica** fatta ✅

- **Aggiungere una lingua di partenza** per rendere internazionale l'app, da fare quando e se otterrò più sostenitori


Obiettivo: app indipendente dalla lingua. Aggiungere una lingua nuova deve voler dire solo creare data_<lingua>.js (più la bandiera e una riga in index.html), senza toccare app.js.
Piano "app multilingua"
Dati della lingua dentro il suo file. Ogni data_<lingua>.js contiene anche:
  **-META:** nome, bandiera, prefisso dei preferiti, testo della barra di ricerca, voce per la pronuncia;
  **-SEARCH:** le parole vuote (stop) e quelle di contorno (weak) di quella lingua.
  **-Lingua di partenza** (italiano) in un file a parte, base_it.js, con le sue liste stop e weak. 
  Prepara il terreno all'idea di una lingua di partenza diversa.

 -**app.js generico. Niente più liste o lingue scritte dentro:** unisce le liste della lingua di partenza e di quella studiata. L'elenco delle lingue lo ricava dai file caricati.

**-Ricerca ordinata per pertinenza:** prima le frasi che hanno le parole nella frase stessa, poi quelle che le hanno solo nei tag o nel titolo della categoria. Risolve casi come "vorrei conoscere" (31 risultati, con quella giusta in mezzo).
Limite noto: il "taglio dell'ultima lettera" funziona per lingue con parole separate da spazi (italiano, inglese, tedesco, spagnolo, francese…). Non va bene per cinese o giapponese. fatta ✅
