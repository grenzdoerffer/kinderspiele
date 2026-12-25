// VERBINDEN: direkte Verbindung zwischen zwei Geräten im selben WLAN (WebRTC-Datenkanal).
// Unabhängig von jeder Seite, damit Rennen und andere Spiele sie benutzen können.
// Kein STUN, kein TURN, keine Kamera, kein Mikrofon. Die Vermittlung tauscht nur die Verbindungsdaten.
// Ins Netz geht erst etwas, wenn einladen() oder beitreten() aufgerufen wird.
// Mindestens: iPadOS/iOS 14.5, Chrome und Edge 80, Android ab 7 mit Chrome 80.
//
//   const v = Verbindung.neu({
//     beiCode(code, sekunden) {},   // erstes Gerät: Code anzeigen
//     beiVerbunden(rolle) {},       // 'erstes' oder 'zweites'
//     beiNachricht(daten) {},
//     beiFehler(art) {},            // 'vermittlung', 'code', 'gesperrt', 'direkt', 'verloren'
//   });
//   v.einladen();  oder  v.beitreten('1234');
//   v.senden(daten);        schnell, Verlorenes wird nicht wiederholt
//   v.sendenSicher(daten);  kommt an, in der richtigen Reihenfolge
//   v.schliessen();
// Jedes Objekt ist für genau eine Verbindung. Nach einem Fehler ein neues anlegen.
'use strict';
const Verbindung = (() => {
  const ADRESSE = 'https://verbinden.spiele-ag.de/';
  const SAMMELN_MS = 3000;      // höchstens so lange Adressen sammeln
  const DIREKT_MS = 20000;      // so lange dürfen die Geräte brauchen, um sich zu erreichen
  const STILLE_MS = 5000;       // so lange ohne Nachricht: Verbindung verloren

  function neu(wahl) {
    const rufe = wahl || {};
    const adresse = rufe.adresse || ADRESSE;
    let pc = null, schnell = null, sicher = null;
    let rolle = '', verbunden = false, zu = false;
    let offen = null;                       // {code, schluessel} solange der Code auf der Vermittlung liegt
    let zuletzt = 0, letzterTakt = 0;
    const uhren = [];

    const spaeter = (f, ms) => { const u = setTimeout(f, ms); uhren.push(u); return u; };

    async function frage(daten) {
      const abbruch = new AbortController();
      const u = setTimeout(() => abbruch.abort(), 8000);
      try {
        const r = await fetch(adresse, {
          method: 'POST', body: JSON.stringify(daten), headers: { 'Content-Type': 'text/plain' },
          cache: 'no-store', credentials: 'omit', referrerPolicy: 'origin', signal: abbruch.signal,
          keepalive: daten.a === 'abbrechen',
        });
        const j = await r.json();
        if (r.ok) return j;
        throw { art: j.fehler === 'code' ? 'code' : j.fehler === 'gesperrt' ? 'gesperrt' : 'vermittlung' };
      } catch (e) {
        throw e && e.art ? e : { art: 'vermittlung' };
      } finally {
        clearTimeout(u);
      }
    }

    function abraeumen() {
      uhren.splice(0).forEach(clearTimeout);
      if (offen) {
        const o = offen; offen = null;
        frage({ a: 'abbrechen', code: o.code, schluessel: o.schluessel }).catch(() => {});
      }
    }

    function fehler(art) {
      if (zu) return;
      zu = true;
      abraeumen();
      if (pc) pc.close();
      if (rufe.beiFehler) rufe.beiFehler(art);
    }

    function aufbauen() {
      pc = new RTCPeerConnection({ iceServers: [] });
      schnell = pc.createDataChannel('schnell', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 });
      sicher = pc.createDataChannel('sicher', { negotiated: true, id: 1 });
      for (const k of [schnell, sicher]) {
        k.onopen = pruefeOffen;
        k.onclose = () => { if (verbunden) fehler('verloren'); };
        k.onmessage = empfangen;
      }
      pc.oniceconnectionstatechange = pc.onconnectionstatechange = () => {
        if (pc.iceConnectionState === 'failed' || pc.connectionState === 'failed') fehler(verbunden ? 'verloren' : 'direkt');
      };
    }

    function empfangen(ereignis) {
      let m;
      try { m = JSON.parse(ereignis.data); } catch (e) { return; }
      zuletzt = performance.now();
      if (m.ende) fehler('verloren');
      else if ('n' in m && verbunden && rufe.beiNachricht) rufe.beiNachricht(m.n);
      else if ('n' in m) spaeter(() => { if (!zu && rufe.beiNachricht) rufe.beiNachricht(m.n); }, 50);
    }

    function pruefeOffen() {
      if (zu || verbunden || schnell.readyState !== 'open' || sicher.readyState !== 'open') return;
      verbunden = true;
      uhren.splice(0).forEach(clearTimeout);
      zuletzt = letzterTakt = performance.now();
      const takt = () => {
        if (zu) return;
        const jetzt = performance.now();
        // Hat die eigene Uhr geschlafen (Seite im Hintergrund), wird nicht sofort geurteilt.
        if (jetzt - letzterTakt > 2500) zuletzt = jetzt;
        letzterTakt = jetzt;
        if (jetzt - zuletzt > STILLE_MS) return fehler('verloren');
        roh(schnell, { puls: 1 });
        uhren.length = 0;
        spaeter(takt, 1000);
      };
      takt();
      if (rufe.beiVerbunden) rufe.beiVerbunden(rolle);
    }

    function roh(kanal, m) {
      if (!zu && kanal && kanal.readyState === 'open') kanal.send(JSON.stringify(m));
    }

    // Erst alle Adressen sammeln, dann die Beschreibung einmal übergeben.
    function gesammelt() {
      return new Promise(fertig => {
        if (pc.iceGatheringState === 'complete') return fertig();
        const u = setTimeout(fertig, SAMMELN_MS);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') { clearTimeout(u); fertig(); }
        };
      });
    }

    async function einladen() {
      rolle = 'erstes';
      try {
        aufbauen();
        await pc.setLocalDescription(await pc.createOffer());
        await gesammelt();
        if (zu) return;
        const n = await frage({ a: 'neu', angebot: pc.localDescription.sdp });
        offen = { code: n.code, schluessel: n.schluessel };
        if (zu) return abraeumen();
        if (rufe.beiCode) rufe.beiCode(n.code, n.gueltig);
        const ende = Date.now() + n.gueltig * 1000;
        let aussetzer = 0;
        const nachsehen = async () => {
          if (zu || !offen) return;
          try {
            const w = await frage({ a: 'warten', code: offen.code, schluessel: offen.schluessel });
            aussetzer = 0;
            if (zu) return;
            if (w.antwort) {
              offen = null;                       // die Vermittlung hat den Eintrag damit gelöscht
              uhren.splice(0).forEach(clearTimeout);
              spaeter(() => fehler('direkt'), DIREKT_MS);
              return await pc.setRemoteDescription({ type: 'answer', sdp: w.antwort }).catch(() => fehler('direkt'));
            }
          } catch (e) {
            if (e.art === 'code') { offen = null; return fehler('code'); }
            if (++aussetzer >= 5) return fehler('vermittlung');
          }
          if (Date.now() > ende + 2000) return fehler('code');
          spaeter(nachsehen, 1000);
        };
        spaeter(nachsehen, 1000);
      } catch (e) {
        fehler(e && e.art ? e.art : 'direkt');
      }
    }

    async function beitreten(code) {
      rolle = 'zweites';
      try {
        const h = await frage({ a: 'holen', code: String(code) });
        if (zu) return;
        aufbauen();
        await pc.setRemoteDescription({ type: 'offer', sdp: h.angebot });
        await pc.setLocalDescription(await pc.createAnswer());
        await gesammelt();
        if (zu) return;
        await frage({ a: 'antwort', code: String(code), gast: h.gast, antwort: pc.localDescription.sdp });
        if (!zu && !verbunden) spaeter(() => fehler('direkt'), DIREKT_MS);
      } catch (e) {
        fehler(e && e.art ? e.art : 'direkt');
      }
    }

    function schliessen() {
      if (zu) return;
      if (verbunden) roh(sicher, { ende: 1 });
      zu = true;
      abraeumen();
      const alt = pc;
      if (alt) setTimeout(() => alt.close(), 300);
    }

    // Nur Art und Anzahl der Adressen, nie die Adressen selbst.
    function adressen(beschreibung) {
      const zahl = {};
      let anzahl = 0;
      for (const z of (beschreibung ? beschreibung.sdp : '').split('\r\n')) {
        if (z.indexOf('a=candidate:') !== 0) continue;
        const t = z.split(' ');
        const art = /\.local$/i.test(t[4]) ? 'verborgener Name (.local)' : t[4].indexOf(':') >= 0 ? 'IPv6' : 'IPv4';
        const name = art + ', ' + t[2].toUpperCase() + ', ' + t[7];
        zahl[name] = (zahl[name] || 0) + 1;
        anzahl++;
      }
      return { anzahl, arten: Object.keys(zahl).map(k => zahl[k] + ' × ' + k) };
    }

    function einzelheiten() {
      return {
        rolle,
        verbindung: pc ? pc.connectionState || '-' : '-',
        ice: pc ? pc.iceConnectionState : '-',
        kanaele: schnell ? schnell.readyState + ' / ' + sicher.readyState : '-',
        eigene: adressen(pc && pc.localDescription),
        andere: adressen(pc && pc.remoteDescription),
      };
    }

    return {
      einladen, beitreten, schliessen, einzelheiten,
      senden: daten => roh(schnell, { n: daten }),
      sendenSicher: daten => roh(sicher, { n: daten }),
    };
  }

  return { neu };
})();
