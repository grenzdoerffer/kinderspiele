// Alle Töne werden hier erzeugt. Start erst nach der ersten Berührung. "h" ist die Tonlage des Roboters
// (Bo hell, Kralle tief).
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  let audio = null, rauschen = null;

  function wecken() {
    try {
      if (!audio) {
        audio = new (wurzel.AudioContext || wurzel.webkitAudioContext)();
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

  function ton(von, bis, dauer, laut, form, wann) {
    const t = audio.currentTime + (wann || 0), o = audio.createOscillator();
    o.type = form || 'sine';
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    o.connect(huelle(t, dauer, laut));
    o.start(t); o.stop(t + dauer + 0.02);
  }

  function zisch(von, bis, dauer, laut, art) {
    const t = audio.currentTime, q = audio.createBufferSource(), f = audio.createBiquadFilter();
    q.buffer = rauschen; f.type = art || 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(von, t);
    f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    q.connect(f); f.connect(huelle(t, dauer, laut));
    q.start(t, Math.random() * 0.5); q.stop(t + dauer + 0.02);
  }

  function spiele(typ, h) {
    if (!audio || audio.state !== 'running') return;
    switch (typ) {
      case 'schlag': zisch(500 * h, 1500 * h, 0.1, 0.16); break;
      case 'tritt': zisch(350 * h, 900 * h, 0.16, 0.2); break;
      case 'treffer':                       // blechernes Krachen
        zisch(2400 * h, 500 * h, 0.13, 0.5);
        ton(190 * h, 70 * h, 0.16, 0.5, 'triangle');
        ton(760 * h, 700 * h, 0.2, 0.14, 'square');
        break;
      case 'anlauf':                        // Straßenbahnklingel
        [0, 0.13].forEach(w => { ton(1568, 1500, 0.22, 0.2, 'triangle', w); ton(2350, 2300, 0.16, 0.08, 'sine', w); });
        break;
      case 'gedeckt':                       // dumpf
        ton(110 * h, 60 * h, 0.14, 0.45);
        zisch(300 * h, 150 * h, 0.08, 0.3, 'lowpass');
        break;
      // Spezialangriffe: jeder kündigt sich mit seinem eigenen, ansteigenden Klang an
      case 'spezial-bo': [392, 494, 587, 784].forEach((f, i) => ton(f, f * 1.06, 0.16, 0.14, 'sine', i * 0.13)); zisch(300, 1400, 0.55, 0.12); break;
      case 'spezial-kralle': [0, 0.2, 0.4].forEach((w, i) => ton(150 + i * 55, 170 + i * 55, 0.14, 0.2, 'square', w)); ton(70, 160, 0.6, 0.16, 'sawtooth'); break;
      case 'spezial-bimmel': [0, 0.2, 0.4].forEach(w => { ton(1175, 1150, 0.18, 0.16, 'triangle', w); ton(1760, 1730, 0.14, 0.07, 'sine', w); }); break;
      case 'spezial-kuppel': ton(90, 260, 0.7, 0.3, 'sine'); [0.1, 0.3, 0.5].forEach((w, i) => ton(300 + i * 90, 620 + i * 90, 0.1, 0.1, 'sine', w)); break;
      case 'spezial-lux': ton(523, 1047, 0.7, 0.14, 'sine'); ton(659, 1319, 0.7, 0.09, 'sine'); break;
      case 'spezial-nebelhorn': ton(98, 101, 0.95, 0.3, 'sawtooth'); ton(147, 150, 0.95, 0.14, 'sawtooth'); break;
      case 'spezialLos-bo': zisch(600, 1900, 0.5, 0.35); break;
      case 'spezialLos-kralle': zisch(400, 1800, 0.25, 0.25); ton(220, 180, 0.25, 0.18, 'square'); break;
      case 'spezialLos-bimmel': zisch(250, 900, 0.7, 0.35, 'lowpass'); ton(1568, 1500, 0.2, 0.14, 'triangle'); break;
      case 'spezialLos-kuppel': ton(140, 38, 0.6, 0.55); zisch(900, 120, 0.45, 0.35, 'lowpass'); break;
      case 'spezialLos-lux': ton(1319, 1568, 0.5, 0.12, 'sine'); ton(1976, 2093, 0.5, 0.06, 'sine', 0.05); break;
      case 'spezialLos-nebelhorn': ton(73, 70, 1.1, 0.5, 'sawtooth'); ton(110, 107, 1.1, 0.22, 'sawtooth'); zisch(700, 200, 0.8, 0.2, 'lowpass'); break;
      case 'spezialBereit': [659, 880, 1319].forEach((f, i) => ton(f, f, 0.18, 0.14, 'triangle', i * 0.09)); break;
      case 'spezialDaneben': zisch(900, 250, 0.2, 0.1); break;
      // Gefahren: jede hat ihre eigene Vorwarnung
      case 'warnung-welle': [0, 0.45, 0.9].forEach(w => ton(440, 415, 0.3, 0.2, 'square', w)); break;             // Schleusenhupe
      case 'warnung-magnet': ton(55, 130, 1.8, 0.34, 'sawtooth'); ton(110, 262, 1.8, 0.12, 'square'); break;       // Brummen, das steigt
      case 'warnung-sturm': zisch(180, 900, 2.3, 0.5, 'lowpass'); ton(98, 92, 1.1, 0.26, 'sawtooth'); break;       // Tosen und Nebelhorn
      case 'gefahr-welle': zisch(500, 1100, 1.6, 0.4); zisch(200, 400, 2, 0.4, 'lowpass'); break;
      case 'gefahr-magnet': ton(1200, 300, 0.12, 0.2, 'square'); ton(120, 116, 1.7, 0.3, 'sawtooth'); break;
      case 'gefahr-sturm': ton(80, 34, 0.5, 0.6); zisch(1400, 250, 1.1, 0.6); break;
      case 'nass': zisch(2200, 400, 0.4, 0.4); break;
      case 'gepackt': ton(900 * h, 1500 * h, 0.08, 0.25, 'square'); ton(210 * h, 190 * h, 0.35, 0.35, 'triangle'); break;
      case 'faellt': ton(500 * h, 140 * h, 0.3, 0.16, 'triangle'); break;
      case 'daneben': zisch(900 * h, 250 * h, 0.14, 0.09); break;
      case 'schritt':
        if (h < 1) { ton(90, 40, 0.14, 0.42); zisch(380, 120, 0.09, 0.22, 'lowpass'); }   // Stampfen
        else { ton(130 * h, 80 * h, 0.05, 0.08, 'triangle'); zisch(900 * h, 400 * h, 0.03, 0.05); }
        break;
      case 'sprung': ton(180 * h, 420 * h, 0.14, 0.1, 'triangle'); break;
      case 'landung': ton(120 * h, 50 * h, 0.14, 0.3); zisch(500 * h, 150 * h, 0.1, 0.18, 'lowpass'); break;
      case 'leer':                          // Hinsetzen: absinkender Ton und Plumps
        ton(520 * h, 90 * h, 0.8, 0.18, 'sawtooth');
        ton(100 * h, 45 * h, 0.25, 0.4, 'sine', 0.45);
        break;
      case 'weiter': ton(300 * h, 600 * h, 0.2, 0.14, 'triangle'); ton(600 * h, 900 * h, 0.2, 0.14, 'triangle', 0.16); break;
      case 'zaehl': ton(520, 520, 0.14, 0.18, 'triangle'); break;
      case 'los': ton(780, 780, 0.3, 0.22, 'triangle'); ton(1040, 1040, 0.3, 0.12, 'triangle'); break;
      case 'richtig': ton(660, 660, 0.12, 0.18, 'triangle'); ton(990, 990, 0.2, 0.18, 'triangle', 0.1); break;
      case 'jubel': [523, 659, 784, 1047].forEach((f, i) => ton(f, f, 0.22, 0.16, 'triangle', i * 0.12)); break;
    }
  }

  BK.Ton = { wecken: wecken, spiele: spiele, zustand: () => audio ? audio.state : 'aus' };
})(typeof window !== 'undefined' ? window : globalThis);
