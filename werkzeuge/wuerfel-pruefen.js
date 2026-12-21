// Würfelt 60.000-mal je Würfel mit genau dem Code des Spiels. Aufruf:  node werkzeuge/wuerfel-pruefen.js
require('../spiele/wuerfel/logik.js');
let ok = true;
['ein Würfel', 'zwei Würfel: erster', 'zwei Würfel: zweiter'].forEach(function (name, i) {
  const z = [0, 0, 0, 0, 0, 0];
  let fremd = 0;
  const a = [], b = [];
  for (let n = 0; n < 60000; n++) { a.push(globalThis.Wuerfel.wurf()); if (i) b.push(globalThis.Wuerfel.wurf()); }
  (i === 2 ? b : a).forEach(function (w) { if (w >= 1 && w <= 6 && Number.isInteger(w)) z[w - 1]++; else fremd++; });
  const gut = !fremd && z.every(function (x) { return x >= 9600 && x <= 10400; });
  ok = ok && gut;
  console.log((gut ? 'OK     ' : 'FEHLER ') + name + ': ' + z.map(function (x, k) { return (k + 1) + '=' + x; }).join(' '));
});
console.log('GESAMT: ' + (ok ? 'OK' : 'FEHLER'));
process.exit(ok ? 0 : 1);
