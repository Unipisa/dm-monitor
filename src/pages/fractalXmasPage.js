import { Xmas } from '../lib/xmas.js'
import { Page } from './Page.js'

// Fiocchi di neve frattali (vedi src/lib/xmas.js); i periodi in cui
// compaiono sono nelle configurazioni di dm-manager.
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
}
