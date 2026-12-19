import assert from 'node:assert/strict'
import { test } from 'node:test'
import moment from 'moment-timezone'
import { activeWithin, isActive, weightedPick } from '../src/lib/schedule.js'
import { DEFAULT_CONFIG } from '../src/defaultConfig.js'

const at = datetime => moment.tz(datetime, 'YYYY-MM-DD HH:mm:ss', 'Europe/Rome')
const active = (config, datetime) => isActive(config, at(datetime))

test('a configuration without conditions is always active', () => {
    assert.equal(active({}, '2026-12-19 03:00:00'), true)
})

test('yearly dates include both ends and wrap around new year', () => {
    const avvento = { dateFrom: '12-08', dateTo: '12-23' }
    assert.equal(active(avvento, '2026-12-07 23:59:59'), false)
    assert.equal(active(avvento, '2026-12-08 00:00:00'), true)
    assert.equal(active(avvento, '2027-12-23 23:59:59'), true)
    assert.equal(active(avvento, '2026-12-24 00:00:00'), false)
    const feste = { dateFrom: '12-24', dateTo: '01-06' }
    assert.equal(active(feste, '2026-12-31 12:00:00'), true)
    assert.equal(active(feste, '2027-01-06 23:00:00'), true)
    assert.equal(active(feste, '2027-01-07 00:00:00'), false)
    assert.equal(active(feste, '2026-06-01 12:00:00'), false)
})

test('full dates apply once; a single end leaves the other side open', () => {
    const colloquium = { dateFrom: '2026-09-29', dateTo: '2026-09-29', timeFrom: '07:00', timeTo: '19:00' }
    assert.equal(active(colloquium, '2026-09-29 07:00:00'), true)
    assert.equal(active(colloquium, '2026-09-29 19:00:59'), true)
    assert.equal(active(colloquium, '2026-09-29 19:01:00'), false)
    assert.equal(active(colloquium, '2027-09-29 12:00:00'), false)
    assert.equal(active({ dateFrom: '2026-12-20' }, '2030-01-01 00:00:00'), true)
    assert.equal(active({ dateTo: '2026-12-20' }, '2026-12-21 00:00:00'), false)
})

test('times include both minutes and wrap around midnight', () => {
    const notte = { timeFrom: '19:00', timeTo: '07:00' }
    assert.equal(active(notte, '2026-12-19 18:59:59'), false)
    assert.equal(active(notte, '2026-12-19 19:00:00'), true)
    assert.equal(active(notte, '2026-12-19 07:00:59'), true)
    assert.equal(active(notte, '2026-12-19 07:01:00'), false)
})

test('weekdays and minute', () => {
    // 19/12/2026 è sabato
    assert.equal(active({ weekdays: ['sab', 'dom'] }, '2026-12-19 10:00:00'), true)
    assert.equal(active({ weekdays: ['lun'] }, '2026-12-19 10:00:00'), false)
    assert.equal(active({ weekdays: ['dom'] }, '2026-12-20 10:00:00'), true)
    assert.equal(active({ minute: '42' }, '2026-12-19 10:42:59'), true)
    assert.equal(active({ minute: '42' }, '2026-12-19 10:43:00'), false)
    assert.equal(active({ minute: '00', timeFrom: '12:00', timeTo: '12:04' }, '2026-12-19 12:00:30'), true)
    assert.equal(active({ minute: '00', timeFrom: '12:00', timeTo: '12:04' }, '2026-12-19 13:00:30'), false)
})

test('activeWithin looks a few minutes ahead', () => {
    const sole = { timeFrom: '12:00', timeTo: '12:04' }
    assert.equal(activeWithin(sole, at('2026-12-19 11:54:00'), 5), false)
    assert.equal(activeWithin(sole, at('2026-12-19 11:55:00'), 5), true)
    assert.equal(activeWithin(sole, at('2026-12-19 12:04:30'), 5), true)
    assert.equal(activeWithin(sole, at('2026-12-19 12:05:00'), 5), false)
})

test('weightedPick is proportional to the weights and skips zero weights', () => {
    const items = ['a', 'b', 'c']
    const weights = { a: 1, b: 0, c: 3 }
    const pick = r => weightedPick(items, x => weights[x], () => r)
    assert.equal(pick(0), 'a')
    assert.equal(pick(0.2499), 'a')
    assert.equal(pick(0.25), 'c')
    assert.equal(pick(0.9999), 'c')
    assert.equal(weightedPick(items, () => 0), null)
    assert.equal(weightedPick([], () => 1), null)
})

test('the default configuration reproduces the previous schedule', () => {
    const weights = datetime => {
        const out = {}
        for (const config of DEFAULT_CONFIG.data) {
            if (isActive(config, at(datetime))) out[config.name] = (out[config.name] || 0) + config.weight
        }
        return out
    }
    assert.deepEqual(weights('2026-10-28 10:00:00'), { qrcode: 0.01, lauree: 0.5, eventi: 1 })
    assert.deepEqual(weights('2026-10-28 10:42:00'), { qrcode: 0.01, lauree: 0.5, eventi: 1, 'alpe-di-siusi': 3 })
    assert.deepEqual(weights('2026-12-19 22:19:00'), { qrcode: 0.01, lauree: 0.5, eventi: 1, natale: 0.5, problemi: 2, cortina: 3 })
    assert.deepEqual(weights('2026-12-25 12:04:00'), { qrcode: 0.01, lauree: 0.5, eventi: 1, natale: 10, sole: 3 })
    assert.deepEqual(weights('2026-12-25 12:05:00'), { qrcode: 0.01, lauree: 0.5, eventi: 1, natale: 10 })
})
