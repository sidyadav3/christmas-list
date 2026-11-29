// Shared "already bought" check-offs.
// Purchases stay hidden until a visitor presses "Show what's been bought",
// so Sid can open the list without spoiling anything.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const REVEAL_KEY = 'xmas-list-reveal';
const LOCAL_KEY = 'xmas-list-claims';

const body = document.body;
const revealBtn = document.getElementById('reveal');
const statusEl = document.getElementById('status');
const items = [...document.querySelectorAll('article[data-id]')];

const CHECK = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

let claims = {};      // id -> true
let store = null;     // { toggle(id, on) }
let started = false;

// Add a check-off button to every item.
for (const art of items) {
  const name = art.querySelector('h3').textContent.trim();
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'claim';
  b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<span class="box">' + CHECK + '</span><span class="lbl">Mark as bought</span>';
  b.dataset.name = name;
  b.addEventListener('click', () => onClaim(art, b));
  art.querySelector('.body').appendChild(b);
}

function render() {
  for (const art of items) {
    const on = !!claims[art.dataset.id];
    art.classList.toggle('bought', on);
    const b = art.querySelector('.claim');
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.lbl').textContent = on ? 'Bought' : 'Mark as bought';
    b.setAttribute('aria-label', (on ? 'Unmark ' : 'Mark ') + b.dataset.name + (on ? ' as bought' : ' as bought'));
  }
  if (body.classList.contains('revealed')) {
    const n = items.filter(a => claims[a.dataset.id]).length;
    if (!statusEl.dataset.error) {
      statusEl.textContent = (n === 0 ? 'Nothing has been marked yet.' : n + ' of ' + items.length + ' marked as bought.') +
        (store && store.local ? ' Check-offs are only saved in this browser for now.' : '');
    }
  }
}

async function onClaim(art, b) {
  if (!store) return;
  const id = art.dataset.id;
  const on = !claims[id];
  if (!on && !confirm('Unmark "' + b.dataset.name + '"? Only do this if the gift fell through.')) return;
  b.disabled = true;
  try {
    await store.toggle(id, on);
  } catch (e) {
    console.error(e);
    statusEl.dataset.error = '1';
    statusEl.textContent = "Couldn't save that. Check your connection and try again.";
    setTimeout(() => { delete statusEl.dataset.error; render(); }, 4000);
  } finally {
    b.disabled = false;
  }
}

function localStore() {
  const read = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || {}; } catch { return {}; } };
  claims = read();
  render();
  return {
    local: true,
    async toggle(id, on) {
      const c = read();
      if (on) c[id] = true; else delete c[id];
      localStorage.setItem(LOCAL_KEY, JSON.stringify(c));
      claims = c;
      render();
    }
  };
}

async function firebaseStore() {
  const [{ initializeApp }, fs] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-firestore.js')
  ]);
  const app = initializeApp(firebaseConfig);
  const db = fs.getFirestore(app);
  const col = fs.collection(db, 'claims');
  statusEl.textContent = 'Loading…';
  fs.onSnapshot(col, snap => {
    const next = {};
    snap.forEach(d => { if (d.data().bought === true) next[d.id] = true; });
    claims = next;
    render();
  }, err => {
    console.error(err);
    statusEl.dataset.error = '1';
    statusEl.textContent = "Couldn't load check-offs right now. Try refreshing.";
  });
  return {
    local: false,
    async toggle(id, on) {
      const ref = fs.doc(db, 'claims', id);
      if (on) await fs.setDoc(ref, { bought: true, at: fs.serverTimestamp() });
      else await fs.deleteDoc(ref);
    }
  };
}

async function start() {
  if (started) return;
  started = true;
  if (firebaseConfig) {
    try { store = await firebaseStore(); return; }
    catch (e) { console.error('Firebase failed to load; falling back to this browser only.', e); }
  }
  store = localStore();
}

function setRevealed(on) {
  body.classList.toggle('revealed', on);
  revealBtn.textContent = on ? 'Hide what’s been bought' : 'Show what’s been bought';
  revealBtn.classList.toggle('off', on);
  try { localStorage.setItem(REVEAL_KEY, on ? '1' : '0'); } catch {}
  if (on) { start(); render(); } else { statusEl.textContent = ''; }
}

revealBtn.addEventListener('click', () => setRevealed(!body.classList.contains('revealed')));
let saved = null;
try { saved = localStorage.getItem(REVEAL_KEY); } catch {}
setRevealed(saved === '1');
