// Le istanze delle pagine, create dalle configurazioni.
//
// Le configurazioni con lo stesso tipo, lo stesso nome e gli stessi parametri
// usano la stessa istanza: così lo scheduler riconosce la pagina già sullo
// schermo e non la fa uscire e rientrare. Le pagine "builtin" (un'istanza
// per tipo, con dati propri da tenere aggiornati) non vengono mai eliminate;
// le altre si eliminano quando nessuna configurazione le usa più.

export class PageRegistry {
    // types: { tipo: config => Page | null }
    // builtin: tipi con una sola istanza, indipendente da nome e parametri
    constructor({ types, builtin }) {
        this.types = types
        this.builtin = new Set(builtin)
        this.pages = new Map()
        this.warned = new Set()
    }

    key(config) {
        if (this.builtin.has(config.page)) return config.page
        return `${config.page}:${config.name}:${JSON.stringify(config.params)}`
    }

    // la pagina della configurazione, creata se serve; null se il tipo (o la
    // pagina generic) non esiste in questa versione di dm-monitor
    get(config) {
        const key = this.key(config)
        if (this.pages.has(key)) return this.pages.get(key)
        let page = null
        const create = this.types[config.page]
        if (create) {
            try {
                page = create(config) || null
            } catch (error) {
                console.error(`Errore nella creazione della pagina ${key}:`, error)
            }
        }
        if (!page) {
            if (!this.warned.has(key)) console.warn(`Pagina sconosciuta, configurazione ignorata: ${key}`)
            this.warned.add(key)
            return null
        }
        this.pages.set(key, page)
        return page
    }

    // crea le pagine delle configurazioni ed elimina quelle non più usate,
    // tranne keep (la pagina sullo schermo)
    sync(configs, keep = null) {
        const used = new Set(configs.map(config => this.key(config)))
        for (const [key, page] of this.pages) {
            if (!used.has(key) && !this.builtin.has(key.split(':')[0]) && page !== keep) {
                this.pages.delete(key)
            }
        }
        for (const config of configs) this.get(config)
    }
}
