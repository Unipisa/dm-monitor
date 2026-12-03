import { now } from './time.js'

// Regole di priorità per le pagine (opzione priority del costruttore).
// Ognuna restituisce una funzione che vale `value` quando la condizione è
// vera e 0 altrimenti. Orari e date sono nel fuso di Roma.

// nel minuto indicato di ogni ora, es. atMinute('42', 3)
export const atMinute = (minute, value) => () =>
    now().format('mm') === minute ? value : 0

// fra due orari di ogni giorno, estremi compresi; se from > to l'intervallo
// scavalca la mezzanotte, es. between('19:00', '07:00', 2)
export const between = (from, to, value) => () => {
    const time = now().format('HH:mm')
    const inside = from <= to
        ? time >= from && time <= to
        : time >= from || time <= to
    return inside ? value : 0
}

// fra due istanti, estremi compresi, es. during('2026-09-29 07:00', '2026-09-29 19:00', 2)
export const during = (start, end, value) => () => {
    const time = now().format('YYYY-MM-DD HH:mm:ss')
    return time >= withSeconds(start) && time <= withSeconds(end) ? value : 0
}

function withSeconds(datetime) {
    return datetime.length === 16 ? `${datetime}:00` : datetime
}
