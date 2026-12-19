import { CAPS_SCHEDULE_URL, TIMEZONE } from '../config.js'
import { now } from '../lib/time.js'
import { Page } from './Page.js'

const example_data = [
	{
		room: "Aula Riunioni",
		floor: "Primo piano",
		events: [
			{ time: "10:10", name: "Cognome Nome Secondo Nome Terzo Nome", type: "LM" },
			{ time: "11:10", name: "Cognome Nome", type: "LT" },
			{ time: "11:40", name: "Cognome Nome", type: "LM" }
		]
	},
	{
		room: "Aula Seminari",
		floor: "Primo piano",
		events: [
			{ time: "9:00", name: "Cognome Nome", type: "LT" },
			{ time: "9:30", name: "Cognome Nome", type: "LT" },
			{ time: "10:10", name: "Cognome Nome", type: "LM" },
			{ html: "&dash;" }, // separator
			{ time: "11:00", name: "Cognome Nome", type: "LT" },
			{ time: "11:40", name: "Cognome Nome", type: "LM" },
			{ time: "12:20", name: "Cognome Nome", type: "LT" }
		]
	},
	{
		room: "Aula Magna",
		floor: "Piano terra",
		events: [
			{ time: "8:30", name: "Cognome Nome", type: "LT" },
			{ time: "9:00",	name: "Cognome Nome", type: "LM" },
			{ time: "9:30", name: "Cognome Nome", type: "LT" },
			{ time: "10:00", name: "Cognome Nome", type: "LM" },
			{ time: "10:30", name: "Cognome Nome", type: "LT" },
			{ time: "11:20", name: "Cognome Nome", type: "LM" },
			{ time: "12:00", name: "Cognome Nome", type: "LT" },
			{ time: "12:40", name: "Cognome Nome", type: "LM" },
			{ html: "&dash;" },	// separator
			{ time: "14:10", name: "Cognome Nome", type: "LT" },
			{ time: "14:50", name: "Cognome Nome", type: "LM" },
			{ time: "15:30", name: "Cognome Nome", type: "LT" },
			{ time: "16:30", name: "Cognome Nome", type: "LM" },
		]
	},
]

export class LaureePage extends Page {
	constructor({ test = false } = {}) {
		super({ name: 'lauree', className: 'lauree' })
		this.test = test
		this.title = "Appello di laurea"
		this.data = test ? example_data : []
		this.day = null
		this.loadingDay = null
		this.nextRefresh = 0
	}

	updateTitle(day, { title, name, sessions } = {}) {
		const names = [title, name].filter(value => typeof value === 'string' && value.trim()).slice(0, 1)
		if (names.length === 0 && Array.isArray(sessions)) {
			names.push(...sessions.map(session => session?.name)
				.filter(value => typeof value === 'string' && value.trim()))
		}
		const label = [...new Set(names.map(value => value.trim()))].join(' / ') || 'Appello di laurea'
		const date = new Date(`${day}T12:00:00Z`).toLocaleDateString('it-IT', {
			timeZone: TIMEZONE, day: 'numeric', month: 'long', year: 'numeric',
		})
		this.title = `${label} — ${date}`
	}

	refresh() {
		const day = now().format('YYYY-MM-DD')
		if (this.day !== day) {
			this.day = day
			this.data = this.test ? example_data : []
			this.nextRefresh = 0
			this.updateTitle(day)
		}
		if (this.loadingDay === day || Date.now() < this.nextRefresh) return
		this.loadingDay = day
		this.nextRefresh = Date.now() + 5 * 60 * 1000

		return fetch(`${CAPS_SCHEDULE_URL}/${day}`, {
			cache: 'no-store',
			signal: AbortSignal.timeout(10000),
		})
			.then(response => {
				if (!response.ok) throw new Error(`CAPS: HTTP ${response.status}`)
				return response.json()
			})
			.then(response => {
				const { data } = response
				if (!Array.isArray(data) || data.some(room => !Array.isArray(room.events))) {
					throw new Error('Invalid CAPS schedule')
				}
				if (day !== now().format('YYYY-MM-DD')) return
				this.updateTitle(day, response)
				this.data = data.some(room => room.events.some(event => event.time))
					? data : (this.test ? example_data : [])
				if (this.div && this.data.length > 0) this.div.innerHTML = this.html()
			})
			.catch(error => {
				console.error('Error fetching lauree data:', error)
				if (this.day === day) {
					this.data = this.test ? example_data : []
					this.updateTitle(day)
				}
			})
			.finally(() => {
				if (this.loadingDay === day) this.loadingDay = null
			})
	}

