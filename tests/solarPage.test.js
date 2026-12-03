import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { SolarPage } from '../src/pages/solarPage.js'

let day
let time
let storage
let elements
let timeout
const originals = new Map()

function install(name, value) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
}

beforeEach(() => {
    day = '2026-10-28'
    time = '12:00'
    storage = new Map()
    elements = []
    timeout = null
    install('moment', () => ({ tz(zone) {
        assert.equal(zone, 'Europe/Rome')
        return { format: pattern => pattern === 'YYYY-MM-DD' ? day : time }
    } }))
    install('localStorage', {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
    })
    install('document', {
        body: { appendChild: node => elements.push(node) },
        createElement: tag => ({
            tag, children: [], attributes: {}, removed: false,
            append(...nodes) { this.children.push(...nodes) },
            setAttribute(key, value) { this.attributes[key] = value },
            removeAttribute(key) { delete this[key] },
            remove() { this.removed = true },
            play: mock.fn(async () => {}), pause: mock.fn(), load: mock.fn(),
        }),
    })
    mock.method(globalThis, 'setTimeout', (callback, delay) => {
        timeout = { callback, delay }
        return 123
    })
    mock.method(globalThis, 'clearTimeout', () => {})
})

afterEach(() => {
    mock.restoreAll()
    for (const [name, descriptor] of originals) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor)
        else delete globalThis[name]
    }
    originals.clear()
})

test('is eligible only in the five-minute noon window', () => {
    const page = new SolarPage()
    for (const [clock, expected] of [['11:59', 0], ['12:00', 3], ['12:04', 3], ['12:05', 0], ['23:59', 0]]) {
        time = clock
        assert.equal(page.priority(), expected, clock)
    }
})

test('shows only a muted NASA video without a title or caption', () => {
    const page = new SolarPage()
    page.start()
    assert.equal(elements.length, 1)
    assert.equal(page.div.tag, 'figure')
    assert.deepEqual(page.div.children.map(node => node.tag), ['video'])
    assert.match(page.video.src, /^https:\/\/sdo\.gsfc\.nasa\.gov\/assets\/img\/latest\/mpeg\/latest_1024_0094\.mp4\?day=2026-10-28$/)
    assert.equal(page.video.muted, true)
    assert.equal(page.video.autoplay, true)
    assert.equal(page.video.playsInline, true)
    assert.equal(page.video.play.mock.callCount(), 1)
})

test('plays once a day, also after reloading, and becomes eligible the next day', () => {
    const page = new SolarPage()
    page.start()
    page.stop()
    assert.equal(page.priority(), 0)
    const reloaded = new SolarPage()
    assert.equal(reloaded.priority(), 0)
    reloaded.start()
    assert.equal(elements.length, 1)
    day = '2026-10-29'
    assert.equal(reloaded.priority(), 3)
    reloaded.start()
    assert.equal(elements.length, 2)
})

test('remembers the daily attempt in memory when browser storage is blocked', () => {
    localStorage.getItem = () => { throw new Error('Blocked') }
    localStorage.setItem = () => { throw new Error('Blocked') }
    const page = new SolarPage()
    assert.equal(page.priority(), 3)
    page.start()
    page.stop()
    assert.equal(page.priority(), 0)
    day = '2026-10-29'
    assert.equal(page.priority(), 3)
})

test('removes the page by one minute even without a main-loop transition', () => {
    const page = new SolarPage()
    page.start()
    const div = page.div
    const video = page.video
    assert.equal(page.duration(), 55000)
    assert.equal(timeout.delay, 60000)
    timeout.callback()
    assert.equal(div.removed, true)
    assert.equal(page.div, null)
    assert.equal(video.pause.mock.callCount(), 1)
    assert.equal(video.load.mock.callCount(), 2)
    assert.equal(video.src, undefined)
    const callback = mock.fn()
    page.stop(callback)
    assert.equal(callback.mock.callCount(), 1)
})

test('a failed video attempt does not permit another showing that day', async () => {
    const createElement = document.createElement
    document.createElement = tag => {
        const node = createElement(tag)
        node.play = async () => { throw new Error('Video unavailable') }
        return node
    }
    const page = new SolarPage()
    page.start()
    await new Promise(resolve => setImmediate(resolve))
    page.stop()
    assert.equal(page.priority(), 0)
    assert.equal(new SolarPage().priority(), 0)
})

test('test mode ignores time and previous viewings without changing the daily record', () => {
    time = '09:00'
    const page = new SolarPage({ test: true })
    assert.equal(page.priority(), 1)
    page.start()
    assert.equal(storage.size, 0)
    assert.equal(page.lastShownDay, null)
    // Make room for another page when the minimum duration has elapsed.
    assert.equal(page.priority(), 0)
    page.stop()
    assert.equal(page.priority(), 1)
    page.start()
    page.stop()
    time = '12:00'
    const production = new SolarPage()
    assert.equal(production.priority(), 3)
    production.start()
    production.stop()
    assert.equal(production.priority(), 0)
    // A real viewing that day does not block further previews.
    page.start()
    assert.ok(page.div)
    page.stop()
    assert.equal(page.priority(), 1)
})

test('preloads from 11:55 without displaying, playing or consuming the daily attempt', () => {
    const page = new SolarPage()
    time = '11:54'
    assert.equal(page.priority(), 0)
    assert.equal(page.video, null)
    time = '11:55'
    assert.equal(page.priority(), 0)
    const video = page.video
    assert.equal(video.preload, 'auto')
    assert.equal(video.load.mock.callCount(), 1)
    assert.equal(video.play.mock.callCount(), 0)
    assert.equal(elements.length, 0)
    assert.equal(storage.size, 0)
    time = '12:00'
    assert.equal(page.priority(), 3)
    page.start()
    assert.equal(page.video, video)
    assert.equal(video.load.mock.callCount(), 1)
    assert.equal(video.play.mock.callCount(), 1)
})

test('releases an unused preload when the noon window closes', () => {
    const page = new SolarPage()
    page.priority()
    const video = page.video
    time = '12:05'
    assert.equal(page.priority(), 0)
    assert.equal(page.video, null)
    assert.equal(video.src, undefined)
    assert.equal(storage.size, 0)
})

test('test mode preloads immediately and reuses the buffer until the date changes', () => {
    time = '09:00'
    const page = new SolarPage({ test: true })
    const video = page.video
    assert.equal(video.load.mock.callCount(), 1)
    assert.equal(video.play.mock.callCount(), 0)
    page.start()
    page.stop()
    page.priority()
    page.start()
    page.stop()
    assert.equal(page.video, video)
    assert.equal(video.autoplay, false)
    assert.equal(video.load.mock.callCount(), 1)
    day = '2026-10-29'
    assert.equal(page.priority(), 1)
    assert.notEqual(page.video, video)
    assert.equal(video.src, undefined)
    assert.match(page.video.src, /day=2026-10-29$/)
})

test('without persistence it remembers the daily viewing only in memory', () => {
    const page = new SolarPage({ persist: false })
    page.start()
    page.stop()
    assert.equal(storage.size, 0)
    assert.equal(page.priority(), 0)
    assert.equal(new SolarPage().priority(), 3)
})
