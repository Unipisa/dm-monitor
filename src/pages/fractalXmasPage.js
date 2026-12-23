import { Xmas } from '../lib/xmas.js'
import { Page } from './Page.js'

// Fiocchi di neve frattali (vedi src/lib/xmas.js); i periodi in cui
// compaiono sono nelle configurazioni di dm-manager.
//
// La canvas e l'animazione si creano una volta sola e si riusano a ogni
// comparsa: Firefox non libera la memoria di una canvas eliminata (né quella
// dei suoi sprite) e, creandone una nuova a ogni comparsa, la scheda del
// kiosk cresceva di circa 5 MB ogni volta fino al crash per memoria esaurita.
export class FractalXmasPage extends Page {
    constructor() {
        super({ name: 'natale', className: 'xmas', duration: 40000 })
        this.canvas = null
        this.xmas = null
    }

    render(div) {
        if (!this.canvas) {
            this.canvas = document.createElement('canvas')
            this.canvas.width = 1920
            this.canvas.height = 900
            this.xmas = new Xmas(this.canvas, {
                nFlakes: 25,
                fillColor: '#003c71',
                speed: 3.0,
            })
        } else this.xmas.start()
        div.append(this.canvas)
    }

    onStop(div) {
        // la pagina può essere già ripartita (start durante la dissolvenza):
        // in quel caso la canvas è nel nuovo contenitore e l'animazione resta
        if (this.canvas.parentNode === div) this.xmas.stop()
    }
}
