
export function setupInterval(fn, seconds) {
    try {
        fn()
    }
    catch (error) {
        console.log(error)
    }

    setInterval(fn, seconds * 1000)
}

// La pagina è disegnata in pixel fissi per lo schermo dell'atrio (1920×1080).
// In finestre di dimensioni diverse la ridimensioniamo in proporzione, così
// resta visibile per intero; a 1920×1080 non cambia nulla.
export const SCREEN_WIDTH = 1920
export const SCREEN_HEIGHT = 1080

export function fitToWindow() {
    const scale = Math.min(window.innerWidth / SCREEN_WIDTH, window.innerHeight / SCREEN_HEIGHT)
    document.documentElement.style.zoom = scale === 1 ? '' : scale
}
