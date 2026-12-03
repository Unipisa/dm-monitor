import { TIMEZONE } from '../config.js'
import { Page } from './Page.js'

// Fiocchi di neve frattali (Xmas da paolini.github.io/fractal-xmas, caricato in index.html).
export class FractalXmasPage extends Page {
    constructor() {
        super({ name: 'natale', className: 'xmas', duration: 40000 })
    }

    render(div) {
        div.innerHTML = `<canvas width=1920 height=900></canvas>`
        // legata al contenitore, così onStop ferma proprio questa animazione
        div.xmas = new Xmas(div.querySelector('canvas'), {
            nFlakes: 25,
            fillColor: '#003c71',
            speed: 3.0,
        })
    }

    onStop(div) {
        div.xmas.stop()
    }

    priority() {
        // attivo dall'8 dicembre al 6 gennaio, con priorità alta dal 24 dicembre
        const date = moment().tz(TIMEZONE).format('MM-DD')
        if (date >= '12-24' || date <= '01-06') return 10
        if (date >= '12-08') return 0.5
        return 0
    }
}
