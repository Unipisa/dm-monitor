// Configurazione usata se dm-manager non risponde e il browser non ne ha una
// copia salvata (vedi src/remoteConfig.js). Corrisponde a quella iniziale
// creata in dm-manager (migrazione D20261219_monitor_config); le modifiche
// vanno fatte in dm-manager, questa serve solo da riserva.

const WEBCAM_STYLE = 'margin-top: -150px; margin-bottom: -100px; z-index: -1; zoom: 1.2'

const config = (page, fields) => ({
    _id: `default-${page}-${fields.name ?? ''}-${fields.description ?? ''}`,
    page,
    name: page,
    description: '',
    weight: 1,
    duration: 20,
    dateFrom: null, dateTo: null, timeFrom: null, timeTo: null, weekdays: [], minute: null,
    params: {},
    ...fields,
})

export const DEFAULT_CONFIG = {
    version: 'default',
    data: [
        config('qrcode', {
            name: 'qrcode', weight: 0.01, duration: 30,
            params: { url: 'https://www.dm.unipi.it/', title: 'inquadra il codice per accedere alla pagina web' },
        }),
        config('lauree', {
            weight: 0.5,
            params: { activeWeight: 2, marginBefore: 60, marginAfter: 120 },
        }),
        config('eventi', {}),
        config('natale', { description: 'avvento', dateFrom: '12-08', dateTo: '12-23', weight: 0.5, duration: 40 }),
        config('natale', { description: 'feste', dateFrom: '12-24', dateTo: '01-06', weight: 10, duration: 40 }),
        config('embed', {
            name: 'problemi', timeFrom: '19:00', timeTo: '07:00', weight: 2, duration: 60,
            params: { url: 'https://problemi.phc.dm.unipi.it/jumbotron', style: '', delay: 0 },
        }),
        config('embed', {
            name: 'alpe-di-siusi', minute: '42', weight: 3, duration: 60,
            params: { url: 'https://seiseralm-puflatsch.panomax.com/', style: WEBCAM_STYLE, delay: 10 },
        }),
        config('embed', {
            name: 'cortina', minute: '19', weight: 3, duration: 60,
            params: { url: 'https://cortina.panomax.com/', style: WEBCAM_STYLE, delay: 10 },
        }),
        config('sole', { timeFrom: '12:00', timeTo: '12:04', weight: 3, duration: 55 }),
    ],
}
