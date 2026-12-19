import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { ConfigSource, parseConfig } from '../src/remoteConfig.js'

const fallback = { version: 'default', data: [{ page: 'eventi', name: 'eventi', weight: 1, duration: 20, params: {} }] }
const remote = {
    version: 'abc',
    data: [
        { page: 'natale', name: 'natale', weight: 10, duration: 40, params: {} },
        { page: 'embed', name: 'cortina', weight: 3, duration: 60 },
    ],
}
let storage

beforeEach(() => {
    storage = new Map()
    globalThis.localStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
    }
    mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => remote }))
    mock.method(console, 'log', () => {})
    mock.method(console, 'error', () => {})
})

afterEach(() => {
    delete globalThis.localStorage
    mock.restoreAll()
})

test('starts from the fallback, then uses and saves the remote configuration', async () => {
    const source = new ConfigSource({ url: 'https://manage/api/v0/public/monitor', fallback })
    assert.equal(source.version, 'default')
    assert.equal(await source.refresh(), true)
    assert.equal(source.version, 'abc')
    assert.deepEqual(source.configs.map(c => c.name), ['natale', 'cortina'])
    assert.deepEqual(source.configs[1].params, {})
    assert.equal(fetch.mock.calls[0].arguments[0], 'https://manage/api/v0/public/monitor')
    // stessa versione: nessun cambiamento
    assert.equal(await source.refresh(), false)

    // al riavvio riparte dalla copia salvata
    const restarted = new ConfigSource({ url: 'https://manage/api/v0/public/monitor', fallback })
    assert.equal(restarted.version, 'abc')
})

test('keeps the current configuration when dm-manager fails or answers nonsense', async () => {
    const source = new ConfigSource({ url: 'https://manage', fallback })
    for (const response of [
        async () => ({ ok: false, status: 502 }),
        async () => { throw new Error('Offline') },
        async () => ({ ok: true, json: async () => ({ data: 'x' }) }),
        async () => ({ ok: true, json: async () => null }),
    ]) {
        fetch.mock.mockImplementation(response)
        assert.equal(await source.refresh(), false)
        assert.equal(source.version, 'default')
    }
    assert.equal(storage.size, 0)
})

test('a broken saved copy is ignored', () => {
    storage.set('dm-monitor.config', '{not json')
    assert.equal(new ConfigSource({ url: 'https://manage', fallback }).version, 'default')
})

test('local mode and test mode do not touch dm-manager or the saved copy', async () => {
    storage.set('dm-monitor.config', JSON.stringify(remote))
    const local = new ConfigSource({ url: null, fallback })
    assert.equal(local.version, 'default')
    assert.equal(await local.refresh(), false)
    assert.equal(fetch.mock.callCount(), 0)

    storage.clear()
    const testing = new ConfigSource({ url: 'https://manage', fallback, persist: false })
    await testing.refresh()
    assert.equal(testing.version, 'abc')
    assert.equal(storage.size, 0)
})

test('malformed entries are dropped one by one', () => {
    const config = parseConfig({
        version: 'v',
        data: [
            { page: 'eventi', name: 'eventi', weight: 1, duration: 20 },
            { page: 'eventi', name: 'eventi', weight: -1, duration: 20 },
            { page: 'eventi', name: 'eventi', weight: 1, duration: 0 },
            { page: 'eventi', weight: 1, duration: 20 },
            null,
        ],
    })
    assert.equal(config.data.length, 1)
    assert.equal(parseConfig({ data: [] }), null)
})
