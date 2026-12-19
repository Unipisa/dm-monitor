// Configurazione centralizzata di dm-monitor.

// URL dei servizi. MANAGE_API_URL si può cambiare in fase di build con la
// variabile d'ambiente omonima (vedi vite.config.js), ad esempio per usare
// https://manage.develop.lb.cs.dm.unipi.it/api/v0
export const MANAGE_API_URL = process.env.MANAGE_API_URL
export const CAPS_SCHEDULE_URL = 'https://caps.dm.unipi.it/api/v1/degree_sessions/schedule'
// configurazione delle pagine (vedi src/remoteConfig.js)
export const MONITOR_CONFIG_URL = `${MANAGE_API_URL}/public/monitor`
// ogni quanti secondi si ricarica la configurazione
export const CONFIG_REFRESH_SECONDS = 120
export const SOLAR_VIDEO_URL = 'https://sdo.gsfc.nasa.gov/assets/img/latest/mpeg/latest_1024_0094.mp4'

export const TIMEZONE = 'Europe/Rome'

// durata (millisecondi) delle dissolvenze
export const EFFECT_DURATION = 500

// Parametri di test nell'URL:
//   ?test          tutte le pagine attive, dati di esempio
//   ?testSlide=NOME  mostra solo la pagina con quel nome (o in quella posizione)
//   ?testTime=...    orologio simulato per tutto, vedi src/lib/time.js
//   ?config=local    ignora dm-manager e usa la configurazione del build
const params = new URLSearchParams(globalThis.location?.search ?? '')
export const TEST = params.has('test')
export const TEST_SLIDE = params.get('testSlide')
export const TEST_TIME = params.get('testTime')
export const LOCAL_CONFIG = params.get('config') === 'local'
// è attivo almeno un parametro di test: niente scritture persistenti
export const ANY_TEST = TEST || TEST_SLIDE !== null || TEST_TIME !== null
