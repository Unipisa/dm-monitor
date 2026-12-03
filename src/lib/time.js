import moment from 'moment-timezone'
import { TEST_TIME, TIMEZONE } from '../config.js'

// Ora corrente nel fuso di Roma, come oggetto moment.
//
// Con ?testTime l'orologio parte dall'istante indicato e poi scorre
// normalmente. Formati accettati:
//   ?testTime=12:00             oggi alle 12:00
//   ?testTime=2026-12-24T12:00  data e ora complete
//
// Va chiamata ogni volta che serve l'ora: un valore calcolato una volta
// (per esempio nel costruttore di una pagina) resterebbe fermo.
export function now() {
    return clock()
}

// Per i test automatici: sostituisce l'orologio. Senza argomenti ripristina
// quello predefinito.
export function setClock(fn = defaultClock) {
    clock = fn
}

function defaultClock() {
    const offset = testTimeOffset()
    return (offset ? moment().add(offset, 'ms') : moment()).tz(TIMEZONE)
}

let clock = defaultClock

// differenza (ms) fra l'istante simulato e quello reale, calcolata una volta
let offset = null

function testTimeOffset() {
    if (!TEST_TIME) return 0
    if (offset === null) {
        const value = /^\d{1,2}:\d{2}$/.test(TEST_TIME)
            ? `${moment().tz(TIMEZONE).format('YYYY-MM-DD')} ${TEST_TIME.padStart(5, '0')}`
            : TEST_TIME.replace('T', ' ')
        const simulated = moment.tz(value, 'YYYY-MM-DD HH:mm', TIMEZONE)
        if (simulated.isValid()) {
            offset = simulated.valueOf() - Date.now()
        } else {
            console.error(`testTime non valido: ${TEST_TIME}`)
            offset = 0
        }
    }
    return offset
}
