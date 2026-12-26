# Fenster für "Spieleseite einrichten" und "Spieleseite neues Passwort" (die beiden .cmd-Dateien starten es).
# Eingaben bleiben im Fenster stehen, bis alles geklappt hat. Gespeichert wird nur der FTP-Zugang, verschlüsselt für
# dieses Windows-Konto. Das Passwort der Seite geht nur als Prüfwert auf den Webspace.
import ctypes, os, pathlib, queue, subprocess, sys, threading, tkinter as tk
from tkinter import ttk
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import webspace as w

ZIP = pathlib.Path(os.environ.get('SPIELE_WEBSPACE_ZIP') or pathlib.Path.home() / 'Downloads/Spieleseite.zip')
TITEL = {'einrichten': 'Spieleseite einrichten', 'passwort': 'Neues Passwort für die Spieleseite', 'zip': 'Spieleseite als ZIP'}
KNOPF = {'einrichten': 'Einrichten', 'passwort': 'Passwort setzen', 'zip': 'ZIP erstellen'}
FELDER = [('server', 'Server', 'wie bei der Vermittlung, z. B. w0123456.kasserver.com', False),
          ('name', 'FTP-Benutzername', '', False),
          ('passwort', 'FTP-Passwort', '', True),
          ('ordner', 'Ordner', 'leer lassen, wenn der FTP-Benutzer direkt im Ordner der Seite landet', False)]
SEITE = [('seite1', 'Neues Passwort', 'mindestens 8 Zeichen, für Familie und Freunde', True), ('seite2', 'Noch einmal', '', True)]


