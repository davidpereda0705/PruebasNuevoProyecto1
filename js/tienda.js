/* ============================================================
   EXPLOPATOS — TIENDA (tienda.html)
   9 patos en 3x3: los 3 primeros son gratis y los otros 6 se
   desbloquean con plumas de oro. Las plumas se ganan al terminar
   cada partida en el juego (1 por cada 20 puntos).
   Los datos se guardan en el navegador (explopatos_tienda_v1) y
   los lee también el juego (patos/js/patos.js) para dejarte elegir
   los patos que hayas comprado.
   ============================================================ */
(() => {
    const A = window.PatosArte;
    if (!A) return;
    const { ALL_DUCKS: DUCKS, drawDuck, TAU } = A;

    // ---------- datos guardados ----------
    const SHOP_KEY = 'explopatos_tienda_v1', PTS_PLUMA = 20;
    function loadShop() {
        let s = null; try { s = JSON.parse(localStorage.getItem(SHOP_KEY)); } catch (e) {}
        if (!s || typeof s !== 'object') s = {};
        s.plumas = Math.max(0, Math.floor(+s.plumas || 0));
        s.owned = Array.isArray(s.owned) ? s.owned : [];
        return s;
    }
    const saveShop = s => localStorage.setItem(SHOP_KEY, JSON.stringify(s));
    let shop = loadShop();
    const owned = d => !d.price || shop.owned.includes(d.id);

    // ---------- utilidades ----------
    const $ = id => document.getElementById(id);
    const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const rand = (a, b) => a + Math.random() * (b - a);
    const snd = (name, ...a) => { if (typeof window[name] === 'function') window[name](...a); };
    const beep = (f, d, type, v) => snd('playBeep', f, d, type, v);
    const FEATHER = (s = 18) => `<svg class="fsvg" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M20.5 2.5C13 3 7.5 8 6.5 15l-3 6.5 2 1 3-6c7-1.2 11.5-6.5 12-14z" fill="#ffd23f" stroke="#2a2640" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 16.5C11.5 12 14.5 8.5 18.5 5.5" stroke="#c8901a" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
    // color de cada pato para su tarjeta
    const COL = { cuac: '#ffd93d', bombona: '#6cc070', zas: '#58e0d0', remo: '#4a90e2', kira: '#e63946', chispas: '#3fe0c8', plumon: '#8aa84a', kid: '#e08a3a', dorado: '#ffc800' };

    $('t-wico').innerHTML = FEATHER(40);
    $('t-help').innerHTML = `Ganas ${FEATHER(16)} <b>1 pluma de oro por cada ${PTS_PLUMA} puntos</b> al terminar cada partida. Los patos que compres aparecen al elegir pato en el juego.`;

    // ---------- tarjetas ----------
    const grid = $('t-grid');
    const cards = DUCKS.map((d, i) => {
        const el = document.createElement('div');
        el.className = 't-card';
        el.style.setProperty('--c', COL[d.id] || '#7a5ad8');
        el.innerHTML = `${d.price ? '' : '<span class="t-ribbon">GRATIS</span>'}
            <div class="t-art"><canvas width="260" height="110"></canvas></div>
            <div class="t-name">${d.n}</div>
            <div class="t-gun">${d.gun}</div>
            <div class="t-foot"></div>`;
        el.addEventListener('mouseenter', () => select(i, true));
        el.addEventListener('click', () => { if (sel === i) buy(); else select(i, true); });
        grid.appendChild(el);
        return el;
    });

    function paint() {
        cards.forEach((el, i) => {
            const d = DUCKS[i], own = owned(d), poor = !own && shop.plumas < d.price;
            el.classList.toggle('owned', own);
            el.classList.toggle('locked', !own);
            el.classList.toggle('poor', poor);
            el.querySelector('.t-foot').innerHTML = !d.price ? '<span class="tf free">✓ EN TU ESCUADRÓN</span>'
                : own ? '<span class="tf mine">★ ¡YA ES TUYO!</span>'
                : `<span class="tf price">🔒 ${FEATHER(15)} ${fmt(d.price)}</span>`;
        });
        $('t-plumas').dataset.v = shop.plumas;
    }

    // ---------- ficha de la derecha ----------
    let sel = 0;
    function select(i, sound) {
        i = (i + DUCKS.length) % DUCKS.length;
        if (sound && i !== sel) beep(440, .04, 'square', .05);
        sel = i;
        cards.forEach((el, k) => el.classList.toggle('sel', k === sel));
        detail();
    }
    function detail() {
        const d = DUCKS[sel], own = owned(d), poor = !own && shop.plumas < d.price;
        const det = $('t-detail');
        det.style.setProperty('--c', COL[d.id] || '#7a5ad8');
        det.classList.toggle('locked', !own);
        $('td-tag').textContent = !d.price ? 'GRATIS' : own ? 'DESBLOQUEADO' : 'SE VENDE';
        $('td-tag').className = 'xp-tag ' + (!d.price ? 'green' : own ? 'fire' : 'red');
        $('td-name').textContent = d.n;
        $('td-gun').textContent = d.gun;
        $('td-desc').textContent = d.desc;
        const dps = d.rate * d.dmg * d.pellets;
        $('td-bars').innerHTML = [
            ['VIDA', d.hp, 170, d.hp],
            ['DAÑO/SEG', dps, 170, Math.round(dps)],
            ['CADENCIA', d.rate, 17, d.rate + '/s'],
            ['AGILIDAD', 1 / d.dashCd, 1 / .45, d.dashCd + 's'],
            ['HUEVOS', d.eggs, 4, d.eggs],
        ].map(([n, v, max, label]) => `<div class="bar">${n}<div><i style="width:${Math.min(100, v / max * 100)}%"></i></div><span>${label}</span></div>`).join('');
        const btn = $('td-buy');
        btn.className = 'td-buy ' + (own ? 'have' : poor ? 'poor' : 'can');
        btn.innerHTML = !d.price ? '✓ GRATIS · YA ES TUYO'
            : own ? '★ YA ESTÁ EN TU ESCUADRÓN'
            : `COMPRAR · ${FEATHER(20)} ${fmt(d.price)}`;
        $('td-note').innerHTML = own ? 'Elígelo al empezar una partida.'
            : poor ? `Te faltan <b>${fmt(d.price - shop.plumas)}</b> plumas. ¡Juega para conseguirlas!`
            : 'ENTER o CLIC para comprarlo';
    }

    // ---------- comprar ----------
    function nope(el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
    function buy() {
        const d = DUCKS[sel], el = cards[sel];
        if (owned(d)) { nope(el); beep(330, .08, 'square', .04); return; }
        if (shop.plumas < d.price) {
            nope(el); nope($('td-buy')); nope($('t-wallet'));
            beep(150, .25, 'sawtooth', .05);
            return;
        }
        shop = loadShop(); // por si el juego sumó plumas en otra pestaña
        if (shop.plumas < d.price) { paint(); detail(); return; }
        shop.plumas -= d.price;
        if (!shop.owned.includes(d.id)) shop.owned.push(d.id);
        saveShop(shop);
        paint(); detail();
        celebrate(el, COL[d.id], d);
    }
    function celebrate(el, color, d) {
        // confeti del color del pato
        for (let k = 0; k < 26; k++) {
            const s = document.createElement('i'); s.className = 't-confetti';
            s.style.cssText = `--c:${k % 3 ? color : '#ffd23f'};--x:${rand(-170, 170)}px;--y:${rand(-170, -40)}px;--r:${rand(-400, 400)}deg;left:${rand(20, 80)}%;top:40%`;
            el.appendChild(s); setTimeout(() => s.remove(), 1000);
        }
        el.classList.remove('unlock'); void el.offsetWidth; el.classList.add('unlock');
        // monedero
        const w = $('t-wallet'), m = document.createElement('span');
        m.className = 't-minus'; m.textContent = '-' + fmt(d.price);
        w.appendChild(m); setTimeout(() => m.remove(), 1000);
        w.classList.remove('pay'); void w.offsetWidth; w.classList.add('pay');
        // cartel
        const b = $('t-banner');
        b.innerHTML = `¡${d.n}<br><small>SE UNE AL ESCUADRÓN!</small>`;
        b.style.setProperty('--c', color);
        b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
        // fanfarria
        [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => beep(f, .12, 'square', .05), k * 90));
        const fl = document.querySelector('.flash-overlay');
        if (fl) { fl.classList.add('active'); setTimeout(() => fl.classList.remove('active'), 60); }
        cel = { i: sel, t: 1.4 };
    }

    // ---------- teclado ----------
    document.addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if (k === 'arrowright' || k === 'd') { e.preventDefault(); select(sel % 3 === 2 ? sel - 2 : sel + 1, true); }
        else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); select(sel % 3 === 0 ? sel + 2 : sel - 1, true); }
        else if (k === 'arrowdown' || k === 's') { e.preventDefault(); select(sel + 3, true); }
        else if (k === 'arrowup' || k === 'w') { e.preventDefault(); select(sel - 3, true); }
        else if (k === 'enter' || k === ' ') { e.preventDefault(); buy(); }
        else if (k === 'escape' || k === 'backspace') { e.preventDefault(); location.href = 'index.html'; }
    });
    $('td-buy').addEventListener('click', buy);
    // si vuelves a esta pestaña después de jugar, recarga las plumas
    window.addEventListener('focus', () => { shop = loadShop(); paint(); detail(); });

    // ---------- dibujo ----------
    let cel = null, shown = shop.plumas, shots = [];
    function bg(g, w, h, color, dark) {
        const s = g.createLinearGradient(0, 0, 0, h);
        s.addColorStop(0, dark ? '#1e1430' : '#3a1650'); s.addColorStop(1, dark ? '#3b2a52' : color);
        g.fillStyle = s; g.fillRect(0, 0, w, h);
        // rayos de fondo
        g.save(); g.translate(w / 2, h * .62); g.globalAlpha = dark ? .06 : .14; g.fillStyle = '#fff';
        for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, -w * .13); g.lineTo(w, w * .13); g.closePath(); g.fill(); }
        g.restore();
        g.fillStyle = dark ? '#2a2040' : 'rgba(42,38,64,.35)'; g.fillRect(0, h * .8, w, h * .2);
    }
    function frame(now) {
        const t = now / 1000, dpr = Math.min(2, devicePixelRatio || 1);
        // tarjetas
        cards.forEach((el, i) => {
            const cv = el.querySelector('canvas'), d = DUCKS[i], own = owned(d), on = i === sel;
            const g = cv.getContext('2d'), w = cv.width, h = cv.height;
            g.setTransform(1, 0, 0, 1, 0, 0);
            bg(g, w, h, COL[d.id], false);
            const s = h / 62, jump = cel && cel.i === i ? Math.abs(Math.sin(cel.t * 7)) * 10 * cel.t : 0;
            g.translate(w / 2 - 10 * s, h * .7 - jump); g.scale(s, s);
            const fire = on && own && Math.floor(t * 2) % 3 === 0;
            drawDuck(g, d, 0, 0, on ? Math.sin(t * 2) * .2 : -.15, on ? t : t * .3, on && !fire, { spin: fire ? t * 40 : 0, flash: fire && Math.floor(t * 14) % 2 === 0 });
        });
        // ficha grande, con el pato disparando
        const art = $('td-art'), d = DUCKS[sel], own = owned(d);
        const w = Math.round(art.clientWidth * dpr), h = Math.round(art.clientHeight * dpr);
        if (w && h) {
            if (art.width !== w || art.height !== h) { art.width = w; art.height = h; }
            const g = art.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
            bg(g, w, h, COL[d.id], false);
            const s = Math.min(w / 120, h / 70), ox = w * .34, oy = h * .68;
            const firing = Math.floor(t * 1.5) % 2 === 0;
            // balas del color de su arma
            if (firing && Math.random() < .35 * (d.rate / 8 + .3)) {
                for (let k = 0; k < Math.min(d.pellets, 5); k++) shots.push({ x: ox + 52 * s, y: oy - 2 * s + rand(-1, 1) * d.spread * 60 * s, vy: rand(-1, 1) * d.spread * 300 * s, life: (d.life || .7) * .9 });
            }
            shots = shots.filter(b => (b.life -= 1 / 60) > 0);
            g.strokeStyle = d.bc || '#ffe27a'; g.lineWidth = 3 * s / 2; g.lineCap = 'round';
            shots.forEach(b => { b.x += 14 * s; b.y += b.vy / 60; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - 7 * s, b.y); g.stroke(); });
            g.save(); g.translate(ox, oy); g.scale(s, s);
            drawDuck(g, d, 0, 0, Math.sin(t * 1.3) * .08, t, false, { spin: firing ? t * 40 : 0, flash: firing && Math.floor(t * 14) % 2 === 0, recoil: firing ? Math.random() * 2 : 0 });
            g.restore();
            if (!own) { // candado encima si aún no es tuyo
                g.fillStyle = 'rgba(18,10,30,.35)'; g.fillRect(0, 0, w, h);
                g.font = `${Math.round(26 * dpr)}px serif`; g.textAlign = 'right'; g.textBaseline = 'top';
                g.fillText('🔒', w - 10 * dpr, 10 * dpr);
            }
        }
        if (cel && (cel.t -= 1 / 60) <= 0) cel = null;
        // monedero que baja poco a poco
        if (shown !== shop.plumas) {
            shown = shown > shop.plumas ? Math.max(shop.plumas, shown - Math.ceil((shown - shop.plumas) / 8)) : shop.plumas;
        }
        $('t-plumas').textContent = fmt(shown);
        requestAnimationFrame(frame);
    }

    paint();
    select(DUCKS.findIndex(d => !owned(d) && shop.plumas >= d.price) >= 0 ? DUCKS.findIndex(d => !owned(d) && shop.plumas >= d.price) : 0, false);
    requestAnimationFrame(frame);
})();
