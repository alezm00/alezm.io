const REF = window.REFRIGERANTI;
['r1', 'r2', 'fg_r'].forEach(id => {
  const s = document.getElementById(id);
  s.innerHTML = Object.entries(REF).map(([k, v]) => `<option value="${k}">${v.nome}</option>`).join('');
  if (id !== 'fg_r') s.value = 'R32';
});
const T0 = -50;
const toAbs = (p, u) => u === 'barg' ? p + 1.01325 : u === 'psig' ? p * 0.0689476 + 1.01325 : p;
const fromAbs = (p, u) => u === 'barg' ? p - 1.01325 : u === 'psig' ? (p - 1.01325) / 0.0689476 : p;

/* temperatura di saturazione (°C) dalla pressione assoluta (bar); kind: 'dew' | 'bub' */
function tSat(ref, pAbs, kind) {
  const a = REF[ref][kind], lp = Math.log(pAbs);
  if (lp < Math.log(a[0]) || lp > Math.log(a[a.length - 1])) return null;
  for (let i = 0; i < a.length - 1; i++) {
    if (pAbs <= a[i + 1]) return T0 + i + (lp - Math.log(a[i])) / (Math.log(a[i + 1]) - Math.log(a[i]));
  }
  return null;
}
function pSat(ref, T, kind) {
  const a = REF[ref][kind], i = Math.floor(T - T0);
  if (i < 0 || i >= a.length - 1) return null;
  const f = T - T0 - i;
  return Math.exp(Math.log(a[i]) + f * (Math.log(a[i + 1]) - Math.log(a[i])));
}

calc('shsc', () => {
  const ref = $('#r1').value, u = $('#r1u').value;
  const pb = num('r_pb'), ta = num('r_ta'), pa = num('r_pa'), tl = num('r_tl');
  const r = [];
  if (ok(pb, ta)) {
    const te = tSat(ref, toAbs(pb, u), 'dew');
    if (te === null) r.push(msg('Pressione bassa fuori dal campo del refrigerante (o unità errata).', 'bad'));
    else {
      const sh = ta - te;
      r.push(row('T evaporazione (saturazione)', fmt(te, 1), '°C'), row('Surriscaldamento SH', fmt(sh, 1), 'K', true));
      r.push(msg(sh < 3 ? 'SH basso: rischio di rientro di liquido al compressore (carica alta o evaporatore con poco carico).' : sh > 12 ? 'SH alto: carica scarsa, restrizione sulla linea o espansione sottodimensionata.' : 'SH nel campo tipico (verifica il dato del costruttore).', sh < 3 ? 'bad' : sh > 12 ? 'warn' : 'ok'));
    }
  }
  if (ok(pa, tl)) {
    const tc = tSat(ref, toAbs(pa, u), 'bub');
    if (tc === null) r.push(msg('Pressione alta fuori dal campo del refrigerante (o unità errata).', 'bad'));
    else {
      const sc = tc - tl;
      r.push(row('T condensazione (saturazione)', fmt(tc, 1), '°C'), row('Sottoraffreddamento SC', fmt(sc, 1), 'K', true));
      r.push(msg(sc < 2 ? 'SC basso: carica scarsa o condensatore poco efficiente.' : sc > 10 ? 'SC alto: carica in eccesso o restrizione sulla linea del liquido.' : 'SC nel campo tipico (verifica il dato del costruttore).', sc < 2 ? 'warn' : sc > 10 ? 'warn' : 'ok'));
    }
  }
  return r.length ? r : null;
});

calc('pt', () => {
  const ref = $('#r2').value, u = $('#r2u').value, p = num('pt_p'), t = num('pt_t'), g = REF[ref].glide;
  if (ok(p)) {
    const pa = toAbs(p, u), td = tSat(ref, pa, 'dew'), tb = tSat(ref, pa, 'bub');
    if (td === null) return [msg('Pressione fuori campo (−50…+70 °C di saturazione) o unità errata.', 'bad')];
    return g ? [row('Rugiada (vapore)', fmt(td, 1), '°C', true), row('Bolla (liquido)', fmt(tb, 1), '°C', true), row('Glide', fmt(td - tb, 1), 'K')]
             : [row('Temperatura di saturazione', fmt(td, 1), '°C', true)];
  }
  if (ok(t)) {
    const pd = pSat(ref, t, 'dew'), pb = pSat(ref, t, 'bub');
    if (pd === null) return [msg('Temperatura fuori campo (−50…+70 °C).', 'bad')];
    const un = { barg: 'bar rel.', psig: 'psi rel.', bara: 'bar ass.' }[u];
    return g ? [row('Pressione a rugiada', fmt(fromAbs(pd, u), 2), un, true), row('Pressione a bolla', fmt(fromAbs(pb, u), 2), un, true)]
             : [row('Pressione di saturazione', fmt(fromAbs(pd, u), 2), un, true), row('in bar assoluti', fmt(pd, 2), 'bar')];
  }
  return null;
});

calc('carica', () => {
  const l = num('ca_l'), pre = numd('ca_pre', 5), g = numd('ca_g', 20), base = num('ca_u');
  if (!ok(l)) return null;
  const extra = Math.max(0, l - pre) * g;
  const r = [row('Lunghezza oltre il precarico', fmt(Math.max(0, l - pre), 1), 'm'), row('Carica aggiuntiva', fmt(extra, 0), 'g', true)];
  if (ok(base)) r.push(row('Carica totale', fmt(base + extra, 0), 'g'));
  if (l < pre) r.push(msg('Linea più corta del precarico: nessuna aggiunta (non scaricare gas).', 'info'));
  return r;
});

