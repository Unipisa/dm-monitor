import { TIMEZONE } from '../config.js'
import { Page } from './Page.js'

// Immagine a tutto schermo, mostrata fra start ed end (ora di Roma).
export class FullScreenImagePage extends Page {
    constructor({ name = 'immagine', imageUrl, start, end, test }) {
        super({ name, className: 'special', fullscreen: true })
        this.imageUrl = imageUrl
        this.startDate = start
        this.endDate = end
        this.test = test
    }

    render(div) {
        div.innerHTML = `<img class="fullscreen-img" src="${this.imageUrl}"/>`
    }

    priority() {
        if (this.test) return 1
        const showSpecialStart = moment.tz(this.startDate, TIMEZONE).unix()
        const showSpecialEnd = moment.tz(this.endDate, TIMEZONE).unix()
        if (moment().unix() >= showSpecialStart && moment().unix() <= showSpecialEnd) {
            return 2
        }
        return 0
    }
}
