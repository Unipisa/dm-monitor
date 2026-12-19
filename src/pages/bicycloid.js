import { Page } from './Page.js'

// Pagina attualmente non usata, conservata per un possibile riutilizzo.
// Per riattivarla:
// - aggiungere in index.html gli script globali:
//     <script src="https://paolini.github.io/bicycloid/world.js?4"></script>
//     <script src="https://paolini.github.io/bicycloid/cycloid.js?4"></script>
// - registrarla in GENERIC_PAGES (src/pageTypes.js), ad esempio:
//     bicycloid: options => new BicycloidPage(options)
//   e configurarla in dm-manager come pagina generic di nome "bicycloid"
//   (opzioni, ad esempio: {"speed": 2})
// World da paolini.github.io/bicycloid
export class BicycloidPage extends Page {
    constructor({ speed } = {}) {
        super({ name: 'bicycloid', className: 'bicycloid', duration: 60000 })
        this.speed = speed
    }

    render(div) {
        div.innerHTML = `<canvas width=1920 height=920></canvas>`
        div.world = new World(div.querySelector('canvas'), {
            nObjects: 5,
            speed: this.speed,
        })
    }

    onStop(div) {
        div.world.stop()
    }
}
