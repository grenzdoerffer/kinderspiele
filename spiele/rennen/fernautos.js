// Rennen zu zweit, Rechenteil: die Autos der anderen Geraete. Jedes Geraet rechnet nur sein eigenes Auto und schickt
// etwa 20-mal je Sekunde dessen Lage. Hier entsteht daraus eine ruhige Bewegung. Keine Regeln, kein Netz, keine Oberflaeche.
// Alle Zeiten in Millisekunden der gemeinsamen Uhr (das ist die Uhr von Geraet 1, siehe "uhr").

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Fern = {

  NIVEAU: 7.2,             // auf allen Geraeten gleich, sonst stuenden die Hindernisse verschieden
  VORAUS: 600,             // hoechstens so lange wird ohne neue Nachricht weitergerechnet
  JE_METER: 360,           // Welteinheiten (120 km/h = 12000 Einheiten je Sekunde)

  // Gleiche Bedingungen fuer alle: festes Niveau, kein Verkehr (den rechnet jedes Geraet sonst anders)
  regeln: function () {
    var r = Rennen.Niveau.regeln(Rennen.Fern.NIVEAU);
    r.verkehr = { proRunde: 0 };
    return r;
  },

  // Zwei stehen nebeneinander, bei drei oder vier kommt eine zweite Reihe dahinter
  startplatz: function (i, daten) {
    var spuren = daten && daten.spurMitten || [-0.45, 0.45];
    return { weg: -300 - Math.floor(i / 2) * 1000, x: spuren[i % 2] };
  },

  neu: function (nr, farbe, platz) {
    return {
      id: nr, nr: nr, fern: true, istSpieler: false, farbe: farbe, form: Rennen.Autos.ERSATZ_FORM,
      weg: platz.weg, x: platz.x, tempo: 0, hoehe: 0, bremst: false, lenkung: 0,
      schleudern: 0, schleudernDauer: 1, drehRichtung: 1, drehung: 0, unverwundbar: 0, rutschen: 0,
      ziel: false, letztes: null
    };
  },

  // Was das eigene Auto den anderen schickt
  paket: function (sp, jetzt) {
    function rund(x, n) { return Math.round(x * n) / n; }
    return { t: Math.round(jetzt), w: rund(sp.weg, 1), x: rund(sp.x, 1000), v: Math.round(sp.tempo), h: Math.round(sp.hoehe || 0),
             b: sp.bremst ? 1 : 0, s: rund(sp.schleudern, 100), d: sp.schleudernDauer, r: sp.drehRichtung, u: rund(sp.rutschen, 100) };
  },

  // Neue Lage merken. Verspaetete und unbrauchbare Nachrichten zaehlen nicht.
  empfangen: function (g, p) {
    var k, felder = ['t', 'w', 'x', 'v', 'h', 's', 'd', 'r', 'u'];
    for (k = 0; k < felder.length; k++) if (typeof p[felder[k]] !== 'number' || !isFinite(p[felder[k]])) return false;
    if (g.letztes && p.t <= g.letztes.t) return false;
    g.letztes = p;
    return true;
  },

  // Einmal je Bild: das Auto dorthin bewegen, wo es jetzt sein muss (Lage plus Tempo mal Alter), kleine Fehler weich ausgleichen
  schritt: function (g, jetzt, dt) {
    var F = Rennen.Fern, W = Rennen.Werkzeug, T = Rennen.Technik, p = g.letztes;
    if (g.ziel) {                       // im Ziel: es rollt weiter und steht nicht vor der Linie im Weg
      g.tempo = Math.max(g.tempo, T.hoechstTempo * 0.6);
      g.weg += g.tempo * dt;
      g.hoehe = g.drehung = g.schleudern = g.rutschen = 0;
      return;
    }
    if (!p) return;
    var alt = W.begrenze(jetzt - p.t, 0, F.VORAUS) / 1000, soll = p.w + p.v * alt, fehlt;
    g.tempo = alt * 1000 < F.VORAUS ? p.v : 0;
    g.weg += g.tempo * dt;
    fehlt = soll - g.weg;
    g.weg += Math.abs(fehlt) > 4000 ? fehlt : fehlt * (1 - Math.exp(-10 * dt));
    g.x += (p.x - g.x) * (1 - Math.exp(-14 * dt));
    g.hoehe += (p.h - g.hoehe) * (1 - Math.exp(-18 * dt));
    if (g.hoehe < 1) g.hoehe = 0;
    g.bremst = !!p.b;
    g.rutschen = Math.max(0, p.u - alt);
    g.schleudern = Math.max(0, p.s - alt);
    var q = 1 - g.schleudern / Math.max(0.1, p.d);
    g.drehung = g.schleudern > 0 ? (p.r < 0 ? -1 : 1) * 2 * Math.PI * (1 - (1 - q) * (1 - q)) : 0;
  },

  // Ganz nah am eigenen Auto wird das andere durchscheinend: man faehrt hindurch, es gibt keine Stoesse
  deckung: function (g, sp) {
    var T = Rennen.Technik;
    return Math.abs(g.weg - sp.weg) < T.autoLaenge * 2 && Math.abs(g.x - sp.x) < T.autoBreite * 1.1 ? 0.55 : 1;
  },

  abstandText: function (g, sp) {
    var m = Math.round(Math.abs(g.weg - sp.weg) / Rennen.Fern.JE_METER);
    if (m < 3) return 'Ihr seid gleichauf';
    return 'Das andere Auto: ' + m + ' m ' + (g.weg > sp.weg ? 'vor dir' : 'hinter dir');
  },

  // Platz aus den Zeiten (Sekunden, wer noch faehrt: null). Alle Geraete rechnen mit denselben, gerundeten Zeiten.
  platz: function (meine, andere) {
    var n = 1, i;
    for (i = 0; i < andere.length; i++) if (andere[i] !== null && andere[i] < meine) n++;
    return n;
  },

  // Fingerabdruck der Strecke: Nur wenn er ueberall gleich ist, fahren alle dieselbe
  abdruck: function (S) {
    var h = 7, i;
    function dazu(x) { h = (Math.imul(h, 31) + Math.round(x * 1000)) | 0; }
    for (i = 0; i < S.teile.length; i += 5) { dazu(S.teile[i].kurve); dazu(S.teile[i].p1.welt.y / 100); }
    S.hindernisse.concat(S.sterne, S.rampen || []).forEach(function (o) { dazu(o.seg); dazu(o.x); });
    return h;
  },

  // Gemeinsame Uhr: Geraet 1 wird gefragt, wie spaet es ist. Die schnellste Antwort ist die genaueste.
  uhr: function () {
    var beste = Infinity;
    return {
      versatz: 0, proben: 0,
      probe: function (gesendet, fremd, empfangen) {
        var dauer = empfangen - gesendet;
        if (!(dauer >= 0) || typeof fremd !== 'number' || !isFinite(fremd)) return;
        this.proben++;
        if (dauer <= beste) { beste = dauer; this.versatz = fremd - (gesendet + empfangen) / 2; }
      }
    };
  }
};
