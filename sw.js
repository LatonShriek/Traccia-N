const CACHE = 'traccian-v71'; // v71: coda di invio al cloud (js/services/sync.js) e libreria Supabase disponibile anche offline. v70: Griglie col numero, dopo un conteggio sbagliato secondo tentativo, aiuto a tocco a scelta e soluzione; v69: Griglie con numeri di riga e colonna (nelle consegne e attorno alla griglia) e passaggio tocco/numero durante la seduta; v68: Intruso percettivo con errori concessi e aiuto sulla riga; v67: passaggio dei livelli con PdM generator tramite codice (Setup → «Passaggio livelli con PdM»); v60: rotazioni di Intruso solo su semi e note; v59: prove dimostrative anche per Intruso, Griglie, Inversione, Serie, PASAT, Running span, Cancellazione; corretto il Running Span che restava su «preparazione» al primo avvio; v58: segnalazione 🚧 «in costruzione» (Memoria, Scenari) e consegna delle Griglie visibile 5 s poi nascosta, rivedibile 2 volte; v57: Intruso con orientamenti (scala singoli/coppie/terne × nessuno/4/8 orientamenti), scritture non familiari già come singoli; v56: mezzi livelli e finestra di 2 blocchi anche in TAPAT e Cancellazione (conteggio a blocchi di 4 tavole); v49: motore ibrido (asse fine sul generatore, tempo separato); v48: Intruso torna alla progressione PdM (solo tempo tarato); v47: Intruso tarato (livello 10 da 3,5 a 2,5 simboli/s), prove per profilo; v46: menù esplodibili per dominio, profili consigliati, punteggio graduato Griglie ±1, efficienza accuratezza-velocità, colori Griglie ritoccati; v44: Progressiva tolta (migra al Classico); v43: Griglie a tocco con correzione, riscontro a quadratini ovunque, Cancellazione solo Classico; v42: durata a minuti, riscontro per prova, Inversione con 1-3 consegne dopo lo stimolo e pool a mano, schermo più grande, layout Cancellazione organizzato; v41: Serie alternate fusa in Categorizzazione condizionale (un solo motore e storico, struttura 6); v40: Serie alternate e Categorizzazione condizionale in una scheda con scala unica (livello 11 = 2-back); v39: Inversione con tempo fisso, consegne a rotazione/doppie, colore e grandezza; v38: Inversione e riordino (tastiera a schermo); griglie.js finalmente nel precache offline; v37: Griglie attentive sempre con 10 consegne e risposte a due numeri / quale e di quanti; v36: Griglie attentive (porting del generatore); v35: Setup a sezioni espandibili e barra «Avvia sessione» fissa; v33: Serie alternate a tocco; v32: Intruso percettivo e PASAT a tocco; v31: sezione «Misure di rivalutazione» nel selettore e ruolo (misura/allenamento/entrambi) per ogni esercizio, nessun parametro clinico cambiato. v30: tasto indietro di sistema (Android/browser) allineato a «← Indietro», conferma durante una prova, conto alla rovescia che non fa partire sessioni fantasma, uscita dall'app che funziona davvero. v29: corretto «← Indietro» che restava sulla stessa schermata (navStack impilava duplicati della hub). v28: barra «← Indietro» uguale in tutte le schermate (navStack) e storico a sedute espandibili (js/core/session-groups.js, js/ui/history-view.js). v27: copia di sicurezza JSON dei dati locali (js/services/backup.js, passo 8) con pulsanti nello storico. v26: prova dimostrativa in js/exercises/demo.js, presetCfgOf in registry.js, randomMistaTargetSeq in pools.js (5k), stesso contenuto. v25: testo del CSV e HTML del report RCI in js/exercises/export.js (5j), stesso contenuto. v24: record della seduta e punteggi in js/exercises/record.js (5i), stesse formule. v23: registro degli esercizi e configurazione di partenza in js/exercises/registry.js (5h), stessi valori. v22: brani, liste e percorsi delle strategie di memoria in js/exercises/memoria.js (5g), logica invariata. v21: motore e scenari del compito a obiettivi in js/exercises/goaltask.js (5f), logica invariata. v20: valutazione delle prove e adattamento del livello in js/exercises/resolve.js (5e), logica invariata. v19: tavole Neglect in js/exercises/neglect.js (5d), logica invariata. v18: sequenze chiuse e tabelle di regole in js/core/rules.js e js/exercises/ (5c), logica invariata. v17: generatori Go/No-Go, TAPAT, Doppio compito e Running Span in js/exercises/ (5b), logica invariata. v16: generatore N-back in js/exercises/nback.js, materiale misto in pools.js (5a), logica invariata. v15: query Supabase in js/services/cloud.js (4b), stesse query e regole. v14: salvataggio locale in js/services/local-store.js (4a), stessi dati e chiavi. v13: regola di titolazione unica in js/core/adapt.js (3c), stessi valori. v12: fasce strutturali in js/core/bands.js (3c), tabella ISI Simon=ANT e forma non verbale delle sonde di screening derivata dalla verbale (3d), valori invariati. v11: dati stimoli (POOLS) e motore di screening spostati in js/core/pools.js e screening.js (passo 3b, valori invariati). v10: punteggi (EZ-diffusion, LISAS, riepilogo esercizi) spostati in js/core/scores.js (passo 3b, formule invariate). v9: titolazione e hint spostati in js/core/titration.js (passo 3b, testi invariati). v8: tabelle dei livelli spostate in js/core/levels.js (passo 3b, valori invariati). v7: logica pura spostata in js/core/ (moduli ES, nuovi file in precache). v6: un account senza ruolo (né operatore né paziente) non entra più nell'app. v5: CSS spostato in css/app.css. v4: corretto il bug che intercettava anche le chiamate cross-origin a Supabase — bump per pulire qualunque risposta rimasta in cache dalla versione precedente
const ASSETS = ['./', './index.html', './css/app.css', './js/core/keylayout.js', './js/core/stats.js', './js/core/assi.js', './js/core/passaggio.js', './js/core/records.js', './js/core/rci.js', './js/core/levels.js', './js/core/titration.js', './js/core/scores.js', './js/core/pools.js', './js/core/screening.js', './js/core/bands.js', './js/core/adapt.js', './js/core/profili.js', './js/services/local-store.js', './js/services/cloud.js', './js/services/backup.js', './js/services/sync.js', './js/ui/sync-badge.js', './js/core/session-groups.js', './js/ui/history-view.js', './js/ui/setup-sections.js', './js/exercises/nback.js', './js/exercises/gonogo.js', './js/exercises/tapat.js', './js/exercises/dualtask.js', './js/exercises/runningspan.js', './js/exercises/pasat.js', './js/exercises/serie.js', './js/exercises/intrusopercettivo.js', './js/exercises/griglie.js', './js/exercises/inversione.js', './js/exercises/inversione-data.js', './js/core/rules.js', './js/exercises/sequenza.js', './js/exercises/stopsignal.js', './js/exercises/ant.js', './js/exercises/switching.js', './js/exercises/simon.js', './js/exercises/mantenimento.js', './js/exercises/categorizzazione.js', './js/exercises/neglect.js', './js/exercises/resolve.js', './js/exercises/goaltask.js', './js/exercises/memoria.js', './js/exercises/registry.js', './js/exercises/record.js', './js/exercises/export.js', './js/exercises/demo.js', './manifest.json', './icon-192.png', './icon-512.png'];

