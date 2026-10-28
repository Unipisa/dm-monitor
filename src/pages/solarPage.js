const VIDEO_URL = 'https://sdo.gsfc.nasa.gov/assets/img/latest/mpeg/latest_1024_0094.mp4'
const STORAGE_KEY = 'dm-monitor.solar.lastShownDay'

export class SolarPage {
    constructor({ test = false } = {}) {
        this.test = test
        this.lastShownDay = null
        this.div = null
        this.video = null
        this.videoDay = null
        this.timeout = null
        if (this.test) this.preload(moment().tz('Europe/Rome').format('YYYY-MM-DD'))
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
        const now = moment().tz('Europe/Rome')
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
        this.video.src = `${VIDEO_URL}?day=${day}`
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
        if (this.div) throw Error('reentrant call!')
        const day = moment().tz('Europe/Rome').format('YYYY-MM-DD')
        if (!this.test) {
            if (this.wasShown(day)) return
            this.lastShownDay = day
            try {
                localStorage.setItem(STORAGE_KEY, day)
            } catch {
                // The in-memory date still prevents repeats if storage is unavailable.
            }
        }

        this.div = document.createElement('figure')
        this.div.className = 'solar-page'
        this.preload(day)
        this.video.autoplay = true
        if (this.video.readyState > 0) this.video.currentTime = 0

        this.div.append(this.video)
        document.body.appendChild(this.div)
        this.timeout = setTimeout(() => this.stop(), 60000)
        this.video.play().catch(() => {})
    }

    stop(callback = () => {}) {
        clearTimeout(this.timeout)
        this.timeout = null
        if (this.video) {
            if (this.test) {
                this.video.autoplay = false
                this.video.pause()
            } else this.releaseVideo()
        }
        this.div?.remove()
        this.div = null
        callback()
    }

    duration() {
        // Leave room for the main loop's five-second polling interval.
        return 55000
    }
}
