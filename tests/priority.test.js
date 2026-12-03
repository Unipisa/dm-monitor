import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { atMinute, between, during } from '../src/lib/priority.js'
import { setClock } from '../src/lib/time.js'

// orologio finto, fermo all'istante 'YYYY-MM-DD HH:mm:ss' (ora di Roma)
function at(datetime) {
    const [date, time] = datetime.split(' ')
    const [hh, mm] = time.split(':')
    const formats = { 'mm': mm, 'HH:mm': `${hh}:${mm}`, 'YYYY-MM-DD HH:mm:ss': datetime }
    setClock(() => ({ format: pattern => formats[pattern] }))
}

afterEach(() => setClock())

test('atMinute is active only in the given minute of every hour', () => {
    const rule = atMinute('42', 3)
    for (const [time, expected] of [['09:41:59', 0], ['09:42:00', 3], ['17:42:59', 3], ['09:43:00', 0]]) {
        at(`2026-12-03 ${time}`)
        assert.equal(rule(), expected, time)
    }
})

test('between includes both ends', () => {
    const rule = between('08:00', '12:00', 2)
    for (const [time, expected] of [['07:59', 0], ['08:00', 2], ['12:00', 2], ['12:01', 0]]) {
        at(`2026-12-03 ${time}:30`)
        assert.equal(rule(), expected, time)
    }
})

test('between wraps around midnight when from is after to', () => {
    const rule = between('19:00', '07:00', 2)
    for (const [time, expected] of [['18:59', 0], ['19:00', 2], ['23:59', 2], ['00:00', 2], ['07:00', 2], ['07:01', 0], ['12:00', 0]]) {
        at(`2026-12-03 ${time}:00`)
        assert.equal(rule(), expected, time)
    }
})

test('during includes both instants, to the second', () => {
    const rule = during('2026-09-29 07:00', '2026-09-29 19:00', 2)
    for (const [datetime, expected] of [
        ['2026-09-29 06:59:59', 0],
        ['2026-09-29 07:00:00', 2],
        ['2026-09-29 19:00:00', 2],
        ['2026-09-29 19:00:01', 0],
        ['2026-09-28 12:00:00', 0],
        ['2026-09-30 12:00:00', 0],
    ]) {
        at(datetime)
        assert.equal(rule(), expected, datetime)
    }
})
