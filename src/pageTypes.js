import { TEST, TEST_SLIDE } from './config.js'
import { EmbedPage } from './pages/embedPage.js'
import { EventsAndVisitorsPage } from './pages/eventsAndVisitorsPage.js'
import { FractalXmasPage } from './pages/fractalXmasPage.js'
import { FullScreenImagePage } from './pages/fullscreenImagePage.js'
import { LaureePage } from './pages/laureePage.js'
import { QRCodePage } from './pages/qrcodePage.js'
import { SolarPage } from './pages/solarPage.js'

// Pagine utilizzabili con il tipo "generic" di dm-manager, per nome:
// una pagina nuova si aggiunge qui e si configura subito in dm-manager come
// generic, con lo stesso nome; options è l'oggetto JSON delle opzioni.
//   'nome-pagina': options => new NuovaPagina(options),
export const GENERIC_PAGES = {
}

// tipi con una sola istanza (vedi src/lib/registry.js)
export const BUILTIN_TYPES = ['natale', 'eventi', 'lauree', 'sole']

// I tipi di pagina di dm-manager (campo page) e come crearli dalla
// configurazione. Durate e attese in dm-manager sono in secondi.
export const PAGE_TYPES = {
    natale: () => new FractalXmasPage(),
    eventi: () => new EventsAndVisitorsPage(),
    // test: dati di esempio se CAPS non ha discussioni in calendario
    lauree: () => new LaureePage({ test: TEST }),
    // in prova (?test, ?testSlide) precarica subito il video
    sole: () => new SolarPage({ test: TEST || TEST_SLIDE !== null }),
    embed: ({ name, params }) => new EmbedPage({
        name,
        url: params.url,
        style: params.style,
        delay: params.delay > 0 ? params.delay * 1000 : undefined,
    }),
    image: ({ name, params }) => new FullScreenImagePage({ name, imageUrl: params.image }),
    qrcode: ({ name, params }) => new QRCodePage({ name, url: params.url, title: params.title }),
    generic: ({ name, params }) => Object.hasOwn(GENERIC_PAGES, name)
        ? GENERIC_PAGES[name](params.options || {}) : null,
}