const gwpInput = $('#fg_gwp');
function setGwp() { gwpInput.value = String(REF[$('#fg_r').value].gwp).replace('.', ','); }
$('#fg_r').addEventListener('change', setGwp); setGwp();
calc('fgas', () => {
  const kg = num('fg_kg'), gwp = num('fg_gwp');
  if (!ok(kg, gwp) || kg <= 0) return null;
  const t = kg * gwp / 1000;
  const r = [row('CO₂ equivalente', fmt(t, 2), 't', true)];
  if (t < 5) r.push(msg('Sotto 5 t CO₂eq: nessun controllo periodico di tenuta obbligatorio per soglia (resta l\'obbligo di evitare le fughe).', 'ok'));
  else if (t < 50) r.push(msg('Da 5 t: controllo perdite ogni 12 mesi (ogni 24 mesi con rilevatore di fughe). Se ermeticamente sigillato con etichetta, soglia 10 t.', 'warn'));
  else if (t < 500) r.push(msg('Da 50 t: controllo perdite ogni 6 mesi (12 con rilevatore fughe) e rilevatore obbligatorio nei casi previsti.', 'warn'));
  else r.push(msg('Da 500 t: controllo perdite ogni 3 mesi (6 con rilevatore fughe), rilevatore di fughe obbligatorio.', 'bad'));
  r.push(msg('Ricorda registro dell\'apparecchiatura e comunicazioni previste (banca dati F-gas). Valori indicativi: verifica la normativa vigente.', 'info'));
  return r;
});

const BTU_SIZES = [7000, 9000, 12000, 18000, 24000, 30000, 36000, 48000, 60000];
calc('carico', () => {
  const a = num('cl_a'), h = numd('cl_h', 2.7), w = Number($('#cl_c').value), e = Number($('#cl_e').value), pp = numd('cl_p', 2), ap = numd('cl_ap', 0);
  if (!ok(a) || a <= 0) return null;
  const vol = a * h;
  const P = vol * w * (1 + e) + Math.max(0, pp - 2) * 120 + ap;
  const btu = P * 3.41214;
  const size = BTU_SIZES.find(x => x >= btu * 0.97);
  return [row('Volume', fmt(vol, 1), 'm³'), row('Carico stimato', fmt(P / 1000, 2), 'kW', true), row('Carico stimato', fmt(btu, 0), 'BTU/h'),
    row('Taglia commerciale indicativa', size ? fmt(size, 0) + ' BTU/h' : 'oltre 60.000 BTU/h', ''),
    msg('Stima di massima: per impianti importanti serve un calcolo del carico termico.', 'info')];
});

calc('aria', () => {
  const kw = num('ar_kw'), q = num('ar_q'), dt = num('ar_dt'), K = 0.335;
  const n = [kw, q, dt].filter(Number.isFinite).length;
  if (n < 2) return null;
  if (n === 3) return [msg('Lascia vuoto uno dei tre campi: quello che vuoi calcolare.', 'warn')];
  if (!ok(kw)) return [row('Potenza sensibile', fmt(K * q * dt / 1000, 2), 'kW', true), row('Potenza sensibile', fmt(K * q * dt * 3.41214, 0), 'BTU/h')];
  if (!ok(q)) return [row('Portata d\'aria', fmt(kw * 1000 / (K * dt), 0), 'm³/h', true)];
  return [row('ΔT aria', fmt(kw * 1000 / (K * q), 1), 'K', true)];
});

calc('elettrico', () => {
  const s = Number($('#e_sys').value), kw = num('e_kw'), a = num('e_a'), cos = numd('e_cos', 0.9);
  const V = s === 3 ? 400 : 230, k = s === 3 ? Math.sqrt(3) : 1;
  if (cos <= 0 || cos > 1) return [msg('cos φ deve essere tra 0 e 1.', 'bad')];
  if (ok(kw) && kw > 0) { const I = kw * 1000 / (k * V * cos); return [row('Corrente assorbita', fmt(I, 2), 'A', true), row('Potenza apparente', fmt(kw / cos, 2), 'kVA')]; }
  if (ok(a) && a > 0) return [row('Potenza assorbita', fmt(k * V * cos * a / 1000, 2), 'kW', true)];
  return null;
});

calc('cop', () => {
  const r = num('co_r'), e = num('co_e'), h = num('co_h'), pr = num('co_p');
  if (!ok(r, e) || e <= 0) return null;
  const cop = r / e;
  const out = [row('COP / EER', fmt(cop, 2), '', true), row('Energia resa per 1 kWh elettrico', fmt(cop, 2), 'kWh')];
  if (cop < 1) out.push(msg('COP < 1: controlla i dati (la resa deve essere maggiore dell\'assorbimento).', 'warn'));
  if (ok(h) && h > 0) { out.push(row('Energia elettrica', fmt(e * h, 1), 'kWh')); if (ok(pr)) out.push(row('Costo elettrico', fmt(e * h * pr, 2), '€')); }
  return out;
});
openHash();
