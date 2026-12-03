import { TIMEZONE } from '../config.js'

export class FullScreenImagePage {
    constructor({imageUrl,start,end,test}) {
        this.imageUrl = imageUrl
        this.startDate = start
        this.endDate = end
        this.test = test
        // console.log(`constructor ${this.start}`)
    }

	start() {
        console.log(`start special`)
        if (this.div) {
            throw Error(`reentrant call!`)
        }
        this.div = document.createElement('div')
        this.div.className = 'special'
        this.div.innerHTML = `<img class="fullscreen-img" src="${this.imageUrl}"/>`
        document.body.appendChild(this.div)
        $(this.div).fadeIn();
	}

	stop(callback) {
        console.log(`stop special`)
        const div = this.div
        this.div = null
        $(div).fadeOut(500, () => {
            console.log(`remove special`)
            div.remove()
            callback()
        });
	}

    duration() {
        return 20000
    }

	priority() {
        if (this.test) return 1
        const showSpecialStart = moment.tz(this.startDate, TIMEZONE).unix()
        const showSpecialEnd   = moment.tz(this.endDate, TIMEZONE).unix()
		if (moment().unix() >= showSpecialStart && moment().unix() <= showSpecialEnd) {
            return 2
        }
        return 0
	}
};
