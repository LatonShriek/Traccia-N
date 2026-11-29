// Coda di invio al cloud. NUOVO codice.
// Regola: ogni dato prodotto con un account viene PRIMA annotato qui (localStorage),
// poi inviato. La voce si toglie solo quando Supabase conferma senza errore.
// supabase-js non lancia eccezioni: restituisce { error }, che va sempre letto.
// Ogni voce appartiene all'account che l'ha creata (uid) e parte solo con quello.
// Tipi: 'sessione' (ref = id seduta), 'profilo' (ref = id profilo in presenza),
// 'profilo-elimina', 'paziente' (ref = id in tabella 'pazienti': patch e livelli).
// Per sedute e profili si rilegge il dato locale al momento dell'invio, così partono
// anche le modifiche fatte nel frattempo.
import { KEY, readJSON, writeJSON, removeKey, listByPrefix } from './local-store.js';
import { recToRow, localPatientToRow } from './cloud.js';

const chiave = (kind, ref) => KEY.outbox + kind + ':' + ref;
function controlla(res){ if(res && res.error) throw res.error; return res; }

export function createSync({ getSb, getUid, isOnline, onChange }){
  let inCorso = null, ripeti = false, contatore = 0;
  const avvisa = () => { try{ if(onChange) onChange(); }catch(e){} };
  const voci = () => listByPrefix(KEY.outbox).map(x => x.value).sort((a,b) => a.queuedAt - b.queuedAt);
  const nuovaRev = () => Date.now() + '-' + (++contatore) + '-' + Math.random().toString(36).slice(2,6);
  const inAttesa = (kind, ref) => !!readJSON(chiave(kind, ref));

  // Annota una voce. Restituisce false se non c'è un account o se la memoria è piena.
  function enqueue(kind, ref, uid, data){
    if(!uid || !ref) return false;
    const k = chiave(kind, ref), prima = readJSON(k);
    let d = data || null;
    if(kind === 'paziente' && prima && prima.uid === uid){
      const p = prima.data || {};
      d = { patch: Object.assign({}, p.patch, d && d.patch), livelli: Object.assign({}, p.livelli, d && d.livelli) };
    }
    try{
      writeJSON(k, { kind, ref, uid, data: d, rev: nuovaRev(), queuedAt: prima ? prima.queuedAt : Date.now(), errore: null });
      if(kind === 'profilo-elimina') removeKey(chiave('profilo', ref));
    }catch(e){ console.error('coda di invio: scrittura fallita', e); return false; }
    avvisa();
    return true;
  }

  async function invia(sb, v, ruolo){
    if(v.kind === 'sessione'){
      const rec = readJSON(KEY.session + v.ref);
      if(!rec) return;
      controlla(await sb.from('sessioni').upsert(recToRow(rec, { id: v.uid }, await ruolo())));
    } else if(v.kind === 'profilo'){
      const p = readJSON(KEY.localPatient + v.ref);
      if(!p) return;
      controlla(await sb.from('pazienti_locali').upsert(localPatientToRow(p, v.uid)));
    } else if(v.kind === 'profilo-elimina'){
      controlla(await sb.from('pazienti_locali').delete().eq('id', v.ref).eq('operatore_id', v.uid));
    } else if(v.kind === 'paziente'){
      const patch = Object.assign({}, v.data && v.data.patch);
      const livelli = (v.data && v.data.livelli) || {};
      if(Object.keys(livelli).length){
        const r = controlla(await sb.from('pazienti').select('livelli_esercizi').eq('id', v.ref).maybeSingle());
        if(!r.data) throw new Error('paziente non trovato o non accessibile');
        patch.livelli_esercizi = Object.assign({}, r.data.livelli_esercizi, livelli);
      }
      // select: un update bloccato dalle regole non dà errore, tocca solo zero righe.
      const r = controlla(await sb.from('pazienti').update(patch).eq('id', v.ref).select('id'));
      if(!r.data || !r.data.length) throw new Error('nessuna riga aggiornata');
    }
  }

  async function giro(){
    const sb = getSb(), uid = getUid();
    if(!sb || !uid || !isOnline()) return;
    // Il ruolo (paziente o operatore) si chiede al server: offline o con errore non si indovina.
    let ruoloLetto;
    const ruolo = async () => {
      if(ruoloLetto === undefined){
        const r = controlla(await sb.from('pazienti').select('operatore_id').eq('id', uid).maybeSingle());
        ruoloLetto = r.data || null;
      }
      return ruoloLetto;
    };
    for(const v of voci()){
      if(v.uid !== uid) continue;
      if(getUid() !== uid) return; // l'account è cambiato durante il giro
      const k = chiave(v.kind, v.ref);
      const attuale = readJSON(k);
      if(!attuale || attuale.rev !== v.rev){ ripeti = true; continue; }
      try{
        await invia(sb, v, ruolo);
        const dopo = readJSON(k);
        if(dopo && dopo.rev === v.rev) removeKey(k); else ripeti = true; // cambiata durante l'invio: riparte
      }catch(e){
        const dopo = readJSON(k);
        if(dopo && dopo.rev === v.rev){
          try{ writeJSON(k, Object.assign(dopo, { errore: String((e && e.message) || e) })); }catch(_){}
        }
        console.error('invio al cloud non riuscito (' + v.kind + ')', e);
      }
      avvisa();
    }
  }

  // Un solo giro alla volta; chi chiama durante un giro ne fa partire un altro alla fine.
  function flush(){
    if(inCorso){ ripeti = true; return inCorso; }
    inCorso = (async () => {
      try{ do{ ripeti = false; await giro(); }while(ripeti); }
      finally{ inCorso = null; avvisa(); }
    })();
    return inCorso;
  }

  function stato(){
    const tutte = voci(), uid = getUid();
    const mie = tutte.filter(v => v.uid === uid);
    const conErrore = mie.find(v => v.errore);
    return { totale: tutte.length, mie: mie.length, altre: tutte.length - mie.length, errore: conErrore ? conErrore.errore : null };
  }

  // Sedute presenti su questo dispositivo ma assenti nel cloud e non già in coda.
  // Legge gli id a pagine (il server ne restituisce al massimo 1000 per richiesta).
  // Lancia in caso di errore: senza risposta certa non si dichiara nulla.
  async function sedutaMancanti(){
    const sb = getSb(), uid = getUid();
    if(!sb || !uid || !isOnline()) throw new Error('serve la connessione con l\'accesso effettuato');
    const remoti = new Set();
    for(let da = 0; ; ){
      const r = controlla(await sb.from('sessioni').select('id')
        .or('operatore_id.eq.' + uid + ',paziente_id.eq.' + uid)
        .order('id', { ascending: true }).range(da, da + 999));
      const righe = r.data || [];
      if(!righe.length) break;
      righe.forEach(x => remoti.add(x.id));
      da += righe.length;
    }
    return listByPrefix(KEY.session).map(x => x.value)
      .filter(rec => rec && rec.id && !remoti.has(rec.id) && !inAttesa('sessione', rec.id));
  }

  return { enqueue, flush, stato, inAttesa, sedutaMancanti };
}
