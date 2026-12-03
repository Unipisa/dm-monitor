import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { Page } from '../src/pages/Page.js'

let body

beforeEach(() => {
    body = []
    globalThis.document = {
        body: { appendChild: node => body.push(node) },
        createElement: tag => ({
            tag, style: {}, removed: false,
            getBoundingClientRect() {},
            remove() { this.removed = true },
        }),
    }
    mock.timers.enable({ apis: ['setTimeout'] })
})

afterEach(() => {
    delete globalThis.document
    mock.timers.reset()
    mock.restoreAll()
})

test('start creates the container, renders it once in the document and fades it in', () => {
    const page = new Page({ className: 'demo' })
    page.render = mock.fn(div => {
        assert.ok(body.includes(div))
        assert.equal(div.style.opacity, '0')
    })
    page.start()
    assert.equal(body.length, 1)
    assert.equal(page.div.className, 'demo')
    assert.equal(page.render.mock.callCount(), 1)
    assert.equal(page.div.style.transition, 'opacity 500ms')
    assert.equal(page.div.style.opacity, '1')
})

test('fullscreen pages get the shared class that covers the top bar', () => {
    const page = new Page({ className: 'demo', fullscreen: true })
    page.start()
    assert.equal(page.div.className, 'demo page-fullscreen')
    assert.equal(new Page().className, '')
})

test('start refuses to run twice', () => {
    const page = new Page({ name: 'demo' })
    page.start()
    assert.throws(() => page.start(), /demo: reentrant call/)
})

test('stop fades out, then cleans up, removes and calls back', () => {
    const page = new Page()
    page.onStop = mock.fn()
    const callback = mock.fn()
    page.start()
    const div = page.div
    page.stop(callback)
    assert.equal(page.div, null)
    assert.equal(div.style.opacity, '0')
    mock.timers.tick(499)
    assert.equal(div.removed, false)
    assert.equal(page.onStop.mock.callCount(), 0)
    mock.timers.tick(1)
    assert.equal(div.removed, true)
    assert.equal(page.onStop.mock.calls[0].arguments[0], div)
    assert.equal(callback.mock.callCount(), 1)
})

test('the page can restart while the previous container is still fading out', () => {
    const page = new Page()
    page.start()
    const first = page.div
    page.stop()
    page.start()
    assert.notEqual(page.div, first)
    mock.timers.tick(500)
    assert.equal(first.removed, true)
    assert.equal(page.div.removed, false)
})

test('without fades start and stop are synchronous and leave the style alone', () => {
    const page = new Page({ fadeIn: 0, fadeOut: 0 })
    const callback = mock.fn()
    page.start()
    assert.deepEqual(page.div.style, {})
    const div = page.div
    page.stop(callback)
    assert.equal(div.removed, true)
    assert.equal(callback.mock.callCount(), 1)
})

test('stop on a page that is not shown just calls back', () => {
    const callback = mock.fn()
    new Page().stop(callback)
    assert.equal(callback.mock.callCount(), 1)
})

test('priority accepts a number or a function; duration has a default', () => {
    assert.equal(new Page().priority(), 1)
    assert.equal(new Page({ priority: 0.2 }).priority(), 0.2)
    assert.equal(new Page({ priority: () => 3 }).priority(), 3)
    assert.equal(new Page().duration(), 20000)
    assert.equal(new Page({ duration: 60000 }).duration(), 60000)
    assert.equal(new Page().ready(), true)
})
