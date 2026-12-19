import { EFFECT_DURATION } from '../config.js'

// Classe base delle pagine mostrate a rotazione.
//
// Due tipi di pagina:
//   - sotto la barra superiore (logo, orologio, pallini): il default;
//   - a tutto schermo (fullscreen: true): coprono anche la barra
//     (classe CSS page-fullscreen).
//
// Quando e con quale peso una pagina compare lo decidono le configurazioni di
// dm-manager (vedi src/lib/scheduler.js). Lo scheduler usa solo:
//   start()            mostra la pagina
//   stop(callback)     la nasconde e chiama callback quando è stata rimossa
//   ready()            se la pagina può essere mostrata (es. dati arrivati)
//   weightFor(config)  peso della pagina per una configurazione attiva; di
//                      norma config.weight, ma una pagina può usare i propri
//                      dati (es. le lauree, secondo gli orari di CAPS)
//   prepare(soon)      avviso: soon è vero se la pagina può essere scelta
//                      nei prossimi minuti (es. per precaricare un video)
// La durata viene dalla configurazione; duration() è quella predefinita.
//
// Le sottoclassi ridefiniscono di norma solo:
//   render(div)      riempie il contenitore, già inserito nel documento
//   onStop(div)      pulizia (intervalli, animazioni, video) a pagina nascosta
// ed eventualmente ready(), weightFor() e prepare().
export class Page {
    constructor({
        name,
        className = '',
        fullscreen = false,
        tag = 'div',
        style = '',
        duration = 20000,
        fadeIn = EFFECT_DURATION,
        fadeOut = EFFECT_DURATION,
    } = {}) {
        this.name = name
        this.className = [className, fullscreen && 'page-fullscreen'].filter(Boolean).join(' ')
        this.fullscreen = fullscreen
        this.tag = tag
        this.style = style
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

    weightFor(config) {
        return config.weight
    }

    prepare(soon) {}

    render(div) {}

    onStop(div) {}
}
