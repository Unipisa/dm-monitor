import { MANAGE_API_URL, TIMEZONE } from '../config.js'
import { Page } from './Page.js'
import { now } from '../lib/time.js'

import { setupInterval } from '../utils'

// Prossimi eventi (seminari e convegni), visitatori e notizie scorrevoli,
// in tre blocchi dentro un unico contenitore.
export class EventsAndVisitorsPage extends Page {
    constructor() {
        super({ name: 'eventi', className: 'events-page' })
        this.lastUpdate = null
        this.reload()
        // update the list of events and visitors every 10 minutes
        // even if the page is not visible 
        setupInterval(() => this.reload(), 600)
    }

    async reload() {
        Promise.all([
            loadEvents().then((events) => {
                if (events !== undefined) this.events = events
            }),
            loadVisitors().then((visitors) => {
                if (visitors !== undefined) this.visitors_html = visitors
            }),
            loadNews().then((news) => {
                if (news !== undefined) this.news = news
            }),
        ]).then(() => {
            this.update()

            console.log('lastUpdate')
            this.lastUpdate = new Date()
        })
    }

    update() {
        if (this.events) this.events_html = renderEvents(this.events)
        if (!this.div) return
        const events_div = this.div.querySelector('.eventi')
        const visitors_div = this.div.querySelector('.visitors')
        const news_div = this.div.querySelector('.cbwrap')
        // si riscrive l'HTML solo se è cambiato, per non far ripartire le animazioni
        if (typeof this.events_html === 'string' && this.events_html !== this.events_html_last) {
            events_div.innerHTML = this.events_html
            this.events_html_last = this.events_html
        }
        if (typeof this.visitors_html === 'string' && this.visitors_html !== this.visitors_html_last) {
            visitors_div.innerHTML = this.visitors_html
            this.visitors_html_last = this.visitors_html
        }
        const news_html = this.news?.join('')
        if (typeof news_html === 'string' && news_html !== this.news_html_last) {
            news_div.innerHTML = renderNews(this.news)
            this.news_html_last = news_html
            const width = news_div.offsetWidth
            news_div.querySelectorAll('.hmove').forEach(e => e.style.animationDuration = `${width/2}s`)
        }
    }

    render(div) {
        div.innerHTML = `
            <div class="eventi"></div>
            <div class="visitors"></div>
            <div class="cbwrap"></div>
        `
        this.events_html_last = null
        this.visitors_html_last = null
        this.news_html_last = null
        this.update()
        div.intervals = [
            // scorrimento del blocco visitatori
            setInterval(scrollVisitors, 100),
            // aggiorna gli eventi ogni 20 secondi, per il badge "in corso"
            setInterval(() => this.update(), 20000),
        ]
    }

    onStop(div) {
        div.intervals.forEach(clearInterval)
    }

    ready() {
        return this.lastUpdate !== null
    }
}

function scrollVisitors() {
    const visitorContainers = document.getElementsByClassName('visitors-container')
    const stop_up = 50
    const stop_bottom = 50
    if (visitorContainers.length > 0) {
        const vc = visitorContainers[0]
        // console.log(vc['data-wait']);
        if (vc['data-wait'] > 0) {
            if (vc['data-wait'] < stop_up) vc.scrollTop = 0
            vc['data-wait']--
            return
        }
        const currentTop = vc.scrollTop
        const newTop = vc.scrollTop + 1
        vc.scrollTop = newTop 

        // If we get to the bottom, wrap to the top
        if (currentTop && currentTop == vc.scrollTop) {
            vc['data-wait'] = stop_up + stop_bottom
        }
    }
}

