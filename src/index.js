import { version as VERSION } from '../package.json'
import { ANY_TEST, TEST, TEST_SLIDE } from './config'
import { atMinute, between, during } from './lib/priority.js'
import { now } from './lib/time.js'
import { EmbedPage } from './pages/embedPage'
import { EventsAndVisitorsPage } from './pages/eventsAndVisitorsPage'
import { FractalXmasPage } from './pages/fractalXmasPage'
import { FullScreenImagePage } from './pages/fullscreenImagePage'
import { LaureePage } from './pages/laureePage'
import { QRCodePage } from './pages/qrcodePage'
import { SolarPage } from './pages/solarPage'
import { fitToWindow, setupInterval } from './utils'

import colloquium_img from '../images/colloquium_panaretos.jpg'

// Le pagine in rotazione. priority è la probabilità relativa di essere scelta
// (0: mai), vedi src/lib/priority.js; in modalità test (?test) lo scheduler
// dà la stessa probabilità a tutte le pagine pronte.
// Lo stile delle webcam nasconde l'interfaccia di Panomax sotto la barra superiore.
const WEBCAM_STYLE = 'margin-top: -150px; margin-bottom: -100px; z-index: -1; zoom: 1.2'

const pages = [
    new QRCodePage({
        url: 'https://www.dm.unipi.it/',
        iconUrl: null,
        title: 'inquadra il codice per accedere alla pagina web',
        priority: 0.01,
        duration: 30000,
    }),

    // test: dati di esempio se CAPS non ha discussioni in calendario
    new LaureePage({ test: TEST }),

    new EventsAndVisitorsPage(),

    new FullScreenImagePage({
        name: 'colloquium',
        imageUrl: colloquium_img,
        priority: during('2026-09-29 07:00', '2026-09-29 19:00', 2),
    }),

    new FractalXmasPage(),

    new EmbedPage({
        name: 'problemi',
        url: 'https://problemi.phc.dm.unipi.it/jumbotron',
        duration: 60000,
        priority: between('19:00', '07:00', 2),
    }),

    new EmbedPage({
        name: 'alpe-di-siusi',
        url: 'https://seiseralm-puflatsch.panomax.com/',
        duration: 60000,
        priority: atMinute('42', 3),
        style: WEBCAM_STYLE,
        delay: 10000,
    }),

    new EmbedPage({
        name: 'cortina',
        url: 'https://cortina.panomax.com/', // in alternativa https://zoncolan.panomax.com/
        duration: 60000,
        priority: atMinute('19', 3),
        style: WEBCAM_STYLE,
        delay: 10000,
    }),

    // test: precarica subito il video e lo mostra a qualunque ora
    new SolarPage({ test: TEST, persist: !ANY_TEST }),
]

function startLoop() {
    fitToWindow()
    window.addEventListener('resize', fitToWindow)

    document.getElementById('version').textContent = `dm-monitor v${VERSION}`

    // Routine that updates the clock
    setupInterval(updateClock, 1)

    // Routine that cycles the visibility of the different parts.
    setupInterval(cycleScreen, 5)
}

function updateClock() {
    const time = now()
    document.getElementById('clock').innerHTML = (
        `${time.format('ddd MMM DD')} &#8212; ${time.format(
            'HH:mm'
        )} <span style='font-size: 28px'>${time.format('ss')}</span>`
    )
}

let currentPage = null
let currentPageTimestamp = null

async function cycleScreen() {
    if (TEST_SLIDE !== null) {
        // per nome (?testSlide=sole) o per posizione nell'elenco (?testSlide=8)
        const page = pages.find(p => p.name === TEST_SLIDE) ?? pages[parseInt(TEST_SLIDE)]
        if (page) {
            if (currentPage !== page) {
                if (currentPage) currentPage.stop(() => page.start())
                else page.start()
                currentPage = page
            }
            return
        }
    }

    // choose a random page among pages with priority>0
    // probability of choosing a page is proportional to
    // its priority

    if (pages.length == 0) return

    if (currentPage && currentPageTimestamp) {
        const timeElapsedMilliseconds = new Date() - currentPageTimestamp
        if (timeElapsedMilliseconds < currentPage.duration()) {
            console.log(`wait longer...`)
            return
        }
    }

    // la priorità si calcola sempre, perché alcune pagine ne approfittano per
    // aggiornarsi; in modalità test tutte le pagine pronte valgono 1
    const priority = pages.map(p => {
        const value = p.priority()
        if (!p.ready()) return 0
        return TEST ? 1 : value
    })
    const total = priority.reduce((a, b) => a + b, 0)
    if (total === 0) {
        // nothing to show!
        if (currentPage) {
            currentPage.stop(() => {})
            currentPage = null
        }
        return
    }

    const r = Math.random() * total
    let sum = 0
    // console.log(pages, priority)

    for (let i = 0; i < pages.length; i++) {
        sum += priority[i]
        // console.log(sum, r)
        if (sum > r) {
            // choose this!
            document.getElementById('bullets').innerHTML = (
                priority
                    .map((p, j) => (p > 0 ? (i === j ? '●' : '○') : ''))
                    .filter(s => s !== '')
                    .join('')
            )
            const page = pages[i]
            if (currentPage === page) return

            if (currentPage) currentPage.stop(() => page.start())
            else page.start()
            currentPage = page
            currentPageTimestamp = new Date()
            console.log(`current page: ${currentPage.name}`)
            return
        }
    }
    console.log(`non dovrebbe succedere!`)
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