	getCurrentTime() {
		return now().format('HH:mm')
	}

	timeToMinutes(t) {
		const [h, m] = t.split(':').map(Number)
		return h * 60 + m
	}

	getCurrentEventIndex(events, currentTime) {
		const cur = this.timeToMinutes(currentTime)
		let idx = -1
		for (let i = 0; i < events.length; i++) {
			const e = events[i]
			if (e.time) {
				const t = this.timeToMinutes(e.time)
				if (t <= cur && cur < t + 40) idx = i
			}
		}
		return idx
	}

	html() {
		const currentTime = this.getCurrentTime()
		const title = this.title.replace(/[&<>"']/g, char => ({
			'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
		})[char])
		let html = `<h1>${title}</h1>`
		html += `<div class="row">`
		for (const room of this.data) {
			const curIdx = this.getCurrentEventIndex(room.events, currentTime)
			let floor = room.floor;
			if (!floor) {
				switch(room.room) {
					case "Aula Riunioni":
					case "Sala Riunioni": floor = "Primo piano"; break;
					case "Aula Seminari":
					case "Sala Seminari": floor = "Primo piano"; break;
					case "Aula Magna": floor = "Piano terra"; break;
				}
			}
			html += `<div class="col-4 p-4">
					<h2>
						${room.room} 
						${floor ? `<span class="badge badge-sm badge-primary">${floor}</span>` : ''}
					</h2>`
			html += "<table class='table table-sm'>"
			for (let i = 0; i < room.events.length; i++) {
				const event = room.events[i]
				if (event.html !== undefined) {
					html += `<tr class="separator"><td colspan="3">${event.html}</td></tr>`
				} else {
					html += `<tr${i === curIdx ? ' class="current"' : ''}>
						<td class="time"><strong>${event.time}</strong></td>
						<td><span class="badge badge-sm badge-type">${event.type ?? ''}</span></td>
					 	<td>${event.name}</td>
						</tr>`
				}
			}
			html += `</table></div>`
		}
		html += `</div>`
		return html
	}

	start() {
		this.refresh()
		super.start()
	}

	render(div) {
		div.innerHTML = this.html()
	}

	ready() {
		return this.data.length > 0
	}

	// Peso nei giorni con lauree (la pagina è pronta solo se CAPS ha
	// discussioni oggi): params.activeWeight da marginBefore minuti prima
	// della prima discussione a marginAfter minuti dopo l'inizio dell'ultima
	// (estremi inclusi), config.weight nel resto della giornata.
	weightFor({ weight, params = {} }) {
		const { activeWeight = weight, marginBefore = 0, marginAfter = 0 } = params
		this.refresh()
		if (this.data.length === 0) return 0
		const times = this.data
			.flatMap(room => room.events)
			.filter(event => typeof event.time === 'string' && /^\d{1,2}:\d{2}$/.test(event.time))
			.map(event => this.timeToMinutes(event.time))
		if (times.length === 0) return weight
		const t = now()
		const current = t.hours() * 60 + t.minutes() + t.seconds() / 60
		const start = Math.min(...times) - marginBefore
		const end = Math.max(...times) + marginAfter
		return start <= current && current <= end ? activeWeight : weight
	}
}
