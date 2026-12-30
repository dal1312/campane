# Campane — resoconto per una nuova chat

## Cos'è il progetto
Web app di campane tibetane (7 campane, 3D, suono sintetizzato, sessioni automatiche). Pensata per il telefono e il PC.
Stack: TanStack Start + React + Vite 8 + Tailwind 4, Web Audio (suono generato in tempo reale, nessun campione audio), three.js (campana e batacchio 3D).
Lingua dell'app e dell'utente: italiano. L'utente scrive in fretta, con molti refusi: rispondere in italiano, breve, prima la risposta.

## Dove si trova
- Cartella: `D:\CAMPANE` (git, ramo `main`).
- GitHub (repo pubblico): `dal1312/campane`. Sito: https://dal1312.github.io/campane/ (GitHub Pages, build statica con `npm run build:pages`; resta anche la build per Vercel).
- Ultimo commit su GitHub: `c08d826`. Il commit locale più recente (non caricato) è descritto sotto.
- Avvio in locale: `npm run dev` (http://127.0.0.1:4320). Controlli: `npm run typecheck`, `npx eslint src`, `npm test` (12 test).

## File principali
- `src/lib/bowls.ts` — le 7 campane (Ultabati 144, Jambati 216, Lingam 288, Thadobati 432, Manipuri 540, Mani 576, Naga 360 Hz), sintesi del colpo, sfregamento (puja), ambienti (pioggia, onde, ruscello), `setPitchScale`.
- `src/lib/compositions.ts` — percorsi automatici: riposo, respiro, concentrazione, Tappeto, parametrica; curva di sessione.
- `src/lib/songs.ts` — brani pronti (Alba, Onde, Sera, Tempio, Stelle, Notte, Due voci).
- `src/components/temple.tsx` — interfaccia (Suona / Ascolta, Vista, Durata, Tono, Ambiente).
- `src/components/bowl-3d.tsx` — scena 3D: campana, cuscino, acqua, batacchio, luci.
- `DESIGN.md` — linguaggio visivo. `scripts/build-pages.mjs` — build statica.

## Cosa è stato fatto (in sintesi)
- Timer audio affidabili a schermo spento, riverbero, multi-touch, "Continuo", ambienti stereo.
- Campane 3D con foto, batacchio che colpisce di lato sotto il bordo, sfregamento, smorzamento.
- Vista "Solo campana" o "Con pad"; il pannello Ascolta ha solo i pulsanti audio.
- Percorso "Tappeto" (campane sempre accese, onde lente), curva di sessione, pause lunghe.
- Controllo "Tono": Profondo (x0,42), Grave (x0,5, predefinito), 432 Hz (originale).
- Brani rifatti: tolti 6 non adatti (troppo ritmici o acuti), aggiunto "Due voci".
- Grafica realistica: cuscino, acqua con onde, bagliore sul bordo, luce di candela, polvere, ombre. La campana resta ferma al colpo: si muove solo il batacchio.
- Pubblicato su GitHub Pages (sempre con ora commit neutra 12:00 UTC, su richiesta dell'utente).

## Punto della situazione sul suono (la parte aperta)
- L'utente non è soddisfatto del suono: lo trova "pessimo", "metallico", poi "troppo lungo". Chi scrive non può ascoltare: ogni modifica è fatta alla cieca.
- Dopo vari ritocchi peggiorativi, il colpo (`strike()` in `bowls.ts`) è stato riportato alla versione del commit `3833b85`, con solo `pitchScale` aggiunto. Sfregamento e ambienti non sono stati toccati.
- Misura su 109 colpi di una registrazione vera (solo per spunti, non pubblicata): centro dello spettro circa 316 Hz, energia sopra 1,5 kHz 0,04%. Il mio Thadobati in Grave: 261 Hz, 0,07% (vicino). A 432 Hz: 521 Hz, 1,18% (circa 30 volte più acuto, è il suono "metallico").
- Naga era a 648 Hz: l'utente dice che "un suono così non esiste". Ora è 360 Hz (Lingam, Naga, Thadobati = 288, 360, 432, accordo maggiore 4:5:6). Mani (576 Hz) è ora la più acuta.
- Ipotesi per il telefono (non verificata): lo speaker dell'iPhone taglia sotto circa 300 Hz, quindi con toni bassi restano solo le armoniche acute e il suono sembra sottile. Idea non fatta: tono intermedio (circa x0,7) per i telefoni.
- Non fatto: correzione analoga per lo sfregamento; confronto del decadimento con una campana vera (la registrazione ha colpi sovrapposti).

## Vincoli dell'utente (da rispettare)
- Non pubblicare né importare le registrazioni di riferimento: servono solo per spunti. `D:\CAMPANE\_to_delete\ref\ref.wav` (73 MB) non va mai committato (la cartella `_to_delete` è ignorata da git).
- Audio di riferimento, solo per analisi e mai da pubblicare, in `D:\CAMPANE\_to_delete\ref\`: `ref.wav` (copia a 16 kHz del video DEEP RELAX, 40 min), `Incontro_al_suono_delle_campane_tibetane.ogg` (37 min) e `Suono_terapia_con_la_Campane_Tibetane.ogg` (73 min), questi due ridotti a mono 16 kHz. Il video originale è in `D:\UVT_Unica\video\Scaricati\`.
- Non cancellare file dell'utente senza permesso (spostare in `_to_delete/`). Non fare commit o push se non richiesto.
- Commit con data neutra: `GIT_AUTHOR_DATE` e `GIT_COMMITTER_DATE` = `AAAA-MM-GGT12:00:00+0000`. I primi 3 commit su GitHub mostrano ancora l'ora reale (00:24–01:04); riscriverli richiede un force push, che l'utente ha rifiutato.
- Mai affermare di aver ascoltato l'audio. Dire sempre cosa è stato verificato e cosa no.
- Ambiente Windows: usare git di Windows; la shell Linux montata lascia file `.lock`.

## Prossimi passi sensati
1. Far ascoltare all'utente la versione attuale e capire dove è il difetto: colpo, sfregamento o ambiente.
2. Se il difetto è solo sul telefono: aggiungere un tono intermedio o una correzione per lo speaker.
3. Valutare la sintesi del colpo contro campane vere (inarmonicità, decadimento) invece di ritoccarla a caso.
4. Caricare su GitHub solo quando l'utente conferma che il suono va bene.
