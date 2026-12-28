const TOOLS = [
  ['caldaie.html#portata', 'Portata gas da contatore', 'kW potenza assorbita m³/h metano GPL lettura contatore', 'Caldaie e gas'],
  ['caldaie.html#consumo', 'Consumo e costo gas', 'Sm³ kWh euro spesa', 'Caldaie e gas'],
  ['caldaie.html#tenuta', 'Prova di tenuta impianto gas', 'caduta pressione mbar perdita', 'Caldaie e gas'],
  ['caldaie.html#combustione', 'Analisi di combustione', 'rendimento siegert CO O2 CO2 fumi lambda', 'Caldaie e gas'],
  ['idraulica.html#potenza', 'Potenza, portata e ΔT', 'kW l/h salto termico acqua', 'Idraulica'],
  ['idraulica.html#sanitario', 'Acqua calda sanitaria', 'l/min kW ACS produzione', 'Idraulica'],
  ['idraulica.html#vaso', 'Vaso di espansione', 'dimensionamento litri precarica dilatazione', 'Idraulica'],
  ['idraulica.html#velocita', 'Velocità acqua nei tubi', 'diametro m/s tubazione', 'Idraulica'],
  ['idraulica.html#durezza', 'Durezza acqua', 'gradi francesi °f °dH ppm calcare', 'Idraulica'],
  ['idraulica.html#addolcitore', 'Autonomia addolcitore', 'resina rigenerazione giorni', 'Idraulica'],
  ['condizionatori.html#shsc', 'Surriscaldamento e sottoraffreddamento', 'SH SC manometri gas refrigerante carica', 'Condizionatori'],
  ['condizionatori.html#pt', 'Tabella pressione-temperatura', 'PT R32 R410A R290 R134a R407C saturazione', 'Condizionatori'],
  ['condizionatori.html#carica', 'Carica aggiuntiva refrigerante', 'grammi metro linea', 'Condizionatori'],
  ['condizionatori.html#fgas', 'F-gas CO₂ equivalente', 'GWP controllo perdite tonnellate', 'Condizionatori'],
  ['condizionatori.html#carico', 'Stima carico frigorifero', 'BTU taglia split potenza locale', 'Condizionatori'],
  ['condizionatori.html#aria', 'Potenza, portata aria e ΔT', 'fan coil m³/h', 'Condizionatori'],
  ['condizionatori.html#elettrico', 'Potenza elettrica e corrente', 'ampere kW monofase trifase cosfi', 'Condizionatori'],
  ['condizionatori.html#cop', 'COP / EER e costo', 'rendimento pompa di calore', 'Condizionatori'],
  ['conversioni.html', 'Conversioni di unità', 'kW kcal BTU bar mbar psi mmH2O °C °F portata energia', 'Conversioni'],
  ['conversioni.html#tubi', 'Tubi frigoriferi pollici-mm', 'rame 1/4 3/8 1/2 5/8', 'Conversioni']
];
const q = document.getElementById('q'), found = document.getElementById('found'), tiles = document.getElementById('tiles');
q.addEventListener('input', () => {
  const s = q.value.trim().toLowerCase();
  if (!s) { found.innerHTML = ''; tiles.style.display = ''; return; }
  tiles.style.display = 'none';
  const hits = TOOLS.filter(t => (t[1] + ' ' + t[2] + ' ' + t[3]).toLowerCase().includes(s));
  found.innerHTML = hits.length ? hits.map(t => `<a href="${t[0]}">${t[1]}<small>${t[3]}</small></a>`).join('') : '<p class="hint">Nessun calcolo trovato.</p>';
});
/* Suggerimento per iOS (non supporta il pulsante di installazione) */
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
document.getElementById('iosHint').style.display = ios ? 'block' : 'none';
