// Selbst erzeugte Geräusche; im Springreiten dazu eine leise Melodie im Takt des Galopps. Der Ton startet erst nach der ersten Berührung.
(function (wurzel) {
  'use strict';
  let audio = null, rauschen = null;

  function wecken() {
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        rauschen = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const d = rauschen.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; }
  }
  function huelle(t, dauer, laut) {
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    g.connect(audio.destination);
    return g;
  }
  function ton(von, bis, dauer, laut, wann, art) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), o = audio.createOscillator();
    o.type = art || 'sine';
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    o.connect(huelle(t, dauer, laut));
    o.start(t); o.stop(t + dauer + 0.02);
  }
  function zisch(typ, frequenz, dauer, laut, wann) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), q = audio.createBufferSource(), f = audio.createBiquadFilter();
    q.buffer = rauschen; f.type = typ; f.frequency.value = frequenz;
    q.connect(f); f.connect(huelle(t, dauer, laut));
    q.start(t, Math.random() * 0.5); q.stop(t + dauer + 0.02);
  }
  // Ein Hufschlag im Sand: dumpfer Schlag und kurzes Knirschen
  function huf(nr, leise) {
    const l = leise ? 0.5 : 1;
    ton([120, 135, 105, 95][nr % 4], 50, 0.09, 0.28 * l);
    zisch('bandpass', [750, 900, 680, 620][nr % 4], 0.07, 0.22 * l);
  }

  // Galopprennen: das Feld (leise, dumpf) und der Jubel ab dem Endspurt
  function feld(laut) {
    ton(85, 45, 0.07, 0.09 * laut);
    zisch('lowpass', 420, 0.06, 0.07 * laut);
  }
  let jubel = null;
  function jubelAn(laut) {
    if (!audio) return;
    const t = audio.currentTime;
    if (!jubel) {
      const q = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      const welle = audio.createOscillator(), tiefe = audio.createGain();
      q.buffer = rauschen; q.loop = true;
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7;
      g.gain.value = 0.0001;
      welle.frequency.value = 3.1; tiefe.gain.value = 260;       // das Rufen schwillt auf und ab
      welle.connect(tiefe); tiefe.connect(f.frequency);
      q.connect(f); f.connect(g); g.connect(audio.destination);
      q.start(t); welle.start(t);
      jubel = { q: q, welle: welle, g: g };
    }
    jubel.g.gain.cancelScheduledValues(t);
    jubel.g.gain.setTargetAtTime(Math.max(0.0001, laut), t, 0.4);
  }
  function jubelAus() {
    if (!jubel) return;
    try { jubel.g.gain.value = 0; jubel.q.stop(); jubel.welle.stop(); jubel.g.disconnect(); } catch (e) { /* schon aus */ }
    jubel = null;
  }

  wurzel.Ton = {
    wecken: wecken,
    feld: feld, jubelAn: jubelAn, jubelAus: jubelAus,
    zaehl: function (los) { ton(los ? 880 : 440, los ? 880 : 440, los ? 0.5 : 0.18, 0.18, 0, 'triangle'); },
    belegt: function () { ton(180, 140, 0.12, 0.15, 0, 'square'); },
    huf: huf,
    // Springreiten: Hufschlag und Melodieton zu einem genauen Zeitpunkt (Sekunden ab jetzt)
    schlag: function (wann, hoehe, laut) { ton(hoehe, 38, 0.12, laut, wann); },
    note: function (wann, hoehe, dauer, laut, art) { ton(hoehe, hoehe, dauer, laut, wann, art || 'triangle'); },
    gut: function () { [659, 784].forEach(function (f, i) { ton(f, f, 0.25, 0.1, i * 0.08, 'triangle'); }); },
    absprung: function () { zisch('highpass', 1500, 0.25, 0.06); },
    landung: function () { ton(100, 40, 0.18, 0.4); zisch('lowpass', 900, 0.2, 0.3); ton(90, 40, 0.14, 0.3, 0.09); },
    perfekt: function () { [1047, 1319, 1568].forEach(function (f, i) { ton(f, f, 0.45, 0.14, i * 0.06); }); },
    // Fallende Stange: Holz klackt an die Stütze und zweimal auf den Boden
    stange: function () { [[0, 420, 0.32], [0.22, 300, 0.26], [0.34, 250, 0.14]].forEach(function (p) { ton(p[1], p[1] * 0.8, 0.13, p[2], p[0], 'triangle'); ton(p[1] * 2.7, p[1] * 2.4, 0.05, p[2] * 0.5, p[0], 'triangle'); zisch('bandpass', 1800, 0.04, p[2] * 0.5, p[0]); }); },
    // Verweigern: Schnauben
    verweigert: function () { for (let i = 0; i < 6; i++) zisch('bandpass', 420 - i * 25, 0.07, 0.3 - i * 0.03, i * 0.065); },
    ziel: function () { [784, 988, 1175].forEach(function (f, i) { ton(f, f, 0.35, 0.12, i * 0.1); }); }
  };
})(this);
