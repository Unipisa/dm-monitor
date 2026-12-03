import { SOLAR_VIDEO_URL, TIMEZONE } from '../config.js'
import { Page } from './Page.js'

const STORAGE_KEY = 'dm-monitor.solar.lastShownDay'

// Video del Sole (NASA/SDO), a tutto schermo e senza dissolvenze, una volta al giorno.
export class SolarPage extends Page {
    constructor({ test = false } = {}) {
        super({
            name: 'sole', tag: 'figure', className: 'solar-page', fullscreen: true,
            fadeIn: 0, fadeOut: 0,
            // lascia margine al ciclo principale, che controlla ogni cinque secondi
            duration: 55000,
        })
        this.test = test
        this.lastShownDay = null
        this.video = null
        this.videoDay = null
        this.timeout = null
        if (this.test) this.preload(moment().tz(TIMEZONE).format('YYYY-MM-DD'))
    }

    wasShown(day) {
        if (this.lastShownDay === day) return true
        try {
            return localStorage.getItem(STORAGE_KEY) === day
        } catch {
            return false
        }
    }

    priority() {
        const now = moment().tz(TIMEZONE)
        const day = now.format('YYYY-MM-DD')
        if (this.test) {
            if (this.div) return 0
            this.preload(day)
            return 1
        }
        if (this.wasShown(day)) {
            if (!this.div) this.releaseVideo()
            return 0
        }
        const time = now.format('HH:mm')
        if (time >= '11:55' && time < '12:05') this.preload(day)
        else if (!this.div) this.releaseVideo()
        return time >= '12:00' && time < '12:05' ? 3 : 0
    }

    preload(day) {
        if (this.video && this.videoDay === day) return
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

    start() {
        const day = moment().tz(TIMEZONE).format('YYYY-MM-DD')
        if (!this.test && !this.div) {
            if (this.wasShown(day)) return
            this.lastShownDay = day
            try {
                localStorage.setItem(STORAGE_KEY, day)
            } catch {
                // The in-memory date still prevents repeats if storage is unavailable.
            }
        }
        super.start()
    }

    render(div) {
        this.preload(moment().tz(TIMEZONE).format('YYYY-MM-DD'))
        this.video.autoplay = true
        if (this.video.readyState > 0) this.video.currentTime = 0
        div.append(this.video)
        this.timeout = setTimeout(() => this.stop(), 60000)
        this.video.play().catch(() => {})
    }

    onStop() {
        clearTimeout(this.timeout)
        this.timeout = null
        if (!this.video) return
        if (this.test) {
            this.video.autoplay = false
            this.video.pause()
        } else this.releaseVideo()
    }
}
