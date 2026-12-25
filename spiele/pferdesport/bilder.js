// Lädt die Bilder. Vom Pferd und der Reiterin immer nur das gewählte Paar; beim Wechsel wird das alte
// freigegeben. Während eines Ritts wird nichts nachgeladen.
(function (wurzel) {
  'use strict';
  const M = wurzel.Masse, V = '?v=5.1';
  const URL = function (name) { return 'bilder/' + name + '.webp' + V; };
  const UMGEBUNG = ['hintergrund', 'sand', 'staender-rot', 'staender-blau', 'mauer', 'hecke', 'blumen'];
  const fest = {};            // Umgebung, bleibt geladen
  let paar = null;            // { schluessel, k, boegen: { galopp, sprung, landung, stopp } }
  let warten = null;

  function laden(name) {
    return new Promise(function (gut, schlecht) {
      const b = new Image();
      b.onload = function () {
        if (b.decode) {                              // entpacken, aber nie länger als 3 s darauf warten
          setTimeout(function () { gut(b); }, 3000);
          b.decode().then(function () { gut(b); }, function () { gut(b); });
        }
        else gut(b);
      };
      b.onerror = function () { schlecht(new Error(name)); };
      b.src = URL(name);
    });
  }

  // Pferd und (außer bei Rot) die Jacke darüber, Bild für Bild, verkleinert auf den Maßstab k.
  function zusammen(mo, pferd, jacke, k) {
    const B = M.bewegungen[mo], cw = M.zelle[0], ch = M.zelle[1];
    const zb = Math.round(cw * k), zh = Math.round(ch * k), zeilen = Math.ceil(B.bilder / B.spalten);
    const cv = document.createElement('canvas');
    cv.width = zb * B.spalten; cv.height = zh * zeilen;
    const c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    for (let i = 0; i < B.bilder; i++) {
      const sx = (i % B.spalten) * cw, sy = Math.floor(i / B.spalten) * ch;
      const dx = (i % B.spalten) * zb, dy = Math.floor(i / B.spalten) * zh;
      c.drawImage(pferd, sx, sy, cw, ch, dx, dy, zb, zh);
      if (jacke) c.drawImage(jacke, sx, sy, cw, ch, dx, dy, zb, zh);
    }
    return { cv: cv, zb: zb, zh: zh, spalten: B.spalten };
  }

  function freigeben() {
    if (!paar) return;
    Object.keys(paar.boegen).forEach(function (m) { paar.boegen[m].cv.width = 0; paar.boegen[m].cv.height = 0; });
    paar = null;
  }

  // Alles freigeben, wenn eine andere Sportart gewählt wird.
  function allesFrei() {
    warten = null; freigeben();
    Object.keys(fest).forEach(function (n) { delete fest[n]; });
  }

  // k = benötigte Gerätepixel je Bildpixel (höchstens 1). Gibt ein Versprechen zurück.
  function bereit(pferd, reiterin, k) {
    k = Math.max(0.4, Math.min(1, Math.round(k * 20) / 20));
    const schluessel = pferd + '/' + reiterin;
    if (paar && paar.schluessel === schluessel && paar.k >= k - 0.001 && paar.k <= k + 0.25) return Promise.resolve();
    const nr = schluessel + '/' + k;
    if (warten && warten.nr === nr) return warten.p;
    freigeben();
    const auftrag = { nr: nr };
    warten = auftrag;
    const umgebung = Promise.all(UMGEBUNG.filter(function (n) { return !fest[n]; }).map(function (n) {
      return laden(n).then(function (b) { fest[n] = b; });
    }));
    // Nacheinander, damit nie alle großen Bilder gleichzeitig entpackt im Speicher liegen.
    const boegen = {};
    let kette = umgebung;
    ['galopp', 'sprung', 'landung', 'stopp'].forEach(function (mo) {
      kette = kette.then(function () {
        return Promise.all([laden('pferd-' + pferd + '-' + mo), reiterin === 'rot' ? null : laden('reiterin-' + reiterin + '-' + mo)]);
      }).then(function (b) {
        if (warten !== auftrag) throw new Error('überholt');
        boegen[mo] = zusammen(mo, b[0], b[1], k);
        b.forEach(function (bild) { if (bild) { bild.onload = bild.onerror = null; bild.removeAttribute('src'); } });
      });
    });
    auftrag.p = kette.then(function () {
      paar = { schluessel: schluessel, k: k, boegen: boegen };
      warten = null;
    }, function (e) {
      Object.keys(boegen).forEach(function (m) { boegen[m].cv.width = 0; });
      if (warten === auftrag) warten = null;
      throw e;
    });
    return auftrag.p;
  }

  // Belegter Bildspeicher in Bytes (entpackt), für den Bericht und die Prüfung.
  function speicher() {
    let n = 0;
    Object.keys(fest).forEach(function (k) { n += fest[k].naturalWidth * fest[k].naturalHeight * 4; });
    if (paar) Object.keys(paar.boegen).forEach(function (m) { n += paar.boegen[m].cv.width * paar.boegen[m].cv.height * 4; });
    return n;
  }

  wurzel.Bilder = { bereit: bereit, freigeben: allesFrei, fest: fest, paar: function () { return paar; }, speicher: speicher, url: URL };
})(this);
