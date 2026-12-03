import { EFFECT_DURATION } from '../config.js'

// Classe base delle pagine mostrate a rotazione.
//
// Due tipi di pagina:
//   - sotto la barra superiore (logo, orologio, pallini): il default;
//   - a tutto schermo (fullscreen: true): coprono anche la barra
//     (classe CSS page-fullscreen).
//
// Lo scheduler (src/index.js) usa solo:
//   start()          mostra la pagina
//   stop(callback)   la nasconde e chiama callback quando è stata rimossa
//   duration()       tempo minimo (ms) di permanenza sullo schermo
//   ready()          se la pagina può essere mostrata (es. dati arrivati)
//   priority()       probabilità relativa di essere scelta (0: mai); in
//                    modalità test lo scheduler la ignora e dà a tutte le
//                    pagine pronte la stessa probabilità
//
// Le sottoclassi ridefiniscono di norma solo:
//   render(div)      riempie il contenitore, già inserito nel documento
//   onStop(div)      pulizia (intervalli, animazioni, video) a pagina nascosta
// ed eventualmente priority().
export class Page {
    constructor({
        name,
        className = '',
        fullscreen = false,
        tag = 'div',
        style = '',
        priority = 1,
        duration = 20000,
        fadeIn = EFFECT_DURATION,
        fadeOut = EFFECT_DURATION,
    } = {}) {
        this.name = name
        this.className = [className, fullscreen && 'page-fullscreen'].filter(Boolean).join(' ')
        this.fullscreen = fullscreen
        this.tag = tag
        this.style = style
        this.priorityProp = priority
        this.durationProp = duration
        this.fadeIn = fadeIn
        this.fadeOut = fadeOut
        this.div = null
    }

    start() {
        if (this.div) throw new Error(`${this.name}: reentrant call`)
        const div = document.createElement(this.tag)
        if (this.className) div.className = this.className
        if (this.style) div.style = this.style
        // parte trasparente: la dissolvenza è una transizione CSS sull'opacità
        if (this.fadeIn) div.style.opacity = '0'
        this.div = div
        document.body.appendChild(div)
        this.render(div)
        if (this.fadeIn) {
            div.getBoundingClientRect() // applica l'opacità 0 prima della transizione
            div.style.transition = `opacity ${this.fadeIn}ms`
            div.style.opacity = '1'
        }
    }

    stop(callback = () => {}) {
        const div = this.div
        if (!div) {
            callback()
            return
        }
        // la pagina si può riavviare subito, anche durante la dissolvenza
        this.div = null
        const done = () => {
            this.onStop(div)
            div.remove()
            callback()
        }
        if (this.fadeOut) {
            // parte dall'opacità attuale, anche se la dissolvenza in entrata
            // non è finita
            div.style.transition = `opacity ${this.fadeOut}ms`
            div.style.opacity = '0'
            setTimeout(done, this.fadeOut)
        } else done()
    }

    duration() {
        return this.durationProp
    }

    ready() {
        return true
    }

    priority() {
        const p = this.priorityProp
        return typeof p === 'function' ? p() : p
    }

    render(div) {}

    onStop(div) {}
}
