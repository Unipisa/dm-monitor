import { TIMEZONE } from '../config.js'
import QRCode from 'qrcode';
import { Page } from './Page.js';

// Codice QR verso url, con titolo e icona centrale facoltativa.
// start/end (ora di Roma, facoltativi) limitano il periodo in cui è mostrato.
export class QRCodePage extends Page {
    constructor({ name = 'qrcode', start, end, test, title, url, iconUrl, priority = 0.2, duration = 20000 }) {
        super({ name, className: 'qrcode', priority, duration });
        this.test = test;
        this.title = title || "Scansiona il codice QR";
        this.url = url;
        this.iconUrl = iconUrl;
        this.start_moment = start ? moment.tz(start, TIMEZONE).unix() : null;
        this.end_moment = end ? moment.tz(end, TIMEZONE).unix() : null;
    }

    html() {
        return `
            <h1 class="text-center text-primary mt-5" style="font-size: 3rem;">${this.title}</h1>
            <div class="row justify-content-center align-items-center mt-4">
                <div class="col-auto text-center">
                    <canvas class="qrcode-canvas"></canvas>
                </div>
            </div>
        `;
    }

    render(div) {
        div.innerHTML = this.html();
        this.renderQRCode(div.querySelector('.qrcode-canvas'));
    }

    renderQRCode(canvas) {
        QRCode.toCanvas(canvas, this.url, {
            width: 600, 
            margin: 2,
            errorCorrectionLevel: 'H',
            color: {
                dark: '#000000',
                light: '#ffffff'
            }
        }, (error) => {
            if (error) {
                console.error('Errore generazione QR Code:', error);
                return;
            }

            if (this.iconUrl) {
                this.drawCenterIcon(canvas, this.iconUrl);
            }
        });
    }

    drawCenterIcon(canvas, iconUrl) {
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
            const iconSize = canvas.width * 0.22;
            const x = (canvas.width - iconSize) / 2;
            const y = (canvas.height - iconSize) / 2;
            const padding = 8;

            ctx.fillStyle = '#FFFFFF';
            this.drawRoundedRect(
                ctx,
                x - padding / 2,
                y - padding / 2,
                iconSize + padding,
                iconSize + padding,
                6
            );
            ctx.fill();

            ctx.drawImage(img, x, y, iconSize, iconSize);
        };

        img.src = iconUrl;
    }

    drawRoundedRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + width, y, x + width, y + height, radius);
        ctx.arcTo(x + width, y + height, x, y + height, radius);
        ctx.arcTo(x, y + height, x, y);
        ctx.arcTo(x, y, x + width, y, radius);
        ctx.closePath();
    }

    priority() {
        if (this.test) return 1;
        const now = moment().unix();
        if (this.start_moment !== null && now < this.start_moment) return 0;
        if (this.end_moment !== null && now > this.end_moment) return 0;
        return super.priority();
    }
}
