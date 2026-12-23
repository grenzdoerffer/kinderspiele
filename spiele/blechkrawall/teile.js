// Maße der Bildteile in bilder/ (Punkte in Bildpunkten): p und q sind die Gelenkpunkte, an denen ein Teil
// aufgehängt wird. Alle Teile schauen nach rechts. Erzeugt vom Planungs-Chat, siehe LIZENZEN.md.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  BK.TEILE = {
   "bo-feder": {
    "b": 190,
    "h": 277,
    "p": [
     96.0,
     2.0
    ],
    "q": [
     96.0,
     275.6
    ]
   },
   "bo-handschuh": {
    "b": 324,
    "h": 184,
    "p": [
     2.0,
     95.6
    ],
    "q": [
     322.0,
     92.0
    ]
   },
   "bo-kopf": {
    "b": 322,
    "h": 444,
    "p": [
     161.2,
     252.8
    ],
    "q": [
     161.2,
     433.2
    ],
    "auge": [
     267.9,
     248.4
    ],
    "lampe": [
     70.5,
     28.4
    ]
   },
   "bo-rumpf": {
    "b": 484,
    "h": 476,
    "p": [
     242.0,
     237.9
    ],
    "q": [
     242.0,
     473.8
    ]
   },
   "bo-stiefel": {
    "b": 284,
    "h": 212,
    "p": [
     103.7,
     2.3
    ],
    "q": [
     103.7,
     210.4
    ]
   },
   "kralle-fuss": {
    "b": 324,
    "h": 188,
    "p": [
     98.0,
     13.3
    ],
    "q": [
     98.0,
     186.1
    ]
   },
   "kralle-greifer": {
    "b": 289,
    "h": 324,
    "p": [
     21.4,
     162.0
    ],
    "q": [
     287.2,
     162.0
    ]
   },
   "kralle-gewicht": {
    "b": 224,
    "h": 218,
    "p": [
     112.0,
     108.8
    ],
    "q": [
     222.0,
     108.8
    ]
   },
   "kralle-kopf": {
    "b": 393,
    "h": 444,
    "p": [
     196.3,
     217.0
    ],
    "q": [
     165.2,
     442.2
    ],
    "auge": [
     295.4,
     173.5
    ],
    "lampe": [
     297.3,
     17.4
    ]
   },
   "kralle-oberarm": {
    "b": 91,
    "h": 564,
    "p": [
     48.7,
     22.2
    ],
    "q": [
     51.7,
     548.8
    ]
   },
   "kralle-unterarm": {
    "b": 95,
    "h": 564,
    "p": [
     29.0,
     28.4
    ],
    "q": [
     56.5,
     536.7
    ]
   },
   "kralle-rumpf": {
    "b": 244,
    "h": 644,
    "p": [
     175.1,
     88.4
    ],
    "q": [
     122.2,
     597.2
    ]
   },
   "kralle-oberschenkel": {
    "b": 142,
    "h": 424,
    "p": [
     71.2,
     68.2
    ],
    "q": [
     71.2,
     395.0
    ]
   },
   "kralle-unterschenkel": {
    "b": 126,
    "h": 424,
    "p": [
     63.8,
     6.4
    ],
    "q": [
     63.8,
     392.3
    ]
   }
  };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
