// Regeln in festen Rechenschritten (BK.WERTE.schritt), unabhängig von der Zeichnung und der Bildrate.
// spiel.kaempfer[0] ist der Spieler (steht links), [1] der Übungsgegner. Weil beide nicht durcheinander
// hindurch können, bleibt [0] immer links und beide schauen sich immer an.
// eingabe: { links, rechts, hoch, runter } gehalten; { drueck: ['schlag'|'tritt'|'sprung', ...] } neu gedrückt.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const Po = () => BK.Posen;

  function neuerKaempfer(art, x, richtung) {
    const R = BK.ROBOTER[art];
    const f = {
      art: art, x: x, y: 0, vx: 0, vy: 0, richtung: richtung, akku: BK.WERTE.akku,
      aktion: 'frei', t: 0, tHit: 0, tEnde: 0, getroffen: false, verfehltGemeldet: false,
      duckt: false, decken: false, lauf: 0, phase: 0, uhr: x > 0 ? 1.3 : 0, landT: 0,
      puffer: null, folge: 0, folgeAlter: 99, schutz: 0, schub: 0,
      ueber: 0, vonPose: null, pose: null, zustandsName: 'frei'
    };
    f.pose = Po().grundPose(R, 0);
    return f;
  }

  function neu(spielerArt, gegnerArt, saat) {
    const W = BK.WERTE, andere = spielerArt === 'bo' ? 'kralle' : 'bo';
    return {
      kaempfer: [neuerKaempfer(spielerArt, -W.startAbstand / 2, 1), neuerKaempfer(andere, W.startAbstand / 2, -1)],
      gegner: gegnerArt || 'still', zufall: (saat || 12345) >>> 0, wartet: 2, rest: 0, still: 0,
      zeit: 0, koEr: -1, koUhr: 0, ereignisse: []
    };
  }

  function zufall(s) {
    s.zufall = (Math.imul(s.zufall, 1664525) + 1013904223) >>> 0;
    return s.zufall / 4294967296;
  }

  const rob = f => BK.ROBOTER[f.art];
  const frei = f => f.aktion === 'frei';
  const angriff = f => f.aktion === 'schlag' || f.aktion === 'tritt';
  const melde = (s, typ, wer, extra) => s.ereignisse.push(Object.assign({ typ: typ, wer: wer, art: s.kaempfer[wer].art }, extra || {}));

  // Wie lange dauert es noch, bis f wieder handeln kann?
  function restZeit(f) {
    const W = BK.WERTE;
    if (angriff(f)) return f.tEnde - f.t;
    if (f.aktion === 'getroffen') return W.benommen - f.t;
    if (f.aktion === 'deckstarre') return W.deckStarre - f.t;
    if (f.aktion === 'aufstehen') return W.aufstehen - f.t;
    if (f.y > 0) return (f.vy + Math.sqrt(f.vy * f.vy + 2 * W.schwerkraft * f.y)) / W.schwerkraft;
    return 0;
  }

  function wechsel(f, aktion) {
    f.aktion = aktion; f.t = 0;
  }

  function starteAngriff(s, i, art, ausholen) {
    const f = s.kaempfer[i], d = rob(f)[art];
    wechsel(f, art);
    f.tHit = Math.max(d.tHit, ausholen || 0);
    f.tEnde = d.tEnde + (f.tHit - d.tHit);
    f.getroffen = false; f.verfehltGemeldet = false; f.decken = false; f.duckt = false;
    melde(s, art, i);
  }

  function springe(s, i) {
    const f = s.kaempfer[i], R = rob(f);
    f.vy = R.sprung; f.y = 0.01; f.duckt = false; f.lauf = 0;
    melde(s, 'sprung', i);
  }

  // Ziel von Faust oder Fuß in lokalen Koordinaten des Angreifers.
  function zielPunkt(f, g, art) {
    const R = rob(f), Q = rob(g), d = R[art], K = Po().klemm;
    const abstand = Math.abs(g.x - f.x);
    // nicht durch den Gegner hindurch: kurz vor seiner Mitte ist Schluss
    const x = K(abstand - Q.breite * 0.55, R.breite + 10, d.reichweite);
    let y;
    if (art === 'schlag') {
      const schulter = R.hueft + R.rumpf;
      y = K(Q.brust, schulter - 90, schulter + 42);
    } else {
      y = d.hoehe;
    }
    return { x: x, y: y };
  }

  // Liegt der Schlagpunkt in einer Trefferfläche des Gegners? (Weltkoordinaten)
  function beruehrt(f, g) {
    const R = rob(f), Q = rob(g), P = Po();
    const sk = P.skelett(R, f.pose), sp = P.schlagPunkt(R, sk, f.aktion);
    const px = f.x + sp.p.x * f.richtung, py = f.y + sp.p.y;
    for (const c of P.koerper(Q, P.skelett(Q, g.pose))) {
      const ax = g.x + c.a.x * g.richtung, ay = g.y + c.a.y, bx = g.x + c.b.x * g.richtung, by = g.y + c.b.y;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const k = l2 > 0 ? P.klemm(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
      const ex = px - (ax + dx * k), ey = py - (ay + dy * k);
      const r = sp.r + c.r;
      if (ex * ex + ey * ey <= r * r) {
        const n = Math.hypot(ex, ey) || 1;
        return { x: px - ex / n * sp.r * 0.7, y: py - ey / n * sp.r * 0.7 };
      }
    }
    return null;
  }

  // Reicht der Angriff von f bis (fast) an g heran? Dann kann g decken.
  function bedroht(f, g) {
    if (!angriff(f) || f.getroffen || f.t > f.tHit + BK.WERTE.aktiv) return false;
    return Math.abs(g.x - f.x) <= rob(f)[f.aktion].reichweite + rob(g).breite + BK.WERTE.deckWeite;
  }

  function treffe(s, i, wo) {
    const W = BK.WERTE, f = s.kaempfer[i], g = s.kaempfer[1 - i], d = rob(f)[f.aktion];
    const weg = g.x >= f.x ? 1 : -1;
    f.getroffen = true;
    if (g.decken || g.aktion === 'deckstarre') {
      g.akku = Math.max(0, g.akku - d.schaden * W.deckAnteil);
      wechsel(g, 'deckstarre');
      g.schub = W.rueckstossGedeckt * weg;
      s.still = W.stillGedeckt;
      melde(s, 'gedeckt', i, { x: wo.x, y: wo.y });
    } else {
      g.akku = Math.max(0, g.akku - d.schaden);
      g.folge = g.folgeAlter <= W.folgeZeit ? g.folge + 1 : 1;
      g.folgeAlter = 0;
      f.folge = 0;
      wechsel(g, 'getroffen');
      g.decken = false; g.duckt = false; g.puffer = null; g.lauf = 0;
      g.schub = W.rueckstoss * weg;
      if (g.vy > 0) g.vy = 0;
      // Ruck sofort sichtbar, noch bevor alles kurz stillsteht
      g.zustandsName = 'getroffen' + (g.y > 0 ? 'L' : ''); g.vonPose = g.pose = Po().mischPose(g.pose, Po().zielPose(rob(g), g, null), 0.6); g.ueber = 0;
      s.still = W.stillTreffer;
      melde(s, 'treffer', i, { x: wo.x, y: wo.y, stark: f.art === 'kralle' || f.aktion === 'tritt' });
      if (g.folge >= W.folgeMax) {
        // Nach drei Treffern in Folge: weit wegschieben und kurz unverwundbar.
        g.folge = 0; g.folgeAlter = 99; g.schutz = W.folgeSchutz;
        const ziel = Math.max(rob(f).schlag.reichweite, rob(f).tritt.reichweite) + rob(g).breite + W.folgeAbstand;
        const weit = Math.max(0, ziel - Math.abs(g.x - f.x));
        const rand = W.arenaBreite / 2 - rob(g).breite;
        const platz = Math.max(0, weg > 0 ? rand - g.x : g.x + rand);
        const gWeg = Math.min(weit, platz);
        g.schub = (gWeg * W.reibung + 20) * weg;
        // Steht er an der Wand, weicht der Angreifer zurück.
        if (weit - gWeg > 1) f.schub = -(weit - gWeg) * W.reibung * weg - 20 * weg;
        melde(s, 'weg', i, { x: wo.x, y: wo.y });
      }
    }
    if (g.akku <= 0) {
      g.akku = 0; wechsel(g, 'sitzen'); g.decken = false; g.duckt = false; g.puffer = null; g.lauf = 0; g.schutz = 0;
      s.koEr = 1 - i; s.koUhr = 0;
      melde(s, 'leer', 1 - i);
    }
  }

  // Übungsgegner: wartet und schlägt dann (ohne zu laufen).
  function gegnerEingabe(s, dt) {
    const art = BK.GEGNER[s.gegner], f = s.kaempfer[1];
    if (!art.wartet || s.koEr >= 0) return;
    s.wartet -= dt;   // zählt auch während des Angriffs: die Pause ist der Abstand von Angriff zu Angriff
    if (s.wartet > 0 || !frei(f) || f.y > 0) return;
    s.wartet = art.wartet[0] + zufall(s) * (art.wartet[1] - art.wartet[0]);
    starteAngriff(s, 1, zufall(s) < 0.6 ? 'schlag' : 'tritt', art.ausholen);
  }

  function steuere(s, i, ein, dt) {
    const W = BK.WERTE, f = s.kaempfer[i], g = s.kaempfer[1 - i], R = rob(f);
    const h = ein || {};
    let dir = (h.rechts ? 1 : 0) - (h.links ? 1 : 0);
    const zurueck = dir !== 0 && dir === -f.richtung;

    // neu gedrückte Knöpfe
    for (const k of h.drueck || []) {
      if (f.aktion === 'sitzen') continue;
      if (frei(f) && (f.y <= 0 || k !== 'sprung')) {
        if (k === 'sprung') springe(s, i); else starteAngriff(s, i, k);
      } else if (restZeit(f) <= W.puffer + 1e-9) {
        f.puffer = k;
      }
    }
    // gepufferten Knopf ausführen
    if (f.puffer && frei(f) && (f.y <= 0 || f.puffer !== 'sprung')) {
      const k = f.puffer; f.puffer = null;
      if (k === 'sprung') springe(s, i); else starteAngriff(s, i, k);
    }

    const amBoden = f.y <= 0;
    f.decken = false;
    let gehen = 0;
    if (amBoden) {
      f.duckt = false;
      const darfDecken = (frei(f) || f.aktion === 'deckstarre');
      if (darfDecken && zurueck && (bedroht(g, f) || f.aktion === 'deckstarre')) {
        f.decken = true;
        if (h.runter) f.duckt = true;
      } else if (frei(f)) {
        if (h.runter) f.duckt = true; else gehen = dir;
      } else if (f.aktion === 'schlag') {
        gehen = dir * W.schlagGehen;   // Laufen und Schlagen geht gleichzeitig (ein Tritt braucht einen festen Stand)
      }
      f.vx = gehen * R.tempo;
    } else {
      f.duckt = false;
      if (frei(f) || angriff(f)) {
        if (dir !== 0) f.vx = dir * R.tempo * W.luftLenkung;
      }
    }
  }

  function bewege(s, i, dt) {
    const W = BK.WERTE, f = s.kaempfer[i], R = rob(f);
    f.uhr += dt; f.t += dt; f.folgeAlter += dt;
    if (f.schutz > 0) f.schutz = Math.max(0, f.schutz - dt);
    if (f.landT > 0) f.landT = Math.max(0, f.landT - dt);
    f.x += f.vx * dt + f.schub * dt;
    f.schub *= Math.exp(-W.reibung * dt);
    if (Math.abs(f.schub) < 2) f.schub = 0;
    if (f.y > 0) {
      f.vy -= W.schwerkraft * dt;
      f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0; f.vy = 0; f.vx = 0; f.landT = 0.14;
        melde(s, 'landung', i);
      }
    }
    if (angriff(f) && f.t >= f.tEnde - 1e-9) wechsel(f, 'frei');
    else if (f.aktion === 'getroffen' && f.t >= W.benommen - 1e-9) wechsel(f, 'frei');
    else if (f.aktion === 'deckstarre' && f.t >= W.deckStarre - 1e-9) wechsel(f, 'frei');
    else if (f.aktion === 'aufstehen' && f.t >= W.aufstehen - 1e-9) wechsel(f, 'frei');
  }

  // niemand verlässt die Arena oder läuft durch den anderen
  function abstand(s) {
    const W = BK.WERTE, a = s.kaempfer[0], b = s.kaempfer[1];
    const ra = rob(a).breite, rb = rob(b).breite;
    const la = -W.arenaBreite / 2 + ra, lb = W.arenaBreite / 2 - rb, min = ra + rb;
    a.x = Math.max(a.x, la); b.x = Math.min(b.x, lb);
    let fehlt = min - (b.x - a.x);
    if (fehlt > 0) {
      a.x -= fehlt / 2; b.x += fehlt / 2;
      if (a.x < la) { b.x += la - a.x; a.x = la; }
      if (b.x > lb) { a.x -= b.x - lb; b.x = lb; }
    }
  }

  function laufen(s, i, dx, dt) {
    const f = s.kaempfer[i], R = rob(f);
    const geht = f.y <= 0 && (frei(f) || f.aktion === 'schlag') && !f.duckt && !f.decken && f.vx !== 0 && Math.abs(dx) > 0.05;
    if (geht) {
      const alt = f.phase;
      f.phase += dx * f.richtung / (2 * R.schrittweite);
      if (f.lauf === 0) { f.phase = 0; f.lauf = 0.01; }
      else if (Math.floor(alt * 2) !== Math.floor(f.phase * 2)) melde(s, 'schritt', i);
      f.lauf = Math.min(1, f.lauf + dt / 0.07);
    } else {
      f.lauf = (frei(f) || f.aktion === 'schlag') && f.y <= 0 && !f.duckt ? Math.max(0, f.lauf - dt / 0.09) : 0;
    }
  }

  // Pose nachführen, mit weichem Übergang beim Wechsel der Bewegung
  function pose(s, i, dt) {
    const W = BK.WERTE, f = s.kaempfer[i], g = s.kaempfer[1 - i], P = Po();
    const name = f.aktion + (f.y > 0 ? 'L' : '') + (f.duckt ? 'D' : '') + (f.decken ? 'K' : '') + (f.aktion === 'frei' && f.lauf > 0 ? 'G' : '');
    if (name !== f.zustandsName) { f.zustandsName = name; f.vonPose = f.pose; f.ueber = 0; }
    const ziel = P.zielPose(rob(f), f, angriff(f) ? zielPunkt(f, g, f.aktion) : null);
    const dauer = f.aktion === 'sitzen' ? 0.45 : f.aktion === 'aufstehen' ? W.aufstehen : W.ueberblenden;
    if (f.vonPose) {
      f.ueber += dt;
      const k = Math.min(1, f.ueber / dauer);
      f.pose = P.mischPose(f.vonPose, ziel, k);
      if (k >= 1) f.vonPose = null;
    } else {
      f.pose = ziel;
    }
  }

  function schritt(s, ein) {
    const W = BK.WERTE, dt = W.schritt;
    s.zeit += dt;
    // Stillstand nach einem Treffer: nichts bewegt sich, gedrückte Knöpfe werden gemerkt
    if (s.still > 0) {
      s.still -= dt;
      const f = s.kaempfer[0];
      for (const k of (ein && ein.drueck) || []) if (f.aktion !== 'sitzen' && restZeit(f) <= W.puffer + 1e-9) f.puffer = k;
      return;
    }
    const vorher = [s.kaempfer[0].x, s.kaempfer[1].x];
    steuere(s, 0, ein, dt);
    gegnerEingabe(s, dt);
    steuere(s, 1, null, dt);
    bewege(s, 0, dt); bewege(s, 1, dt);
    abstand(s);
    for (let i = 0; i < 2; i++) laufen(s, i, s.kaempfer[i].x - vorher[i], dt);
    pose(s, 0, dt); pose(s, 1, dt);

    // Treffer prüfen (beide, damit gleichzeitige Treffer gleich behandelt werden)
    const funde = [];
    for (let i = 0; i < 2; i++) {
      const f = s.kaempfer[i], g = s.kaempfer[1 - i];
      if (!angriff(f) || f.getroffen || f.t < f.tHit - 1e-9) continue;
      if (f.t > f.tHit + W.aktiv) {
        if (!f.verfehltGemeldet) { f.verfehltGemeldet = true; melde(s, 'daneben', i); }
        continue;
      }
      if (g.aktion === 'sitzen' || g.aktion === 'aufstehen' || g.schutz > 0) continue;
      const wo = beruehrt(f, g);
      if (wo) funde.push([i, wo, f.aktion]);
    }
    for (const [i, wo, art] of funde) {
      // wer im selben Schritt selbst getroffen wurde, trifft trotzdem noch (beide)
      const f = s.kaempfer[i], alt = f.aktion, tAlt = f.t;
      if (alt !== art) { f.aktion = art; treffe(s, i, wo); f.aktion = alt; f.t = tAlt; }
      else treffe(s, i, wo);
    }

    // Akku leer: Pause, dann geht es mit vollen Akkus weiter
    if (s.koEr >= 0) {
      s.koUhr += dt;
      if (s.koUhr >= W.sitzPause) {
        for (const f of s.kaempfer) {
          f.akku = W.akku; f.folge = 0; f.schutz = 0; f.puffer = null;
          if (f.aktion === 'sitzen') { wechsel(f, 'aufstehen'); }
        }
        s.koEr = -1; s.koUhr = 0; s.wartet = 2;
        melde(s, 'weiter', 0);
      }
    }
  }

  // Rechnet so viele feste Schritte, wie in "sekunden" passen. Neu gedrückte Knöpfe gehen an den ersten Schritt.
  function takt(s, sekunden, ein) {
    const dt = BK.WERTE.schritt;
    s.rest += Math.min(sekunden, 0.1);
    let n = 0;
    while (s.rest >= dt - 1e-9) {
      s.rest -= dt;
      schritt(s, ein);
      if (ein && ein.drueck) ein.drueck.length = 0;
      n++;
    }
    return n;
  }

  BK.Logik = { neu: neu, schritt: schritt, takt: takt, zielPunkt: zielPunkt, beruehrt: beruehrt, bedroht: bedroht, restZeit: restZeit, starteAngriff: starteAngriff };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