async function loadEvents() {
    var events = [];
    
    // ATTENZIONE: le date dei seminari sono in UTC, comprendendo anche l'ora.
    // invece le date delle conferenze sono attualmente la mezzanotte di UTC (e non dell'ora locale)
    const midnight = now().startOf('day').utc().format()
    const today = now().format('YYYY-MM-DD')
    
    try {
        let res_sem = await (await fetch(`${MANAGE_API_URL}/public/seminars?from=${midnight}&_sort=startDatetime`)).json()
        let res_con = await (await fetch(`${MANAGE_API_URL}/public/conferences?from=${today}&_sort=startDate`)).json()

        const res_sem_aug = res_sem.data.map((x) => {
            return {  ...x, 
                type: 'seminar',
                colloquium: x.category?.name === "Colloquium",
                startDatetime: moment.utc(x.startDatetime).tz(TIMEZONE),
                endDatetime: moment.utc(x.startDatetime).tz(TIMEZONE).add(x.duration, 'minutes'),
            }
        })
        const res_con_aug = res_con.data.map((x) => {
            return { ...x, 
                type: 'conference', 
                startDatetime: moment.tz(x.startDate, TIMEZONE).startOf('day'),
                endDatetime: moment.tz(x.endDate || x.startDate, TIMEZONE).endOf('day'),
            }
        })
        events = [ ...res_sem_aug, ...res_con_aug ]
        events.sort((x,y) => x.startDatetime - y.startDatetime)
        // console.log(JSON.stringify({events}, null, 2))
    } catch (error) {
        console.log(error)
        return
    }

    // console.log(events)

    return events
}

function renderEvents(events) {
    const current = now()
    // Consideriamo validi gli eventi che terminano nel futuro/oggi
    events = events.filter(x => (current <= x.endDatetime));

    let number_of_events_in_the_same_day = 0;
    var first_event_date = null;
    var today_date = current.format('YYYY-MM-DD');
    for (var i = 0; i < events.length; i++) {
        var event_date = events[i]?events[i].startDatetime.format('YYYY-MM-DD'):'';
        if (event_date < today_date) event_date = today_date;
        if (event_date && !first_event_date) first_event_date = event_date;
        if (event_date == first_event_date) {
            number_of_events_in_the_same_day++;
        }
    }

    const number_of_events = Math.min(events.length, Math.max(4, number_of_events_in_the_same_day));
    const smaller = (number_of_events > 4)

    let html = '';
    for (var i = 0; i < number_of_events; i++) {
        const event = events[i]
        let clock_icon = '<i class="fa-solid fa-clock"></i>';
        let venue_icon = `<i class="fa-solid fa-location-dot"></i>`;

        var to = ''
        var from = ''

        if (event.type == 'conference') {
            const start = moment.utc(event.startDate)
            const end = moment.utc(event.endDate || event.startDate)

            let label
            if (start.isSame(end, 'day')) {
                label = start.format('MMM DD')                                // Oct 19
            } else if (start.isSame(end, 'month')) {
                label = `${start.format('MMM DD')} &ndash; ${end.format('DD')}`  // Oct 19 – 21
            } else {
                label = `${start.format('MMM DD')} &ndash; ${end.format('MMM DD')}` // Oct 29 – Nov 02
            }

            from = `<span class="badge badge-sm badge-primary${smaller?' smaller':''}">${clock_icon} ${label}</span>`
        }
        else {
            // Seminar here
            to = event.endDatetime
            from = event.startDatetime

            if (from <= current && current <= to) {
                from = `<span class="badge badge-sm badge-success">${clock_icon} Running now</span>`;
            } else {
                from = `<span class="badge badge-sm badge-primary${smaller?' smaller':''}">${clock_icon} ${from.format('MMM DD HH:mm')}</span>`;
            }
        }

        let venue = `<span class="badge badge-sm badge-secondary smaller">${venue_icon} ${event.conferenceRoom ? event.conferenceRoom.name : (event.institution?.name || 'DM')}</span>`
        
        var border_override = "";
        if (i == 0) {
            border_override = ` style="border-top: 0px;"`
        }
        
        var tag = "";
        var speaker = "";
        if (event.type == 'conference') {
            tag = '<span class="badge badge-sm badge-primary smaller">Conference</span>';
        }
        else if (event.type == 'seminar') {
            tag = `<span class="badge badge-sm badge-primary smaller">${event.colloquium ? 'Colloquium' : 'Seminar'}</span>`;
            if (event.speakers) {
                speaker = event.speakers.map(speaker => formatPerson(speaker)).join(', ')
            } else if (event.speaker) {
                speaker = formatPerson(event.speaker)
            }
        }

        let el = `
        <div class="event ${smaller?'smaller':''}" ${border_override}>
        <div class="venue">
        ${from} 
        ${venue}
        ${tag}
        </div>
        <h3>
        ${speaker?speaker+(smaller?'':'<br />'):''}
        <i class="title">${event.title}</i>
        </h3>
        </div>
        `
        html += el
    }
    return html || "No events to be shown...";
}

