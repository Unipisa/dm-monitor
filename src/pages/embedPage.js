import { EFFECT_DURATION } from '../config.js'
import { Page } from './Page.js'

// Pagina esterna in un iframe, sotto la barra superiore.
// style: CSS aggiuntivo per il contenitore (es. margini negativi per nascondere
// l'interfaccia del sito); delay: durata (ms) della dissolvenza in entrata.
export class EmbedPage extends Page {
    constructor({ name, url, priority = 1, duration = 60000, style, delay = EFFECT_DURATION }) {
        super({ name, className: 'embed', style, priority, duration, fadeIn: delay })
        this.url = url
    }

    render(div) {
        div.innerHTML = `<iframe src="${this.url}"></iframe>`
    }
}
