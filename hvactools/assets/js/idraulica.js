const toLh = (q, u) => u === 'lmin' ? q * 60 : u === 'm3h' ? q * 1000 : q;
const fromLh = (q, u) => u === 'lmin' ? q / 60 : u === 'm3h' ? q / 1000 : q;
const UNIT = { lh: 'l/h', lmin: 'l/min', m3h: 'm³/h' };
const C_ACQUA = 1.163; // Wh/(kg·K)

calc('potenza', () => {
  const kw = num('p_kw'), dt = num('p_dt'), q = num('p_q'), u = $('#p_qu').value;
  const n = [kw, dt, q].filter(Number.isFinite).length;
  if (n < 2) return null;
  if (n === 3) return [msg('Lascia vuoto uno dei tre campi: quello che vuoi calcolare.', 'warn')];
  if (!ok(kw)) { const P = toLh(q, u) * dt * C_ACQUA / 1000; return [row('Potenza', fmt(P, 2), 'kW', true), row('Portata', fmt(toLh(q, u), 1), 'l/h')]; }
  if (!ok(dt)) { const D = kw * 1000 / (toLh(q, u) * C_ACQUA); return [row('Salto termico ΔT', fmt(D, 2), 'K', true)]; }
  const Q = kw * 1000 / (dt * C_ACQUA);
  return [row('Portata', fmt(fromLh(Q, u), 3), UNIT[u], true), ...(u !== 'lh' ? [row('Portata', fmt(Q, 0), 'l/h')] : []), row('Portata', fmt(Q / 60, 1), 'l/min')];
});

calc('sanitario', () => {
  const tin = numd('s_tin', 15), tout = numd('s_tout', 40), lm = num('s_lmin'), kw = num('s_kw');
  const dt = tout - tin;
  if (dt <= 0) return [msg('La temperatura erogata deve essere maggiore di quella in ingresso.', 'bad')];
  const k = 4.186 / 60; // kW per (l/min·K)
  if (ok(lm) && lm > 0) return [row('ΔT', fmt(dt, 1), 'K'), row('Potenza necessaria', fmt(lm * dt * k, 2), 'kW', true)];
  if (ok(kw) && kw > 0) return [row('ΔT', fmt(dt, 1), 'K'), row('Portata erogabile', fmt(kw / (dt * k), 2), 'l/min', true), row('Portata erogabile', fmt(kw / (dt * k) * 60, 0), 'l/h')];
  return null;
});

/* densità acqua (Kell) in kg/m³ */
function rhoAcqua(T) {
  return (999.83952 + 16.945176 * T - 7.9870401e-3 * T * T - 46.170461e-6 * T ** 3 + 105.56302e-9 * T ** 4 - 280.54253e-12 * T ** 5) / (1 + 16.879850e-3 * T);
}
const VASI = [8, 12, 18, 24, 35, 50, 80, 100, 150, 200, 300, 500, 750, 1000];
calc('vaso', () => {
  const V = num('v_vimp'), tmax = numd('v_tmax', 80), tmin = numd('v_tmin', 10), H = numd('v_h', 0), tar = numd('v_tar', 3);
  if (!ok(V) || V <= 0) return null;
  if (tmax <= tmin) return [msg('La temperatura massima deve essere maggiore della minima.', 'bad')];
  const e = rhoAcqua(tmin) / rhoAcqua(tmax) - 1;
  const Pi = ok(num('v_pr')) ? num('v_pr') : Math.max(1, H / 10 + 0.3);
  const Pf = ok(num('v_pf')) ? num('v_pf') : 0.9 * tar;
  const Vu = V * e;
  if (Pf <= Pi) return [msg(`La pressione finale (${fmt(Pf, 2)} bar) deve essere maggiore della precarica (${fmt(Pi, 2)} bar). Controlla altezza e taratura valvola.`, 'bad')];
  const Vn = Vu / (1 - (Pi + 1) / (Pf + 1));
  const com = VASI.find(x => x >= Vn);
  return [row('Coefficiente di dilatazione e', fmt(e * 100, 2), '%'), row('Volume di espansione utile', fmt(Vu, 2), 'l'),
    row('Precarica usata', fmt(Pi, 2), 'bar'), row('Pressione finale usata', fmt(Pf, 2), 'bar'),
    row('Volume minimo del vaso', fmt(Vn, 1), 'l', true),
    row('Taglia commerciale consigliata', com ? com + ' l' : 'oltre 1000 l (più vasi)', ''),
    msg('Ricorda di verificare la precarica a vaso scarico (senza pressione d\'acqua).', 'info')];
});

calc('velocita', () => {
  const q = num('w_q'), d = num('w_d'), vt = numd('w_v', 0.8), u = $('#w_qu').value;
  if (!ok(q, d) || q <= 0 || d <= 0) return null;
  const qs = toLh(q, u) / 3.6e6;      // m³/s
  const A = Math.PI * (d / 1000) ** 2 / 4;
  const v = qs / A;
  const dmin = Math.sqrt(4 * qs / (Math.PI * vt)) * 1000;
  return [row('Velocità', fmt(v, 2), 'm/s', true), row(`Diametro interno minimo a ${fmt(vt, 2)} m/s`, fmt(dmin, 1), 'mm'),
    msg(v > 1.2 ? 'Velocità alta: rumore e perdite di carico elevate, valuta un diametro maggiore.' : v < 0.2 ? 'Velocità molto bassa: possibile accumulo di aria/sedimenti.' : 'Velocità nel campo normale.', v > 1.2 ? 'bad' : v < 0.2 ? 'warn' : 'ok')];
});

calc('durezza', () => {
  const x = num('h_val'), u = $('#h_u').value;
  if (!ok(x) || x < 0) return null;
  const f = u === 'f' ? x : u === 'd' ? x * 1.7848 : u === 'e' ? x * 1.425 : x / 10;
  const cls = f < 7 ? 'molto dolce' : f < 15 ? 'dolce' : f < 25 ? 'mediamente dura' : f < 32 ? 'discretamente dura' : f < 50 ? 'dura' : 'molto dura';
  return [row('°f', fmt(f, 1)), row('°dH', fmt(f / 1.7848, 1)), row('°e', fmt(f / 1.425, 1)), row('ppm CaCO₃ (mg/l)', fmt(f * 10, 0)),
    row('Classificazione', cls, '', true),
    msg(f > 25 ? 'Durezza elevata: valuta un trattamento (addolcitore/filtro) per ridurre incrostazioni.' : 'Durezza in campo accettabile per la maggior parte degli usi.', f > 25 ? 'warn' : 'ok')];
});

calc('addolcitore', () => {
  const res = num('a_res'), cap = numd('a_cap', 5), hin = num('a_hin'), hout = numd('a_hout', 15), day = numd('a_day', 0.5);
  if (!ok(res, hin) || res <= 0) return null;
  const dh = hin - hout;
  if (dh <= 0) return [msg('La durezza in ingresso è già inferiore a quella desiderata: non serve addolcire.', 'info')];
  const m3 = res * cap / dh;
  return [row('Capacità totale', fmt(res * cap, 0), '°f·m³'), row('Acqua trattata per ciclo', fmt(m3, 1), 'm³', true), row('Autonomia', fmt(m3 / day, 1), 'giorni')];
});
openHash();
