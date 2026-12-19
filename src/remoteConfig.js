// Configurazione delle pagine, letta da dm-manager (GET /public/monitor).
//
// Lo schermo non deve mai restare vuoto perché dm-manager non risponde:
// si parte dall'ultima configurazione valida salvata in localStorage o, in
// mancanza, da quella inclusa nel build (src/defaultConfig.js); la
// configurazione remota la sostituisce appena arriva ed è valida.

const STORAGE_KEY = 'dm-monitor.config'

export class ConfigSource {
    // url: endpoint di dm-manager (null: usa solo la configurazione di riserva)
    // persist: salva in localStorage l'ultima configurazione ricevuta
    constructor({ url, fallback, persist = true }) {
        this.url = url
        this.persist = persist
        this.loading = false
        const saved = url ? readSaved() : null
        this.set(saved || fallback)
    }

    set({ version, data }) {
        this.version = version
        this.configs = data
    }

    // scarica la configurazione; restituisce true se è cambiata
    async refresh() {
        if (!this.url || this.loading) return false
        this.loading = true
        try {
            const response = await fetch(this.url, { cache: 'no-store', signal: AbortSignal.timeout(10000) })
            if (!response.ok) throw new Error(`dm-manager: HTTP ${response.status}`)
            const config = parseConfig(await response.json())
            if (!config) throw new Error('dm-manager: configurazione non valida')
            if (config.version === this.version) return false
            this.set(config)
            if (this.persist) {
                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
                } catch {
                    // senza localStorage si riparte dalla configurazione di riserva
                }
            }
            console.log(`configurazione ${config.version}: ${config.data.length} voci`)
            return true
        } catch (error) {
            console.error('Errore nel caricamento della configurazione:', error)
            return false
        } finally {
            this.loading = false
        }
    }
}

function readSaved() {
    try {
        return parseConfig(JSON.parse(localStorage.getItem(STORAGE_KEY)))
    } catch {
        return null
    }
}

// Controlla la risposta di dm-manager: null se è inutilizzabile; scarta le
// singole voci malformate.
export function parseConfig(response) {
    if (!response || typeof response.version !== 'string' || !Array.isArray(response.data)) return null
    const data = response.data.filter(config => {
        const ok = config
            && typeof config.page === 'string'
            && typeof config.name === 'string'
            && Number.isFinite(config.weight) && config.weight >= 0
            && Number.isFinite(config.duration) && config.duration > 0
        if (!ok) console.error('Configurazione scartata:', config)
        return ok
    }).map(config => ({ ...config, params: config.params || {} }))
    return { version: response.version, data }
}
