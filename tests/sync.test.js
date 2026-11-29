'use strict';
const { importCore } = require('./lib/core');

// Coda di invio (js/services/sync.js) con un localStorage e un Supabase finti.
// Il Supabase finto si comporta come supabase-js: non lancia, restituisce { data, error }.
function fakeStorage(){
  const m = new Map();
  return { m, get length(){ return m.size; }, key:i=>[...m.keys()][i] ?? null,
    getItem:k=>m.has(k)?m.get(k):null, setItem:(k,v)=>m.set(k,String(v)), removeItem:k=>m.delete(k) };
}
function fakeSb(){
  const db = { sessioni:new Map(), pazienti_locali:new Map(), pazienti:new Map() };
  const s = { db, errore:null, durante:null, limite:1000, from(table){
    const q = { op:'select', row:null, eqs:[], one:false, da:0, a:null };
    const api = {
      select(){ return api; }, or(){ return api; }, order(){ return api; },
      range(da,a){ q.da=da; q.a=a; return api; },
      eq(c,v){ q.eqs.push([c,v]); return api; }, maybeSingle(){ q.one=true; return api; },
      upsert(r){ q.op='upsert'; q.row=r; return api; }, update(r){ q.op='update'; q.row=r; return api; }, delete(){ q.op='delete'; return api; },
      then(res,rej){ return (async()=>{
        if(s.durante && q.op!=='select'){ const f=s.durante; s.durante=null; await f(); }
        if(s.errore) return { data:null, error:{ message:s.errore } };
        const t = db[table]; const match = r=>q.eqs.every(([c,v])=>r[c]===v);
        if(q.op==='upsert'){ t.set(q.row.id, Object.assign({}, t.get(q.row.id), q.row)); return { data:null, error:null }; }
        if(q.op==='delete'){ [...t.values()].filter(match).forEach(r=>t.delete(r.id)); return { data:null, error:null }; }
        const rows = [...t.values()].filter(match);
        if(q.op==='update'){ rows.forEach(r=>Object.assign(r,q.row)); return { data:rows.map(r=>({id:r.id})), error:null }; }
        if(q.one) return { data:rows[0]||null, error:null };
        const fine = q.a==null ? rows.length : q.a+1;
        return { data:rows.slice(q.da, Math.min(fine, q.da+s.limite)), error:null };
      })().then(res,rej); }
    };
    return api;
  }};
  return s;
}

