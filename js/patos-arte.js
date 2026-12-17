/* ============================================================
   EXPLOPATOS — DIBUJOS COMPARTIDOS PARA LAS PÁGINAS DEL MENÚ
   Copia de los dibujos de patos/js/patos.js (drawDuck y
   drawZombieDuck) para que Historia y Los Patos usen exactamente
   el mismo arte que el juego. Si cambias el arte en el juego,
   copia aquí la nueva versión.
   ============================================================ */
window.PatosArte = (() => {
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const DUCKS = [
  { id: 'cuac', n: 'SARGENTO CUAC', gun: 'Minigun Cuac-9000', desc: 'Cadencia brutal. Se calienta rápido. Más vida.',
    body: '#ffd93d', belly: '#fff1a8', head: '#ffd93d', acc: '#e63946', accType: 'bandana',
    hp: 120, rate: 15, dmg: 6, pellets: 1, spread: .13, bspeed: 950, pierce: 0, heat: .045, dashCd: 1.1, eggs: 3, eggR: 110,
    st: [5, 2, 4, 2] },
  { id: 'bombona', n: 'PATA BOMBONA', gun: 'Metralleta de Perdigones', desc: 'Ráfagas de 5 perdigones. Huevos enormes.',
    body: '#f4f4ec', belly: '#ffffff', head: '#f4f4ec', acc: '#3a7a3a', accType: 'casco',
    hp: 100, rate: 4.5, dmg: 7, pellets: 5, spread: .32, bspeed: 820, pierce: 0, heat: .11, dashCd: 1.1, eggs: 3, eggR: 150,
    st: [2, 5, 3, 3] },
  { id: 'zas', n: 'PATITO ZAS', gun: 'Subfusil Perforador', desc: 'Sus balas atraviesan. Esquiva casi sin parar.',
    body: '#a0673f', belly: '#e8d2a8', head: '#2e8b57', acc: '#1c3a6e', accType: 'boina',
    hp: 90, rate: 9, dmg: 10, pellets: 1, spread: .04, bspeed: 1150, pierce: 2, heat: .07, dashCd: .6, eggs: 2, eggR: 110,
    st: [3, 3, 2, 5] },
];
const ZSKIN = {
  podrido:   { body: '#8aa872', belly: '#c6d6a4', head: '#7f9e68' },
  chamuscado: { body: '#a8785c', belly: '#d6b394', head: '#94664c' },
  ahogado:   { body: '#7f9cb2', belly: '#bfd0dc', head: '#7393aa' },
  acorazado:  { body: '#8c7c64', belly: '#bcac8c', head: '#7e6e58' },
  electrico:  { body: '#aaa274', belly: '#d4cc9c', head: '#9c9466' },
  fantasma:   { body: '#a2b6c4', belly: '#dae6ee', head: '#94aab8' },
};
function dots(g, list) {
  g.beginPath();
  for (const [x, y, r] of list) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  g.fill();
}
function drawZombieDuck(g, type, t, dir, o = {}) {
  const Z = ZSKIN[type], fl = o.flash;
  const C = c => fl ? '#ffffff' : c;
  const stroke = '#2a2640';
  const sp = o.fast ? 9 : 5;
  const bob = Math.abs(Math.sin(t * sp)) * 2.5;
  const step = Math.sin(t * sp) * 4;
  g.save(); g.scale(dir, 1);
  g.lineWidth = 3; g.strokeStyle = stroke; g.lineJoin = 'round'; g.lineCap = 'round';
  // patas (una arrastrada)
  g.fillStyle = C('#b0784e');
  g.beginPath(); g.ellipse(-6 + step, 16, 6, 3, 0, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(7 - step * .4, 16, 6, 3, .2, 0, TAU); g.fill(); g.stroke();
  // cuerpo encorvado, balanceándose
  g.translate(0, -bob); g.rotate(.1 + Math.sin(t * sp * .5) * .07);
  // cola desplumada
  g.fillStyle = C(Z.body);
  g.beginPath(); g.moveTo(-17, -2); g.lineTo(-27, -11); g.lineTo(-22, -4); g.lineTo(-29, -1); g.lineTo(-19, 6); g.closePath(); g.fill(); g.stroke();
  // bufanda espectral del Pato Fantasma (detrás)
  if (type === 'fantasma') {
    const w = Math.sin(t * 6) * 4;
    g.fillStyle = C('rgba(158,200,232,.85)');
    g.beginPath(); g.moveTo(2, -6); g.quadraticCurveTo(-14, -8 + w, -32, -2 - w); g.lineTo(-30, 4 - w); g.quadraticCurveTo(-14, 0 + w, 2, 0); g.closePath(); g.fill(); g.stroke();
  }
  // cuerpo
  g.fillStyle = C(Z.body); g.beginPath(); g.ellipse(0, 2, 20, 15, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = C(Z.belly); g.beginPath(); g.ellipse(4, 7, 12, 7, 0, 0, TAU); g.fill();
  if (!fl) {
    // agujero con costillas
    g.fillStyle = '#3a1f3a'; g.beginPath(); g.ellipse(6, 7, 6, 4, 0, 0, TAU); g.fill();
    g.strokeStyle = '#efe6d2'; g.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(2 + (i + 1) * 3.2, 4); g.quadraticCurveTo(3.5 + (i + 1) * 3.2, 7, 2 + (i + 1) * 3.2, 10); g.stroke(); }
    // manchas de Corrupción
    g.fillStyle = 'rgba(176,76,255,.75)';
    dots(g, [[-10, 7, 3], [-4, -8, 2.2], [-15, -3, 1.8]]);
    // costura
    g.strokeStyle = stroke; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-14, -6); g.lineTo(-3, -11); g.stroke();
    for (let i = 0; i < 4; i++) { const x = -13 + i * 3.2, y = -6.5 - i * 1.4; g.beginPath(); g.moveTo(x - 1, y - 2.5); g.lineTo(x + 1, y + 2.5); g.stroke(); }
    g.lineWidth = 3;
  }
  g.strokeStyle = stroke;
  // ala estirada hacia delante (brazo de zombi)
  const reach = Math.sin(t * sp + 1) * 2;
  g.fillStyle = C(Z.body);
  g.beginPath(); g.ellipse(13, 2 + reach, 13, 5, -.05, 0, TAU); g.fill(); g.stroke();
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(25, 0 + reach); g.lineTo(30, -2 + reach); g.moveTo(25, 4 + reach); g.lineTo(30, 5 + reach); g.stroke();
  g.lineWidth = 3;

  // ---- cabeza ladeada ----
  g.save(); g.translate(9, -15); g.rotate(.28 + Math.sin(t * 3) * .1);
  g.fillStyle = C(Z.head); g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.stroke();
  if (!fl) { g.fillStyle = 'rgba(176,76,255,.6)'; g.beginPath(); g.arc(-6, 4, 2.5, 0, TAU); g.fill(); }
  // pico roto con la mandíbula colgando
  const jaw = 2 + Math.abs(Math.sin(t * 4)) * 2;
  g.fillStyle = C('#3a1f3a'); g.beginPath(); g.moveTo(9, 0); g.lineTo(22, 1); g.lineTo(20, 4 + jaw); g.lineTo(9, 5); g.closePath(); g.fill();
  g.fillStyle = C('#d0843f');
  g.beginPath(); g.moveTo(7, -5); g.quadraticCurveTo(18, -6, 25, -2); g.lineTo(21, -1); g.lineTo(23, 1); g.lineTo(9, 1); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(9, 4); g.lineTo(21, 3 + jaw); g.lineTo(19, 7 + jaw); g.lineTo(9, 8); g.closePath(); g.fill(); g.stroke();
  if (!fl) { // babas de Corrupción
    const dr = (t * 1.3) % 1;
    g.fillStyle = '#c04cff'; g.beginPath(); g.ellipse(17, 8 + jaw + dr * 6, 1.6, 2 + dr * 2, 0, 0, TAU); g.fill();
  }
  // ojo
  if (o.xeye && !o.boss) {
    g.strokeStyle = C('#111'); g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(1, -6); g.lineTo(7, 0); g.moveTo(7, -6); g.lineTo(1, 0); g.stroke();
  } else {
    const ec = o.boss || o.elite ? '#ff3b5c' : '#d46bff';
    g.fillStyle = C(o.boss || o.elite ? 'rgba(255,59,92,.35)' : 'rgba(212,107,255,.35)'); g.beginPath(); g.arc(4, -3, 7, 0, TAU); g.fill();
    g.fillStyle = C('#1a1024'); g.beginPath(); g.arc(4, -3, 4.2, 0, TAU); g.fill();
    g.fillStyle = C(ec); g.beginPath(); g.arc(4.5, -3, 2.6, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(5.3, -3.8, .9, 0, TAU); g.fill();
  }
  // ceja de enfado
  g.strokeStyle = '#111'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-1, -10); g.lineTo(9, -6); g.stroke();
  g.strokeStyle = stroke; g.lineWidth = 3;
  // rasgo de cada tipo de pato zombi
  switch (type) {
    case 'podrido': { // seta creciendo en la cabeza y moscas alrededor
      g.fillStyle = C('#e8dcc0');
      g.beginPath(); g.moveTo(-5, -10); g.lineTo(-6, -18); g.lineTo(-2, -18); g.lineTo(-1, -11); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = C('#8a3a6a');
      g.beginPath(); g.moveTo(-13, -17); g.quadraticCurveTo(-4, -30, 6, -17); g.closePath(); g.fill(); g.stroke();
      if (!fl) {
        g.fillStyle = '#f4e6ff'; dots(g, [[-7, -21, 1.6], [-1, -23, 1.3], [2, -19, 1.1]]);
        g.fillStyle = '#1a1024';
        for (let i = 0; i < 3; i++) { const a = t * (4 + i) + i * 2.1; dots(g, [[Math.cos(a) * 16, -16 + Math.sin(a * 1.3) * 7, 1.3]]); }
      }
      break; }
    case 'chamuscado': { // cresta de fuego
      const f = Math.sin(t * 18) * 2;
      g.fillStyle = C('#ee8130');
      g.beginPath(); g.moveTo(-10, -7); g.lineTo(-12, -20 + f); g.lineTo(-5, -14); g.lineTo(-2, -25 - f); g.lineTo(2, -14); g.lineTo(8, -21 + f); g.lineTo(7, -9); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = C('#ffd93d');
      g.beginPath(); g.moveTo(-6, -10); g.lineTo(-2, -19 - f); g.lineTo(2, -11); g.closePath(); g.fill();
      break; }
    case 'ahogado': // gafas de buceo rotas
      g.strokeStyle = C('#2a4a7a'); g.lineWidth = 3;
      g.beginPath(); g.moveTo(-12, -2); g.lineTo(-1, -4); g.stroke();
      g.strokeStyle = stroke; g.fillStyle = C('rgba(74,144,226,.45)');
      g.beginPath(); g.arc(4, -3, 6.5, 0, TAU); g.fill(); g.stroke();
      if (!fl) { g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(1, -8); g.lineTo(4, -4); g.lineTo(2, 0); g.stroke(); }
      g.strokeStyle = C('#bfe0ff'); g.lineWidth = 2; g.fillStyle = C('rgba(120,180,255,.35)');
      g.beginPath(); g.arc(-4, -18 - ((t * 10) % 8), 3, 0, TAU); g.fill(); g.stroke();
      break;
    case 'acorazado': // casco de piedra agrietado
      g.fillStyle = C('#c08c3f');
      g.beginPath(); g.arc(0, -3, 13.5, Math.PI * 1.02, -.05); g.lineTo(12, -4); g.lineTo(-13, -4); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-8, -13); g.lineTo(-13, -21); g.lineTo(-4, -15); g.closePath(); g.fill(); g.stroke();
      if (!fl) { g.strokeStyle = '#5a3a1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3, -16); g.lineTo(1, -10); g.lineTo(5, -6); g.stroke(); }
      break;
    case 'electrico': { // cresta de rayo
      g.fillStyle = C('#f7d02c');
      g.beginPath(); g.moveTo(-6, -9); g.lineTo(-1, -26); g.lineTo(0, -17); g.lineTo(7, -19); g.lineTo(1, -8); g.closePath(); g.fill(); g.stroke();
      if (!fl && Math.sin(t * 25) > .4) { g.strokeStyle = '#fff27a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, -22); g.lineTo(12, -26); g.lineTo(10, -28); g.lineTo(14, -32); g.stroke(); }
      break; }
    case 'fantasma': // aureola rota
      g.strokeStyle = C('#e8f6ff'); g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(-1, -17 + Math.sin(t * 3) * 1.5, 10, 3, -.2, .3, TAU - .6); g.stroke();
      break;
  }
  g.strokeStyle = stroke; g.lineWidth = 3;
  // corona corrupta del Rey
  if (o.boss) {
    g.save(); g.translate(-1, -13); g.rotate(-.15);
    g.fillStyle = C('#ffd93d');
    g.beginPath(); g.moveTo(-9, 0); g.lineTo(-10, -11); g.lineTo(-5, -5); g.lineTo(0, -13); g.lineTo(5, -5); g.lineTo(10, -11); g.lineTo(9, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C('#b04cff'); dots(g, [[0, -3, 2.2], [-6, -3, 1.6], [6, -3, 1.6]]);
    g.restore();
  }
  g.restore();
  g.restore();
}
function drawDuck(g, d, x, y, aim, t, moving, opt = {}) {
  const face = Math.cos(aim) < 0 ? -1 : 1;
  const bob = moving ? Math.abs(Math.sin(t * 14)) * 3 : Math.sin(t * 3) * 1;
  const stroke = '#2a2640';
  g.save(); g.translate(x, y);
  // sombra
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(0, 18, 20, 6, 0, 0, TAU); g.fill();
  if (opt.ghost) g.globalAlpha = .45;
  g.save(); g.translate(0, -bob); g.scale(face, 1);
  g.lineWidth = 3; g.strokeStyle = stroke; g.lineJoin = 'round';
  // patas
  const step = moving ? Math.sin(t * 14) * 4 : 0;
  g.fillStyle = '#ee8130';
  g.beginPath(); g.ellipse(-6 + step, 16 + bob, 6, 3, 0, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(7 - step, 16 + bob, 6, 3, 0, 0, TAU); g.fill(); g.stroke();
  // cola
  g.fillStyle = d.body;
  g.beginPath(); g.moveTo(-17, -2); g.lineTo(-27, -10); g.lineTo(-20, 6); g.closePath(); g.fill(); g.stroke();
  // cuerpo
  g.beginPath(); g.ellipse(0, 2, 20, 15, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = d.belly; g.beginPath(); g.ellipse(4, 7, 12, 7, 0, 0, TAU); g.fill();
  // ala
  g.fillStyle = d.body; g.beginPath(); g.ellipse(-4, 2, 10, 7, -.3, 0, TAU); g.fill(); g.stroke();
  // cabeza
  g.fillStyle = d.head; g.beginPath(); g.arc(9, -15, 12, 0, TAU); g.fill(); g.stroke();
  if (d.id === 'zas') { g.fillStyle = '#fff'; g.fillRect(1, -5, 16, 3); }
  // pico
  g.fillStyle = '#ee8130'; g.beginPath(); g.ellipse(22, -12, 8, 4, .1, 0, TAU); g.fill(); g.stroke();
  // ojo + ceja de enfado
  g.fillStyle = '#fff'; g.beginPath(); g.arc(13, -18, 4, 0, TAU); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(14, -18, 2.2, 0, TAU); g.fill();
  g.strokeStyle = '#111'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(8, -25); g.lineTo(18, -21); g.stroke();
  g.strokeStyle = stroke; g.lineWidth = 3;
  // accesorio
  g.fillStyle = d.acc;
  if (d.accType === 'bandana') {
    g.fillRect(-2, -25, 22, 5); g.strokeRect(-2, -25, 22, 5);
    const fl = Math.sin(t * 10) * 3;
    g.beginPath(); g.moveTo(-2, -23); g.lineTo(-13, -27 + fl); g.lineTo(-11, -20 + fl); g.closePath(); g.fill(); g.stroke();
  } else if (d.accType === 'casco') {
    g.beginPath(); g.arc(9, -19, 13, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.fillRect(-6, -21, 30, 3);
  } else {
    g.beginPath(); g.ellipse(6, -26, 13, 5, -.25, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#e63946'; g.beginPath(); g.arc(1, -30, 2.5, 0, TAU); g.fill();
  }
  g.restore();
  // metralleta (apunta al ratón)
  if (opt.noGun) { g.restore(); return; }
  g.save(); g.translate(0, -bob + 2); g.rotate(aim); if (face < 0) g.scale(1, -1);
  const rec = opt.recoil || 0;
  g.translate(-rec, 0);
  g.lineWidth = 2.5; g.strokeStyle = stroke;
  if (d.id === 'cuac') {
    g.fillStyle = '#4a4a58'; g.fillRect(4, -6, 20, 12); g.strokeRect(4, -6, 20, 12);
    const sp = (opt.spin || 0);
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
  // alas sujetando el arma
  g.fillStyle = d.body; g.beginPath(); g.arc(10, 3, 5, 0, TAU); g.fill(); g.stroke();
  if (opt.flash) { g.fillStyle = '#fff6a0'; g.beginPath(); g.arc(50, 0, rand(7, 12), 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 0, 4, 0, TAU); g.fill(); }
  g.restore();
  g.restore();
}
return { DUCKS, ZSKIN, drawDuck, drawZombieDuck, TAU };
})();
