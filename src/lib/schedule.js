// Regole delle configurazioni (vedi dm-manager, modello MonitorConfig).
//
// Una configurazione vale in un istante se valgono tutte le condizioni
// indicate; quelle vuote non pongono limiti. Orari e date sono nel fuso di
// Roma ed estremi compresi:
//   dateFrom, dateTo  'MM-DD' ogni anno (può scavalcare il capodanno) oppure
//                     'YYYY-MM-DD'
//   timeFrom, timeTo  'HH:mm' ogni giorno (può scavalcare la mezzanotte)
//   weekdays          ['lun', ..., 'dom']; vuoto: tutti i giorni
//   minute            'mm': solo in quel minuto di ogni ora

export const WEEKDAYS = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom']

// time: oggetto moment nel fuso di Roma
export function isActive(config, time) {
    const { dateFrom, dateTo, timeFrom, timeTo, weekdays, minute } = config
    if (dateFrom || dateTo) {
        const yearly = (dateFrom || dateTo).length === 5
        const day = time.format(yearly ? 'MM-DD' : 'YYYY-MM-DD')
        if (!inRange(day, dateFrom, dateTo, yearly)) return false
    }
    if ((timeFrom || timeTo) && !inRange(time.format('HH:mm'), timeFrom, timeTo, true)) return false
    if (weekdays?.length && !weekdays.includes(WEEKDAYS[time.isoWeekday() - 1])) return false
    if (minute && time.format('mm') !== minute) return false
    return true
}

// se wrap e from > to l'intervallo scavalca il confine (mezzanotte, capodanno)
function inRange(value, from, to, wrap) {
    if (from && to && wrap && from > to) return value >= from || value <= to
    return (!from || value >= from) && (!to || value <= to)
}

// se la configurazione vale ora o in uno dei prossimi `minutes` minuti
export function activeWithin(config, time, minutes) {
    for (let m = 0; m <= minutes; m++) {
        if (isActive(config, time.clone().add(m, 'minutes'))) return true
    }
    return false
}

// sceglie un elemento con probabilità proporzionale a weight(elemento)
export function weightedPick(items, weight, random = Math.random) {
    const weights = items.map(weight)
    const total = weights.reduce((a, b) => a + b, 0)
    if (!(total > 0)) return null
    const r = random() * total
    let sum = 0
    for (let i = 0; i < items.length; i++) {
        sum += weights[i]
        if (sum > r) return items[i]
    }
    return items.findLast((_, i) => weights[i] > 0)
}
