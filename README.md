# dm-monitor
Pagina HTML da visualizzare sullo schermo nell'atrio del dipartimento

Lo puoi vedere qui: 
produzione: https://unipisa.github.io/dm-monitor/
test: https://unipisa.github.io/dm-monitor/?test

Premendo spazio si passa subito a un’altra pagina; gli altri tasti sono ignorati.

Parametri di test nell’URL (vedi `src/config.js`):
- `?test`: tutte le pagine entrano nella rotazione, con dati di esempio dove previsti;
- `?testSlide=NOME`: mostra solo la pagina con quel nome (`lauree`, `eventi`, `sole`,
  `natale`, `qrcode`, `colloquium`, `problemi`, `alpe-di-siusi`, `cortina`); vale anche
  la posizione nell’elenco in `src/index.js`, contando da 0. Si può combinare con
  `?test`, ad esempio `?test&testSlide=sole`;
- `?testTime=2026-12-24T12:00` (oppure `?testTime=12:00` per oggi): l’orologio parte
  dall’istante indicato e poi scorre normalmente; vale per tutte le pagine. Senza `?test`
  mostra la rotazione reale di quel momento.

La pagina delle lauree interroga CAPS per la data corrente nel fuso Europe/Rome
e compare nella rotazione solo se ci sono discussioni programmate, con priorità 2
dalle 07:00 alle 20:00 e 0,5 prima e dopo (sempre nel fuso Europe/Rome). Il controllo
parte dal ciclo principale, al massimo ogni cinque minuti e al cambio di giorno;
il titolo riporta automaticamente la data e usa il nome fornito da CAPS, se presente.
In attesa del formato definitivo dell’API (Unipisa/caps#192), sono supportati i
campi opzionali `title` o `name` nella risposta, oppure `sessions[].name` per più
sessioni; altrimenti si usa “Appello di laurea”. In modalità test, se il calendario è
vuoto o non disponibile, vengono mostrati dati di esempio.

La pagina del Sole può comparire nella rotazione fra le 12:00 e le 12:05
(Europe/Rome), una sola volta al giorno, per non più di un minuto. Mostra il
filmato aggiornato delle ultime 48 ore di NASA/SDO nel canale AIA 94 Å, senza
titolo né didascalia. La data dell’ultima visualizzazione è conservata in
`localStorage`, così un ricaricamento non la ripropone nello stesso browser.
Il precaricamento parte dalle 11:55 senza avviare la riproduzione; in modalità
test parte subito e il video viene riutilizzato fra una visualizzazione e l’altra.
La selezione resta casuale; un errore del video non provoca nuovi tentativi nella
giornata. Con `?test=1` la pagina entra nella rotazione a qualsiasi ora e può
ricomparire; per un’anteprima diretta usare `?test&testSlide=sole`. Le anteprime non
consumano la visualizzazione giornaliera.

## Development

```
npm run dev
```

## Build

```
npm run build
npm run preview
```

## kiosk

Per configurare la macchina collegata allo schermo trovi i files nella directory kiosk. Devi seguire le istruzioni seguenti.

### 1. Installa i pacchetti software necessari
sudo apt update && sudo apt install -y cage firefox-esr systemd

### 2. Estrai l'archivio mantenendo le risorse nei percorsi originali
sudo tar -xzvf kiosk_backup.tgz -C /

### 3. Imposta i permessi corretti per lo script utente
chmod +x ~/kiosk.sh

### 4. Ricarica la configurazione di systemd per l'autologin
sudo systemctl daemon-reload

### 5. Attiva il controllo automatico degli aggiornamenti

Il kiosk controlla ogni minuto il file `version.json` pubblicato su GitHub Pages.
Quando cambia il commit, riavvia Cage e Firefox tramite l'autologin. Il primo
controllo registra la versione senza riavviare; gli errori di rete non interrompono
la visualizzazione. Non serve accesso SSH da GitHub Actions né una VPN.

Dalla radice di una copia aggiornata del repository sul kiosk:

```bash
sudo apt install -y python3 procps ca-certificates
sudo install -m 755 kiosk/usr/local/bin/dm-monitor-update /usr/local/bin/dm-monitor-update
sudo install -m 644 kiosk/etc/systemd/system/dm-monitor-update.service /etc/systemd/system/
sudo install -m 644 kiosk/etc/systemd/system/dm-monitor-update.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now dm-monitor-update.timer
sudo systemctl start dm-monitor-update.service
```

Pubblica prima il workflow aggiornato per rendere disponibile `version.json`.
Per controllare l'esito usa `journalctl -u dm-monitor-update.service -n 20 --no-pager`.
I dettagli e i comandi di gestione sono nel [README del kiosk](kiosk/home/schermo/README).
