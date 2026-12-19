import { SOLAR_VIDEO_URL } from '../config.js'
import { now } from '../lib/time.js'
import { Page } from './Page.js'

// Video del Sole (NASA/SDO), a tutto schermo e senza dissolvenze. Quando
// compare lo decidono le configurazioni di dm-manager; il video si precarica
// qualche minuto prima (vedi prepare) e si scarica quando non serve più.
export class SolarPage extends Page {
    // test: precarica subito e tiene sempre il video caricato
    constructor({ test = false } = {}) {
        super({
            name: 'sole', tag: 'figure', className: 'solar-page', fullscreen: true,
            fadeIn: 0, fadeOut: 0,
            duration: 55000,
        })
        this.test = test
        this.video = null
        this.videoDay = null
        if (this.test) this.preload(now().format('YYYY-MM-DD'))
    }

    // soon: la pagina può essere scelta ora o nei prossimi minuti
    prepare(soon) {
        if (soon || this.test) this.preload(now().format('YYYY-MM-DD'))
        else if (!this.div) this.releaseVideo()
    }

    preload(day) {
        if (this.video && this.videoDay === day) return
        // il video sullo schermo non si cambia: il nuovo giorno arriverà alla
        // prossima visualizzazione
        if (this.div && this.video) return
        this.releaseVideo()
        this.video = document.createElement('video')
        this.videoDay = day
        this.video.preload = 'auto'
        this.video.muted = true
        this.video.loop = true
        this.video.playsInline = true
        this.video.src = `${SOLAR_VIDEO_URL}?day=${day}`
        this.video.setAttribute('aria-label', 'Osservazioni del Sole nelle ultime 48 ore')
        this.video.load()
    }

    releaseVideo() {
        if (!this.video) return
        this.video.pause()
        this.video.removeAttribute('src')
        this.video.load()
        this.video = null
        this.videoDay = null
    }

    render(div) {
        this.preload(now().format('YYYY-MM-DD'))
        this.video.autoplay = true
        if (this.video.readyState > 0) this.video.currentTime = 0
        div.append(this.video)
        this.video.play().catch(() => {})
    }

    onStop() {
        // il video resta caricato, perché la pagina può essere scelta di
        // nuovo; prepare lo scarica quando nessuna configurazione è vicina
        if (!this.video) return
        this.video.autoplay = false
        this.video.pause()
    }
}
