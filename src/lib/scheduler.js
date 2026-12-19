import { activeWithin, isActive, weightedPick } from './schedule.js'

// minuti di anticipo con cui si avvisano le pagine (prepare)
export const PREPARE_MINUTES = 5

// Sceglie la prossima configurazione da mostrare.
//
// Ogni configurazione attiva, con la pagina pronta, partecipa con il proprio
// peso: le configurazioni sono indipendenti e i pesi di quelle della stessa
// pagina si sommano. In modalità test (?test) ogni pagina pronta vale 1,
// a qualunque ora.
export class Scheduler {
    constructor({ registry, test = false, random = Math.random }) {
        this.registry = registry
        this.test = test
        this.random = random
    }

    // [{ config, page, weight }] per l'istante time (moment, fuso di Roma)
    candidates(configs, time) {
        const candidates = []
        const seen = new Set()
        for (const config of configs) {
            if (!this.test && !isActive(config, time)) continue
            const page = this.registry.get(config)
            if (!page) continue
            if (this.test && seen.has(page)) continue
            seen.add(page)
            // si calcola sempre: alcune pagine ne approfittano per aggiornarsi
            const weight = page.weightFor(config)
            if (!page.ready()) continue
            const value = this.test ? 1 : weight
            if (value > 0) candidates.push({ config, page, weight: value })
        }
        return candidates
    }

    pick(candidates) {
        return weightedPick(candidates, c => c.weight, this.random)
    }

    // avvisa ogni pagina se potrà essere scelta nei prossimi minuti
    prepare(configs, time) {
        const soon = new Map()
        for (const config of configs) {
            const page = this.registry.get(config)
            if (!page || soon.get(page)) continue
            soon.set(page, this.test || activeWithin(config, time, PREPARE_MINUTES))
        }
        for (const [page, value] of soon) page.prepare(value)
    }
}
