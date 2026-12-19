import assert from 'node:assert/strict'
import { afterEach, mock, test } from 'node:test'
import moment from 'moment-timezone'
import { PageRegistry } from '../src/lib/registry.js'
import { Scheduler } from '../src/lib/scheduler.js'

const at = datetime => moment.tz(datetime, 'YYYY-MM-DD HH:mm', 'Europe/Rome')

class FakePage {
    constructor(name) {
        this.name = name
        this.isReady = true
        this.prepared = []
    }
    ready() { return this.isReady }
    weightFor(config) { return config.weight }
    prepare(soon) { this.prepared.push(soon) }
}

const config = (page, fields = {}) => ({ page, name: fields.name ?? page, weight: 1, duration: 20, params: {}, ...fields })

function setup({ test = false } = {}) {
    const created = []
    const create = ({ name }) => {
        const page = new FakePage(name)
        created.push(page)
        return page
    }
    const registry = new PageRegistry({
        types: { natale: create, eventi: create, sole: create, embed: create },
        builtin: ['natale', 'eventi', 'sole'],
    })
    return { registry, created, scheduler: new Scheduler({ registry, test }) }
}

afterEach(() => mock.restoreAll())

test('configurations of the same page share it and their weights add up', () => {
    const { scheduler } = setup()
    const configs = [
        config('natale', { dateFrom: '12-08', dateTo: '12-23', weight: 0.5 }),
        config('natale', { weight: 2 }),
        config('eventi', { weight: 1 }),
    ]
    const candidates = scheduler.candidates(configs, at('2026-12-19 10:00'))
    assert.equal(candidates.length, 3)
    assert.equal(candidates[0].page, candidates[1].page)
    // r = 0.6 cade nella seconda configurazione di natale: (0.5 + 2) / 3.5 > 0.6
    scheduler.random = () => 0.6
    assert.equal(scheduler.pick(candidates).config, configs[1])
    scheduler.random = () => 0.75
    assert.equal(scheduler.pick(candidates).page.name, 'eventi')
})

test('only active configurations of ready pages with positive weight are candidates', () => {
    const { scheduler, registry } = setup()
    const configs = [
        config('natale', { dateFrom: '12-24', dateTo: '01-06', weight: 10 }),
        config('eventi', { weight: 0 }),
        config('sole', {}),
        config('nuova', {}),
    ]
    mock.method(console, 'warn', () => {})
    registry.get(configs[2]).isReady = false
    assert.deepEqual(scheduler.candidates(configs, at('2026-12-19 10:00')), [])
    assert.equal(scheduler.pick([]), null)
    assert.equal(console.warn.mock.callCount(), 1)
})

test('test mode gives weight 1 to every ready page, once, at any time', () => {
    const { scheduler } = setup({ test: true })
    const configs = [
        config('natale', { dateFrom: '12-24', dateTo: '01-06', weight: 10 }),
        config('natale', { dateFrom: '12-08', dateTo: '12-23', weight: 0.5 }),
        config('eventi', { weight: 0 }),
    ]
    const candidates = scheduler.candidates(configs, at('2026-06-01 10:00'))
    assert.deepEqual(candidates.map(c => [c.page.name, c.weight]), [['natale', 1], ['eventi', 1]])
})

test('pages are told whether one of their configurations is about to apply', () => {
    const { scheduler, registry } = setup()
    const sole = config('sole', { timeFrom: '12:00', timeTo: '12:04' })
    const configs = [sole, config('sole', { timeFrom: '18:00', timeTo: '18:04' })]
    const page = registry.get(sole)
    scheduler.prepare(configs, at('2026-12-19 11:50'))
    scheduler.prepare(configs, at('2026-12-19 11:56'))
    scheduler.prepare(configs, at('2026-12-19 17:55'))
    assert.deepEqual(page.prepared, [false, true, true])
})

test('the registry reuses pages by type, name and parameters and drops unused ones', () => {
    const { registry, created } = setup()
    const cortina = config('embed', { name: 'cortina', params: { url: 'https://cortina' } })
    const again = config('embed', { name: 'cortina', params: { url: 'https://cortina' }, minute: '19' })
    const moved = config('embed', { name: 'cortina', params: { url: 'https://altrove' } })
    const natale = config('natale')
    registry.sync([cortina, again, natale])
    assert.equal(created.length, 2)
    assert.equal(registry.get(cortina), registry.get(again))
    const shown = registry.get(cortina)

    // la pagina sullo schermo resta finché serve; i builtin non si eliminano
    registry.sync([moved], shown)
    assert.equal(registry.get(cortina), shown)
    assert.notEqual(registry.get(moved), shown)
    registry.sync([moved])
    assert.equal(registry.pages.has(registry.key(cortina)), false)
    assert.equal(registry.pages.has('natale'), true)
})

test('a page that fails to build is ignored and logged once', () => {
    const registry = new PageRegistry({ types: { embed: () => { throw new Error('boom') } }, builtin: [] })
    mock.method(console, 'error', () => {})
    mock.method(console, 'warn', () => {})
    const embed = config('embed', { name: 'x' })
    assert.equal(registry.get(embed), null)
    assert.equal(registry.get(embed), null)
    assert.equal(console.warn.mock.callCount(), 1)
})