class Fenster(tk.Tk):
    def __init__(self, was):
        super().__init__()
        self.was, self.post, self.wert, self.feld, self.geheim = was, queue.Queue(), {}, {}, []
        self.fertig = None                  # None läuft noch nicht, True geklappt, False Fehler
        self.title(TITEL[was])
        self.resizable(False, False)
        r = ttk.Frame(self, padding=20)
        r.grid()
        self.zeile = 0
        if was == 'einrichten':
            self.gruppe(r, 'Zugang zum Webspace (FTP)', FELDER)
        self.gruppe(r, 'Passwort für die Spieleseite', SEITE)
        self.zeigen = tk.BooleanVar(self)
        ttk.Checkbutton(r, text='Passwörter anzeigen', variable=self.zeigen, command=self.umschalten).grid(row=self.zeile, column=1, sticky='w', pady=(4, 10))
        self.knopf = ttk.Button(r, text=KNOPF[was], command=self.start)
        self.knopf.grid(row=self.zeile + 1, column=1, sticky='ew', ipady=6)
        self.balken = ttk.Progressbar(r, mode='indeterminate')
        self.balken.grid(row=self.zeile + 2, column=0, columnspan=2, sticky='ew', pady=(12, 4))
        self.text = tk.Label(r, text='', wraplength=520, justify='left', anchor='w', font=('Segoe UI', 11))
        self.text.grid(row=self.zeile + 3, column=0, columnspan=2, sticky='ew')
        self.menue = tk.Menu(self, tearoff=False)
        self.menue.add_command(label='Einfügen', command=lambda: self.focus_get().event_generate('<<Paste>>'))
        self.bind('<Return>', lambda e: self.start())
        self.protocol('WM_DELETE_WINDOW', self.schliessen)
        if was == 'einrichten' and w.ZUGANG.exists():
            try:
                for k, v in w.zugang_lesen().items():
                    self.wert[k].set(v)
            except w.Fehler:
                pass
        next(iter(self.feld.values())).focus()

    def gruppe(self, r, titel, felder):
        ttk.Label(r, text=titel, font=('Segoe UI', 13, 'bold')).grid(row=self.zeile, column=0, columnspan=2, sticky='w', pady=(8, 6))
        self.zeile += 1
        for k, name, hinweis, geheim in felder:
            ttk.Label(r, text=name, font=('Segoe UI', 11)).grid(row=self.zeile, column=0, sticky='w', padx=(0, 14))
            self.wert[k] = tk.StringVar(self)
            f = self.feld[k] = ttk.Entry(r, textvariable=self.wert[k], width=46, font=('Segoe UI', 11), show='•' if geheim else '')
            f.grid(row=self.zeile, column=1, sticky='ew', pady=3, ipady=3)
            f.bind('<Button-3>', lambda e: (e.widget.focus(), self.menue.tk_popup(e.x_root, e.y_root)))
            if geheim:
                self.geheim.append(f)
            self.zeile += 1
            if hinweis:
                ttk.Label(r, text=hinweis, foreground='#666').grid(row=self.zeile, column=1, sticky='w', pady=(0, 4))
                self.zeile += 1

    def umschalten(self):
        for f in self.geheim:
            f.configure(show='' if self.zeigen.get() else '•')

    def melden(self, t, farbe='#333'):
        self.text.configure(text=t, fg=farbe)

    def schliessen(self):
        if self.knopf.instate(['disabled']) and self.fertig is None:
            self.melden('Es läuft noch. Bitte warten, bis hier „Fertig“ oder ein Fehler steht.', '#a05a00')
            return
        self.destroy()

    def start(self):
        if self.knopf.instate(['disabled']):
            return
        d = {k: v.get() for k, v in self.wert.items()}
        mangel = w.passwort_mangel(d['seite1'], d['seite2'])
        if mangel:
            self.fertig = False
            return self.melden(mangel, '#b3264a')
        self.fertig = None
        self.knopf.state(['disabled'])
        self.balken.start(12)
        self.melden('Packe die ZIP ...' if self.was == 'zip' else 'Prüfe die FTP-Anmeldung ...')
        threading.Thread(target=self.arbeit, args=(d,), daemon=True).start()
        self.after(100, self.abholen)

    def arbeit(self, d):       # läuft nebenher, spricht nur über self.post mit dem Fenster
        sagen = lambda t: self.post.put(('text', t))
        try:
            if self.was == 'zip':
                w.zip_bauen(d['seite1'], ZIP)
                if 'SPIELE_WEBSPACE_ZIP' not in os.environ:
                    subprocess.Popen('explorer /select,"%s"' % ZIP)
                self.post.put(('gut', 'Fertig. Die ZIP liegt hier:\n%s' % ZIP))
                return
            if self.was == 'einrichten':
                g = w.zugang_pruefen(d['server'], d['name'], d['passwort'], d['ordner'])
            elif w.ZUGANG.exists():
                g = w.zugang_lesen()
            else:
                raise w.Fehler('Auf diesem PC ist noch kein Zugang gespeichert. Bitte zuerst "Spieleseite einrichten" starten.')
            ftp = w.Ftp(g)
            with w.allein():
                if self.was == 'einrichten':
                    sagen('Die FTP-Anmeldung klappt. Lade die Spiele hoch, das kann einige Minuten dauern ...')
                    w.hochladen(ftp, lambda t: sagen('Lade hoch: ' + t))
                sagen('Setze das Passwort ...')
                w.seiten_passwort(ftp, d['seite1'])
                if self.was == 'einrichten':
                    w.zugang_speichern(g)
            self.post.put(('gut', 'Fertig, alles ist eingerichtet. Du kannst das Fenster schließen.' if self.was == 'einrichten'
                           else 'Fertig. Das neue Passwort gilt, alle Geräte müssen sich einmal neu anmelden.'))
        except w.Fehler as f:
            self.post.put(('fehler', str(f)))
        except Exception as f:
            self.post.put(('fehler', 'Unerwarteter Fehler (%s). Bitte noch einmal versuchen.' % type(f).__name__))

    def abholen(self):
        while not self.post.empty():
            art, t = self.post.get()
            if art == 'text':
                self.melden(t)
                continue
            self.fertig = art == 'gut'
            self.balken.stop()
            self.melden(t if self.fertig else t + '\n\nDeine Eingaben stehen noch da. Bitte ändern und noch einmal klicken.', '#1d7a3a' if self.fertig else '#b3264a')
            if self.fertig:
                self.knopf.configure(text='Schließen', command=self.destroy)
            self.knopf.state(['!disabled'])
            return
        self.after(100, self.abholen)


if __name__ == '__main__':
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(1)
    except (AttributeError, OSError):
        pass
    Fenster(sys.argv[1] if sys.argv[1:] and sys.argv[1] in TITEL else 'einrichten').mainloop()
