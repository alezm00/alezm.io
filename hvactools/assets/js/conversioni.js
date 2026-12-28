/* Ogni unità ha un fattore verso l'unità base della grandezza (to = valore × fattore). */
const CATS = {
  'Potenza': { base: 'W', u: { 'W': 1, 'kW': 1000, 'MW': 1e6, 'kcal/h': 1.163, 'BTU/h': 0.29307107, 'MBH (1000 BTU/h)': 293.07107, 'cavalli (CV)': 735.49875, 'hp': 745.69987, 'tonnellate di refrigerazione': 3516.8525 } },
  'Pressione': { base: 'Pa', u: { 'bar': 1e5, 'mbar': 100, 'Pa': 1, 'kPa': 1000, 'MPa': 1e6, 'psi': 6894.757, 'mmH₂O (mm c.a.)': 9.80665, 'mmHg': 133.322, 'atm': 101325, 'kgf/cm²': 98066.5, 'inH₂O': 249.0889 } },
  'Temperatura': { temp: true, u: { '°C': 0, '°F': 0, 'K': 0 } },
  'Portata': { base: 'l/s', u: { 'l/s': 1, 'l/min': 1 / 60, 'l/h': 1 / 3600, 'm³/h': 1 / 3.6, 'm³/s': 1000, 'gal US/min (gpm)': 0.0630902, 'CFM (ft³/min)': 0.4719474 } },
  'Energia': { base: 'kWh', u: { 'kWh': 1, 'MWh': 1000, 'Wh': 0.001, 'MJ': 1 / 3.6, 'kJ': 1 / 3600, 'kcal': 1 / 860.4, 'BTU': 0.00029307107, 'therm': 29.3071 } },
  'Lunghezza': { base: 'mm', u: { 'mm': 1, 'cm': 10, 'm': 1000, 'pollici (in)': 25.4, 'piedi (ft)': 304.8 } },
  'Volume': { base: 'l', u: { 'l': 1, 'm³': 1000, 'ml': 0.001, 'gal US': 3.785412, 'ft³': 28.31685 } },
  'Massa': { base: 'kg', u: { 'kg': 1, 'g': 0.001, 'lb': 0.45359237, 'oz': 0.0283495 } },
  'Superficie': { base: 'm²', u: { 'm²': 1, 'cm²': 1e-4, 'mm²': 1e-6, 'ft²': 0.09290304 } },
  'Gas ↔ energia': { gas: true }
};
const GAS = { 'Metano (Sm³)': 9.59, 'GPL (kg)': 12.8, 'GPL (Sm³)': 24.4 }; // kWh per unità, PCI indicativo
const NOTES = {
  'Potenza': '1 kW = 860 kcal/h = 3412 BTU/h. Un "9000 BTU" ≈ 2,64 kW.',
  'Pressione': '1 bar = 1000 mbar ≈ 10,2 m c.a. ≈ 14,5 psi. Il gas domestico è ~20 mbar.',
  'Temperatura': '', 'Gas ↔ energia': 'Valori PCI indicativi, modificabili nel campo "kWh per unità".'
};
const cat = $('#cv_cat'), rows = $('#cv_rows'), note = $('#cv_note');
cat.innerHTML = Object.keys(CATS).map(k => `<option>${k}</option>`).join('');
try { const c = localStorage.getItem('hvac:conv:cat'); if (c && CATS[c]) cat.value = c; } catch (_) {}

const tempToC = (v, u) => u === '°C' ? v : u === '°F' ? (v - 32) * 5 / 9 : v - 273.15;
const tempFrom = (c, u) => u === '°C' ? c : u === '°F' ? c * 9 / 5 + 32 : c + 273.15;
const show = x => Number.isFinite(x) ? String(Number(x.toPrecision(7))).replace('.', ',') : '';

function build() {
  const c = CATS[cat.value];
  note.textContent = NOTES[cat.value] || '';
  let html = '';
  if (c.gas) {
    html += `<label>kWh per unità<span class="in"><select id="gas_u">${Object.keys(GAS).map(k => `<option>${k}</option>`).join('')}</select></span></label>
      <label>Quantità<span class="in"><input id="gas_q" inputmode="decimal"><em id="gas_ql"></em></span></label>
      <label>kWh<span class="in"><input id="gas_kwh" inputmode="decimal"><em>kWh</em></span></label>
      <label>MJ<span class="in"><input id="gas_mj" inputmode="decimal"><em>MJ</em></span></label>`;
  } else {
    html = Object.keys(c.u).map((u, i) => `<label>${u}<span class="in"><input data-u="${u}" inputmode="decimal" autocomplete="off"></span></label>`).join('');
  }
  rows.innerHTML = html;
  if (c.gas) bindGas(); else
  $$('input', rows).forEach(inp => inp.addEventListener('input', () => {
    const v = Number(inp.value.trim().replace(',', '.'));
    $$('input', rows).forEach(o => {
      if (o === inp) return;
      if (inp.value.trim() === '' || !Number.isFinite(v)) { o.value = ''; return; }
      let r;
      if (c.temp) r = tempFrom(tempToC(v, inp.dataset.u), o.dataset.u);
      else r = v * c.u[inp.dataset.u] / c.u[o.dataset.u];
      o.value = show(r);
    });
  }));
}
function bindGas() {
  const u = $('#gas_u'), q = $('#gas_q'), kwh = $('#gas_kwh'), mj = $('#gas_mj'), ql = $('#gas_ql');
  const pci = () => GAS[u.value];
  const unit = () => u.value.includes('kg') ? 'kg' : 'Sm³';
  const setL = () => ql.textContent = unit();
  const rd = el => Number(el.value.trim().replace(',', '.'));
  const clr = () => { q.value = kwh.value = mj.value = ''; };
  q.addEventListener('input', () => { const v = rd(q); if (!q.value.trim() || !Number.isFinite(v)) return clr(); kwh.value = show(v * pci()); mj.value = show(v * pci() * 3.6); });
  kwh.addEventListener('input', () => { const v = rd(kwh); if (!kwh.value.trim() || !Number.isFinite(v)) return clr(); q.value = show(v / pci()); mj.value = show(v * 3.6); });
  mj.addEventListener('input', () => { const v = rd(mj); if (!mj.value.trim() || !Number.isFinite(v)) return clr(); kwh.value = show(v / 3.6); q.value = show(v / 3.6 / pci()); });
  u.addEventListener('change', () => { setL(); q.dispatchEvent(new Event('input')); });
  setL();
}
cat.addEventListener('change', () => { try { localStorage.setItem('hvac:conv:cat', cat.value); } catch (_) {} build(); });
build();

/* tubi frigoriferi */
const TUBI = [['1/4″', 6.35], ['5/16″', 7.94], ['3/8″', 9.52], ['1/2″', 12.7], ['5/8″', 15.88], ['3/4″', 19.05], ['7/8″', 22.2], ['1 1/8″', 28.58]];
$('#tubi_out').innerHTML = TUBI.map(t => `<div class="row"><span>${t[0]}</span><b>${String(t[1]).replace('.', ',')} mm</b></div>`).join('');
openHash();
