import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { SolarPage } from '../src/pages/solarPage.js'
import { setClock } from '../src/lib/time.js'

let day
let time
let elements
const originals = new Map()

function install(name, value) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
}

beforeEach(() => {
    day = '2026-10-28'
    time = '12:00'
    elements = []
    setClock(() => ({ format: pattern => pattern === 'YYYY-MM-DD' ? day : time }))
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
})

afterEach(() => {
    setClock()
    mock.restoreAll()
    for (const [name, descriptor] of originals) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor)
        else delete globalThis[name]
    }
    originals.clear()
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

test('preloads when the page may be chosen soon, without displaying or playing', () => {
    const page = new SolarPage()
    assert.equal(page.video, null)
    page.prepare(true)
    const video = page.video
    assert.equal(video.preload, 'auto')
    assert.equal(video.load.mock.callCount(), 1)
    assert.equal(video.play.mock.callCount(), 0)
    assert.equal(elements.length, 0)
    page.prepare(true)
    page.start()
    assert.equal(page.video, video)
    assert.equal(video.load.mock.callCount(), 1)
    assert.equal(video.play.mock.callCount(), 1)
})

test('releases an unused preload, but never the video on screen', () => {
    const page = new SolarPage()
    page.prepare(true)
    const video = page.video
    page.prepare(false)
    assert.equal(page.video, null)
    assert.equal(video.src, undefined)

    page.start()
    const shown = page.video
    page.prepare(false)
    assert.equal(page.video, shown)
    page.stop()
    page.prepare(false)
    assert.equal(page.video, null)
})

test('can be shown again, reusing the loaded video', () => {
    const page = new SolarPage()
    page.prepare(true)
    const video = page.video
    page.start()
    page.stop()
    assert.equal(video.pause.mock.callCount(), 1)
    assert.equal(video.autoplay, false)
    page.start()
    assert.equal(page.video, video)
    assert.equal(elements.length, 2)
    assert.equal(video.play.mock.callCount(), 2)
    assert.equal(video.load.mock.callCount(), 1)
})

test('loads the new day video only when it is not on screen', () => {
    const page = new SolarPage()
    page.start()
    const video = page.video
    day = '2026-10-29'
    page.prepare(true)
    assert.equal(page.video, video)
    page.stop()
    page.prepare(true)
    assert.notEqual(page.video, video)
    assert.match(page.video.src, /day=2026-10-29$/)
})

test('test mode preloads immediately and keeps the video until the date changes', () => {
    const page = new SolarPage({ test: true })
    const video = page.video
    assert.equal(video.load.mock.callCount(), 1)
    assert.equal(video.play.mock.callCount(), 0)
    page.start()
    page.stop()
    page.prepare(false)
    assert.equal(page.video, video)
    day = '2026-10-29'
    page.prepare(false)
    assert.notEqual(page.video, video)
    assert.equal(video.src, undefined)
    assert.match(page.video.src, /day=2026-10-29$/)
})
