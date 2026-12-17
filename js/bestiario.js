/* ============================================================
   EXPLOPATOS — LOS PATOS (bestiario.html)
   Fichas del Escuadrón Cuac y de los patos zombi. Los números
   salen del juego: héroes de js/patos-arte.js (copia de DUCKS) y
   zombis de TYPES / ZONES en patos/js/patos.js (valores base de la
   zona 1; en zonas posteriores los zombis tienen más vida).
   ============================================================ */
(() => {
    const A = window.PatosArte;
    if (!A) return;
    const { drawDuck, drawZombieDuck, TAU } = A;

    // ---------- datos ----------
    const HEROES = A.DUCKS.map(d => ({
        key: d.id, hero: true, d,
        name: d.n, hp: d.hp,
        kind: 'ESCUADRÓN CUAC', sub: d.gun,
        desc: {
            cuac: 'Líder del escuadrón. Nunca suelta su minigun, ni para dormir. Lleva la bandana de su primera misión.',
            bombona: 'Experta en demoliciones. Lo arregla todo con perdigones y huevos-granada del tamaño de un melón.',
            zas: 'El más joven y el más rápido. Esquiva tanto que los zombis creen que hay tres como él.',
        }[d.id],
        bars: [
            ['VIDA', d.hp, 120, d.hp],
            ['DAÑO/SEG', d.rate * d.dmg * d.pellets, 160, Math.round(d.rate * d.dmg * d.pellets)],
            ['CADENCIA', d.rate, 15, d.rate + '/s'],
            ['AGILIDAD', 1 / d.dashCd, 1 / .6, d.dashCd + 's'],
            ['HUEVOS', d.eggs, 3, d.eggs],
        ],
        factsTitle: 'ARMA Y ESTILO',
        facts: [
            `<strong>${d.gun}:</strong> ${d.pellets > 1 ? d.pellets + ' perdigones por disparo' : d.pierce ? 'balas que atraviesan ' + d.pierce + ' enemigos' : 'una lluvia de balas sin fin'}.`,
            `<strong>Recalienta</strong> tras unos ${(1 / d.heat / d.rate).toFixed(1)} s de fuego seguido.`,
            `<strong>Huevo-granada:</strong> radio ${d.eggR} y limpia el suelo donde explota.`,
            `<strong>Esquiva</strong> cada ${d.dashCd} s (con ESPACIO).`,
        ],
    }));

    const ZONAS = ['GRANJA ABANDONADA', 'VOLCÁN BRASA', 'PANTANO NEGRO', 'CAÑÓN PIEDRAVIEJA', 'CENTRAL CHISPA', 'NIEBLA ETERNA'];
    const ZBG = ['#5cb85c', '#a0673f', '#6fb7c8', '#c89464', '#c8c070', '#a8dcf0'];
    const Z = [
        { key: 'podrido', name: 'PATO PODRIDO', hp: 30, sp: 95, dmg: 10, bread: 2, king: 'REY PODRIDO',
          hab: 'Vienen en horda y se levantan una vez después de caer.',
          desc: 'Los primeros en caer ante la Plaga. Les crecen setas en la cabeza y siempre van rodeados de moscas.',
          tip: 'Cuando se levanten, remátalos rápido antes de que te rodeen.' },
        { key: 'chamuscado', name: 'PATO CHAMUSCADO', hp: 22, sp: 150, dmg: 8, bread: 2, king: 'PATO INFERNAL',
          hab: 'Corren muy rápido y dejan un rastro de fuego.',
          desc: 'Se bañaron en la lava del volcán y ahora tienen una cresta de fuego que nunca se apaga.',
          tip: 'No pises sus llamas: dispárales antes de que se acerquen.' },
        { key: 'ahogado', name: 'PATO AHOGADO', hp: 30, sp: 65, dmg: 8, bread: 3, king: 'CAPITÁN AHOGADO',
          hab: 'Escupen burbujas de agua podrida que te ralentizan.',
          desc: 'Salieron del fondo del pantano con las gafas de buceo rotas. Prefieren atacar desde lejos.',
          tip: 'Muévete sin parar y en zigzag para que las burbujas no te frenen.' },
        { key: 'acorazado', name: 'PATO ACORAZADO', hp: 100, sp: 48, dmg: 20, bread: 6, king: 'PATO COLOSO',
          hab: 'Enormes y duros. Se preparan y embisten en línea recta.',
          desc: 'La Plaga les cubrió el cuerpo de piedra. Lentos, pero un solo golpe duele de verdad.',
          tip: 'Cuando brillen en rojo, ¡apártate! Si chocan contra una roca se quedan aturdidos.' },
        { key: 'electrico', name: 'PATO ELÉCTRICO', hp: 26, sp: 70, dmg: 12, bread: 3, king: 'PATO TORMENTA',
          hab: 'Se mueven a saltos relámpago. Esquívalos en el último segundo.',
          desc: 'Picotearon los cables de la central y ahora chisporrotean. Nunca sabes dónde aparecerán.',
          tip: 'Espera a que salten y esquiva justo a tiempo.' },
        { key: 'fantasma', name: 'PATO FANTASMA', hp: 36, sp: 110, dmg: 9, bread: 3, king: 'PATO PRIMORDIAL',
          hab: 'Te rodean lanzando plumas cortantes y a ratos se vuelven intangibles.',
          desc: 'Los más antiguos de la Plaga. Flotan en la Niebla Eterna, donde espera el Pato Primordial.',
          tip: 'Dispara solo cuando sean sólidos y no dejes que te rodeen.' },
    ].map((z, i) => ({
        ...z, zombi: true, zone: i,
        kind: 'ZONA ' + (i + 1), sub: ZONAS[i],
        bars: [
            ['VIDA', z.hp, 100, z.hp],
            ['VELOCIDAD', z.sp, 150, z.sp],
            ['DAÑO', z.dmg, 20, z.dmg],
            ['PAN', z.bread, 6, z.bread],
        ],
        factsTitle: 'CÓMO SOBREVIVIR',
        facts: [
            `<strong>Habilidad:</strong> ${z.hab}`,
            `<strong>Consejo:</strong> ${z.tip}`,
            `<strong>Su rey:</strong> ${z.king}, que despierta al destruir todos los Nidos Zombi de ${ZONAS[i].toLowerCase()}.`,
        ],
    }));

    const ALL = [...HEROES, ...Z];

    // ---------- lista ----------
    const list = document.getElementById('best-list');
    const thumbs = [];
    function addGroup(title, items) {
        const h = document.createElement('div'); h.className = 'best-group'; h.textContent = title; list.appendChild(h);
        items.forEach(it => {
            const el = document.createElement('div');
            el.className = 'best-item' + (it.zombi ? ' zombi' : '');
            el.tabIndex = 0;
            el.innerHTML = `<canvas width="92" height="80"></canvas><div>${it.name.charAt(0) + it.name.slice(1).toLowerCase()}<small>${it.hero ? it.sub : 'Zona ' + (it.zone + 1)}</small></div>`;
            el.addEventListener('click', () => select(ALL.indexOf(it), true));
            list.appendChild(el);
            it.el = el;
            thumbs.push({ cv: el.querySelector('canvas'), it });
        });
    }
    addGroup('ESCUADRÓN CUAC', HEROES);
    addGroup('PATOS ZOMBI', Z);

    // ---------- carta ----------
    const card = document.getElementById('card');
    const $ = id => document.getElementById(id);
    let cur = 0;
    function select(i, sound) {
        cur = (i + ALL.length) % ALL.length;
        const it = ALL[cur];
        ALL.forEach(x => x.el.classList.toggle('selected', x === it));
        card.classList.remove('flipped');
        card.classList.toggle('zombi-card', !!it.zombi);
        $('f-name').textContent = $('b-name').textContent = it.name;
        $('f-hp').textContent = $('b-hp').textContent = 'PS ' + it.hp;
        $('f-kind').textContent = it.kind; $('f-sub').textContent = it.sub;
        $('b-desc').textContent = it.desc;
        $('b-bars').innerHTML = it.bars.map(([n, v, max, label]) =>
            `<div class="bar">${n}<div><i style="width:${Math.min(100, v / max * 100)}%"></i></div><span>${label}</span></div>`).join('');
        $('b-facts-title').textContent = it.factsTitle;
        $('b-facts').innerHTML = it.facts.map(f => `<li>${f}</li>`).join('');
        if (sound && window.playClickSound) playClickSound();
    }
    card.addEventListener('click', () => { card.classList.toggle('flipped'); if (window.playFlipSound) playFlipSound(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); select(cur + 1, true); }
        else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); select(cur - 1, true); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
    });

    // ---------- dibujo ----------
    function bg(g, w, h, it) {
        const c = it.hero ? '#7ec4e8' : ZBG[it.zone];
        const s = g.createLinearGradient(0, 0, 0, h);
        if (it.hero) { s.addColorStop(0, '#3a1650'); s.addColorStop(1, '#e8763a'); }
        else { s.addColorStop(0, '#120a1e'); s.addColorStop(1, '#4b2470'); }
        g.fillStyle = s; g.fillRect(0, 0, w, h);
        g.fillStyle = it.hero ? '#4fa84f' : c; g.fillRect(0, h * .72, w, h * .28);
        if (!it.hero) { g.fillStyle = 'rgba(60,20,100,.55)'; g.fillRect(0, h * .72, w, h * .28); }
        for (let i = 0; i < 40; i++) {
            g.fillStyle = it.hero ? (i % 2 ? '#3f983f' : '#68c068') : (i % 3 ? '#4b2470' : '#c04cff');
            g.fillRect((i * 37.3) % w, h * .72 + (i * 17.1) % (h * .28), 3, 3);
        }
    }
    function drawIt(g, w, h, it, t, big) {
        g.save();
        if (big) bg(g, w, h, it);
        const s = big ? Math.min(w, h) / 105 : Math.min(w, h) / 52;
        g.translate(w / 2 - (big && it.hero ? 8 * s : 0), h * (big ? .7 : .62)); g.scale(s, s);
        g.lineJoin = 'round';
        if (it.hero) {
            const fire = big && Math.floor(t * 2) % 3 === 0;
            drawDuck(g, it.d, 0, 0, big ? Math.sin(t) * .15 : 0, t, false, { flash: fire && Math.floor(t * 14) % 2 === 0, spin: fire ? t * 40 : 0 });
        } else {
            drawZombieDuck(g, it.key, t, 1, {});
        }
        g.restore();
    }
    const art = $('f-art');
    function frame(now) {
        const t = now / 1000, dpr = Math.min(2, devicePixelRatio || 1);
        const w = Math.round(art.clientWidth * dpr), h = Math.round(art.clientHeight * dpr);
        if (w && h) {
            if (art.width !== w || art.height !== h) { art.width = w; art.height = h; }
            const g = art.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
            drawIt(g, w, h, ALL[cur], t, true);
        }
        thumbs.forEach(({ cv, it }) => {
            const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
            drawIt(g, cv.width, cv.height, it, it.el.classList.contains('selected') ? t : 0, false);
        });
        requestAnimationFrame(frame);
    }

    select(0, false);
    requestAnimationFrame(frame);
})();
