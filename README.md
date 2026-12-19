# dm-monitor
Pagina HTML da visualizzare sullo schermo nell'atrio del dipartimento

Lo puoi vedere qui: 
produzione: https://unipisa.github.io/dm-monitor/
test: https://unipisa.github.io/dm-monitor/?test

Premendo spazio si passa subito a un’altra pagina; gli altri tasti sono ignorati.

## Configurazione

Le pagine in rotazione, i loro pesi, le durate e i periodi in cui compaiono si
configurano in dm-manager (menu **Monitor**, solo admin). dm-monitor legge
`/api/v0/public/monitor` all’avvio e ogni due minuti; le modifiche valgono
dal ciclo successivo, senza interrompere la pagina sullo schermo. Se dm-manager
non risponde si usa l’ultima configurazione ricevuta (salvata in
`localStorage`) oppure quella inclusa nel build (`src/defaultConfig.js`).

Ogni configurazione vale quando valgono tutte le sue condizioni (date, orari,
giorni della settimana, minuto; fuso Europe/Rome). Le configurazioni sono
indipendenti: se ne valgono più di una, i pesi si sommano. Lo scheduler ne
estrae una con probabilità proporzionale al peso e mostra la sua pagina per la
durata indicata; se esce la pagina già sullo schermo, resta lì. Le
configurazioni con lo stesso tipo, nome e parametri usano la stessa pagina.

I tipi di pagina sono in `src/pageTypes.js`:
- `natale`, `eventi`: nessun parametro;
- `lauree`: compare solo nei giorni con discussioni in CAPS (data corrente nel
  fuso Europe/Rome). Il peso vale `activeWeight` da `marginBefore` minuti
  prima della prima discussione a `marginAfter` minuti dopo l’inizio
  dell’ultima, il peso della configurazione nel resto della giornata. Il
  titolo riporta la data e usa il nome fornito da CAPS, se presente (campi
  opzionali `title` o `name`, oppure `sessions[].name`; altrimenti “Appello di
  laurea”). In modalità test, se il calendario è vuoto o non disponibile,
  vengono mostrati dati di esempio;
- `sole`: filmato aggiornato delle ultime 48 ore di NASA/SDO nel canale
  AIA 94 Å, senza titolo né didascalia. Il video si precarica cinque minuti
  prima che una configurazione del sole diventi attiva e si scarica quando
  nessuna lo è più;
- `embed` (`url`, `style`, `delay`), `image` (`image`), `qrcode` (`url`, `title`);
- `generic`: una pagina registrata per nome in `GENERIC_PAGES`
  (`src/pageTypes.js`), con opzioni JSON libere. Serve a configurare subito una
  pagina nuova di dm-monitor, anche prima che dm-manager ne conosca il tipo.

Le configurazioni di tipo o nome sconosciuto sono ignorate (con un avviso in
console).

## Parametri di test nell’URL

Vedi `src/config.js`:
- `?test`: tutte le pagine configurate entrano nella rotazione con lo stesso
  peso, a qualunque ora, con dati di esempio dove previsti;
- `?testSlide=NOME`: mostra solo la pagina con quel nome (`lauree`, `eventi`,
  `sole`, `natale`, `qrcode`, `problemi`, `alpe-di-siusi`, `cortina`, …);
  vale anche la posizione fra le configurazioni, contando da 0. Si può
  combinare con `?test`, ad esempio `?test&testSlide=sole`;
- `?testTime=2026-12-24T12:00` (oppure `?testTime=12:00` per oggi): l’orologio
  parte dall’istante indicato e poi scorre normalmente; vale per tutte le
  pagine. Senza `?test` mostra la rotazione reale di quel momento;
- `?config=local`: ignora dm-manager e usa la configurazione inclusa nel build.

Con un parametro di test la configurazione ricevuta non viene salvata.

## Development

```
npm run dev
```

Per usare un dm-manager locale (ad esempio con il backend sulla porta 8000):

```
MANAGE_API_URL=http://localhost:8000/api/v0 npm run dev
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