// Unica risorsa esterna da conservare: senza, un avvio offline non ha il client Supabase
// e i dati nuovi non verrebbero annotati per l'invio.
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(ASSETS);
    try{ await c.put(SUPABASE_JS, await fetch(SUPABASE_JS, { mode: 'no-cors' })); }catch(_){ /* si riprova al primo uso */ }
  }));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (e.request.url === SUPABASE_JS) {
    e.respondWith(
      fetch(e.request).then(resp => {
        if (resp && (resp.ok || resp.type === 'opaque')) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(SUPABASE_JS, copia));
        }
        return resp;
      }).catch(() => caches.match(SUPABASE_JS))
    );
    return;
  }
  // BUG REALE corretto qui: prima di questa modifica, QUALUNQUE richiesta
  // GET veniva intercettata — comprese le chiamate a Supabase (*.supabase.co),
  // che sono letture dinamiche (operatori, sessioni_login, pazienti,
  // accessi, storico...), mai risorse statiche dell'app da mettere in
  // cache. Intercettarle con la stessa strategia "cache-first" pensata per
  // icone/manifest significa sia servire dati vecchi, sia — quello che ha
  // fatto scoprire il problema — una race fra caches.match() e fetch() in
  // parallelo che a volte produce "Failed to execute 'clone' on
  // 'Response': Response body is already used". Il service worker di
  // un'app deve gestire solo le risorse del proprio stesso dominio.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  const isNavigation = e.request.mode === 'navigate' || e.request.destination === 'document';
  if (isNavigation) {
    // Network-first for the app shell: always show the latest deployed
    // version when online; fall back to cache only if offline.
    e.respondWith(
      fetch(e.request).then(resp => {
        if (resp && resp.status === 200) caches.open(CACHE).then(c => c.put(e.request, resp.clone()));
        return resp;
      }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
    );
    return;
  }
  // Cache-first for static assets (icons, manifest) — these rarely change.
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(resp => {
        if (resp && resp.status === 200) caches.open(CACHE).then(c => c.put(e.request, resp.clone()));
        return resp;
      }).catch(() => cached);
      return cached || network;
    })
  );
});

