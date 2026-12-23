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
    DOPPELSPRUNG: 700,         // etwa 129 hoch, immer voll (Loslassen kappt ihn nicht)
    LOSLASSEN: 260,            // Steigtempo des ersten Sprungs wird beim Loslassen darauf gekappt
    MIN_HALTEN: 0.07,          // so lange steigt auch der kürzeste Sprung voll
    FALLTEMPO: 900,            // höchstes Falltempo
    KANTEN_GNADE: 0.1,         // Sprung noch nach dem Verlassen der Kante
    SPRUNG_PUFFER: 0.12,       // Druck kurz vor der Landung zählt
    KANTENHILFE: 10,           // so knapp unter der Dachkante wird die Katze hinaufgehoben
    FEDER: 940,                // Absprungtempo von der Markise
    KATZE_B: 44,
    KATZE_H: 38,
    ABSTURZ: 170,              // so tief unter den Dächern ringsum geht es zurück
    WACKELN: 0.7,              // so lange wackelt ein Ziegel, bevor er fällt
    FANG: 14,                  // Fangweite für Glühwürmchen
    // Dampfrohr: erst zischt es, dann stößt es, dann ist Ruhe
    DAMPF_WARNT: 0.7,
    DAMPF_STOSST: 0.7,
    DAMPF_BREIT: 24,           // halbe Breite der Säule
    DAMPF_HOCH: 230,           // Höhe der Säule über dem Dach
    SCHUB_HOCH: 620,
    SCHUB_ZURUECK: 260,
    SCHUB_DAUER: 0.35,         // so lange lässt sich nicht lenken
    // Tauben: berührt am Boden, bremsen sie kurz
    TAUBE_SCHRECK: 0.25,
    TAUBE_BREMSE: 0.35,
    TAUBE_TEMPO: 150
  };
  const E = 1e-6;
  const STUFEN = { leicht: { nr: 0, leben: 0 }, mittel: { nr: 1, leben: 3 }, schwer: { nr: 2, leben: 2 } };   // leben 0 = unbegrenzt
  const EIMER = 500;

  // Aus den Streckendaten werden für eine Stufe feste Lagen. Werte dürfen [leicht, mittel, schwer] sein.
  function bauen(daten, stufe) {
    stufe = STUFEN[stufe] ? stufe : 'leicht';
    const nr = STUFEN[stufe].nr, w = v => Array.isArray(v) ? v[nr] : v;
    const daecher = [], stege = [], gluehwuerm = [], laternen = [], dampf = [], tauben = [];
    let x = 0, y = 0, turmY = 0;
    daecher.push({ x: -700, b: 700, y: -420, art: 'mauer' });    // hohe Mauer links vom Start
    daten.teile.forEach(t => {
      const luecke = w(t.l) || 0, b = w(t.b), vorY = y;
      y = vorY - (w(t.dh) || 0);
      // markise2 / korb2: eine zweite Sprungfläche oder Plattform in derselben Lücke
      for (const m of [t.markise, t.markise2]) if (m) stege.push({ art: 'markise', x: x + w(m.ab), b: w(m.b), y: vorY + 140 });
      for (const k of [t.korb, t.korb2]) {
        const korb = k && w(k);
        if (korb) stege.push({ art: 'korb', x: x + korb.ab, b: korb.b, y: vorY, achse: korb.achse, weg: korb.weg, periode: korb.periode, phase: korb.phase || 0 });
      }
      (t.lg || []).forEach(g => gluehwuerm.push({ x: x + g[0] * luecke, y: vorY - g[1] }));
      x += luecke;
      const bruch = w(t.broeckel);
      const teil = { x: x, b: b, y: y, art: bruch ? 'broeckel' : 'dach', name: t.name };
      (bruch ? stege : daecher).push(teil);
      (t.gw || []).forEach(g => gluehwuerm.push({ x: x + g[0] * b, y: y - g[1] }));
      if (t.laterne !== undefined) laternen.push({ x: x + t.laterne * b, y: y });
      // Dampfrohr und Tauben auf diesem Dach
      const rohr = t.dampf && w(t.dampf);
      if (rohr) dampf.push({ x: x + rohr.at * b, y: y, periode: rohr.periode, phase: rohr.phase || 0 });
      const schwarm = t.tauben && w(t.tauben);
      if (schwarm) tauben.push({ x: x + schwarm.at * b, y: y, n: schwarm.n, nah: nr ? 170 : 430 });
      if (t.name === 'turm') turmY = y;
      x += b;
    });
    const letztes = daecher[daecher.length - 1];
    const s = {
      name: daten.name, welt: daten.welt, stufe: stufe, leben: STUFEN[stufe].leben,
      daecher: daecher, stege: stege, gluehwuerm: gluehwuerm, laternen: laternen, dampf: dampf, tauben: tauben,
      taubenZier: nr === 0,                     // Leicht: die Tauben sind nur Zierde
      startX: 160, startY: daecher[1].y, turmY: turmY,
      zielX: letztes.x + daten.zielAb, ende: letztes.x + letztes.b, raum: {}
    };
    // nach Abschnitten sortiert, damit jeder Rechenschritt nur die Nachbarschaft ansieht
    for (let k = -3; k <= Math.ceil(s.ende / EIMER) + 2; k++) {
      const von = k * EIMER - 500, bis = (k + 1) * EIMER + 500, drin = f => f.x < bis && f.x + (f.b || 0) + (f.weg || 0) > von - (f.weg || 0);
      const n = s.raum[k] = { d: daecher.filter(drin), st: [], g: [] };
      stege.forEach((f, i) => { if (drin(f)) n.st.push(i); });
      gluehwuerm.forEach((f, i) => { if (drin(f)) n.g.push(i); });
      let tief = -1e9;
      n.d.forEach(f => { if (f.art !== 'mauer' && f.y > tief) tief = f.y; });
      n.st.forEach(i => { const f = stege[i], u = f.y + (f.achse === 'y' ? f.weg : 0); if (u > tief) tief = u; });
      n.linie = tief + WERTE.ABSTURZ;
    }
    return s;
  }

  const nah = (s, x) => s.raum[Math.floor(x / EIMER)] || s.raum[0];

  // Wo ein Steg zur Zeit t ist
  function lage(m, t) {
    if (!m.achse) return m;
    const v = m.weg * Math.sin(2 * Math.PI * (t / m.periode + m.phase));
    return m.achse === 'x' ? { x: m.x + v, y: m.y, b: m.b } : { x: m.x, y: m.y + v, b: m.b };
  }
  const da = (z, i) => z.bruch[i] === undefined || z.zeit - z.bruch[i] < WERTE.WACKELN;

  function neuerZustand(s) {
    return {
      x: s.startX, y: s.startY, vx: 0, vy: 0, boden: true, richtung: 1,
      gnade: WERTE.KANTEN_GNADE, puffer: 0, luftsprung: true, steigt: false, seitSprung: 0,
      zeit: 0, rest: 0, fertig: false, verloren: false, stuerze: 0, leben: s.leben, lauf: 0,
      laterne: -1, auf: -1, bruch: {}, schub: 0, bremse: 0, dampfNr: {}, aufgeflogen: {}, angestossen: {}, gesammelt: s.gluehwuerm.map(() => false), anzahl: 0, ereignisse: []
    };
  }
  function klon(z) {
    const c = Object.assign({}, z);
    for (const k of ['bruch', 'dampfNr', 'aufgeflogen', 'angestossen']) c[k] = Object.assign({}, z[k]);
    c.gesammelt = z.gesammelt.slice(); c.ereignisse = [];
    return c;
  }

  // Zustand eines Dampfrohrs zur Zeit t: 'warnt', 'stoesst' oder 'ruhe'; dazu die Nummer des Stoßes
  const dampfTakt = (d, t) => Math.floor((t + d.phase) / d.periode);
  function dampfPhase(d, t) {
    const u = ((t + d.phase) % d.periode + d.periode) % d.periode;
    return u < WERTE.DAMPF_WARNT ? 'warnt' : u < WERTE.DAMPF_WARNT + WERTE.DAMPF_STOSST ? 'stoesst' : 'ruhe';
  }
  // Taube k eines Schwarms, "seit" Sekunden nach dem Aufschrecken (seit < 0: sitzt). Sie fliegt schräg nach oben links.
  function taube(f, k, seit) {
    const x = f.x + (k - (f.n - 1) / 2) * 34;
    if (seit < 0) return { x: x, y: f.y, lage: 'sitzt' };
    const u = seit - WERTE.TAUBE_SCHRECK - k * 0.05;
    if (u <= 0) return { x: x, y: f.y, lage: 'schreck' };
    return { x: x - (90 + k * 25) * u, y: f.y - (130 - k * 8) * u - 220 * u * u, lage: 'fliegt' };
  }

  // Dampf und Tauben: nur auf Strecken, die welche haben
  function hindernisse(z, s, dt) {
    const W = WERTE;
    s.dampf.forEach((d, i) => {
      const jetzt = dampfPhase(d, z.zeit);
      if (Math.abs(d.x - z.x) < 700 && jetzt !== dampfPhase(d, z.zeit - dt)) {
        if (jetzt === 'warnt') z.ereignisse.push('zisch'); else if (jetzt === 'stoesst') z.ereignisse.push('dampf');
      }
      if (jetzt !== 'stoesst' || z.dampfNr[i] === dampfTakt(d, z.zeit)) return;
      if (Math.abs(z.x - d.x) >= W.DAMPF_BREIT || z.y > d.y + 2 || z.y < d.y - W.DAMPF_HOCH) return;
      z.dampfNr[i] = dampfTakt(d, z.zeit);                // jeder Stoß trifft höchstens einmal
      z.vy = -W.SCHUB_HOCH; z.vx = -W.SCHUB_ZURUECK; z.schub = W.SCHUB_DAUER;
      z.boden = false; z.auf = -1; z.gnade = 0; z.steigt = false; z.luftsprung = true;
    });
    s.tauben.forEach((f, i) => {
      if (z.aufgeflogen[i] === undefined) {
        const vor = f.x - z.x;
        if (vor < f.nah && vor > -60 && z.y < f.y + 60 && z.y > f.y - 250) { z.aufgeflogen[i] = z.zeit; z.ereignisse.push('tauben'); }
        return;
      }
      if (s.taubenZier || z.angestossen[i] || !z.boden) return;      // nur am Boden: nie mitten im Sprung
      for (let k = 0; k < f.n; k++) {
        const p = taube(f, k, z.zeit - z.aufgeflogen[i]);
        if (p.lage === 'fliegt' && Math.abs(p.x - z.x) < 34 && p.y > z.y - 52 && p.y < z.y + 10) { z.angestossen[i] = true; z.bremse = W.TAUBE_BREMSE; }
      }
    });
  }

  const ueber = (x, f) => x + WERTE.KATZE_B / 2 > f.x + E && x - WERTE.KATZE_B / 2 < f.x + f.b - E;

  // Würde die Katze innerhalb der Pufferzeit ohnehin landen?
  function landetGleich(z, s) {
    if (z.vy <= 0) return false;
    const t = WERTE.SPRUNG_PUFFER;
    const weg = z.vy * t + 0.5 * WERTE.SCHWERKRAFT * t * t;
    const x = z.x + z.vx * t / 2, n = nah(s, x);
    const trifft = f => ueber(x, f) && f.y >= z.y - E && f.y - z.y <= weg;
    return n.d.some(trifft) || n.st.some(i => da(z, i) && trifft(lage(s.stege[i], z.zeit)));
  }

  function springe(z, tempo, art) {
    z.vy = -tempo; z.boden = false; z.gnade = 0; z.puffer = 0; z.auf = -1;
    z.steigt = art === 'sprung'; z.seitSprung = 0;
    z.ereignisse.push(art);
  }

  function naehern(wert, soll, stufe) {
    return wert < soll ? Math.min(soll, wert + stufe) : Math.max(soll, wert - stufe);
  }

  // Worauf steht die Katze? -1 = nichts, -2 = festes Dach, sonst Nummer des Stegs
  function traeger(z, s) {
    const n = nah(s, z.x);
    for (const d of n.d) if (Math.abs(d.y - z.y) < 0.01 && ueber(z.x, d)) return -2;
    for (const i of n.st) {
      if (s.stege[i].art === 'markise' || !da(z, i)) continue;
      const p = lage(s.stege[i], z.zeit);
      if (Math.abs(p.y - z.y) < 0.01 && ueber(z.x, p)) return i;
    }
    return -1;
  }

  function zurueck(z, s) {
    const l = z.laterne >= 0 ? s.laternen[z.laterne] : { x: s.startX, y: s.startY };
    z.x = l.x; z.y = l.y; z.vx = 0; z.vy = 0;
    z.boden = true; z.steigt = false; z.luftsprung = true; z.puffer = 0;
    z.gnade = WERTE.KANTEN_GNADE; z.richtung = 1; z.auf = -1; z.bruch = {};
    z.schub = 0; z.bremse = 0; z.aufgeflogen = {}; z.angestossen = {};
  }

  // Ein Rechenschritt. eingabe: { links, rechts, sprung (gehalten), druck (neu gedrückt) }
  function schritt(z, eingabe, s) {
    if (z.fertig || z.verloren) return;
    const W = WERTE, dt = W.SCHRITT;
    z.zeit += dt;
    if (eingabe.druck) z.puffer = W.SPRUNG_PUFFER;

    // Bewegte Plattformen tragen die Katze mit
    if (z.auf >= 0 && s.stege[z.auf].achse) {
      const p0 = lage(s.stege[z.auf], z.zeit - dt), p1 = lage(s.stege[z.auf], z.zeit);
      z.x += p1.x - p0.x; z.y = p1.y;
    }

    const dir = (eingabe.rechts ? 1 : 0) - (eingabe.links ? 1 : 0);
    if (z.schub > 0) {                       // vom Dampf geschubst: kurz nicht lenkbar
      z.schub -= dt;
    } else if (dir) {
      let a = z.boden ? W.BESCHLEUNIGEN : W.LUFT_BESCHLEUNIGEN;
      if (z.vx * dir < 0) a += z.boden ? W.BREMSEN : W.LUFT_BREMSEN;
      z.vx = naehern(z.vx, dir * W.TEMPO, a * dt);
      z.richtung = dir;
    } else {
      z.vx = naehern(z.vx, 0, (z.boden ? W.BREMSEN : W.LUFT_BREMSEN) * dt);
    }

    if (z.bremse > 0) {
      z.bremse -= dt;
      if (z.boden) z.vx = Math.max(-W.TAUBE_TEMPO, Math.min(W.TAUBE_TEMPO, z.vx));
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

    // waagerecht (nur feste Häuser haben Wände)
    let nx = z.x + z.vx * dt;
    const n = nah(s, nx);
    for (const d of n.d) {
      if (z.y <= d.y + E || !ueber(nx, d)) continue;
      if (z.y - d.y <= W.KANTENHILFE && z.vy >= 0) { z.y = d.y; z.vy = 0; z.boden = true; z.auf = -1; continue; }
      nx = z.x < d.x + d.b / 2 ? d.x - W.KATZE_B / 2 : d.x + d.b + W.KATZE_B / 2;
      z.vx = 0;
    }
    z.lauf += Math.abs(nx - z.x);
    z.x = nx;

    // senkrecht
    if (z.boden) {
      const t = traeger(z, s);
      if (t === -1) { z.boden = false; z.vy = 0; z.auf = -1; } else z.auf = t >= 0 ? t : -1;
    }
    if (z.boden) {
      z.gnade = W.KANTEN_GNADE; z.luftsprung = true;
    } else {
      z.gnade = Math.max(0, z.gnade - dt);
      const alt = z.vy;
      z.vy = Math.min(W.FALLTEMPO, z.vy + W.SCHWERKRAFT * dt);
      const ny = z.y + (alt + z.vy) / 2 * dt;
      let auf = null, steg = -1, feder = null;
      if (z.vy >= 0) {
        for (const d of n.d) if (z.y <= d.y + E && ny >= d.y && ueber(z.x, d) && (auf === null || d.y < auf)) auf = d.y;
        for (const i of n.st) {
          const m = s.stege[i];
          if (!da(z, i)) continue;
          const vor = m.achse ? lage(m, z.zeit - dt) : m, p = m.achse ? lage(m, z.zeit) : m;
          if (z.y <= vor.y + E && ny >= p.y && ueber(z.x, p)) {
            if (m.art === 'markise') feder = p.y; else if (auf === null || p.y < auf) { auf = p.y; steg = i; }
          }
        }
      }
      if (auf !== null) {
        z.y = auf; z.vy = 0; z.boden = true; z.steigt = false; z.luftsprung = true;
        z.gnade = W.KANTEN_GNADE; z.auf = steg;
        z.ereignisse.push('landung');
      } else if (feder !== null) {
        z.y = feder; z.vy = -W.FEDER; z.steigt = false; z.luftsprung = true; z.gnade = 0;
        z.ereignisse.push('feder');
      } else {
        z.y = ny;
      }
    }
    if (z.boden && z.auf >= 0 && s.stege[z.auf].art === 'broeckel' && z.bruch[z.auf] === undefined) {
      z.bruch[z.auf] = z.zeit; z.ereignisse.push('wackeln');
    }

    // Glühwürmchen und Laternen
    for (const i of n.g) {
      if (z.gesammelt[i]) continue;
      const g = s.gluehwuerm[i];
      if (Math.abs(g.x - z.x) < W.KATZE_B / 2 + W.FANG && g.y > z.y - W.KATZE_H - W.FANG && g.y < z.y + W.FANG) {
        z.gesammelt[i] = true; z.anzahl++; z.ereignisse.push('licht');
      }
    }
    while (z.laterne + 1 < s.laternen.length && z.x >= s.laternen[z.laterne + 1].x) { z.laterne++; z.ereignisse.push('laterne'); }

    if (s.dampf.length || s.tauben.length) hindernisse(z, s, dt);

    if (!z.boden && z.y > nah(s, z.x).linie) {
      z.stuerze++;
      z.ereignisse.push('absturz');
      if (s.leben && --z.leben <= 0) { z.verloren = true; return; }
      zurueck(z, s);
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

  const api = { WERTE: WERTE, STUFEN: STUFEN, bauen: bauen, neuerZustand: neuerZustand, klon: klon, schritt: schritt, vorlaufen: vorlaufen, lage: lage, da: da, traeger: traeger, dampfPhase: dampfPhase, taube: taube };
  if (typeof module !== 'undefined') module.exports = api; else ziel.Katze = api;
})(typeof window !== 'undefined' ? window : globalThis);
