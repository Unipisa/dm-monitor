import { Page } from './Page.js'

// Immagine a tutto schermo (es. locandina del colloquium).
export class FullScreenImagePage extends Page {
    constructor({ name = 'immagine', imageUrl }) {
        super({ name, className: 'special', fullscreen: true })
        this.imageUrl = imageUrl
    }

    render(div) {
        div.innerHTML = `<img class="fullscreen-img" src="${this.imageUrl}"/>`
    }
}