async function loadVisitors() {
    var visits = []


    try {
        const endpoint = `${MANAGE_API_URL}/public/visits`;    
        const res = await fetch(endpoint)
        visits = (await res.json()).data
    } catch (error) {
        console.log('Error loading visitors')
        return
    }

    visits.sort((a, b) => a.startDate.localeCompare(b.startDate)).reverse()

    let html = '<h2>Current visitors</h2><div class="visitors-container">'
    for (const visit of visits) {
        const startDay = moment.utc(visit.startDate).format('DD')
        const startMonth = moment.utc(visit.startDate).format('MMM')
        const startYear = moment.utc(visit.startDate).format('YYYY')
        const endDay = moment.utc(visit.endDate).format('DD')
        const endMonth = moment.utc(visit.endDate).format('MMM')
        const endYear = moment.utc(visit.endDate).format('YYYY')

        var date = `${startMonth} ${startDay} &ndash; ${startMonth == endMonth ? '' : endMonth} ${endDay}`
        if (startYear != endYear) {
            date = `${startYear}, ${startMonth} ${startDay} &ndash; ${endYear}, ${endMonth} ${endDay}`
        }

        const datesBadge = `<span class="badge badge-sm badge-primary">${date}</span>`

        const room = visit?.roomAssignment?.room
        const roomBadge = room
            ? `<span class="badge badge-sm badge-secondary">Room ${room.building}&ndash;${room.floor}&ndash;${room.number}</span>`
            : ''
        const person = visit?.person

        const personLine = formatPerson(person)

        const el = `
        <div class="visitor">
        ${datesBadge} ${roomBadge}
        <br>
        ${personLine}
        </div>`
        html += el
    }
    html += '</div>'

    return html
}

async function loadNews() {
    var news = []

    try {
        const endpoint = 'https://www.dm.unipi.it/wp-json/wp/v2/posts?per_page=50'
        const res = await fetch(endpoint)
        news = (await res.json())
    } catch (error) {
        console.log('Error loading news')
        console.error(error)
        return
    }
    // remove past news
    news = news.filter(n => (true || moment(n.date_gmt).utc().unix() >= moment().utc().unix()))
    news = news.filter((n, i) => i < 10)

    function render(n,i,lst) {
        var $b = document.createElement('b')
        $b.textContent = `(${i+1}/${lst.length}) ${decodeHtmlEntities(n?.title?.rendered)}`
        var $span = document.createElement('span')
        $span.innerHTML = n?.content?.rendered
        /* TRICK: converte HTML in testo semplice. */
        /* decodeHtmlEntities non dovrebbe servire... 
         * ma c'è qualche carattere speciale di cui viene fatto l'escape
         * e quindi viene fatta a mano la conversione
         **/
        $span.textContent = decodeHtmlEntities($span.textContent)
        var $news = document.createElement('div')
        $news.appendChild($b)
        $news.appendChild($span)
        return $news.innerHTML

        function decodeHtmlEntities(str) {
            return str.replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(dec));
        }        
    }
    return news.map(render)
}

function renderNews(news) {
    const SPACER = `   |   `
    // Start at a random item each time the page is shown, keeping the sequence.
    const start = Math.floor(Math.random() * news.length)
    const content = [...news.slice(start), ...news.slice(0, start)].join(SPACER)
    return `
            <div id="cbwrap">
            <div class="hwrap"><div class="hmove">
            <div class="hitem">
                ${content}
            </div>
            </div>
        </div>`
}

function formatPerson(person) {
    var affiliationsLine = ''
    try {
        const affiliations = person?.affiliations.map(_ => _.name)
        affiliationsLine = affiliations.length>0 ? ` (${affiliations.join(', ')})` : ''
    } catch (error) {
        // No valid affiliations, keep an empty string
    }

        return `<b class="speaker">${person.firstName} ${person.lastName}</b> <span class="affiliation">${affiliationsLine}</span>`
}
