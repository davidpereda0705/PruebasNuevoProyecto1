/* ============================================================
   EXPLOPATOS — ILUSTRACIONES ANIMADAS DE LA HISTORIA
   Cada <canvas class="escena" data-escena="..."> dibuja una escena
   con los patos y patos zombi del juego (js/patos-arte.js).
   Solo se animan las escenas que están en pantalla.
   ============================================================ */
(() => {
    const A = window.PatosArte;
    if (!A) return;
    const { DUCKS, drawDuck, drawZombieDuck, TAU } = A;
    const D = id => DUCKS.find(d => d.id === id);
    const VW = 320, VH = 200; // espacio de dibujo de cada escena

    // ---------- piezas comunes ----------
    function sky(g, top, bottom) {
        const s = g.createLinearGradient(0, 0, 0, VH);
        s.addColorStop(0, top); s.addColorStop(1, bottom);
        g.fillStyle = s; g.fillRect(0, 0, VW, VH);
    }
    function pixels(g, y0, y1, cols, seed, n) {
        for (let i = 0; i < n; i++) {
            const x = (i * 73.13 + seed * 31) % VW, y = y0 + ((i * 41.7 + seed * 17) % (y1 - y0));
            g.fillStyle = cols[i % cols.length]; g.fillRect(Math.floor(x), Math.floor(y), 2, 2);
        }
    }
    function cloud(g, x, y, s, c = '#fff') {
        g.fillStyle = c; g.beginPath();
        g.arc(x, y, 8 * s, 0, TAU); g.arc(x + 9 * s, y - 4 * s, 10 * s, 0, TAU); g.arc(x + 19 * s, y, 8 * s, 0, TAU);
        g.fill(); g.fillRect(x, y, 19 * s, 8 * s);
    }
    function zombie(g, type, x, y, t, dir, s = 1, o = {}) {
        g.save(); g.translate(x, y); g.scale(s, s); drawZombieDuck(g, type, t, dir, o); g.restore();
    }
    function duck(g, id, x, y, aim, t, s = 1, opt = {}) {
        g.save(); g.translate(x, y); g.scale(s, s); drawDuck(g, D(id), 0, 0, aim, t, !!opt.moving, opt); g.restore();
    }
    function bread(g, x, y) {
        g.fillStyle = '#e8b25a'; g.strokeStyle = '#2a2640'; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(x, y, 5, 3.5, 0, 0, TAU); g.fill(); g.stroke();
    }

    // ---------- 1. La charca feliz ----------
    function charca(g, t) {
        sky(g, '#7ec4e8', '#cdeefa');
        g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(270, 36, 16, 0, TAU); g.fill();
        cloud(g, ((t * 8) % 380) - 40, 30, 1.1); cloud(g, ((t * 5 + 200) % 380) - 40, 52, .8);
        // colinas y hierba
        g.fillStyle = '#68c068'; g.beginPath(); g.ellipse(70, 132, 120, 40, 0, Math.PI, TAU); g.fill();
        g.fillStyle = '#5cb85c'; g.beginPath(); g.ellipse(260, 136, 130, 36, 0, Math.PI, TAU); g.fill();
        g.fillStyle = '#4fa84f'; g.fillRect(0, 128, VW, 72);
        pixels(g, 130, 200, ['#68c068', '#3f983f', '#7ad07a'], 1, 120);
        // granero
        g.strokeStyle = '#2a2640'; g.lineWidth = 2;
        g.fillStyle = '#c0392b'; g.fillRect(16, 92, 40, 38); g.strokeRect(16, 92, 40, 38);
        g.fillStyle = '#8a2a20'; g.beginPath(); g.moveTo(12, 93); g.lineTo(36, 74); g.lineTo(60, 93); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.fillRect(30, 108, 12, 22); g.strokeRect(30, 108, 12, 22);
        // charca
        g.fillStyle = '#4a90e2'; g.beginPath(); g.ellipse(200, 162, 96, 24, 0, 0, TAU); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) { const r = ((t * 14 + i * 9) % 36); g.globalAlpha = 1 - r / 36; g.beginPath(); g.ellipse(176, 160, r * 1.6, r * .4, 0, 0, TAU); g.stroke(); }
        g.globalAlpha = 1;
        // patos tranquilos (sin armas todavía)
        g.save(); g.beginPath(); g.rect(0, 0, VW, 162); g.clip();
        duck(g, 'cuac', 176, 156 + Math.sin(t * 2) * 1.5, 0, t, .8, { noGun: true });
        g.restore();
        duck(g, 'bombona', 96, 150, Math.PI, t + 1, .85, { noGun: true });
        duck(g, 'zas', 280, 152, Math.PI, t * 1.2, .8, { noGun: true, moving: true });
        bread(g, 74, 164); bread(g, 82, 168); bread(g, 116, 170);
        // corazones
        g.fillStyle = '#ff5d8f';
        const hy = 120 - ((t * 10) % 20);
        g.globalAlpha = 1 - ((t * 10) % 20) / 20; g.font = '10px "Press Start 2P"'; g.fillText('♥', 100, hy); g.globalAlpha = 1;
    }

    // ---------- 2. La Plaga ----------
    function plaga(g, t) {
        sky(g, '#120a1e', '#4b2470');
        // estrellas
        g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 30; i++) if ((t * 3 + i) % 5 > .5) g.fillRect((i * 53) % VW, (i * 29) % 90, 1, 1);
        // huevo violeta cayendo, repetido
        const k = (t % 6) / 6;
        if (k < .25) {
            const f = k / .25, x = 260 - f * 110, y = -20 + f * 140;
            g.strokeStyle = 'rgba(192,76,255,.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 40, y - 50); g.lineTo(x, y); g.stroke();
            g.fillStyle = '#c04cff'; g.beginPath(); g.ellipse(x, y, 7, 9, -.6, 0, TAU); g.fill();
        }
        // suelo infectado
        g.fillStyle = '#2c1548'; g.fillRect(0, 140, VW, 60);
        pixels(g, 140, 200, ['#4b2470', '#c04cff', '#3a1d5c', '#ff7ae0'], 2, 160);
        // granja en ruinas
        g.fillStyle = '#1e1030'; g.fillRect(14, 104, 40, 37); g.beginPath(); g.moveTo(10, 105); g.lineTo(30, 86); g.lineTo(44, 98); g.lineTo(58, 105); g.fill();
        g.fillStyle = '#7a3aaa'; g.fillRect(24, 116, 4, 4); g.fillRect(40, 122, 4, 4);
        // huevo primordial agrietado en el centro
        const pul = 1 + Math.sin(t * 3) * .05;
        const glow = g.createRadialGradient(160, 132, 2, 160, 132, 70 * pul);
        glow.addColorStop(0, 'rgba(255,122,224,.7)'); glow.addColorStop(1, 'rgba(176,76,255,0)');
        g.fillStyle = glow; g.fillRect(0, 0, VW, VH);
        g.strokeStyle = '#2a2640'; g.lineWidth = 2.5;
        g.fillStyle = '#6a2a9a'; g.beginPath(); g.ellipse(160, 126, 20 * pul, 26 * pul, 0, 0, TAU); g.fill(); g.stroke();
        g.strokeStyle = '#ff7ae0'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 112); g.lineTo(158, 122); g.lineTo(153, 130); g.lineTo(162, 140); g.stroke();
        // burbujas de Plaga subiendo
        for (let i = 0; i < 14; i++) { const y = 150 - ((t * 20 + i * 23) % 120), x = 160 + Math.sin(t + i) * (14 + i * 3); g.fillStyle = i % 2 ? '#c04cff' : '#ff7ae0'; g.fillRect(Math.floor(x), Math.floor(y), 2, 2); }
        // patos zombi levantándose
        const rise = s => Math.max(0, Math.min(1, s));
        [['podrido', 70, 0], ['ahogado', 250, .8], ['chamuscado', 112, 1.6], ['fantasma', 214, 2.4]].forEach(([ty, x, d]) => {
            const r = rise(((t + d) % 6) / 1.5);
            g.save(); g.beginPath(); g.rect(0, 0, VW, 168); g.clip();
            zombie(g, ty, x, 168 - r * 20, t + d, x < 160 ? 1 : -1, .8, { xeye: false });
            g.restore();
        });
    }

    // ---------- 3. El Escuadrón Cuac ----------
    function escuadron(g, t) {
        sky(g, '#3a1650', '#e8763a');
        g.fillStyle = 'rgba(255,248,208,.9)'; g.beginPath(); g.arc(250, 120, 26, 0, TAU); g.fill();
        // cuartel
        g.strokeStyle = '#2a2640'; g.lineWidth = 2;
        g.fillStyle = '#5a6a4a'; g.beginPath(); g.moveTo(8, 150); g.lineTo(8, 108); g.quadraticCurveTo(50, 82, 92, 108); g.lineTo(92, 150); g.fill(); g.stroke();
        g.fillStyle = '#2a2640'; g.fillRect(40, 124, 20, 26);
        g.fillStyle = '#fffdf6'; g.fillRect(22, 96, 56, 12); g.strokeRect(22, 96, 56, 12);
        g.fillStyle = '#2a2640'; g.font = '5px "Press Start 2P"'; g.fillText('CUARTEL', 30, 105);
        // suelo
        g.fillStyle = '#4fa84f'; g.fillRect(0, 150, VW, 50);
        pixels(g, 150, 200, ['#3f983f', '#68c068'], 3, 90);
        g.fillStyle = '#2c1548'; g.fillRect(230, 150, 90, 50); pixels(g, 150, 200, ['#c04cff', '#4b2470'], 4, 20);
        // zombis acercándose por la derecha
        for (let i = 0; i < 3; i++) {
            const x = 318 - ((t * 9 + i * 24) % 60);
            zombie(g, ['podrido', 'chamuscado', 'electrico'][i], x, 164 + i * 9, t + i, -1, .7);
        }
        // los tres héroes disparando, escalonados
        const fire = Math.floor(t * 12) % 2 === 0;
        duck(g, 'bombona', 120, 160, -.05, t + 1, .78, { flash: fire, recoil: fire ? 2 : 0 });
        duck(g, 'zas', 186, 162, -.03, t + 2, .78, { flash: !fire });
        duck(g, 'cuac', 150, 182, -.04, t, .85, { flash: !fire, spin: t * 40, recoil: !fire ? 2 : 0 });
        // trazadoras
        g.strokeStyle = '#ffe27a'; g.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) { const x = 225 + ((t * 260 + i * 40) % 90), y = 156 + (i % 3) * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y); g.stroke(); }
    }

    // ---------- 4. Seis zonas, seis reyes ----------
    const ZONAS = [
        ['GRANJA', '#5cb85c', 'podrido'], ['VOLCÁN', '#a0673f', 'chamuscado'], ['PANTANO', '#6fb7c8', 'ahogado'],
        ['CAÑÓN', '#c89464', 'acorazado'], ['CENTRAL', '#c8c070', 'electrico'], ['NIEBLA', '#a8dcf0', 'fantasma'],
    ];
    function reyes(g, t) {
        g.fillStyle = '#120a1e'; g.fillRect(0, 0, VW, VH);
        const w = 100, h = 90;
        ZONAS.forEach(([n, c, ty], i) => {
            const x = 8 + (i % 3) * (w + 4), y = 8 + Math.floor(i / 3) * (h + 4);
            g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
            g.fillStyle = c; g.fillRect(x, y, w, h);
            // la Plaga cubre la zona
            g.fillStyle = 'rgba(60,20,100,.55)'; g.fillRect(x, y, w, h);
            for (let k = 0; k < 40; k++) { g.fillStyle = k % 3 ? '#4b2470' : '#c04cff'; g.fillRect(x + (k * 37 + i * 11) % w, y + 50 + (k * 23) % 40, 3, 3); }
            const last = i === 5;
            if (last) { const gl = g.createRadialGradient(x + 50, y + 56, 2, x + 50, y + 56, 60); gl.addColorStop(0, 'rgba(255,59,92,.55)'); gl.addColorStop(1, 'rgba(255,59,92,0)'); g.fillStyle = gl; g.fillRect(x, y, w, h); }
            zombie(g, ty, x + 50, y + 62, t + i, i % 2 ? -1 : 1, last ? 1.15 : .95, { boss: true });
            g.restore();
            g.strokeStyle = last ? '#ff3b5c' : '#2a2640'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
            g.fillStyle = 'rgba(18,10,30,.8)'; g.fillRect(x + 4, y + 4, 52, 11);
            g.fillStyle = '#fff'; g.font = '6px "Press Start 2P"'; g.fillText((i + 1) + '.' + n, x + 7, y + 12);
        });
    }

    const ESCENAS = { charca, plaga, escuadron, reyes };

    // ---------- montaje ----------
    const live = new Set();
    document.querySelectorAll('canvas.escena').forEach(cv => {
        const fn = ESCENAS[cv.dataset.escena]; if (!fn) return;
        cv._fn = fn;
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? live.add(cv) : live.delete(cv))).observe(cv);
        } else live.add(cv);
    });
    function frame(now) {
        const t = now / 1000, dpr = Math.min(2, devicePixelRatio || 1);
        live.forEach(cv => {
            const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
            if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
            const g = cv.getContext('2d');
            g.setTransform(w / VW, 0, 0, h / VH, 0, 0);
            g.lineJoin = 'round';
            cv._fn(g, t);
        });
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();
