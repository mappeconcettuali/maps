/* Accesso e database personali (Firebase). L'app parla con window.claude.use('db'),
   che qui è un adattatore sopra Firestore: i dati stanno in users/<id>/... */
(() => {
  const $ = i => document.getElementById(i);
  const OWN = window.OWN = { busy: 0, wait: {}, waiting() { return this.busy || Object.values(this.wait).some(Boolean); }, err: '', changed() {} };
  let give; const ready = new Promise(r => give = r);
  const saver = { async save({ filename, data }) {
    const a = document.createElement('a'), type = filename.endsWith('.pdf') ? 'application/pdf' : 'application/json';
    const u = URL.createObjectURL(new Blob([data], { type }));
    a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  } };
  window.claude = { use: async n => n === 'db' ? ready : n === 'downloads' ? saver : null };
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});

  const say = t => { $('lm').textContent = t || ''; };
  const show = v => { $('login').hidden = !v; };
  if (!window.FIREBASE_CONFIG) {
    show(true); $('lp').textContent = 'Ci siamo quasi: manca il collegamento al database.';
    for (const e of $('lf').querySelectorAll('label,button')) e.hidden = true;
    return;
  }
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth(), fs = firebase.firestore();
  auth.languageCode = 'it';
  /* copia locale: l'app si apre e salva anche senza rete */
  const local = fs.enablePersistence({ synchronizeTabs: true }).catch(() => {});

  const adapter = uid => {
    const SEEN = 'mappe-visto-' + uid; let known = false;
    try { known = !!localStorage.getItem(SEEN); } catch {}
    const root = 'users/' + uid + '/';
    const track = p => { OWN.busy++; OWN.changed(); p.then(() => { OWN.err = ''; }, e => { OWN.err = e.code === 'permission-denied' ? 'Salvataggio rifiutato' : 'Non salvato'; }).finally(() => { OWN.busy--; OWN.changed(); }); };
    /* Firestore conferma solo quando risponde il server; la modifica però è già al sicuro sul dispositivo */
    const soon = p => { track(p); return new Promise(r => setTimeout(r, 120)); };
    return {
      doc: path => ({ set: v => soon(fs.doc(root + path).set(v)), delete: () => soon(fs.doc(root + path).delete()) }),
      collection: name => ({ onSnapshot(next, error) {
        let last = null, sure = false, t = 0;
        const pass = s => next({ docs: s.docs, metadata: { fromCache: !sure } });
        const trust = () => { if (!sure && last && (known || !navigator.onLine)) { sure = true; pass(last); } };
        t = setInterval(() => { trust(); if (sure) clearInterval(t); }, 2500);
        return fs.collection(root + name).onSnapshot({ includeMetadataChanges: true }, s => {
          last = s; if (s.size) known = true;
          if (!s.metadata.fromCache) { sure = known = true; try { localStorage.setItem(SEEN, '1'); } catch {} }
          OWN.wait[name] = s.metadata.hasPendingWrites; pass(s); OWN.changed(); if (!navigator.onLine) trust();
        }, e => { clearInterval(t); error?.(e); });
      } })
    };
  };

  let given = false;
  auth.onAuthStateChanged(async u => {
    if (!u) { if (given) { try { await fs.terminate(); await fs.clearPersistence(); } catch {} location.reload(); } else show(true); return; }
    show(false); $('who').textContent = u.email || '';
    if (!given) { given = true; await local; give(adapter(u.uid)); }
  });

  const WHY = {
    'auth/invalid-credential': 'Email o password non corretti.', 'auth/wrong-password': 'Email o password non corretti.', 'auth/user-not-found': 'Email o password non corretti.',
    'auth/invalid-email': 'Controlla l\'email.', 'auth/too-many-requests': 'Troppi tentativi. Aspetta qualche minuto.', 'auth/network-request-failed': 'Senza rete non posso farti entrare. Riprova quando torna.',
    'auth/operation-not-allowed': 'L\'accesso con email non è ancora attivo su Firebase.'
  };
  const why = e => WHY[e?.code] || 'Accesso non riuscito (' + (e?.code || 'errore') + ').';
  $('lf').addEventListener('submit', async e => {
    e.preventDefault(); say('Entro…');
    try { await auth.signInWithEmailAndPassword($('le').value.trim(), $('lw').value); $('lw').value = ''; say(''); } catch (x) { say(why(x)); }
  });
  $('lr0').addEventListener('click', async () => {
    const m = $('le').value.trim(); if (!m) { say('Scrivi prima la tua email.'); return; }
    try { await auth.sendPasswordResetEmail(m); say('Se l\'email è giusta, ti è arrivato un messaggio per cambiare password.'); } catch (x) { say(why(x)); }
  });
  $('out').addEventListener('click', async () => {
    $('mn').close();
    if (OWN.waiting()) { $('save').textContent = 'Aspetta la rete prima di uscire'; return; }
    try { localStorage.removeItem('rm-pend'); } catch {}
    await auth.signOut();
  });
})();
