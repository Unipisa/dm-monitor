// Pagina attualmente non usata, conservata per un possibile riutilizzo.
// Per riattivarla:
// - aggiungere in index.html gli script globali:
//     <script src="https://paolini.github.io/bicycloid/world.js?4"></script>
//     <script src="https://paolini.github.io/bicycloid/cycloid.js?4"></script>
// - aggiungere in src/index.js, ad esempio:
//     new BicycloidPage({ priority: () => (TEST ? 1 : 0) })
export class BicycloidPage {
    constructor({priority,speed}) {
        this.priorityProp = priority
        this.speed = speed
    }

	start() {
        if (this.div) throw Error('reentrant call')
        this.div = document.createElement('div')
        this.div.className = 'bicycloid'
        this.div.innerHTML = `
            <canvas id="bicycloid_canvas" width=1920 height=920>
        `
        document.body.appendChild(this.div)
		$('.bicycloid').fadeIn(500)
		const canvas = document.getElementById('bicycloid_canvas');
		this.world = new World(canvas, {
			nObjects: 5,
            speed: this.speed,
		});
	}

	stop(callback) {
        const div = this.div
        const world = this.world
		$('.bicycloid').fadeOut(500, () => {
            world.stop()
            div.remove()            
            callback()
        });
        this.div = null
        this.bicycloid = null
	}

    duration() {
        return 60000
    }

	priority() {
        if (!this.priorityProp) return 1
        if (typeof this.priorityProp === 'function') return this.priorityProp()
        return this.priorityProp
	}
};

