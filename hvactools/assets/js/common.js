/* Utilità comuni: lettura campi, formattazione, risultati, salvataggio impostazioni, PWA */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function num(id) {
  const el = typeof id === 'string' ? document.getElementById(id) : id;
  if (!el) return NaN;
  const v = String(el.value).trim().replace(',', '.');
  return v === '' ? NaN : Number(v);
}
/* come num() ma con valore di default se il campo è vuoto */
const numd = (id, d) => { const v = num(id); return Number.isFinite(v) ? v : d; };
const ok = (...v) => v.every(x => Number.isFinite(x));
function fmt(x, d = 2) {
  if (!Number.isFinite(x)) return '–';
  return x.toLocaleString('it-IT', { maximumFractionDigits: d });
}
const row = (label, value, unit = '', big = false) => ({ label, value, unit, big });
const msg = (text, cls = 'info') => ({ msg: text, cls });

/* Disegna i risultati di una scheda. items: array di row()/msg() */
function render(card, items) {
  const out = $('.out', card);
  if (!items) { out.innerHTML = '<div class="empty">Compila i campi per vedere il risultato.</div>'; return; }
  out.innerHTML = items.map(i => i.msg
    ? `<div class="msg ${i.cls}">${i.text || i.msg}</div>`
    : `<div class="row${i.big ? ' big' : ''}"><span>${i.label}</span><b>${i.value}${i.unit ? ' ' + i.unit : ''}</b></div>`
  ).join('');
}

/* Registra un calcolo: fn(card) restituisce array di risultati oppure null se i dati non bastano.
   Ricalcola a ogni modifica; gli elementi con data-persist vengono ricordati sul dispositivo. */
function calc(id, fn) {
  const card = document.getElementById(id);
  if (!card) return;
  const key = e => `hvac:${location.pathname}:${e.id}`;
  $$('[data-persist]', card).forEach(e => {
    try { const v = localStorage.getItem(key(e)); if (v !== null) e.value = v; } catch (_) {}
  });
  const run = () => {
    let r = null;
    try { r = fn(card); } catch (err) { console.error(err); }
    render(card, r);
  };
  card.addEventListener('input', e => {
    if (e.target.dataset && 'persist' in e.target.dataset) { try { localStorage.setItem(key(e.target), e.target.value); } catch (_) {} }
    run();
  });
  card.addEventListener('change', run);
  const form = $('form', card);
  if (form) {
    form.addEventListener('reset', () => setTimeout(run, 0));
    form.addEventListener('submit', e => e.preventDefault());
  }
  card.recalc = run;
  run();
  return run;
}

/* Interpolazione lineare su tabelle */
function lerp(x, x0, x1, y0, y1) { return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }

/* Cerca la voce con id passato nell'indirizzo (#id) e la evidenzia */
function openHash() {
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
}

/* PWA: service worker + pulsante di installazione */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredInstall = e;
  const box = document.getElementById('installBox');
  if (box) box.style.display = 'block';
});
window.addEventListener('appinstalled', () => {
  const box = document.getElementById('installBox'); if (box) box.style.display = 'none';
});
function installApp() {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  deferredInstall.userChoice.finally(() => { deferredInstall = null; });
}
