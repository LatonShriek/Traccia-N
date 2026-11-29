// Avviso in basso quando ci sono dati non ancora arrivati al cloud. NUOVO codice.
// Non compare durante le prove (hidden), per non distrarre il paziente.
export function renderSyncBadge(doc, stato, { hidden, onSend }){
  let box = doc.getElementById('sync-badge');
  if(hidden || !stato.totale){ if(box) box.remove(); return; }
  if(!box){ box = doc.createElement('div'); box.id = 'sync-badge'; box.setAttribute('role','status'); doc.body.appendChild(box); }
  box.textContent = '';
  const testo = doc.createElement('span');
  let t = stato.mie ? 'Dati salvati qui, in attesa di invio: ' + stato.mie + '.' : '';
  if(stato.altre) t += (t ? ' ' : '') + 'In attesa dell\'accesso con l\'account che li ha creati: ' + stato.altre + '.';
  if(stato.errore) t += ' Ultimo errore: ' + stato.errore;
  testo.textContent = t;
  box.appendChild(testo);
  if(stato.mie){
    const b = doc.createElement('button');
    b.type = 'button'; b.textContent = 'Invia ora'; b.onclick = onSend;
    box.appendChild(b);
  }
}
