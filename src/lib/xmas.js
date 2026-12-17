// Fiocchi di neve frattali (curva di Koch), da paolini.github.io/fractal-xmas.
//
// A differenza della versione originale, gli sprite dei fiocchi si disegnano
// una volta sola alla creazione e poi si riusano: la versione originale
// creava una canvas nuova per ogni fiocco (una decina al secondo), e sul
// kiosk la scheda del browser andava in crash dopo un paio di giorni.

const N_SPRITES = 40

export class Xmas {
    constructor(canvas, options) {
        this.ctx = canvas.getContext('2d')
        this.width = canvas.width
        this.height = canvas.height
        this.options = {
            nFlakes: 100,
            fillColor: 'darkblue',
            speed: 1.0,
            minIterations: 3,
            maxIterations: 5,
            ...options,
        }
        this.sprites = Array.from({ length: N_SPRITES }, () => makeSprite(this.width, this.options))
        this.flakes = []
        this.run = false
        this.frame = null
        this.start()
    }

    start() {
        if (this.run) return
        this.run = true
        this.loop()
    }

    stop() {
        this.run = false
        if (this.frame !== null) cancelAnimationFrame(this.frame)
        this.frame = null
    }

    loop() {
        if (!this.run) return
        this.update()
        this.draw()
        this.frame = requestAnimationFrame(() => this.loop())
    }

    update() {
        const speed = this.options.speed * 0.05
        for (const flake of this.flakes) {
            flake.angle += flake.angleSpeed
            flake.y += speed * flake.sprite.scale
        }
        this.flakes = this.flakes.filter(flake => flake.y <= this.height)
        if (this.flakes.length < this.options.nFlakes) {
            this.flakes.push({
                sprite: this.sprites[Math.floor(Math.random() * this.sprites.length)],
                x: Math.random() * this.width,
                y: 0,
                angle: Math.random() * 2 * Math.PI,
                angleSpeed: (Math.random() - 0.5) * 0.05,
            })
        }
    }

    draw() {
        const ctx = this.ctx
        ctx.fillStyle = this.options.fillColor
        ctx.fillRect(0, 0, this.width, this.height)
        for (const { sprite, x, y, angle } of this.flakes) {
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(angle)
            ctx.drawImage(sprite.canvas, -sprite.scale / 2, -sprite.scale / 2)
            ctx.restore()
        }
    }
}

function makeSprite(width, { minIterations, maxIterations }) {
    const scale = Math.pow(Math.random(), 4) * width / 20 + width / 100
    const iterations = minIterations + Math.floor(Math.random() * (maxIterations - minIterations + 1))
    // bianco sfumato a caso
    const color = `rgb(${Math.round(256 - Math.random() * 128)},${Math.round(256 - Math.random() * 32)},${Math.round(256 - Math.random() * 8)})`

    const canvas = document.createElement('canvas')
    canvas.width = 2 * scale
    canvas.height = 2 * scale
    const ctx = canvas.getContext('2d')
    ctx.translate(0, scale)
    ctx.beginPath()
    koch(ctx, scale, iterations)
    ctx.rotate(2 * Math.PI / 3)
    koch(ctx, scale, iterations)
    ctx.rotate(2 * Math.PI / 3)
    koch(ctx, scale, iterations)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = 'blue'
    ctx.stroke()
    return { canvas, scale }
}

function koch(ctx, scale, iterations) {
    if (iterations === 0) {
        ctx.lineTo(scale, 0)
        ctx.translate(scale, 0)
    } else {
        koch(ctx, scale / 3, iterations - 1)
        ctx.rotate(-Math.PI / 3)
        koch(ctx, scale / 3, iterations - 1)
        ctx.rotate(2 * Math.PI / 3)
        koch(ctx, scale / 3, iterations - 1)
        ctx.rotate(-Math.PI / 3)
        koch(ctx, scale / 3, iterations - 1)
    }
}
