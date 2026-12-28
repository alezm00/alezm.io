const PCI = { metano: 9.59, gpl: 24.4 }; // kWh/Sm³ (PCI indicativo)

/* il cambio di combustibile imposta il PCI di default */
function bindFuel(fuelId, pciId) {
  const f = document.getElementById(fuelId), p = document.getElementById(pciId);
  f.addEventListener('change', () => {
    if (PCI[f.value]) { p.value = String(PCI[f.value]).replace('.', ','); p.dispatchEvent(new Event('input', { bubbles: true })); }
  });
}
bindFuel('g_fuel', 'g_pci'); bindFuel('c_fuel', 'c_pci');

calc('portata', () => {
  const v1 = num('g_v1'), v2 = num('g_v2'), pci = numd('g_pci', 9.59);
  const t = numd('g_min', 0) * 60 + numd('g_sec', 0);
  if (!ok(v1, v2) || t <= 0) return null;
  const dv = v2 - v1;
  if (dv <= 0) return [msg('La lettura finale deve essere maggiore di quella iniziale.', 'bad')];
  let q = dv / t * 3600, f = 1;
  const corr = $('#g_corr').value === 'si';
  if (corr) {
    const p = numd('g_p', 20), T = numd('g_t', 15);
    f = (1013.25 + p) / 1013.25 * 288.15 / (273.15 + T);
  }
  const qs = q * f, kw = qs * pci;
  const r = [
    row('Volume misurato', fmt(dv, 3), 'm³'), row('Durata', `${fmt(t / 60, 2)} min (${fmt(t, 0)} s)`),
    row('Portata', fmt(q, 3), 'm³/h'),
    ...(corr ? [row('Fattore di correzione', fmt(f, 4)), row('Portata standard', fmt(qs, 3), 'Sm³/h')] : []),
    row('Potenza assorbita (portata termica)', fmt(kw, 2), 'kW', true)
  ];
  const pn = num('g_pn');
  if (ok(pn) && pn > 0) {
    const d = (kw - pn) / pn * 100, a = Math.abs(d);
    r.push(row('Scostamento dalla nominale', (d > 0 ? '+' : '') + fmt(d, 1), '%'));
    r.push(msg(a <= 5 ? 'Entro ±5% dalla potenza nominale.' : a <= 10 ? 'Scostamento tra 5% e 10%: verifica pressioni, ugelli e lettura.' : 'Scostamento oltre 10%: controlla pressione gas, ugelli/regolazione e ripeti la misura.', a <= 5 ? 'ok' : a <= 10 ? 'warn' : 'bad'));
  }
  return r;
});

calc('consumo', () => {
  const pci = numd('c_pci', 9.59), price = num('c_price');
  let vol = num('c_vol'), kwh;
  const kw = num('c_kw'), h = num('c_h');
  if (ok(vol) && vol > 0) kwh = vol * pci;
  else if (ok(kw, h) && kw > 0 && h > 0) { kwh = kw * h; vol = kwh / pci; }
  else return null;
  const r = [row('Volume', fmt(vol, 2), 'Sm³'), row('Energia (PCI)', fmt(kwh, 1), 'kWh'), row('Energia', fmt(kwh * 3.6, 1), 'MJ')];
  if (ok(price)) r.push(row('Costo stimato', fmt(vol * price, 2), '€', true));
  return r;
});

calc('tenuta', () => {
  const p1 = num('t_p1'), p2 = num('t_p2'), t = numd('t_min', 15), tol = numd('t_tol', 0);
  if (!ok(p1, p2) || t <= 0) return null;
  const drop = p1 - p2;
  const r = [row('Caduta di pressione', fmt(drop, 2), 'mbar', true), row('Caduta oraria equivalente', fmt(drop / t * 60, 2), 'mbar/h')];
  if (drop < 0) r.push(msg('La pressione è aumentata: possibile variazione di temperatura. Attendi la stabilizzazione e ripeti.', 'warn'));
  else if (drop <= tol) r.push(msg('Caduta entro il limite impostato: tenuta OK.', 'ok'));
  else r.push(msg('Caduta oltre il limite impostato: cerca la perdita (acqua saponosa / rilevatore) e ripeti la prova.', 'bad'));
  return r;
});

/* Combustione */
const FUELS = {
  metano: { a2: 0.66, b: 0.009, co2max: 11.9, nome: 'metano' },
  gpl: { a2: 0.63, b: 0.008, co2max: 13.8, nome: 'GPL' },
  gasolio: { a2: 0.68, b: 0.007, co2max: 15.4, nome: 'gasolio' }
};
calc('combustione', () => {
  const F = FUELS[$('#k_fuel').value];
  const tf = num('k_tf'), ta = num('k_ta'), co = num('k_co');
  let o2 = num('k_o2'), co2 = num('k_co2');
  if (!ok(tf, ta) || (!ok(o2) && !ok(co2))) return null;
  if (ok(o2)) { if (o2 >= 21 || o2 < 0) return [msg('O₂ deve essere tra 0 e 21 %.', 'bad')]; if (!ok(co2)) co2 = F.co2max * (21 - o2) / 21; }
  else { if (co2 <= 0 || co2 > F.co2max * 1.02) return [msg(`CO₂ fuori campo per ${F.nome} (max ${F.co2max} %).`, 'bad')]; o2 = 21 * (1 - co2 / F.co2max); }
  if (tf <= ta) return [msg('La temperatura dei fumi deve essere maggiore di quella dell\'aria.', 'bad')];
  const lambda = 21 / (21 - o2);
  const qa = (tf - ta) * (F.a2 / (21 - o2) + F.b);
  const eta = 100 - qa;
  const r = [row('Eccesso d\'aria λ', fmt(lambda, 2)), row('CO₂ ' + (ok(num('k_co2')) ? 'misurata' : 'calcolata'), fmt(co2, 1), '%'),
    row('Perdita al camino qA', fmt(qa, 1), '%'), row('Rendimento di combustione (Siegert)', fmt(eta, 1), '%', true)];
  if (ok(co)) {
    const co0 = co * 21 / (21 - o2), ratio = co / (co2 * 10000);
    r.push(row('CO corretto a O₂ = 0 %', fmt(co0, 0), 'ppm'), row('Rapporto CO/CO₂', fmt(ratio, 4)));
    if (co0 > 1000) r.push(msg('CO corretto oltre 1000 ppm: combustione non conforme, intervieni.', 'bad'));
    else if (ratio > 0.002) r.push(msg('CO/CO₂ oltre 0,002: verifica regolazione e pulizia.', 'warn'));
    else r.push(msg('CO nei limiti indicativi.', 'ok'));
  }
  if (lambda < 1.05) r.push(msg('λ molto basso: rischio di combustione incompleta.', 'warn'));
  if (eta > 100 || eta < 70) r.push(msg('Rendimento fuori dal campo atteso: controlla i valori inseriti.', 'warn'));
  return r;
});
openHash();
