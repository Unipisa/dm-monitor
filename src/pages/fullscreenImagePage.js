import { Page } from './Page.js'

// Immagine a tutto schermo (es. locandina del colloquium).
export class FullScreenImagePage extends Page {
    constructor({ name = 'immagine', imageUrl, priority = 1 }) {
        super({ name, className: 'special', fullscreen: true, priority })
        this.imageUrl = imageUrl
    }

    render(div) {
        div.innerHTML = `<img class="fullscreen-img" src="${this.imageUrl}"/>`
    }
}
