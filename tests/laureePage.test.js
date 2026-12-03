import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { LaureePage } from '../src/pages/laureePage.js'

const schedule = [{ room: 'Aula Magna', events: [{ time: '9:00', name: 'Mario Rossi', type: 'LT' }] }]
let now
let originalMoment

beforeEach(() => {
    now = new Date('2026-10-28T10:00:00Z').getTime()
    originalMoment = globalThis.moment
    globalThis.moment = () => ({
        tz(timeZone) {
            assert.equal(timeZone, 'Europe/Rome')
            return { format: pattern => pattern === 'HH:mm:ss'
                ? new Date(now).toLocaleTimeString('it-IT', { timeZone, hour12: false })
                : new Date(now).toLocaleDateString('en-CA', { timeZone }) }
        },
    })
    mock.method(Date, 'now', () => now)
    mock.method(console, 'error', () => {})
    mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ data: schedule }) }))
})

afterEach(() => {
    globalThis.moment = originalMoment
    mock.restoreAll()
})

test('activates only after CAPS supplies today’s schedule and generates the Italian title', async () => {
    const page = new LaureePage()
    assert.equal(page.priority(), 0)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(page.priority(), 2)
    assert.equal(page.title, 'Appello di laurea — 28 ottobre 2026')
    assert.equal(fetch.mock.calls[0].arguments[0], 'https://caps.dm.unipi.it/api/v1/degree_sessions/schedule/2026-10-28')
    assert.equal(fetch.mock.callCount(), 1)
})

test('stays inactive for empty calendars and rooms without discussions', async () => {
    for (const data of [[], [{ room: 'Aula Magna', events: [] }]]) {
        fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data }) }))
        const page = new LaureePage()
        await page.refresh()
        assert.equal(page.priority(), 0)
    }
})

test('refreshes after five minutes and deactivates when the calendar is removed', async () => {
    const page = new LaureePage()
    await page.refresh()
    now += 5 * 60 * 1000 - 1
    assert.equal(page.priority(), 2)
    assert.equal(fetch.mock.callCount(), 1)
    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: [] }) }))
    now += 1
    await page.refresh()
    assert.equal(page.priority(), 0)
    assert.equal(fetch.mock.callCount(), 2)
})

test('uses the new Rome date at midnight, clearing yesterday’s calendar immediately', async () => {
    now = new Date('2026-10-28T22:59:00Z').getTime()
    const page = new LaureePage()
    await page.refresh()
    now += 60 * 1000
    assert.equal(page.priority(), 0)
    assert.equal(fetch.mock.calls[1].arguments[0], 'https://caps.dm.unipi.it/api/v1/degree_sessions/schedule/2026-10-29')
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(page.priority(), 0.5)
    assert.equal(page.title, 'Appello di laurea — 29 ottobre 2026')
})

test('ignores yesterday’s response if it arrives after today’s', async () => {
    let resolveYesterday
    fetch.mock.mockImplementationOnce(() => new Promise(resolve => { resolveYesterday = resolve }))
    const page = new LaureePage()
    const pending = page.refresh()
    page.priority()
    assert.equal(fetch.mock.callCount(), 1)
    now += 24 * 60 * 60 * 1000
    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: [] }) }))
    await page.refresh()
    resolveYesterday({ ok: true, json: async () => ({ data: schedule }) })
    await pending
    assert.equal(page.priority(), 0)
})

test('handles HTTP errors, network errors and invalid data, then retries', async () => {
    for (const response of [
        async () => ({ ok: false, status: 503 }),
        async () => { throw new Error('Offline') },
        async () => ({ ok: true, json: async () => ({ data: null }) }),
    ]) {
        const page = new LaureePage()
        await page.refresh()
        fetch.mock.mockImplementation(response)
        now += 5 * 60 * 1000
        await page.refresh()
        assert.equal(page.priority(), 0)
        fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: schedule }) }))
        now += 5 * 60 * 1000
        await page.refresh()
        assert.equal(page.priority(), 2)
    }
})

test('keeps example data available in test mode without a real session', async () => {
    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: [] }) }))
    const page = new LaureePage({ test: true })
    await page.refresh()
    assert.equal(page.ready(), true)
    assert.ok(page.data.length > 0)
})

test('uses an optional CAPS title or name, keeping the date', async () => {
    for (const metadata of [{ title: 'Sessione autunnale' }, { name: 'Sessione autunnale' }]) {
        fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: schedule, ...metadata }) }))
        const page = new LaureePage()
        await page.refresh()
        assert.equal(page.title, 'Sessione autunnale — 28 ottobre 2026')
        assert.equal(page.priority(), 2)
    }
})

test('combines distinct session names and ignores missing or blank names', async () => {
    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({
        data: schedule,
        sessions: [{ name: ' Triennale ' }, { name: 'Magistrale' }, { name: 'Triennale' }, { name: ' ' }, null, {}],
    }) }))
    const page = new LaureePage()
    await page.refresh()
    assert.equal(page.title, 'Triennale / Magistrale — 28 ottobre 2026')
})

test('restores the default title when a subsequent response has no usable name', async () => {
    const page = new LaureePage()
    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: schedule, name: 'Sessione autunnale' }) }))
    await page.refresh()
    for (const metadata of [{}, { name: ' ', title: 42, sessions: [{}] }]) {
        now += 5 * 60 * 1000
        fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ data: schedule, ...metadata }) }))
        await page.refresh()
        assert.equal(page.title, 'Appello di laurea — 28 ottobre 2026')
    }
})

test('renders names from CAPS as text and updates an already visible page', async () => {
    const page = new LaureePage()
    page.getCurrentTime = () => '09:00'
    page.div = { innerHTML: '' }
    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({
        data: schedule, name: 'Lauree <autunno> & speciali',
    }) }))
    await page.refresh()
    assert.ok(page.div.innerHTML.startsWith('<h1>Lauree &lt;autunno&gt; &amp; speciali — 28 ottobre 2026</h1>'))
})

test('reduces priority before 07:00 and after 20:00 in Rome only with a schedule', async () => {
    for (const [time, expected] of [
        ['06:59:59', 0.5],
        ['07:00:00', 2],
        ['19:59:59', 2],
        ['20:00:00', 2],
        ['20:00:01', 0.5],
        ['23:59:59', 0.5],
    ]) {
        now = new Date(`2026-10-28T${time}+01:00`).getTime()
        const page = new LaureePage()
        await page.refresh()
        assert.equal(page.priority(), expected, time)
        page.data = []
        assert.equal(page.priority(), 0, `No schedule at ${time}`)
    }
})
