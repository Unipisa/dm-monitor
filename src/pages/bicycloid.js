import { Page } from './Page.js'

// Pagina attualmente non usata, conservata per un possibile riutilizzo.
// Per riattivarla:
// - aggiungere in index.html gli script globali:
//     <script src="https://paolini.github.io/bicycloid/world.js?4"></script>
//     <script src="https://paolini.github.io/bicycloid/cycloid.js?4"></script>
// - aggiungere in src/index.js, ad esempio:
//     new BicycloidPage({ priority: () => (TEST ? 1 : 0) })
// World da paolini.github.io/bicycloid
export class BicycloidPage extends Page {
    constructor({ priority = 1, speed } = {}) {
        super({ name: 'bicycloid', className: 'bicycloid', priority, duration: 60000 })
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
