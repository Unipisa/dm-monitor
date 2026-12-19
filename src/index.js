import { version as VERSION } from '../package.json'
import { ANY_TEST, CONFIG_REFRESH_SECONDS, LOCAL_CONFIG, MONITOR_CONFIG_URL, TEST, TEST_SLIDE } from './config'
import { DEFAULT_CONFIG } from './defaultConfig.js'
import { PageRegistry } from './lib/registry.js'
import { Scheduler } from './lib/scheduler.js'
import { now } from './lib/time.js'
import { BUILTIN_TYPES, PAGE_TYPES } from './pageTypes.js'
import { ConfigSource } from './remoteConfig.js'
import { fitToWindow, setupInterval } from './utils'

// Le pagine in rotazione, i loro pesi, le durate e i periodi in cui compaiono
// sono configurati in dm-manager (menu Monitor) e letti da src/remoteConfig.js;
// i tipi di pagina disponibili sono in src/pageTypes.js.

const configSource = new ConfigSource({
    url: LOCAL_CONFIG ? null : MONITOR_CONFIG_URL,
    fallback: DEFAULT_CONFIG,
    persist: !ANY_TEST,
})
const registry = new PageRegistry({ types: PAGE_TYPES, builtin: BUILTIN_TYPES })
const scheduler = new Scheduler({ registry, test: TEST })

let currentPage = null
let currentPageTimestamp = null
let currentDuration = 0

function startLoop() {
    fitToWindow()
    window.addEventListener('resize', fitToWindow)

    document.getElementById('version').textContent = `dm-monitor v${VERSION}`

    registry.sync(configSource.configs)
    setupInterval(refreshConfig, CONFIG_REFRESH_SECONDS)

    // Routine that updates the clock
    setupInterval(updateClock, 1)

    // Routine that cycles the visibility of the different parts.
    setupInterval(cycleScreen, 5)
}

async function refreshConfig() {
    // le nuove configurazioni valgono dal prossimo ciclo; la pagina sullo
    // schermo resta fino alla fine della sua durata
    if (await configSource.refresh()) registry.sync(configSource.configs, currentPage)
}

function updateClock() {
    const time = now()
    document.getElementById('clock').innerHTML = (
        `${time.format('ddd MMM DD')} &#8212; ${time.format(
            'HH:mm'
        )} <span style='font-size: 28px'>${time.format('ss')}</span>`
    )
}

function show(page, duration) {
    if (currentPage === page) return
    if (currentPage) currentPage.stop(() => page.start())
    else page.start()
    currentPage = page
    currentPageTimestamp = new Date()
    currentDuration = duration
    console.log(`current page: ${page.name}`)
}

// per nome (?testSlide=sole) o per posizione fra le configurazioni (?testSlide=8)
function testSlide(configs) {
    const config = configs.find(c => c.name === TEST_SLIDE) ?? configs[parseInt(TEST_SLIDE)]
    const page = config && registry.get(config)
    return page ? { config, page } : null
}

function cycleScreen() {
    const configs = configSource.configs
    const time = now()
    scheduler.prepare(configs, time)

    if (TEST_SLIDE !== null) {
        const choice = testSlide(configs)
        if (choice) {
            show(choice.page, Infinity)
            return
        }
    }

    if (currentPage && currentPageTimestamp) {
        const timeElapsedMilliseconds = new Date() - currentPageTimestamp
        if (timeElapsedMilliseconds < currentDuration) {
            console.log(`wait longer...`)
            return
        }
    }

    const candidates = scheduler.candidates(configs, time)
    const choice = scheduler.pick(candidates)
    if (!choice) {
        // nothing to show!
        if (currentPage) {
            currentPage.stop(() => {})
            currentPage = null
        }
        return
    }

    // un pallino per ogni pagina che può essere scelta
    const pages = [...new Set(candidates.map(c => c.page))]
    document.getElementById('bullets').innerHTML = pages
        .map(page => (page === choice.page ? '●' : '○'))
        .join('')

    // se esce la pagina già sullo schermo resta lì, senza ripartire, e si
    // estrae di nuovo al prossimo ciclo
    show(choice.page, choice.config.duration * 1000)
}

window.addEventListener('DOMContentLoaded', () => startLoop())
document.onkeydown = function(e) {
    // se premi spazio si passa a un'altra pagina
    if (e.key == ' ') {
        e.preventDefault()
        currentPageTimestamp = null // force termination of current page
        cycleScreen()
    }
}