module.exports = async function run(t){
  const prima = global.localStorage, errPrima = console.error;
  global.localStorage = fakeStorage();
  console.error = ()=>{};
  try{
    const { createSync } = await importCore('../services/sync.js');
    const { KEY, writeJSON } = await importCore('../services/local-store.js');
    const C = await importCore('../services/cloud.js');
    let sb, uid, online;
    const nuovo = () => { global.localStorage = fakeStorage(); sb = fakeSb(); uid = 'op1'; online = true;
      return createSync({ getSb:()=>sb, getUid:()=>uid, isOnline:()=>online }); };
    const seduta = id => { writeJSON(KEY.session+id, { id, ts:1, taskMode:'nback' }); return id; };

    await t.group('sedute: offline, errore, ritorno della rete', async () => {
      const q = nuovo(); online = false;
      t.ok(q.enqueue('sessione', seduta('s1'), 'op1'), 'voce annotata'); await q.flush();
      t.eq([sb.db.sessioni.size, q.stato().mie], [0,1], 'offline: resta in coda');
      online = true; sb.errore = 'Failed to fetch'; await q.flush();
      t.eq([q.stato().mie, q.stato().errore], [1,'Failed to fetch'], 'errore restituito (non lanciato): resta in coda e si vede');
      sb.errore = null; await q.flush();
      t.eq([sb.db.sessioni.size, q.stato().totale], [1,0], 'confermata: tolta dalla coda');
      t.eq(sb.db.sessioni.get('s1').operatore_id, 'op1', 'operatore corretto');
    });
    await t.group('ruolo paziente chiesto al server', async () => {
      const q = nuovo(); uid = 'pz1'; sb.db.pazienti.set('pz1', { id:'pz1', operatore_id:'opX' });
      q.enqueue('sessione', seduta('s2'), 'pz1'); await q.flush();
      t.eq([sb.db.sessioni.get('s2').paziente_id, sb.db.sessioni.get('s2').operatore_id], ['pz1','opX'], 'riga come paziente');
    });
    await t.group('ogni dato parte solo con il suo account', async () => {
      const q = nuovo(); q.enqueue('sessione', seduta('s3'), 'opAltro'); await q.flush();
      t.eq([sb.db.sessioni.size, q.stato().altre, q.stato().mie], [0,1,0], 'non inviato con un altro account');
      uid = null; await q.flush(); t.eq(sb.db.sessioni.size, 0, 'senza accesso non parte nulla');
      uid = 'opAltro'; await q.flush(); t.eq(sb.db.sessioni.size, 1, 'parte con il proprio account');
      t.eq(q.enqueue('sessione', 's3', null), false, 'senza account non si annota');
    });
    await t.group('modifica durante l\'invio: non va persa', async () => {
      const q = nuovo(); const p = nome => writeJSON(KEY.localPatient+'lp1', { id:'lp1', nome, createdAt:1 });
      p('vecchio'); q.enqueue('profilo','lp1','op1');
      sb.durante = async () => { p('nuovo'); q.enqueue('profilo','lp1','op1'); q.flush(); };
      await q.flush();
      t.eq([sb.db.pazienti_locali.get('lp1').nome, q.stato().totale], ['nuovo',0], 'inviata la versione più recente');
    });
    await t.group('eliminazione di un profilo', async () => {
      const q = nuovo(); sb.db.pazienti_locali.set('lp2', { id:'lp2', operatore_id:'op1' });
      online = false; writeJSON(KEY.localPatient+'lp2', { id:'lp2', nome:'x' });
      q.enqueue('profilo','lp2','op1'); q.enqueue('profilo-elimina','lp2','op1');
      t.eq([q.inAttesa('profilo','lp2'), q.inAttesa('profilo-elimina','lp2')], [false,true], 'l\'eliminazione annulla l\'invio');
      online = true; await q.flush(); t.eq(sb.db.pazienti_locali.size, 0, 'eliminato al ritorno della rete');
    });
    await t.group('paziente remoto: livelli e campi uniti', async () => {
      const q = nuovo(); sb.db.pazienti.set('pz', { id:'pz', livelli_esercizi:{ simon:{l:2} } }); online = false;
      q.enqueue('paziente','pz','op1',{ livelli:{ nback:{l:3} } });
      q.enqueue('paziente','pz','op1',{ patch:{ ultima_config:{a:1} } });
      q.enqueue('paziente','pz','op1',{ livelli:{ gonogo:{l:4} } });
      online = true; await q.flush();
      const r = sb.db.pazienti.get('pz');
      t.eq(Object.keys(r.livelli_esercizi).sort(), ['gonogo','nback','simon'], 'livelli uniti a quelli del server');
      t.eq([r.ultima_config, q.stato().totale], [{a:1},0], 'configurazione inviata');
    });
    await t.group('update che non tocca righe: non è un successo', async () => {
      const q = nuovo(); q.enqueue('paziente','inesistente','op1',{ patch:{ ultima_config:{} } }); await q.flush();
      t.eq(q.stato().mie, 1, 'resta in coda');
    });
    await t.group('sedute mancanti, oltre il limite di 1000 righe', async () => {
      const q = nuovo();
      for(let i=0;i<2500;i++) sb.db.sessioni.set('r'+i, { id:'r'+i });
      seduta('r2400'); seduta('solo-qui'); seduta('in-coda'); online = false; q.enqueue('sessione','in-coda','op1'); online = true;
      t.eq((await q.sedutaMancanti()).map(x=>x.id), ['solo-qui'], 'solo quella assente e non in coda');
      sb.errore = 'boom'; let lanciato = false; try{ await q.sedutaMancanti(); }catch(e){ lanciato = true; }
      t.ok(lanciato, 'con errore non dichiara nulla');
    });
    await t.group('upsertSessionRow segnala l\'errore', async () => {
      nuovo(); sb.errore = 'no'; let lanciato = false; try{ await C.upsertSessionRow(sb, {id:'z'}); }catch(e){ lanciato = true; }
      t.ok(lanciato, 'errore propagato');
    });
  } finally { global.localStorage = prima; console.error = errPrima; }
};
