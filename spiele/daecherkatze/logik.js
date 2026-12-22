// Spielregeln der Dächerkatze: Bewegung in festen Rechenschritten, ohne Oberfläche (auch für das Prüfwerkzeug).
// Maße: x nach rechts, y nach unten; (x, y) der Katze = Mitte ihrer Pfoten.
(function (ziel) {
  'use strict';

  // Alle Werte für Tempo, Sprung und Schwerkraft stehen hier.
  const WERTE = {
    SCHRITT: 1 / 120,          // Länge eines Rechenschritts in Sekunden
    TEMPO: 300,                // höchstes Lauftempo (Einheiten je Sekunde)
    BESCHLEUNIGEN: 2200,
    BREMSEN: 2800,             // nach dem Loslassen am Boden
    LUFT_BESCHLEUNIGEN: 1800,
    LUFT_BREMSEN: 1500,
    SCHWERKRAFT: 1900,
    SPRUNG: 760,               // Absprungtempo -> langer Druck etwa 152 hoch
    DOPPELSPRUNG: 640,         // etwa 108 hoch, von dort aus
    LOSLASSEN: 260,            // Steigtempo wird beim Loslassen darauf gekappt
    MIN_HALTEN: 0.07,          // so lange steigt auch der kürzeste Sprung voll
    FALLTEMPO: 900,            // höchstes Falltempo
    KANTEN_GNADE: 0.1,         // Sprung noch nach dem Verlassen der Kante
    SPRUNG_PUFFER: 0.12,       // Druck kurz vor der Landung zählt
    KANTENHILFE: 10,           // so knapp unter der Dachkante wird die Katze hinaufgehoben
    FEDER: 940,                // Absprungtempo von der Markise
    KATZE_B: 44,
    KATZE_H: 38,
    ABSTURZ: 170               // so tief unter den Dächern ringsum geht es zurück
  };
  const E = 1e-6;

  // Aus den Streckendaten werden Dachblöcke und Markisen mit festen Lagen.
  function bauen(daten) {
    const daecher = [], markisen = [];
    let x = 0;
    // Hohe Mauer links vom Start, damit man dort nicht hinunterfällt
    daecher.push({ x: -700, b: 700, y: -420, art: 'mauer' });
    daten.teile.forEach(t => {
      const luecke = t.luecke || 0;
      if (t.markise) markisen.push({ x: x + t.markise.ab, b: t.markise.breite, y: -t.markise.hoehe });
      x += luecke;
      daecher.push({ x: x, b: t.breite, y: -t.hoehe, art: t.art || 'dach', name: t.name });
      x += t.breite;
    });
    const letztes = daecher[daecher.length - 1];
    return {
      name: daten.name, daecher: daecher, markisen: markisen,
      startX: 160, startY: daecher[1].y,
      zielX: letztes.x + daten.zielAb, ende: letztes.x + letztes.b
    };
  }

  function neuerZustand(s) {
    return {
      x: s.startX, y: s.startY, vx: 0, vy: 0, boden: true, richtung: 1,
      gnade: WERTE.KANTEN_GNADE, puffer: 0, luftsprung: true, steigt: false, seitSprung: 0,
      zeit: 0, rest: 0, fertig: false, stuerze: 0, lauf: 0,
      sicher: { x: s.startX, y: s.startY }, ereignisse: []
    };
  }

  const ueber = (x, f) => x + WERTE.KATZE_B / 2 > f.x + E && x - WERTE.KATZE_B / 2 < f.x + f.b - E;

  function absturzLinie(s, x) {
    let tief = -1e9;
    for (const liste of [s.daecher, s.markisen]) {
      for (const f of liste) if (f.x < x + 450 && f.x + f.b > x - 450 && f.y > tief) tief = f.y;
    }
    return tief + WERTE.ABSTURZ;
  }

  // Würde die Katze innerhalb der Pufferzeit ohnehin landen?
  function landetGleich(z, s) {
    if (z.vy <= 0) return false;
    const t = WERTE.SPRUNG_PUFFER;
    const weg = z.vy * t + 0.5 * WERTE.SCHWERKRAFT * t * t;
    const x = z.x + z.vx * t / 2;
    return [s.daecher, s.markisen].some(l => l.some(f => ueber(x, f) && f.y >= z.y - E && f.y - z.y <= weg));
  }

  function springe(z, tempo, art) {
    z.vy = -tempo; z.boden = false; z.gnade = 0; z.puffer = 0;
    z.steigt = true; z.seitSprung = 0;
    z.ereignisse.push(art);
  }

  function naehern(wert, soll, stufe) {
    return wert < soll ? Math.min(soll, wert + stufe) : Math.max(soll, wert - stufe);
  }

  // Ein Rechenschritt. eingabe: { links, rechts, sprung (gehalten), druck (neu gedrückt) }
  function schritt(z, eingabe, s) {
    if (z.fertig) return;
    const W = WERTE, dt = W.SCHRITT;
    z.zeit += dt;
    if (eingabe.druck) z.puffer = W.SPRUNG_PUFFER;

    const dir = (eingabe.rechts ? 1 : 0) - (eingabe.links ? 1 : 0);
    if (dir) {
      let a = z.boden ? W.BESCHLEUNIGEN : W.LUFT_BESCHLEUNIGEN;
      if (z.vx * dir < 0) a += z.boden ? W.BREMSEN : W.LUFT_BREMSEN;
      z.vx = naehern(z.vx, dir * W.TEMPO, a * dt);
      z.richtung = dir;
    } else {
      z.vx = naehern(z.vx, 0, (z.boden ? W.BREMSEN : W.LUFT_BREMSEN) * dt);
    }

    if (z.puffer > E) {
      if (z.boden || z.gnade > E) springe(z, W.SPRUNG, 'sprung');
      else if (z.luftsprung && !landetGleich(z, s)) { z.luftsprung = false; springe(z, W.DOPPELSPRUNG, 'doppel'); }
    }
    z.puffer = Math.max(0, z.puffer - dt);

    if (z.steigt && !eingabe.sprung && z.seitSprung >= W.MIN_HALTEN) {
      if (z.vy < -W.LOSLASSEN) z.vy = -W.LOSLASSEN;
      z.steigt = false;
    }
    z.seitSprung += dt;

    // waagerecht
    let nx = z.x + z.vx * dt;
    for (const d of s.daecher) {
      if (!ueber(nx, d) || z.y <= d.y + E) continue;
      if (z.y - d.y <= W.KANTENHILFE && z.vy >= 0) { z.y = d.y; z.vy = 0; z.boden = true; continue; }
      nx = z.x < d.x + d.b / 2 ? d.x - W.KATZE_B / 2 : d.x + d.b + W.KATZE_B / 2;
      z.vx = 0;
    }
    z.lauf += Math.abs(nx - z.x);
    z.x = nx;

    // senkrecht
    if (z.boden && !s.daecher.some(d => ueber(z.x, d) && Math.abs(d.y - z.y) < 0.01)) {
      z.boden = false; z.vy = 0;
    }
    if (z.boden) {
      z.gnade = W.KANTEN_GNADE; z.luftsprung = true;
    } else {
      z.gnade = Math.max(0, z.gnade - dt);
      const alt = z.vy;
      z.vy = Math.min(W.FALLTEMPO, z.vy + W.SCHWERKRAFT * dt);
      const ny = z.y + (alt + z.vy) / 2 * dt;
      let auf = null, feder = null;
      if (z.vy >= 0) {
        for (const d of s.daecher) if (ueber(z.x, d) && z.y <= d.y + E && ny >= d.y && (!auf || d.y < auf.y)) auf = d;
        for (const m of s.markisen) if (ueber(z.x, m) && z.y <= m.y + E && ny >= m.y) feder = m;
      }
      if (auf) {
        z.y = auf.y; z.vy = 0; z.boden = true; z.steigt = false; z.luftsprung = true;
        z.gnade = W.KANTEN_GNADE;
        z.ereignisse.push('landung');
      } else if (feder) {
        z.y = feder.y; z.vy = -W.FEDER; z.steigt = false; z.luftsprung = true; z.gnade = 0;
        z.ereignisse.push('feder');
      } else {
        z.y = ny;
      }
    }

    if (z.boden) {
      const d = s.daecher.find(f => ueber(z.x, f) && Math.abs(f.y - z.y) < 0.01 && f.art !== 'mauer');
      if (d) {
        const von = d.x + 30, bis = Math.max(von, d.x + d.b - 160);
        z.sicher = { x: Math.min(bis, Math.max(von, z.x)), y: d.y };
      }
    } else if (z.y > absturzLinie(s, z.x)) {
      z.stuerze++;
      z.x = z.sicher.x; z.y = z.sicher.y; z.vx = 0; z.vy = 0;
      z.boden = true; z.steigt = false; z.luftsprung = true; z.puffer = 0; z.gnade = W.KANTEN_GNADE; z.richtung = 1;
      z.ereignisse.push('absturz');
    }

    if (z.x >= s.zielX) { z.fertig = true; z.ereignisse.push('ziel'); }
  }

  // Bildzeit in feste Schritte zerlegen: gleiches Verhalten bei 60, 120 Bildern und bei Rucklern.
  function vorlaufen(z, bildZeit, eingabe, s) {
    z.rest = Math.min(z.rest + bildZeit, 0.25);
    let n = 0;
    while (z.rest >= WERTE.SCHRITT - 1e-9) {
      schritt(z, eingabe, s);
      eingabe.druck = false;
      z.rest -= WERTE.SCHRITT;
      n++;
    }
    return n;
  }

  const api = { WERTE: WERTE, bauen: bauen, neuerZustand: neuerZustand, schritt: schritt, vorlaufen: vorlaufen, absturzLinie: absturzLinie };
  if (typeof module !== 'undefined') module.exports = api; else ziel.Katze = api;
})(typeof window !== 'undefined' ? window : globalThis);
