/* ============================================================
   EXPLOPATOS — FONDO ANIMADO DEL MENÚ PRINCIPAL
   Los tres patos del Escuadrón Cuac de espaldas a una explosión
   gigante (los tipos duros no miran las explosiones), con patos
   zombi saliendo volando. Se dibuja a baja resolución y se escala
   sin suavizado para que quede pixelado como el juego.
   El dibujo de los patos es el mismo que en patos/js/patos.js.
   ============================================================ */
(() => {
    const host = document.querySelector('.world-bg');
    if (!host) return;
    const cv = document.createElement('canvas');
    cv.className = 'menu-fondo';
    host.prepend(cv);
    const ctx = cv.getContext('2d');
    // los patos van en otro canvas a resolución completa para que se vean nítidos
    const cvP = document.createElement('canvas');
    cvP.className = 'menu-fondo menu-patos';
    host.appendChild(cvP);
    const pctx = cvP.getContext('2d');
    let dpr = 1;

    const TAU = Math.PI * 2, PX = 3;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const DUCKS = {
        cuac:    { id: 'cuac',    body: '#ffd93d', belly: '#fff1a8', head: '#ffd93d', acc: '#e63946', accType: 'bandana' },
        bombona: { id: 'bombona', body: '#f4f4ec', belly: '#ffffff', head: '#f4f4ec', acc: '#3a7a3a', accType: 'casco' },
        zas:     { id: 'zas',     body: '#a0673f', belly: '#e8d2a8', head: '#2e8b57', acc: '#1c3a6e', accType: 'boina' },
    };

    let lw = 0, lh = 0, groundY = 0, ex = 0, ey = 0, ds = 1, anchor = .5;
    let skyline = [], specks = [], puffs = [], embers = [], debris = [], rings = [], tracers = [];
    let flash = 0, shake = 0, nextBoom = 0.4, t = 0, burstT = 0, firing = false;

    function resize() {
        lw = Math.ceil(innerWidth / PX); lh = Math.ceil(innerHeight / PX);
        cv.width = lw; cv.height = lh;
        dpr = Math.min(2, devicePixelRatio || 1);
        cvP.width = Math.round(innerWidth * dpr); cvP.height = Math.round(innerHeight * dpr);
        ds = Math.min((lh * .23) / 60, lw * .0044); // los patos miden ~60 unidades; en móvil manda el ancho
        // en escritorio el grupo va a la derecha, sin meterse debajo del menú (que acaba ~6vw + 400px)
        const grupo = (62 + 40) * ds * PX; // del centro al borde del pato de la izquierda, en px
        anchor = innerWidth > 900 ? Math.min(.74, Math.max(.64, (innerWidth * .06 + 420 + grupo) / innerWidth)) : .5;
        groundY = Math.round(lh * .8);
        ex = lw * anchor; ey = groundY - lh * .2;
        // ruinas en el horizonte
        skyline = [];
        for (let x = -10; x < lw + 10;) {
            const w = rand(8, 26), h = rand(10, lh * .22) * (Math.abs(x - ex) < lw * .12 ? .5 : 1);
            skyline.push({ x, w, h, broken: Math.random() < .6, tree: Math.random() < .25 });
            x += w + rand(0, 10);
        }
        specks = Array.from({ length: Math.floor(lw * (lh - groundY) / 40) }, () => ({
            x: Math.floor(rand(0, lw)), y: Math.floor(rand(groundY, lh)), c: pick(['#5a2a7a', '#7a3aaa', '#c04cff', '#2c1548'])
        }));
    }
    addEventListener('resize', resize); resize();

    // ---------- explosión ----------
    function puff(big) {
        const a = rand(-Math.PI, 0) + rand(-.3, .3), s = rand(10, big ? 90 : 30);
        puffs.push({ x: ex + rand(-6, 6), y: ey + rand(-4, 8), vx: Math.cos(a) * s * 1.3, vy: Math.sin(a) * s - rand(5, 25),
            r: rand(4, big ? 16 : 9), g: rand(4, 14), life: 0, max: rand(1.6, 3.2) });
    }
    function boom() {
        for (let i = 0; i < 70; i++) puff(true);
        for (let i = 0; i < 50; i++) { const a = rand(0, TAU), s = rand(20, 140); embers.push({ x: ex, y: ey, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rand(1, 2.5) }); }
        for (let i = 0; i < 8; i++) debris.push({ x: ex, y: ey, vx: rand(-120, 120), vy: rand(-170, -70), rot: rand(0, TAU), vr: rand(-8, 8), s: rand(1.5, 4), zombie: false, life: 4 });
        for (let i = 0; i < 2; i++) debris.push({ x: ex, y: ey, vx: rand(-90, 90) || 40, vy: rand(-190, -130), rot: 0, vr: rand(-6, 6), s: 1, zombie: true, life: 5 });
        rings.push({ r: 4, life: 1 });
        flash = 1; shake = 3;
    }

    function puffColor(k) { // k: 0 recién nacida → 1 humo
        if (k < .12) return '#fff8d0';
        if (k < .25) return '#ffd93d';
        if (k < .42) return '#ff9a2e';
        if (k < .58) return '#e63946';
        if (k < .75) return '#6a2a6a';
        return '#3a1d4c';
    }

    // ---------- pato (igual que en el juego) ----------
    function drawDuck(g, d, x, y, aim, tt, opt = {}) {
        const face = Math.cos(aim) < 0 ? -1 : 1;
        const bob = Math.sin(tt * 3) * 1;
        const stroke = '#2a2640';
        g.save(); g.translate(x, y); g.scale(ds, ds);
        g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, 18, 22, 5, 0, 0, TAU); g.fill();
        g.save(); g.translate(0, -bob); g.scale(face, 1);
        g.lineWidth = 3; g.strokeStyle = stroke; g.lineJoin = 'round';
        g.fillStyle = '#ee8130';
        g.beginPath(); g.ellipse(-6, 16 + bob, 6, 3, 0, 0, TAU); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(7, 16 + bob, 6, 3, 0, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = d.body;
        g.beginPath(); g.moveTo(-17, -2); g.lineTo(-27, -10); g.lineTo(-20, 6); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(0, 2, 20, 15, 0, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = d.belly; g.beginPath(); g.ellipse(4, 7, 12, 7, 0, 0, TAU); g.fill();
        g.fillStyle = d.body; g.beginPath(); g.ellipse(-4, 2, 10, 7, -.3, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = d.head; g.beginPath(); g.arc(9, -15, 12, 0, TAU); g.fill(); g.stroke();
        if (d.id === 'zas') { g.fillStyle = '#fff'; g.fillRect(1, -5, 16, 3); }
        g.fillStyle = '#ee8130'; g.beginPath(); g.ellipse(22, -12, 8, 4, .1, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(13, -18, 4, 0, TAU); g.fill();
        g.fillStyle = '#111'; g.beginPath(); g.arc(14, -18, 2.2, 0, TAU); g.fill();
        g.strokeStyle = '#111'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(8, -25); g.lineTo(18, -21); g.stroke();
        g.strokeStyle = stroke; g.lineWidth = 3;
        g.fillStyle = d.acc;
        if (d.accType === 'bandana') {
            g.fillRect(-2, -25, 22, 5); g.strokeRect(-2, -25, 22, 5);
            const fl = Math.sin(tt * 10) * 3;
            g.beginPath(); g.moveTo(-2, -23); g.lineTo(-13, -27 + fl); g.lineTo(-11, -20 + fl); g.closePath(); g.fill(); g.stroke();
        } else if (d.accType === 'casco') {
            g.beginPath(); g.arc(9, -19, 13, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
            g.fillRect(-6, -21, 30, 3);
        } else {
            g.beginPath(); g.ellipse(6, -26, 13, 5, -.25, 0, TAU); g.fill(); g.stroke();
            g.fillStyle = '#e63946'; g.beginPath(); g.arc(1, -30, 2.5, 0, TAU); g.fill();
        }
        g.restore();
        g.save(); g.translate(0, -bob + 2); g.rotate(aim); if (face < 0) g.scale(1, -1);
        g.translate(-(opt.recoil || 0), 0);
        g.lineWidth = 2.5; g.strokeStyle = stroke;
        if (d.id === 'cuac') {
            g.fillStyle = '#4a4a58'; g.fillRect(4, -6, 20, 12); g.strokeRect(4, -6, 20, 12);
            const sp = opt.spin || 0;
            for (let i = 0; i < 3; i++) { const o = Math.sin(sp + i * 2.1) * 3.5; g.fillStyle = i === 1 ? '#7a7a8a' : '#5a5a6a'; g.fillRect(24, -1.5 + o, 18, 3); }
            g.strokeRect(24, -5, 18, 10);
            g.fillStyle = '#ffd93d'; g.fillRect(8, 6, 8, 6);
        } else if (d.id === 'bombona') {
            g.fillStyle = '#6a4a2a'; g.fillRect(0, -4, 12, 8); g.strokeRect(0, -4, 12, 8);
            g.fillStyle = '#4a4a58'; g.fillRect(12, -6, 26, 12); g.strokeRect(12, -6, 26, 12);
            g.fillStyle = '#2a2a38'; g.fillRect(16, 6, 7, 10); g.strokeRect(16, 6, 7, 10);
            g.fillStyle = '#7a7a8a'; g.fillRect(38, -5, 4, 10);
        } else {
            g.fillStyle = '#2a2a38'; g.fillRect(4, -5, 22, 10); g.strokeRect(4, -5, 22, 10);
            g.fillStyle = '#58e0d0'; g.fillRect(8, -2, 10, 3);
            g.fillStyle = '#4a4a58'; g.fillRect(26, -2.5, 22, 5); g.strokeRect(26, -2.5, 22, 5);
            g.fillStyle = '#2a2a38'; g.fillRect(10, 5, 6, 11);
        }
        g.fillStyle = d.body; g.beginPath(); g.arc(10, 3, 5, 0, TAU); g.fill(); g.stroke();
        if (opt.flash) { g.fillStyle = '#fff6a0'; g.beginPath(); g.arc(50, 0, rand(7, 12), 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 0, 4, 0, TAU); g.fill(); }
        g.restore();
        g.restore();
    }

    // silueta de pato zombi saliendo despedido
    function drawZombie(g, x, y, rot, s) {
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(ds * .7 * s, ds * .7 * s);
        g.fillStyle = '#4a5a3a'; g.strokeStyle = '#1a1424'; g.lineWidth = 3;
        g.beginPath(); g.ellipse(0, 2, 18, 13, 0, 0, TAU); g.fill(); g.stroke();
        g.beginPath(); g.arc(9, -13, 10, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = '#8a6a3a'; g.beginPath(); g.ellipse(20, -10, 7, 3.5, 0, 0, TAU); g.fill(); g.stroke();
        g.strokeStyle = '#ff3a5a'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(9, -17); g.lineTo(15, -11); g.moveTo(15, -17); g.lineTo(9, -11); g.stroke();
        g.restore();
    }

    // ---------- bucle ----------
    let last = performance.now();
    function frame(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (!document.hidden) { update(dt); render(); }
        requestAnimationFrame(frame);
    }

    function update(dt) {
        t += dt;
        nextBoom -= dt;
        if (nextBoom <= 0) { boom(); nextBoom = reduce ? 9 : rand(3.2, 4.8); }
        if (Math.random() < dt * (reduce ? 8 : 22)) puff(false);
        if (Math.random() < dt * 14) embers.push({ x: ex + rand(-20, 20), y: ey + rand(-10, 10), vx: rand(-15, 15), vy: rand(-50, -20), life: rand(1.5, 3) });

        for (const p of puffs) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy = p.vy * .97 - 6 * dt; p.r += p.g * dt; }
        puffs = puffs.filter(p => p.life < p.max);
        for (const e of embers) { e.life -= dt; e.x += e.vx * dt + Math.sin(t * 3 + e.y) * 6 * dt; e.y += e.vy * dt; e.vy += 10 * dt; e.vx *= .99; }
        embers = embers.filter(e => e.life > 0);
        for (const d of debris) { d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 140 * dt; d.rot += d.vr * dt; }
        debris = debris.filter(d => d.life > 0 && d.y < lh + 20);
        for (const r of rings) { r.r += 160 * dt; r.life -= dt * .9; }
        rings = rings.filter(r => r.life > 0);

        // el Sargento Cuac suelta ráfagas a los zombis voladores
        burstT -= dt;
        if (burstT <= 0) { firing = !firing; burstT = firing ? rand(.6, 1.2) : rand(1, 2.2); }
        if (firing && Math.random() < dt * 25) {
            const a = -.55 + rand(-.08, .08), sx = cuacPos().x + Math.cos(-.55) * 46 * ds, sy = cuacPos().y + Math.sin(-.55) * 46 * ds;
            tracers.push({ x: sx, y: sy, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, life: .6 });
        }
        for (const b of tracers) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; }
        tracers = tracers.filter(b => b.life > 0);

        flash = Math.max(0, flash - dt * 2.5);
        shake = Math.max(0, shake - dt * 6);
    }

    const cuacPos = () => ({ x: ex + 4 * ds, y: groundY + 6 * ds });

    function render() {
        const sx = shake ? rand(-shake, shake) : 0, sy = shake ? rand(-shake, shake) : 0;
        ctx.setTransform(1, 0, 0, 1, Math.round(sx), Math.round(sy));
        // cielo
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, '#120a1e'); sky.addColorStop(.45, '#3a1650'); sky.addColorStop(.8, '#8a2a4a'); sky.addColorStop(1, '#e8763a');
        ctx.fillStyle = sky; ctx.fillRect(-5, -5, lw + 10, groundY + 5);
        // estrellas
        ctx.fillStyle = 'rgba(255,255,255,.6)';
        for (let i = 0; i < 40; i++) { const x = (i * 97.3) % lw, y = (i * 53.7) % (groundY * .4); if ((t * 2 + i) % 7 > .4) ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1); }

        // resplandor de la explosión
        const pulse = 1 + Math.sin(t * 6) * .03 + flash * .25;
        const gl = ctx.createRadialGradient(ex, ey, 2, ex, ey, lh * .75 * pulse);
        gl.addColorStop(0, 'rgba(255,248,208,.95)'); gl.addColorStop(.12, 'rgba(255,200,80,.8)'); gl.addColorStop(.35, 'rgba(230,80,60,.45)'); gl.addColorStop(1, 'rgba(120,30,120,0)');
        ctx.fillStyle = gl; ctx.fillRect(-5, -5, lw + 10, lh + 10);

        // ruinas recortadas contra la explosión
        for (const s of skyline) {
            const base = groundY + 1;
            ctx.fillStyle = '#1e1030';
            if (s.tree) {
                ctx.fillRect(Math.floor(s.x + s.w / 2), base - s.h * .7, 2, s.h * .7);
                ctx.fillRect(Math.floor(s.x + s.w / 2) - 4, Math.floor(base - s.h * .55), 4, 1);
                ctx.fillRect(Math.floor(s.x + s.w / 2) + 2, Math.floor(base - s.h * .45), 4, 1);
            } else {
                ctx.beginPath(); ctx.moveTo(s.x, base); ctx.lineTo(s.x, base - s.h);
                if (s.broken) { ctx.lineTo(s.x + s.w * .4, base - s.h * .75); ctx.lineTo(s.x + s.w * .7, base - s.h * .9); }
                ctx.lineTo(s.x + s.w, base - s.h * (s.broken ? .6 : 1)); ctx.lineTo(s.x + s.w, base); ctx.fill();
                // ventanas iluminadas de violeta (la Plaga)
                ctx.fillStyle = '#7a3aaa';
                for (let wy = base - s.h + 4; wy < base - 3; wy += 6) for (let wx = s.x + 2; wx < s.x + s.w - 2; wx += 5) if (((wx * 7 + wy * 3) | 0) % 5 === 0) ctx.fillRect(Math.floor(wx), Math.floor(wy), 2, 2);
            }
        }

        // anillos de onda expansiva
        for (const r of rings) {
            ctx.strokeStyle = `rgba(255,230,160,${r.life * .8})`; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(ex, groundY - 2, r.r * 1.6, r.r * .35, 0, Math.PI, TAU); ctx.stroke();
        }

        // bola de fuego / hongo
        for (const p of puffs) {
            const k = p.life / p.max;
            ctx.globalAlpha = k > .8 ? (1 - k) * 5 : 1;
            ctx.fillStyle = puffColor(k);
            ctx.beginPath(); ctx.arc(Math.round(p.x), Math.round(p.y), Math.max(1, p.r), 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // núcleo
        ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(ex, ey, (6 + Math.sin(t * 9) * 1.5 + flash * 8) * (lh / 260), 0, TAU); ctx.fill();

        // escombros y zombis despedidos
        for (const d of debris) {
            if (d.zombie) drawZombie(ctx, d.x, d.y, d.rot, 1);
            else { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot); ctx.fillStyle = '#2a1a30'; ctx.fillRect(-d.s, -d.s / 2, d.s * 2, d.s); ctx.restore(); }
        }

        // suelo infectado
        const gg = ctx.createLinearGradient(0, groundY, 0, lh);
        gg.addColorStop(0, '#3a1d4c'); gg.addColorStop(1, '#160b22');
        ctx.fillStyle = gg; ctx.fillRect(-5, groundY, lw + 10, lh - groundY + 5);
        for (const s of specks) { ctx.fillStyle = s.c; ctx.fillRect(s.x, s.y, 1, 1); }
        // luz de la explosión sobre el suelo
        const gl2 = ctx.createRadialGradient(ex, groundY, 2, ex, groundY, lw * .35);
        gl2.addColorStop(0, 'rgba(255,170,80,.45)'); gl2.addColorStop(1, 'rgba(255,120,60,0)');
        ctx.fillStyle = gl2; ctx.fillRect(-5, groundY, lw + 10, lh - groundY + 5);
        ctx.fillStyle = 'rgba(255,200,120,.5)'; ctx.fillRect(-5, groundY, lw + 10, 1);

        // ascuas
        for (const e of embers) { ctx.fillStyle = e.life > 1 ? '#ffd93d' : '#ff7a3a'; ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1); }

        // trazadoras
        ctx.lineCap = 'round';
        for (const b of tracers) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.x - b.vx * .03, b.y - b.vy * .03); ctx.lineTo(b.x, b.y); ctx.stroke(); }


        // destello
        if (flash > 0) { ctx.fillStyle = `rgba(255,240,200,${flash * .45})`; ctx.fillRect(-5, -5, lw + 10, lh + 10); }
        // viñeta
        const vg = ctx.createRadialGradient(lw / 2, lh / 2, lh * .3, lw / 2, lh / 2, lw * .75);
        vg.addColorStop(0, 'rgba(18,10,30,0)'); vg.addColorStop(1, 'rgba(18,10,30,.7)');
        ctx.fillStyle = vg; ctx.fillRect(-5, -5, lw + 10, lh + 10);

        // los tres patos, de espaldas a la explosión, con luz de contorno (canvas nítido)
        const k = PX * dpr;
        pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, cvP.width, cvP.height);
        pctx.setTransform(k, 0, 0, k, Math.round(sx) * k, Math.round(sy) * k);
        pctx.shadowColor = 'rgba(255,170,60,.9)'; pctx.shadowBlur = 10 * dpr;
        const gap = 62 * ds, c = cuacPos();
        drawDuck(pctx, DUCKS.bombona, c.x - gap, c.y + 4 * ds, Math.PI + .15, t + 1);
        drawDuck(pctx, DUCKS.zas, c.x + gap, c.y + 4 * ds, .2, t + 2);
        drawDuck(pctx, DUCKS.cuac, c.x, c.y, -.55, t, { recoil: firing ? Math.random() * 3 : 0, spin: firing ? t * 40 : 0, flash: firing && Math.random() < .6 });
        pctx.shadowBlur = 0;
        if (flash > 0) { pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.globalCompositeOperation = 'source-atop'; pctx.fillStyle = `rgba(255,240,200,${flash * .35})`; pctx.fillRect(0, 0, cvP.width, cvP.height); pctx.globalCompositeOperation = 'source-over'; }
    }

    requestAnimationFrame(frame);
})();
