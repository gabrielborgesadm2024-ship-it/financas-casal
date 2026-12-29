/* Login e sincronização pelo Firebase */
const $ = id => document.getElementById(id);
const V = 'https://www.gstatic.com/firebasejs/10.14.1/';
const erro = t => { $('erro').textContent = t; };
const status = t => { $('sync').textContent = t; };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

const MSG = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/email-already-in-use': 'Esse e-mail já tem conta. Toque em Entrar.', 'auth/weak-password': 'Use uma senha com pelo menos 6 caracteres.', 'auth/invalid-email': 'Confira o e-mail.',
  'auth/popup-closed-by-user': 'O login foi fechado antes de terminar.', 'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Use e-mail e senha.',
  'auth/unauthorized-domain': 'Falta liberar este site no Firebase (Authentication > Configurações > Domínios autorizados).',
  'auth/operation-not-allowed': 'Falta ligar este tipo de login no Firebase.', 'auth/network-request-failed': 'Sem internet.', 'auth/too-many-requests': 'Muitas tentativas. Esperem um pouco.'
};
const diz = e => erro(MSG[e.code] || 'Não deu certo. Tente de novo. (' + (e.code || 'erro') + ')');

const c = window.FIREBASE || {};
/* botão de zerar, sempre com pergunta antes */
const lembra = { le: k => { try { return localStorage.getItem(k); } catch { return null; } }, poe: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } } };
$('zerar').onclick = $('zerar2').onclick = () => $('pz').showModal();
$('pzn').onclick = () => $('pz').close();
$('pz').onclick = e => { if (e.target === $('pz')) $('pz').close(); };
$('pzs').onclick = async () => {
  $('pzs').disabled = true;
  try { if (await window.ponte.zerar()) { lembra.poe('financas-ficticio', null); $('aviso').hidden = true; } } finally { $('pzs').disabled = false; $('pz').close(); }
};

if (!c.apiKey || !c.projectId) local();
else liga().catch(() => { $('login').hidden = false; erro('Não consegui abrir. Confira a internet e recarregue.'); });

/* sem Firebase: guarda só neste celular, começando com dados fictícios */
function local() {
  const K = 'financas-dados', docs = () => JSON.parse(lembra.le(K) || '{}'), ouve = [];
  if (lembra.le(K) == null) {
    const x = window.ponte.exemplo();
    lembra.poe(K, JSON.stringify({ ...x.months, ...x.goals, cfg: { ...x.cfg, id: 'cfg' } })); lembra.poe('financas-ficticio', '1');
  }
  const mostra = () => { const d = docs(); ouve.forEach(f => f({ docs: Object.entries(d).map(([id, v]) => ({ id, data: () => v })), metadata: { fromCache: false, hasPendingWrites: true } })); status('Salvo neste celular'); };
  const troca = async f => { const d = docs(); f(d); if (!lembra.poe(K, JSON.stringify(d))) throw { code: 'quota_exceeded' }; mostra(); };
  $('aviso').hidden = !lembra.le('financas-ficticio'); $('conta').hidden = false; $('sair').hidden = true; $('conta').firstElementChild.textContent = 'Os dados estão só neste celular.';
  addEventListener('storage', e => { if (e.key === K) mostra(); });
  window.ponte.abre({ collection: () => ({ doc: id => ({ set: v => troca(d => { d[id] = v; }), delete: () => troca(d => { delete d[id]; }) }), onSnapshot: f => { ouve.push(f); mostra(); } }) });
}

async function liga() {
  const [A, U, F] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
  const app = A.initializeApp(c), auth = U.getAuth(app);
  auth.languageCode = 'pt-BR';
  const fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  const semAcesso = u => { $('login').hidden = false; $('conta').hidden = false; $('conta').firstElementChild.textContent = u.email; erro('O e-mail ' + u.email + ' não está liberado nas regras do Firebase.'); status('Sem acesso'); };

  /* mesma forma que o app já usa: coleção, documento, gravar e escutar */
  const banco = u => ({ collection: nome => {
    const col = F.collection(fs, nome);
    /* sem internet a gravação fica na fila do aparelho e segue depois */
    const grava = p => Promise.race([p, new Promise(r => setTimeout(r, navigator.onLine ? 6000 : 300))]).catch(e => { if (e.code === 'permission-denied') semAcesso(u); throw e; });
    return {
      doc: id => ({ set: d => grava(F.setDoc(F.doc(col, id), JSON.parse(JSON.stringify(d)))), delete: () => grava(F.deleteDoc(F.doc(col, id))) }),
      onSnapshot: (f, falha) => F.onSnapshot(col, { includeMetadataChanges: true }, s => {
        const longe = s.metadata.fromCache, fila = s.metadata.hasPendingWrites;
        f({ docs: s.docs, metadata: { fromCache: longe && s.empty, hasPendingWrites: longe || fila } });
        status(fila ? (navigator.onLine ? 'Salvando…' : 'Envia ao voltar a internet') : longe ? (navigator.onLine ? 'Conectando…' : 'Sem internet') : 'Salvo');
      }, e => { falha?.(e); if (e.code === 'permission-denied') semAcesso(u); })
    };
  } });

  let aberto = false;
  const entra = u => {
    if (aberto) return; aberto = true;
    $('login').hidden = true; $('conta').hidden = false; $('conta').firstElementChild.textContent = u.email;
    window.ponte.abre(banco(u));
  };
  U.onAuthStateChanged(auth, u => {
    if (!u) { if (aberto) return location.reload(); $('login').hidden = false; status('Sem login'); return; }
    if (u.emailVerified) return entra(u);
    $('login').hidden = false; erro('Abra o link que enviamos para ' + u.email + ' e depois toque em Entrar.');
  });

  const campos = () => [$('em').value.trim().toLowerCase(), $('se').value];
  $('google').onclick = () => { erro(''); U.signInWithPopup(auth, new U.GoogleAuthProvider()).catch(diz); };
  $('ef').onsubmit = async e => {
    e.preventDefault(); erro('Entrando…');
    try {
      const { user } = await U.signInWithEmailAndPassword(auth, ...campos()); await user.reload();
      if (user.emailVerified) { await user.getIdToken(true); $('se').value = ''; erro(''); entra(user); }
      else { await U.sendEmailVerification(user); erro('Enviamos um link para ' + user.email + '. Abra e volte aqui.'); }
    } catch (x) { diz(x); }
  };
  $('criar').onclick = async () => {
    if (!$('ef').reportValidity()) return; erro('Criando…');
    try { const { user } = await U.createUserWithEmailAndPassword(auth, ...campos()); await U.sendEmailVerification(user); erro('Conta criada. Abra o link que enviamos para ' + user.email + ' e depois toque em Entrar.'); } catch (x) { diz(x); }
  };
  $('esqueci').onclick = async () => {
    const [m] = campos(); if (!m) return erro('Escreva o e-mail primeiro.');
    try { await U.sendPasswordResetEmail(auth, m); erro('Se esse e-mail tiver conta, o link para trocar a senha chega em instantes.'); } catch (x) { diz(x); }
  };
  $('sair').onclick = async () => { aberto = true; await U.signOut(auth); location.reload(); };
}
