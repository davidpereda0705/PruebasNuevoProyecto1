/* =====================================================================
   ESCUADRÓN CUAC — LA PLAGA DE LOS PATOS ZOMBI
   Una Plaga ha convertido a casi todos los patos en zombis.
   Solo queda el Escuadrón Cuac. Y tienen metralletas.

   Bucle de juego:
   - Cada zona está cubierta por la Plaga (suelo violeta): te ralentiza
     y te quita vida poco a poco.
   - Cada pato zombi que matas purifica el suelo a su alrededor; en suelo
     limpio te curas. Los huevo-granada también purifican.
   - Cada zona tiene su propio pato zombi con una habilidad distinta.
   - Los Nidos Zombi generan patos zombi y vuelven a infectar el
     suelo. Rómpelos todos y aparece el Rey zombi de la zona.
   - Derrota al Rey: la zona queda liberada. Gasta el pan en el Cuartel.
   ===================================================================== */
'use strict';
(() => {

// ---------------------------------------------------------------------
// CONSTANTES Y DATOS
// ---------------------------------------------------------------------
const W = 2400, H = 1600, CELL = 40, GW = W / CELL, GH = H / CELL;
const TAU = Math.PI * 2;

// Un pato zombi distinto por zona, cada uno con su propia habilidad
const TYPES = {
  podrido:    { n: 'Pato Podrido',    pl: 'PATOS PODRIDOS',    hab: 'Vienen en horda y se levantan una vez después de caer.',       c: '#6aa84f', hp: 30,  sp: 95,  dmg: 10, r: 22, ai: 'chase',   bread: 2 },
  chamuscado: { n: 'Pato Chamuscado', pl: 'PATOS CHAMUSCADOS', hab: 'Corren muy rápido y dejan un rastro de fuego.',                c: '#ee8130', hp: 22,  sp: 150, dmg: 8,  r: 20, ai: 'trail',   bread: 2 },
  ahogado:    { n: 'Pato Ahogado',    pl: 'PATOS AHOGADOS',    hab: 'Escupen burbujas de agua podrida que te ralentizan.',          c: '#4a90e2', hp: 30,  sp: 65,  dmg: 8,  r: 22, ai: 'shooter', bread: 3 },
  acorazado:  { n: 'Pato Acorazado',  pl: 'PATOS ACORAZADOS',  hab: 'Enormes y duros. Se preparan y embisten en línea recta.',      c: '#c08c3f', hp: 100, sp: 48,  dmg: 20, r: 32, ai: 'charger', bread: 6 },
  electrico:  { n: 'Pato Eléctrico',  pl: 'PATOS ELÉCTRICOS',  hab: 'Se mueven a saltos relámpago. Esquívalos en el último segundo.', c: '#f7d02c', hp: 26,  sp: 70,  dmg: 12, r: 20, ai: 'dasher',  bread: 3 },
  fantasma:   { n: 'Pato Fantasma',   pl: 'PATOS FANTASMA',    hab: 'Te rodean lanzando plumas cortantes y a ratos se vuelven intangibles.', c: '#9ec8e8', hp: 36, sp: 110, dmg: 9, r: 22, ai: 'orbiter', bread: 3 },
};
const ORDER = ['podrido', 'chamuscado', 'ahogado', 'acorazado', 'electrico', 'fantasma'];

const ZONES = [
  { name: 'GRANJA ABANDONADA', sub: 'Aquí empezó la Plaga. Los Patos Podridos se levantan una vez más: remátalos.', clean: ['#5cb85c', '#4fa84f', '#68c068', '#56b056'], decor: 'tree', boss: 'podrido', king: 'REY PODRIDO' },
  { name: 'VOLCÁN BRASA', sub: 'Los Patos Chamuscados corren dejando fuego. No pises sus llamas.', clean: ['#a0673f', '#8f5a36', '#b07450', '#98603a'], decor: 'rock', boss: 'chamuscado', king: 'PATO INFERNAL' },
  { name: 'PANTANO NEGRO', sub: 'Los Patos Ahogados escupen burbujas que te frenan. Muévete sin parar.', clean: ['#6fb7c8', '#62a9ba', '#7cc4d4', '#69b0c0'], decor: 'reed', boss: 'ahogado', king: 'CAPITÁN AHOGADO' },
  { name: 'CAÑÓN PIEDRAVIEJA', sub: 'Los Patos Acorazados embisten. Cuando brillen en rojo, ¡apártate!', clean: ['#c89464', '#b88454', '#d4a070', '#c08c5c'], decor: 'pillar', boss: 'acorazado', king: 'PATO COLOSO' },
  { name: 'CENTRAL CHISPA', sub: 'Los Patos Eléctricos saltan como rayos. Esquiva justo a tiempo.', clean: ['#c8c070', '#b8b060', '#d4cc80', '#c0b868'], decor: 'rod', boss: 'electrico', king: 'PATO TORMENTA' },
  { name: 'NIEBLA ETERNA', sub: 'El último bastión. Los Patos Fantasma se vuelven intangibles: dispara cuando sean sólidos.', clean: ['#a8dcf0', '#98cce4', '#b4e4f4', '#a0d4ec'], decor: 'cloud', boss: 'fantasma', king: 'PATO PRIMORDIAL' },
];

// Cada pato tiene su propia metralleta. Los 3 primeros son gratis; los otros 6
// se desbloquean en la Tienda del menú (tienda.html) con plumas de oro.
// Campos opcionales: gunType (dibujo del arma), bc (color de la bala),
// life (alcance de la bala en segundos), shk (temblor al disparar).
const DUCKS = [
  { id: 'cuac', n: 'SARGENTO CUAC', gun: 'Minigun Cuac-9000', desc: 'Cadencia brutal. Se calienta rápido. Más vida.',
    body: '#ffd93d', belly: '#fff1a8', head: '#ffd93d', acc: '#e63946', accType: 'bandana',
    hp: 120, rate: 15, dmg: 6, pellets: 1, spread: .13, bspeed: 950, pierce: 0, heat: .045, dashCd: 1.1, eggs: 3, eggR: 110,
    st: [5, 2, 4, 2], price: 0 },
  { id: 'bombona', n: 'PATA BOMBONA', gun: 'Metralleta de Perdigones', desc: 'Ráfagas de 5 perdigones. Huevos enormes.',
    body: '#f4f4ec', belly: '#ffffff', head: '#f4f4ec', acc: '#3a7a3a', accType: 'casco',
    hp: 100, rate: 4.5, dmg: 7, pellets: 5, spread: .32, bspeed: 820, pierce: 0, heat: .11, dashCd: 1.1, eggs: 3, eggR: 150,
    st: [2, 5, 3, 3], price: 0, shk: 4 },
  { id: 'zas', n: 'PATITO ZAS', gun: 'Subfusil Perforador', desc: 'Sus balas atraviesan. Esquiva casi sin parar.',
    body: '#a0673f', belly: '#e8d2a8', head: '#2e8b57', acc: '#1c3a6e', accType: 'boina',
    hp: 90, rate: 9, dmg: 10, pellets: 1, spread: .04, bspeed: 1150, pierce: 2, heat: .07, dashCd: .6, eggs: 2, eggR: 110,
    st: [3, 3, 2, 5], price: 0, bc: '#58e0d0' },
  { id: 'remo', n: 'CAPITÁN REMO', gun: 'Trabuco Pirata', desc: '7 perdigones de golpe. Devastador de cerca, pero de poco alcance.',
    body: '#7fa7c9', belly: '#dce9f4', head: '#7fa7c9', acc: '#2a2640', accType: 'pirata', gunType: 'trabuco',
    hp: 115, rate: 2.4, dmg: 10, pellets: 7, spread: .42, bspeed: 760, pierce: 0, heat: .16, dashCd: 1, eggs: 3, eggR: 130,
    st: [1, 5, 4, 3], price: 300, bc: '#ffb347', life: .42, shk: 6 },
  { id: 'kira', n: 'KIRA SOMBRA', gun: 'Lanzashurikens', desc: 'Shurikens que atraviesan zombis. La esquiva más rápida del escuadrón.',
    body: '#3d3a52', belly: '#8a86a6', head: '#3d3a52', acc: '#e63946', accType: 'ninja', gunType: 'shuriken',
    hp: 80, rate: 11, dmg: 8, pellets: 1, spread: .06, bspeed: 1050, pierce: 1, heat: .06, dashCd: .45, eggs: 2, eggR: 100,
    st: [4, 3, 1, 5], price: 600, bc: '#e8e8f4' },
  { id: 'chispas', n: 'PROFE CHISPAS', gun: 'Rayo Láser', desc: 'Láser rapidísimo que atraviesa 4 zombis seguidos. Casi no se calienta.',
    body: '#e8f0ec', belly: '#ffffff', head: '#e8f0ec', acc: '#58e0d0', accType: 'gafas', gunType: 'laser',
    hp: 95, rate: 6, dmg: 14, pellets: 1, spread: 0, bspeed: 1700, pierce: 4, heat: .05, dashCd: .9, eggs: 2, eggR: 120,
    st: [3, 4, 2, 3], price: 1000, bc: '#58ffe0', shk: 1 },
  { id: 'plumon', n: 'GENERAL PLUMÓN', gun: 'Cañón Doble', desc: 'Un tanque con plumas: muchísima vida y 4 huevos-granada.',
    body: '#6f8a4a', belly: '#c8d6a0', head: '#6f8a4a', acc: '#3b4a2a', accType: 'gorra', gunType: 'doble',
    hp: 170, rate: 6, dmg: 9, pellets: 2, spread: .08, bspeed: 900, pierce: 0, heat: .07, dashCd: 1.5, eggs: 4, eggR: 140,
    st: [3, 3, 5, 1], price: 1500, bc: '#ffd93d', shk: 3 },
  { id: 'kid', n: 'EL PATO KID', gun: 'Revólveres Gemelos', desc: 'Dos revólveres certeros: balas muy fuertes que atraviesan a un zombi.',
    body: '#d9a066', belly: '#f4dcb4', head: '#d9a066', acc: '#8a5a2a', accType: 'vaquero', gunType: 'revolver',
    hp: 105, rate: 7, dmg: 17, pellets: 1, spread: .02, bspeed: 1250, pierce: 1, heat: .065, dashCd: .8, eggs: 3, eggR: 110,
    st: [3, 5, 3, 4], price: 2000, bc: '#ffe9a8', shk: 2.5 },
  { id: 'dorado', n: 'PATO DORADO', gun: 'Minigun de Oro', desc: 'La leyenda. Minigun de oro que atraviesa y apenas se calienta.',
    body: '#f2b705', belly: '#fff0a0', head: '#f2b705', acc: '#ffe066', accType: 'corona', gunType: 'oro',
    hp: 130, rate: 17, dmg: 7, pellets: 1, spread: .11, bspeed: 1000, pierce: 1, heat: .032, dashCd: .9, eggs: 3, eggR: 130,
    st: [5, 4, 4, 3], price: 3000, bc: '#ffd23f', shk: 1.5 },
];

const UPG = [
  { id: 'dmg',    n: 'Plumas de Acero',  d: '+15% daño',               base: 25 },
  { id: 'rate',   n: 'Gatillo Nervioso', d: '+12% cadencia',           base: 25 },
  { id: 'hp',     n: 'Pechuga Blindada', d: '+20 vida máxima',         base: 20 },
  { id: 'spd',    n: 'Patas Turbo',      d: '+8% velocidad',           base: 20 },
  { id: 'cool',   n: 'Agua de Charca',   d: '+25% refrigeración',      base: 20 },
  { id: 'eggs',   n: 'Nido de Huevos',   d: '+1 huevo-granada',        base: 35 },
  { id: 'magnet', n: 'Imán de Pan',      d: '+60% radio de recogida',  base: 15 },
  { id: 'pure',   n: 'Pico Purificador', d: 'Los zombis limpian más suelo al morir', base: 30 },
];
// Aspecto de cada mejora en el Cuartel: color, icono (SVG 24x24) y valor actual -> siguiente
const UPG_LOOK = {
  dmg:    { c: '#ff4d5e', icon: '<path d="M4 20 L19 5 C22 10 18 16 11 17 L7 17 Z"/><path d="M4 20 L13 11" fill="none"/>', v: l => `Daño ${100 + l * 15}%` },
  rate:   { c: '#ff9f1c', icon: '<path d="M13 2 L5 13 H11 L10 22 L19 10 H13 Z"/>', v: l => `Cadencia ${100 + l * 12}%` },
  hp:     { c: '#ff5d8f', icon: '<path d="M12 21 C4 15 2 11 2 8 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8 C22 11 20 15 12 21 Z"/>', v: l => `Vida +${l * 20}` },
  spd:    { c: '#3ecf6e', icon: '<path d="M3 5 L11 12 L3 19 Z"/><path d="M12 5 L20 12 L12 19 Z"/>', v: l => `Velocidad ${100 + l * 8}%` },
  cool:   { c: '#3fa7f5', icon: '<path d="M12 2 C8 8 5 11 5 15 A7 7 0 0 0 19 15 C19 11 16 8 12 2 Z"/>', v: l => `Enfriado ${100 + l * 25}%` },
  eggs:   { c: '#ffd23f', icon: '<ellipse cx="12" cy="13" rx="7" ry="9"/>', v: l => `Huevos +${l}` },
  magnet: { c: '#9b5de5', icon: '<path d="M5 3 H10 V12 A2 2 0 0 0 14 12 V3 H19 V12 A7 7 0 0 1 5 12 Z"/><path d="M5 3 H10 V6 H5 Z M14 3 H19 V6 H14 Z" fill="#fff"/>', v: l => `Recogida ${100 + l * 60}%` },
  pure:   { c: '#2ec4b6', icon: '<path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"/>', v: l => `Limpieza +${l}` },
};
const svgIcon = (id, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${UPG_LOOK[id].c}" stroke="#2a2640" stroke-width="1.8" stroke-linejoin="round">${UPG_LOOK[id].icon}</svg>`;
const BREAD_SVG = s => `<svg viewBox="0 0 16 12" width="${s}" height="${s * .75}"><path d="M2 6 Q2 1 8 1 Q14 1 14 6 L14 10 Q14 11 13 11 L3 11 Q2 11 2 10 Z" fill="#e8b25a" stroke="#2a2640" stroke-width="1.2"/><path d="M5 3 L6 6 M8 2.5 L9 6 M11 3 L12 6" stroke="#a86a2a" stroke-width="1"/></svg>`;
const MAXLV = 5;

// Opciones del menú (opciones.html): volumen y temblor de pantalla
const OPC = (() => {
  let o = {}; try { o = JSON.parse(localStorage.getItem('auralis_options')) || {}; } catch (e) {}
  return { vol: o.volume == null ? 1 : Math.max(0, Math.min(100, o.volume)) / 50, shake: o.visuals !== 'off' };
})();
const upCost = (u, lv) => Math.round(u.base * (1 + lv * .8));

// ---------------------------------------------------------------------
// UTILIDADES
// ---------------------------------------------------------------------
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const lerp = (a, b, t) => a + (b - a) * t;
const $ = s => document.querySelector(s);

// ---------------------------------------------------------------------
// AUDIO (sintetizado con WebAudio, sin archivos)
// ---------------------------------------------------------------------
const AU = {
  c: null, muted: localStorage.getItem('patos_mute') === '1', last: {},
  init() {
    if (this.c) return;
    try { this.c = new (window.AudioContext || window.webkitAudioContext)(); this.master = this.c.createGain(); this.master.gain.value = .5 * OPC.vol; this.master.connect(this.c.destination); } catch (e) { this.c = null; }
  },
  ok(key, gap) {
    if (!this.c || this.muted) return false;
    if (this.c.state === 'suspended') this.c.resume();
    const t = performance.now();
    if (key && this.last[key] && t - this.last[key] < gap) return false;
    if (key) this.last[key] = t;
    return true;
  },
  tone(f, d, type = 'square', v = .1, f2 = null, delay = 0) {
    const c = this.c, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + .02);
  },
  noise(d, v = .2, freq = 1000, type = 'lowpass') {
    const c = this.c, t = c.currentTime, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
  },
  gun()   { if (this.ok('gun', 45)) { this.noise(.06, .09, 2400, 'highpass'); this.tone(140, .05, 'square', .04, 60); } },
  quack() { if (this.ok('q', 120)) { this.tone(620, .09, 'sawtooth', .07, 380); this.tone(560, .12, 'sawtooth', .06, 300, .1); } },
  hit()   { if (this.ok('hit', 35)) this.tone(260, .04, 'square', .04, 120); },
  die()   { if (this.ok('die', 40)) { this.noise(.18, .14, 900); this.tone(300, .15, 'triangle', .08, 80); } },
  boom()  { if (this.ok('boom', 60)) { this.noise(.55, .45, 380); this.tone(90, .4, 'sine', .25, 30); } },
  hurt()  { if (this.ok('hurt', 90)) { this.tone(200, .16, 'square', .1, 80); } },
  pick()  { if (this.ok('pk', 30)) this.tone(900, .06, 'sine', .07, 1400); },
  heal()  { if (this.ok('hl', 80)) { this.tone(600, .08, 'sine', .08, 900); this.tone(900, .1, 'sine', .08, 1300, .08); } },
  over()  { if (this.ok('ov', 300)) { this.noise(.4, .12, 3000, 'highpass'); this.tone(400, .3, 'square', .05, 150); } },
  nest()  { if (this.ok('ns', 100)) { this.noise(.8, .4, 600); this.tone(500, .6, 'sawtooth', .1, 60); } },
  roar()  { if (this.ok('rr', 500)) { this.tone(80, 1.2, 'sawtooth', .2, 40); this.noise(1, .25, 300); } },
  shot()  { if (this.ok('es', 70)) this.tone(500, .07, 'triangle', .04, 250); },
  win()   { if (this.ok('win', 500)) [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .25, 'square', .07, null, i * .13)); },
  buy()   { if (this.ok('buy', 50)) { this.tone(700, .07, 'square', .06); this.tone(1050, .1, 'square', .06, null, .07); } },
  nav()   { if (this.ok('nav', 30)) this.tone(440, .04, 'square', .04); },
};

// ---------------------------------------------------------------------
// CANVAS Y CÁMARA
// ---------------------------------------------------------------------
const cv = $('#c'), ctx = cv.getContext('2d');
let dpr = 1, scale = 1, vw = 0, vh = 0;
const cam = { x: 0, y: 0, shake: 0 };
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  scale = clamp(Math.min(innerWidth / 1150, innerHeight / 720), .55, 1.5);
  vw = innerWidth / scale; vh = innerHeight / scale;
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------------
// PATOS ZOMBI (la Plaga ha infectado a los patos: mismo estilo que
// los protagonistas, pero podridos y con un rasgo propio por zona)
// ---------------------------------------------------------------------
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

// Dibuja un pato zombi centrado en el origen, mirando a la derecha (dir = 1) o izquierda (-1)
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

// ---------------------------------------------------------------------
// SUELO Y CORRUPCIÓN
// ---------------------------------------------------------------------
const ground = document.createElement('canvas'); ground.width = W; ground.height = H;
const gctx = ground.getContext('2d');
let cor = new Uint8Array(GW * GH), corCount = 0;
let cleanTiles = [], corrTiles = [];

function makeTile(cols, corrupt) {
  const c = document.createElement('canvas'); c.width = c.height = CELL;
  const g = c.getContext('2d');
  g.fillStyle = cols[0]; g.fillRect(0, 0, CELL, CELL);
  for (let y = 0; y < CELL; y += 4) for (let x = 0; x < CELL; x += 4) {
    if (Math.random() < .35) { g.fillStyle = pick(cols); g.fillRect(x, y, 4, 4); }
  }
  if (corrupt) {
    g.fillStyle = '#c04cff';
    let x = irand(0, 9) * 4, y = irand(0, 9) * 4;
    for (let i = 0; i < 7; i++) { g.fillRect(x, y, 4, 4); x = clamp(x + pick([-4, 0, 4]), 0, 36); y = clamp(y + pick([-4, 0, 4]), 0, 36); }
    if (Math.random() < .3) { g.fillStyle = '#ff7ae0'; g.fillRect(irand(0, 9) * 4, irand(0, 9) * 4, 4, 4); }
  } else if (Math.random() < .25) {
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(irand(0, 9) * 4, irand(0, 9) * 4, 4, 4);
  }
  return c;
}
function buildGround(z) {
  cleanTiles = Array.from({ length: 6 }, () => makeTile(ZONES[z].clean, false));
  corrTiles = Array.from({ length: 6 }, () => makeTile(['#3a1d5c', '#4b2470', '#2c1548', '#40205f'], true));
  cor.fill(1); corCount = GW * GH;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) gctx.drawImage(pick(corrTiles), x * CELL, y * CELL);
}
function setCell(cx, cy, v) {
  if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return false;
  const i = cy * GW + cx;
  if (cor[i] === v) return false;
  cor[i] = v; corCount += v ? 1 : -1;
  gctx.drawImage(pick(v ? corrTiles : cleanTiles), cx * CELL, cy * CELL);
  return true;
}
function purify(x, y, rCells, sparkle = true) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), r2 = rCells * rCells;
  let n = 0;
  for (let dy = -rCells; dy <= rCells; dy++) for (let dx = -rCells; dx <= rCells; dx++) {
    if (dx * dx + dy * dy > r2) continue;
    if (setCell(cx + dx, cy + dy, 0)) {
      n++;
      if (sparkle && Math.random() < .3) part((cx + dx + .5) * CELL, (cy + dy + .5) * CELL, 0, -rand(20, 60), .8, '#b8ffb0', 3);
    }
  }
  return n;
}
const corruptAt = (x, y) => { const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); return cx < 0 || cy < 0 || cx >= GW || cy >= GH ? 0 : cor[cy * GW + cx]; };
const purePct = () => 1 - corCount / (GW * GH);

// ---------------------------------------------------------------------
// ESTADO
// ---------------------------------------------------------------------
let S = null;          // datos persistentes de la partida
let mode = 'loading';  // loading | select | play | pause | shop | dead | win
let players = [], enemies = [], bullets = [], ebullets = [], nests = [], pickups = [], parts = [], texts = [], fires = [], eggs = [], obstacles = [], waves = [];
let boss = null, zoneState = 'nests', zoneT = 0, time = 0, purge = null;

function newSave(coop) {
  return { zone: 0, bread: 0, upg: {}, ducks: [], coop: !!coop, kills: 0, time: 0,
    score: 0, nests: 0, kings: 0, bestCombo: 0, runId: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
}
const lv = id => S.upg[id] || 0;
// La partida no se guarda entre sesiones: solo se recuerda en memoria cómo
// estaba todo al empezar la zona, para poder reintentarla.
let zoneSnap = null;

// ---------------------------------------------------------------------
// PUNTUACIÓN (estilo Tetris: los puntos se multiplican por el nivel = zona,
// y encadenar muertes rápidas sube el COMBO. Si te dan, el combo se rompe)
// ---------------------------------------------------------------------
const REC_KEY = 'patos_records_v1', NAME_KEY = 'patos_last_name', MAXREC = 10;
const PTS = { podrido: 10, chamuscado: 15, ahogado: 20, acorazado: 40, electrico: 25, fantasma: 30 };
const combo = { n: 0, t: 0 };
const comboMult = () => 1 + Math.min(6, Math.floor(combo.n / 5)) * .5; // de x1 a x4
const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function addScore(base, useCombo = true) {
  const pts = Math.round(base * (S.zone + 1) * (useCombo ? comboMult() : 1));
  S.score = (S.score || 0) + pts;
  return pts;
}
function comboHit() {
  combo.n++; combo.t = 2.2;
  S.bestCombo = Math.max(S.bestCombo || 0, combo.n);
  if (combo.n % 5 === 0 && combo.n <= 30) { toast('¡COMBO x' + comboMult() + '!', 'good'); AU.buy(); }
}
function comboBreak() {
  if (combo.n >= 5) toast('COMBO ROTO', 'bad');
  combo.n = 0; combo.t = 0;
}
function loadRecords() { try { return JSON.parse(localStorage.getItem(REC_KEY)) || []; } catch (e) { return []; } }
function saveRecords(r) { localStorage.setItem(REC_KEY, JSON.stringify(r.slice(0, MAXREC))); }

// ---------------------------------------------------------------------
// TIENDA DEL MENÚ (tienda.html): plumas de oro y patos desbloqueados.
// Se guardan en el navegador y las comparten el juego y el menú.
// Al terminar una partida ganas 1 pluma por cada PTS_PLUMA puntos; si
// reintentas la zona, solo cobras los puntos nuevos de esa misma partida.
// ---------------------------------------------------------------------
const SHOP_KEY = 'explopatos_tienda_v1', PTS_PLUMA = 20;
function loadShop() {
  let s = null; try { s = JSON.parse(localStorage.getItem(SHOP_KEY)); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  s.plumas = Math.max(0, Math.floor(+s.plumas || 0));
  s.owned = Array.isArray(s.owned) ? s.owned : [];
  return s;
}
const duckOwned = (d, sh = loadShop()) => !d.price || sh.owned.includes(d.id);
function awardPlumas(score) {
  const sh = loadShop();
  const total = Math.floor(score / PTS_PLUMA);
  const prev = sh.lastRun && sh.lastRun.id === S.runId ? sh.lastRun.n : 0;
  const add = Math.max(0, total - prev);
  sh.plumas += add;
  sh.lastRun = { id: S.runId, n: Math.max(prev, total) };
  localStorage.setItem(SHOP_KEY, JSON.stringify(sh));
  return { add, total: sh.plumas };
}
const FEATHER_SVG = (s = 18) => `<svg class="fsvg" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M20.5 2.5C13 3 7.5 8 6.5 15l-3 6.5 2 1 3-6c7-1.2 11.5-6.5 12-14z" fill="#ffd23f" stroke="#2a2640" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 16.5C11.5 12 14.5 8.5 18.5 5.5" stroke="#c8901a" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;

// ---------------------------------------------------------------------
// ENTRADA
// ---------------------------------------------------------------------
const keys = {}, mouse = { x: 0, y: 0, down: false, wx: 0, wy: 0 };
let typingName = false; // escribiendo el nombre para la tabla de récords
let pressed = {};
addEventListener('keydown', e => {
  AU.init();
  const k = e.key.toLowerCase();
  if (!keys[k]) pressed[k] = true;
  keys[k] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (k === 'm' && !typingName) { AU.muted = !AU.muted; localStorage.setItem('patos_mute', AU.muted ? '1' : '0'); toast(AU.muted ? 'SONIDO: NO' : 'SONIDO: SÍ'); }
  if (k === 'escape' || k === 'p') { if (mode === 'play') openPause(); else if (mode === 'pause') closePause(); }
  menuKey(k, e);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
cv.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('mousedown', e => { AU.init(); if (e.button === 0) mouse.down = true; if (e.button === 2) pressed['rmb'] = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; if (mode === 'play') openPause(); });

// ---------------------------------------------------------------------
// PARTÍCULAS Y TEXTOS
// ---------------------------------------------------------------------
function part(x, y, vx, vy, life, color, size = 4, grav = 0, kind = 'sq') {
  if (parts.length > 900) parts.shift();
  parts.push({ x, y, vx, vy, life, max: life, color, size, grav, kind, rot: rand(0, TAU), vr: rand(-10, 10) });
}
function burst(x, y, n, color, sp = 200, life = .6, size = 4) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(.3, 1) * sp; part(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(.5, 1) * life, color, size); }
}
function feathers(x, y, n, color) {
  for (let i = 0; i < n; i++) part(x, y, rand(-80, 80), rand(-120, -20), rand(.6, 1.1), color, 6, 120, 'feather');
}
function ftext(x, y, s, color = '#fff', big = false) {
  if (texts.length > 80) texts.shift();
  texts.push({ x: x + rand(-8, 8), y, s: String(s), color, life: .8, big });
}
const shake = v => { if (OPC.shake) cam.shake = Math.max(cam.shake, v); };

// ---------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------
function toast(msg, cls = '') {
  const t = $('#toast'); t.textContent = msg; t.className = ''; void t.offsetWidth; t.className = 'show ' + cls;
}
function banner(title, sub) {
  const a = $('#area'); a.querySelector('b').textContent = title; a.querySelector('small').textContent = sub;
  a.className = ''; void a.offsetWidth; a.className = 'show';
}
function buildHud() {
  players.forEach((p, i) => {
    $('#p' + i).innerHTML = `<div class="hn">${p.d.n}<small>${p.d.gun}</small></div>
      <div class="row"><b>VIDA</b><div class="hpb hp"><i></i></div></div>
      <div class="row"><b>CALOR</b><div class="hpb heat"><i></i></div></div>
      <div class="eggs"></div>`;
  });
  if (players.length < 2) $('#p1').innerHTML = '';
}
function updateHud() {
  players.forEach((p, i) => {
    const el = $('#p' + i); if (!el.firstChild) return;
    el.querySelector('.hp i').style.width = (100 * Math.max(0, p.hp) / p.maxhp) + '%';
    el.querySelector('.hp i').style.background = p.hp / p.maxhp < .3 ? '#ff3b30' : p.hp / p.maxhp < .6 ? '#ffcc00' : '#4cd964';
    const h = el.querySelector('.heat'); h.querySelector('i').style.width = (100 * p.heat) + '%'; h.classList.toggle('over', p.over);
    el.classList.toggle('low', p.alive && p.hp / p.maxhp < .3);
    el.classList.toggle('dead', !p.alive);
    const eg = el.querySelector('.eggs'), want = p.maxEggs;
    if (eg.children.length !== want) eg.innerHTML = '<i></i>'.repeat(want);
    [...eg.children].forEach((e, j) => e.classList.toggle('off', j >= p.eggs));
  });
  const z = ZONES[S.zone];
  if (!z) return;
  $('#zoneinfo .zn').textContent = `ZONA ${S.zone + 1}/6 · ${z.name}`;
  const alive = nests.filter(n => n.hp > 0).length;
  $('#zoneinfo .zp').innerHTML = zoneState === 'nests'
    ? `NIDOS ZOMBI: <em>${alive}</em> · PURIFICADO ${Math.round(purePct() * 100)}%`
    : zoneState === 'boss' ? `¡DERROTA AL REY! · PURIFICADO ${Math.round(purePct() * 100)}%` : '¡ZONA LIBERADA!';
  const bb = $('#zoneinfo .bossbar');
  bb.classList.toggle('hidden', !(boss && boss.hp > 0));
  if (boss) { bb.querySelector('span').textContent = z.king; bb.querySelector('i').style.width = (100 * Math.max(0, boss.hp) / boss.maxhp) + '%'; }
  $('#bread b').textContent = S.bread;
  $('#score b').textContent = fmt(S.score || 0);
  const ce = $('#score em'), mult = comboMult();
  ce.textContent = combo.n >= 2 ? `COMBO ${combo.n}${mult > 1 ? ' · x' + mult : ''}` : '';
  ce.className = mult >= 3 ? 'hot' : mult > 1 ? 'on' : '';
}
function showHud(v) { ['#hud', '#zoneinfo', '#bread', '#score', '#hint'].forEach(s => $(s).classList.toggle('hidden', !v)); }

// ---------------------------------------------------------------------
// MENÚS (teclado + ratón)
// ---------------------------------------------------------------------
let menu = null; // { opts: [el], sel, cols, onBack }
function openPanel(html, opts = {}) {
  const p = $('#panel'); p.innerHTML = `<div class="panel">${html}</div>`; p.classList.remove('hidden');
  const list = [...p.querySelectorAll('.opt')];
  menu = { opts: list, sel: opts.sel || 0, cols: opts.cols || 1, onBack: opts.onBack || null, onSel: opts.onSel || null };
  list.forEach((el, i) => {
    el.addEventListener('mouseenter', () => { if (menu && menu.sel !== i) { menu.sel = i; drawSel(); AU.nav(); } });
    el.addEventListener('click', () => { AU.init(); el.dispatchEvent(new CustomEvent('go')); });
  });
  drawSel();
  return p;
}
function drawSel() {
  if (!menu) return;
  menu.opts.forEach((el, i) => el.classList.toggle('sel', i === menu.sel));
  if (menu.onSel) menu.onSel(menu.sel);
}
function closePanel() { $('#panel').classList.add('hidden'); $('#panel').innerHTML = ''; menu = null; }
function menuKey(k, e) {
  if (!menu || !menu.opts.length) return;
  const n = menu.opts.length, c = menu.cols;
  let s = menu.sel;
  if (k === 'arrowdown' || k === 's') s = Math.min(n - 1, s + c);
  else if (k === 'arrowup' || k === 'w') s = Math.max(0, s - c);
  else if (k === 'arrowright' || k === 'd') s = Math.min(n - 1, s + 1);
  else if (k === 'arrowleft' || k === 'a') s = Math.max(0, s - 1);
  else if (k === 'enter' || k === ' ' || k === 'z') { e.preventDefault(); menu.opts[s].dispatchEvent(new CustomEvent('go')); return; }
  else if ((k === 'x' || k === 'backspace') && menu.onBack) { menu.onBack(); return; }
  if (s !== menu.sel) { menu.sel = s; drawSel(); AU.nav(); }
}
const on = (el, fn) => el.addEventListener('go', fn);

// ---------------------------------------------------------------------
// DIBUJO DE PATOS
// ---------------------------------------------------------------------
// estrella de n puntas (accesorios, shuriken y brillos del Pato Dorado)
function starPath(g, x, y, r, n = 5) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath();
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
  switch (d.accType) {
    case 'bandana': {
      g.fillRect(-2, -25, 22, 5); g.strokeRect(-2, -25, 22, 5);
      const fl = Math.sin(t * 10) * 3;
      g.beginPath(); g.moveTo(-2, -23); g.lineTo(-13, -27 + fl); g.lineTo(-11, -20 + fl); g.closePath(); g.fill(); g.stroke();
      break; }
    case 'casco':
      g.beginPath(); g.arc(9, -19, 13, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillRect(-6, -21, 30, 3);
      break;
    case 'pirata': // parche en el ojo y tricornio con calavera
      g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, -24); g.lineTo(20, -13); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(13.5, -18, 5, 4.5, 0, 0, TAU); g.fill();
      g.strokeStyle = stroke; g.lineWidth = 3; g.fillStyle = d.acc;
      g.beginPath(); g.moveTo(-6, -23); g.quadraticCurveTo(9, -17, 25, -23); g.lineTo(20, -31); g.quadraticCurveTo(9, -42, -2, -31); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#e8c060'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -23.5); g.quadraticCurveTo(9, -18.5, 22, -23.5); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(9, -29, 2.8, 0, TAU); g.fill();
      g.fillStyle = '#111'; g.fillRect(7.6, -29.8, 1.2, 1.2); g.fillRect(9.4, -29.8, 1.2, 1.2);
      break;
    case 'ninja': { // cinta roja con placa y dos colas al viento
      const w = Math.sin(t * 9) * 3;
      g.beginPath(); g.moveTo(-3, -25); g.quadraticCurveTo(-12, -30 + w, -23, -26 + w); g.lineTo(-21, -21 + w); g.quadraticCurveTo(-12, -24 + w, -3, -22); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-3, -24); g.quadraticCurveTo(-11, -19 - w, -19, -13 - w); g.lineTo(-15, -11 - w); g.quadraticCurveTo(-9, -17 - w, -3, -21); g.closePath(); g.fill(); g.stroke();
      g.fillRect(-3, -28, 25, 6); g.strokeRect(-3, -28, 25, 6);
      g.fillStyle = '#c8c8d8'; g.fillRect(7, -27, 7, 4);
      break; }
    case 'gafas': // pelo alborotado de científico y gafas de laboratorio en la frente
      g.strokeStyle = '#9aa0a8'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(-1, -27); g.lineTo(-6, -34); g.moveTo(3, -29); g.lineTo(1, -37); g.moveTo(-3, -24); g.lineTo(-10, -28); g.stroke();
      g.strokeStyle = stroke; g.lineWidth = 3;
      g.fillStyle = '#3b3654'; g.fillRect(-3, -29, 26, 4);
      g.fillStyle = d.acc;
      g.beginPath(); g.arc(6, -28, 5, 0, TAU); g.fill(); g.stroke();
      g.beginPath(); g.arc(17, -28, 5, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(3.5, -30.5, 2.5, 2.5); g.fillRect(14.5, -30.5, 2.5, 2.5);
      break;
    case 'gorra': // gorra de general con estrella
      g.beginPath(); g.moveTo(-3, -22); g.quadraticCurveTo(-2, -35, 10, -35); g.quadraticCurveTo(22, -35, 21, -22); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#1e1b2e'; g.beginPath(); g.moveTo(9, -23); g.lineTo(28, -22); g.lineTo(26, -18.5); g.lineTo(9, -20); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffd93d'; g.lineWidth = 1.5; starPath(g, 9, -28.5, 4.2); g.fill(); g.stroke(); g.lineWidth = 3;
      break;
    case 'vaquero': // sombrero de vaquero
      g.beginPath(); g.moveTo(1, -24); g.lineTo(2, -36); g.quadraticCurveTo(9, -40, 16, -36); g.lineTo(17, -24); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e63946'; g.fillRect(2, -29, 14.5, 3.5);
      g.fillStyle = d.acc; g.beginPath(); g.ellipse(9, -24, 19, 4.5, -.08, 0, TAU); g.fill(); g.stroke();
      break;
    case 'corona': // corona con gemas
      g.beginPath(); g.moveTo(0, -24); g.lineTo(-1, -37); g.lineTo(4.5, -30); g.lineTo(9, -40); g.lineTo(13.5, -30); g.lineTo(19, -37); g.lineTo(18, -24); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e63946'; g.beginPath(); g.arc(9, -28, 2.4, 0, TAU); g.fill();
      g.fillStyle = '#4a90e2'; g.beginPath(); g.arc(3, -27.5, 1.7, 0, TAU); g.moveTo(16.7, -27.5); g.arc(15, -27.5, 1.7, 0, TAU); g.fill();
      break;
    default: // boina
      g.beginPath(); g.ellipse(6, -26, 13, 5, -.25, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#e63946'; g.beginPath(); g.arc(1, -30, 2.5, 0, TAU); g.fill();
  }
  g.restore();
  // brillos del Pato Dorado
  if (d.id === 'dorado') {
    g.fillStyle = '#fffbe0';
    for (let i = 0; i < 3; i++) {
      const k = (t * .9 + i / 3) % 1, a = i * 2.1 + t * .6, s = Math.sin(k * Math.PI) * 4;
      if (s > .3) { starPath(g, Math.cos(a) * 26, -10 + Math.sin(a) * 20 - bob, s, 4); g.fill(); }
    }
  }
  // metralleta (apunta al ratón)
  if (opt.noGun) { g.restore(); return; }
  g.save(); g.translate(0, -bob + 2); g.rotate(aim); if (face < 0) g.scale(1, -1);
  const rec = opt.recoil || 0;
  g.translate(-rec, 0);
  g.lineWidth = 2.5; g.strokeStyle = stroke;
  const gt = d.gunType || d.id;
  if (gt === 'cuac' || gt === 'oro') { // minigun (la del Pato Dorado, de oro)
    const gold = gt === 'oro';
    g.fillStyle = gold ? '#c8961e' : '#4a4a58'; g.fillRect(4, -6, 20, 12); g.strokeRect(4, -6, 20, 12);
    const sp = (opt.spin || 0);
    for (let i = 0; i < 3; i++) { const o = Math.sin(sp + i * 2.1) * 3.5; g.fillStyle = gold ? (i === 1 ? '#ffe680' : '#e8b830') : (i === 1 ? '#7a7a8a' : '#5a5a6a'); g.fillRect(24, -1.5 + o, 18, 3); }
    g.strokeRect(24, -5, 18, 10);
    g.fillStyle = gold ? '#e63946' : '#ffd93d'; g.fillRect(8, 6, 8, 6);
  } else if (gt === 'bombona') {
    g.fillStyle = '#6a4a2a'; g.fillRect(0, -4, 12, 8); g.strokeRect(0, -4, 12, 8);
    g.fillStyle = '#4a4a58'; g.fillRect(12, -6, 26, 12); g.strokeRect(12, -6, 26, 12);
    g.fillStyle = '#2a2a38'; g.fillRect(16, 6, 7, 10); g.strokeRect(16, 6, 7, 10);
    g.fillStyle = '#7a7a8a'; g.fillRect(38, -5, 4, 10);
  } else if (gt === 'trabuco') { // culata de madera y cañón de bronce acampanado
    g.fillStyle = '#7a4a22'; g.beginPath(); g.moveTo(-3, -3); g.lineTo(12, -4); g.lineTo(12, 4); g.lineTo(-3, 9); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#b8863a'; g.beginPath(); g.moveTo(12, -4); g.lineTo(34, -4); g.lineTo(43, -10); g.lineTo(43, 10); g.lineTo(34, 4); g.lineTo(12, 4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#e8c060'; g.fillRect(18, -4, 3, 8); g.fillRect(28, -4, 3, 8);
  } else if (gt === 'shuriken') { // lanzador con un shuriken girando en la punta
    g.fillStyle = '#2a2a38'; g.fillRect(4, -5, 24, 10); g.strokeRect(4, -5, 24, 10);
    g.fillStyle = '#e63946'; g.fillRect(8, -2, 12, 3);
    g.fillStyle = '#2a2a38'; g.fillRect(10, 5, 6, 10);
    g.save(); g.translate(35, 0); g.rotate((opt.spin || 0) * .5 + t * 4);
    g.fillStyle = '#d8d8e8'; starPath(g, 0, 0, 8.5, 4); g.fill(); g.stroke();
    g.fillStyle = '#2a2a38'; g.beginPath(); g.arc(0, 0, 1.8, 0, TAU); g.fill();
    g.restore();
  } else if (gt === 'laser') { // pistola láser blanca con la punta brillando
    g.fillStyle = '#f4f4f8'; g.beginPath(); g.moveTo(4, -6); g.lineTo(30, -4); g.lineTo(38, -2); g.lineTo(38, 2); g.lineTo(30, 4); g.lineTo(4, 6); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#58e0d0'; g.fillRect(9, -2, 4, 4); g.fillRect(16, -2, 4, 4); g.fillRect(23, -2, 4, 4);
    g.fillStyle = '#3b3654'; g.fillRect(10, 5, 6, 10);
    const pul = .5 + Math.sin(t * 10) * .5;
    g.fillStyle = `rgba(88,255,224,${.35 + pul * .4})`; g.beginPath(); g.arc(41, 0, 5 + pul * 2, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(41, 0, 2.5, 0, TAU); g.fill();
  } else if (gt === 'doble') { // cañón doble militar
    g.fillStyle = '#4a5a3a'; g.fillRect(2, -8, 20, 16); g.strokeRect(2, -8, 20, 16);
    g.fillStyle = '#5a5a6a'; g.fillRect(22, -7, 22, 5); g.strokeRect(22, -7, 22, 5); g.fillRect(22, 2, 22, 5); g.strokeRect(22, 2, 22, 5);
    g.fillStyle = '#ffd93d'; g.fillRect(6, -4, 8, 3);
    g.fillStyle = '#2a2a38'; g.fillRect(8, 8, 7, 8);
  } else if (gt === 'revolver') { // dos revólveres, uno detrás del otro
    const rev = (ox, oy, dark) => {
      g.fillStyle = dark ? '#5a3a1a' : '#8a5a2a'; g.beginPath(); g.moveTo(ox + 5, oy); g.lineTo(ox + 11, oy); g.lineTo(ox + 8, oy + 12); g.lineTo(ox + 2, oy + 11); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = dark ? '#6a6a7a' : '#a8a8b8'; g.fillRect(ox + 18, oy - 5, 21, 4.5); g.strokeRect(ox + 18, oy - 5, 21, 4.5);
      g.fillStyle = dark ? '#5a5a6a' : '#c8c8d8'; g.beginPath(); g.arc(ox + 13, oy - 2, 5.5, 0, TAU); g.fill(); g.stroke();
    };
    rev(-4, 7, true); rev(0, 0, false);
  } else { // subfusil perforador (Patito Zas)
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

// ---------------------------------------------------------------------
// ENTIDADES
// ---------------------------------------------------------------------
function makePlayer(d, idx, x, y) {
  const maxhp = d.hp + lv('hp') * 20;
  return {
    d, idx, x, y, vx: 0, vy: 0, r: 18, hp: maxhp, maxhp, aim: 0, fireT: 0, heat: 0, over: false,
    dashT: 0, dashCd: 0, dx: 0, dy: 0, inv: 1.5, eggs: d.eggs + lv('eggs'), maxEggs: d.eggs + lv('eggs'), eggT: 0,
    alive: true, moving: false, recoil: 0, spin: 0, muzzle: 0, hurtT: 9, firing: false, walkT: 0,
  };
}
function spawnEnemy(type, x, y, elite = false) {
  const T = TYPES[type], z = S.zone, mult = (1 + z * .35) * (elite ? 3 : 1);
  const e = { type, T, x, y, vx: 0, vy: 0, r: T.r * (elite ? 1.3 : 1), hp: T.hp * mult, maxhp: T.hp * mult, sp: T.sp * rand(.9, 1.1) * (1 + z * .04),
    dmg: T.dmg * (1 + z * .15), flash: 0, t: rand(0, 5), cd: rand(.5, 2), st: 0, ang: rand(0, TAU), face: 1, elite, spawn: .4, kx: 0, ky: 0, xeye: Math.random() < .35 };
  enemies.push(e);
  burst(x, y, 10, '#b04cff', 140, .5);
  return e;
}
function spawnBoss(x, y) {
  const type = ZONES[S.zone].boss, T = TYPES[type], z = S.zone;
  const hp = 1400 * (1 + z * .55);
  boss = { type, T, x, y, vx: 0, vy: 0, r: 70, hp, maxhp: hp, sp: 55, dmg: 25, flash: 0, t: 0, cd: 2.5, st: 0, pat: 0, ang: 0, face: 1, boss: true, spawn: 1.5, kx: 0, ky: 0, charge: 0 };
  enemies.push(boss);
  AU.roar(); shake(18);
  burst(x, y, 60, '#b04cff', 400, 1, 6);
  toast('¡' + ZONES[S.zone].king + ' HA DESPERTADO!', 'bad');
}

// ---------------------------------------------------------------------
// INICIO DE ZONA
// ---------------------------------------------------------------------
function startZone() {
  zoneSnap = JSON.stringify(S); // para "reintentar zona"
  const z = S.zone, Z = ZONES[z];
  enemies = []; bullets = []; ebullets = []; nests = []; pickups = []; parts = []; texts = []; fires = []; eggs = []; obstacles = []; waves = [];
  boss = null; zoneState = 'nests'; zoneT = 0; purge = null;
  combo.n = 0; combo.t = 0;
  S.score = S.score || 0;
  if (!S.runId) S.runId = Date.now().toString(36);
  buildGround(z);
  const cx = W / 2, cy = H / 2;
  players = S.ducks.map((id, i) => makePlayer(DUCKS.find(d => d.id === id), i, cx + (i ? 40 : -20), cy));
  purify(cx, cy, 5, false);
  // nidos lejos del campamento
  const nNests = 4 + Math.floor(z / 2);
  for (let i = 0, tries = 0; i < nNests && tries < 500; tries++) {
    const x = rand(150, W - 150), y = rand(150, H - 150);
    if (Math.hypot(x - cx, y - cy) < 550) continue;
    if (nests.some(n => Math.hypot(n.x - x, n.y - y) < 420)) continue;
    const hp = (260 + z * 90);
    nests.push({ x, y, r: 38, hp, maxhp: hp, spT: rand(1, 3), corT: 0, flash: 0, t: rand(0, 5) });
    i++;
  }
  // decoración (obstáculos)
  for (let i = 0, tries = 0; i < 28 && tries < 800; tries++) {
    const x = rand(60, W - 60), y = rand(60, H - 60), r = rand(18, 38);
    if (Math.hypot(x - cx, y - cy) < 260) continue;
    if (nests.some(n => Math.hypot(n.x - x, n.y - y) < 140)) continue;
    if (obstacles.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 70)) continue;
    obstacles.push({ x, y, r, kind: Z.decor, seed: Math.random() });
    i++;
  }
  cam.x = cx - vw / 2; cam.y = cy - vh / 2;
  pressed = {}; mouse.down = false;
  buildHud(); showHud(true); updateHud();
  banner(`ZONA ${z + 1} · ${Z.name}`, Z.sub);
  mode = 'play';
}

// ---------------------------------------------------------------------
// ACTUALIZACIÓN
// ---------------------------------------------------------------------
function nearestPlayer(x, y) {
  let best = null, bd = Infinity;
  for (const p of players) if (p.alive) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p; } }
  return best;
}
function collideObstacles(o, r) {
  for (const ob of obstacles) {
    const dx = o.x - ob.x, dy = o.y - ob.y, d = Math.hypot(dx, dy), m = r + ob.r;
    if (d < m && d > 0) { o.x = ob.x + dx / d * m; o.y = ob.y + dy / d * m; return true; }
  }
  return false;
}
function keepIn(o, r) { o.x = clamp(o.x, r, W - r); o.y = clamp(o.y, r, H - r); }

function update(dt) {
  time += dt; S.time += dt; zoneT += dt;
  if (combo.t > 0) { combo.t -= dt; if (combo.t <= 0) combo.n = 0; }
  mouse.wx = mouse.x / scale + cam.x; mouse.wy = mouse.y / scale + cam.y;

  players.forEach(p => updatePlayer(p, dt));
  updateEnemies(dt);
  updateNests(dt);
  updateBullets(dt);
  updateEggs(dt);
  updateMisc(dt);
  updateZone(dt);
  updateCamera(dt);
  pressed = {};
}

function updatePlayer(p, dt) {
  p.inv -= dt; p.dashCd -= dt; p.recoil *= .7; p.muzzle -= dt; p.hurtT += dt;
  if (!p.alive) return;
  // --- movimiento (WASD o flechas) ---
  let mx = 0, my = 0;
  if (keys['w'] || keys['arrowup']) my--; if (keys['s'] || keys['arrowdown']) my++;
  if (keys['a'] || keys['arrowleft']) mx--; if (keys['d'] || keys['arrowright']) mx++;
  const ml = Math.hypot(mx, my); if (ml) { mx /= ml; my /= ml; }
  const onCorr = corruptAt(p.x, p.y);
  let sp = 260 * (1 + lv('spd') * .08) * (onCorr ? .82 : 1) * (p.slow > 0 ? .55 : 1);
  p.slow = (p.slow || 0) - dt;
  const dashKey = pressed[' '];
  if (dashKey && p.dashCd <= 0) {
    p.dashT = .18; p.dashCd = p.d.dashCd; p.inv = Math.max(p.inv, .25);
    p.dx = ml ? mx : Math.cos(p.aim); p.dy = ml ? my : Math.sin(p.aim);
    AU.quack(); feathers(p.x, p.y, 6, p.d.body);
  }
  if (p.dashT > 0) {
    p.dashT -= dt; p.x += p.dx * 780 * dt; p.y += p.dy * 780 * dt;
    if (Math.random() < .6) part(p.x, p.y + 10, 0, 0, .3, 'rgba(255,255,255,.5)', 8);
  } else {
    p.vx = lerp(p.vx, mx * sp, Math.min(1, dt * 14)); p.vy = lerp(p.vy, my * sp, Math.min(1, dt * 14));
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  p.moving = ml > 0 || p.dashT > 0;
  collideObstacles(p, p.r); keepIn(p, p.r);

  // --- corrupción: drena en suelo violeta, cura en suelo limpio ---
  if (onCorr) { p.hp -= (2.5 + S.zone * .4) * dt; if (Math.random() < dt * 6) part(p.x + rand(-10, 10), p.y + 14, 0, -30, .6, '#c04cff', 3); }
  else if (p.hurtT > 2.5 && p.hp < p.maxhp) { p.hp = Math.min(p.maxhp, p.hp + 4 * dt); if (Math.random() < dt * 4) part(p.x + rand(-12, 12), p.y, 0, -40, .7, '#7dff8a', 3); }

  // --- apuntar ---
  p.aim = Math.atan2(mouse.wy - (p.y - 2), mouse.wx - p.x);
  const wantFire = mouse.down || keys['j'];

  // --- disparar ---
  const d = p.d, rate = d.rate * (1 + lv('rate') * .12), cool = .55 * (1 + lv('cool') * .25);
  p.firing = wantFire && !p.over;
  if (p.firing) {
    p.spin += dt * 40;
    p.fireT -= dt;
    while (p.fireT <= 0) {
      p.fireT += 1 / rate;
      fire(p);
      p.heat += d.heat;
      if (p.heat >= 1) { p.heat = 1; p.over = true; AU.over(); ftext(p.x, p.y - 40, '¡RECALENTADA!', '#ff5a3a'); break; }
    }
    p.heat = Math.max(0, p.heat - cool * .25 * dt);
  } else {
    p.fireT = Math.max(0, p.fireT - dt);
    p.heat = Math.max(0, p.heat - cool * dt);
    if (p.over) { if (Math.random() < dt * 10) part(p.x + Math.cos(p.aim) * 40, p.y + Math.sin(p.aim) * 40, rand(-10, 10), -50, .8, 'rgba(200,200,200,.6)', 6); if (p.heat < .25) p.over = false; }
  }

  // --- huevo-granada ---
  const eggKey = pressed['q'] || pressed['rmb'] || pressed['e'];
  if (eggKey && p.eggs > 0) {
    p.eggs--;
    let tx = mouse.wx, ty = mouse.wy;
    const dd = Math.hypot(tx - p.x, ty - p.y), maxd = 420;
    if (dd > maxd) { tx = p.x + (tx - p.x) / dd * maxd; ty = p.y + (ty - p.y) / dd * maxd; }
    eggs.push({ x0: p.x, y0: p.y, x1: tx, y1: ty, t: 0, dur: .55, r: d.eggR, owner: p });
    AU.quack();
  }
  if (p.eggs < p.maxEggs) { p.eggT += dt; if (p.eggT > 12) { p.eggT = 0; p.eggs++; } }

  if (p.hp <= 0) killPlayer(p);
}

function fire(p) {
  const d = p.d, dmg = d.dmg * (1 + lv('dmg') * .15);
  const mx = p.x + Math.cos(p.aim) * 44, my = p.y - 2 + Math.sin(p.aim) * 44;
  for (let i = 0; i < d.pellets; i++) {
    const a = p.aim + rand(-d.spread, d.spread), s = d.bspeed * rand(.92, 1.05);
    bullets.push({ x: mx, y: my, vx: Math.cos(a) * s, vy: Math.sin(a) * s, dmg, pierce: d.pierce, life: d.life || .7, hit: new Set(), color: d.bc || '#ffe27a' });
  }
  p.recoil = 4; p.muzzle = .05;
  // casquillos
  const ca = p.aim + (Math.cos(p.aim) < 0 ? -1.6 : 1.6);
  part(p.x + Math.cos(p.aim) * 14, p.y + Math.sin(p.aim) * 14, Math.cos(ca) * rand(60, 120), Math.sin(ca) * rand(60, 120) - 80, .5, '#d4ae00', 3, 500, 'shell');
  shake(d.shk || (d.id === 'cuac' ? 1.5 : 2));
  AU.gun();
}

function killPlayer(p) {
  p.alive = false; p.hp = 0; p.over = false; p.firing = false;
  feathers(p.x, p.y, 30, p.d.body); burst(p.x, p.y, 20, '#b04cff', 250);
  AU.hurt(); AU.quack(); shake(14);
  if (!players.some(q => q.alive)) setTimeout(gameOver, 1200);
}

function hurtPlayer(p, dmg, fromX, fromY, slow = 0) {
  if (!p.alive || p.inv > 0 || mode !== 'play') return;
  p.hp -= dmg; p.inv = .6; p.hurtT = 0;
  comboBreak();
  if (slow) p.slow = slow;
  const a = Math.atan2(p.y - fromY, p.x - fromX); p.vx += Math.cos(a) * 300; p.vy += Math.sin(a) * 300;
  ftext(p.x, p.y - 30, '-' + Math.round(dmg), '#ff5a3a');
  feathers(p.x, p.y, 4, p.d.body); AU.hurt(); shake(8);
}

function updateEnemies(dt) {
  for (const e of enemies) {
    e.t += dt; e.flash -= dt; e.cd -= dt;
    e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= .85; e.ky *= .85;
    if (e.spawn > 0) { e.spawn -= dt; continue; }
    const p = nearestPlayer(e.x, e.y);
    if (!p) continue;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    if (e.boss) { updateBoss(e, p, dx, dy, d, dt); }
    else switch (e.T.ai) {
      case 'chase':
        e.vx = ux * e.sp + Math.cos(e.t * 3) * 25; e.vy = uy * e.sp + Math.sin(e.t * 3) * 25; break;
      case 'trail':
        e.vx = ux * e.sp; e.vy = uy * e.sp;
        if (e.cd <= 0) { e.cd = .14; fires.push({ x: e.x, y: e.y + 8, r: 15, life: 2.4 }); } break;
      case 'shooter': {
        const want = d > 330 ? 1 : d < 240 ? -1 : 0;
        e.vx = ux * e.sp * want + -uy * 40; e.vy = uy * e.sp * want + ux * 40;
        if (e.cd <= 0 && d < 650) { e.cd = rand(1.8, 2.4); for (let i = -1; i <= 1; i++) { const a = Math.atan2(dy, dx) + i * .25; ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 9, dmg: e.dmg, life: 3, kind: 'bubble', slow: 1.4 }); } AU.shot(); }
        break; }
      case 'charger':
        if (e.st === 0) { e.vx = ux * e.sp; e.vy = uy * e.sp; if (d < 380 && e.cd <= 0) { e.st = 1; e.stT = .7; e.cx = ux; e.cy = uy; } }
        else if (e.st === 1) { e.vx = e.vy = 0; e.stT -= dt; e.x += rand(-2, 2); if (e.stT <= 0) { e.st = 2; e.stT = .75; } }
        else { e.vx = e.cx * 540; e.vy = e.cy * 540; e.stT -= dt; if (Math.random() < .5) part(e.x, e.y + 20, rand(-30, 30), -20, .5, '#c08c3f', 6);
          if (e.stT <= 0) { e.st = 0; e.cd = 2.5; } }
        break;
      case 'dasher':
        if (e.st === 0) { e.vx = ux * e.sp * .4; e.vy = uy * e.sp * .4; if (e.cd <= 0) { e.st = 1; e.stT = .24; e.cx = ux; e.cy = uy; } }
        else { e.vx = e.cx * 640; e.vy = e.cy * 640; e.stT -= dt; part(e.x + rand(-8, 8), e.y + rand(-8, 8), 0, 0, .25, '#fff27a', 5);
          if (e.stT <= 0) { e.st = 0; e.cd = rand(.7, 1.1); } }
        break;
      case 'orbiter': {
        // Pato Fantasma: a ratos se vuelve intangible (las balas lo atraviesan)
        e.ghost = Math.sin(e.t * 1.4) > .45;
        e.ang += dt * .9;
        const tx = p.x + Math.cos(e.ang) * 250, ty = p.y + Math.sin(e.ang) * 250;
        const ex = tx - e.x, ey = ty - e.y, el = Math.hypot(ex, ey) || 1;
        e.vx = ex / el * e.sp * 1.3; e.vy = ey / el * e.sp * 1.3;
        if (e.cd <= 0) { e.cd = rand(1.4, 1.9); const a = Math.atan2(dy, dx); ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 7, dmg: e.dmg, life: 2.5, kind: 'blade' }); AU.shot(); }
        break; }
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (Math.abs(e.vx) > 5) e.face = e.vx > 0 ? -1 : 1;
    if (e.T.ai !== 'orbiter' && collideObstacles(e, e.r) && e.st === 2 && e.T.ai === 'charger') { e.st = 0; e.cd = 1.5; shake(6); burst(e.x, e.y, 12, '#8a8a8a', 150); }
    keepIn(e, e.r);
    // contacto
    for (const q of players) if (q.alive && Math.hypot(q.x - e.x, q.y - e.y) < q.r + e.r * .85) hurtPlayer(q, e.dmg, e.x, e.y);
  }
  // separación
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * .9, d2 = dx * dx + dy * dy;
    if (d2 < m * m && d2 > .01) {
      const d = Math.sqrt(d2), push = (m - d) / 2, nx = dx / d, ny = dy / d;
      const wa = a.boss ? 0 : 1, wb = b.boss ? 0 : 1;
      a.x -= nx * push * wa * (wb ? 1 : 2); a.y -= ny * push * wa * (wb ? 1 : 2);
      b.x += nx * push * wb * (wa ? 1 : 2); b.y += ny * push * wb * (wa ? 1 : 2);
    }
  }
}

function updateBoss(b, p, dx, dy, d, dt) {
  const enraged = b.hp < b.maxhp * .5, type = b.type, a0 = Math.atan2(dy, dx);
  // la Corrupción sigue al rey
  if (Math.random() < dt * 8) { const a = rand(0, TAU), r = rand(0, 110); setCell(Math.floor((b.x + Math.cos(a) * r) / CELL), Math.floor((b.y + Math.sin(a) * r) / CELL), 1); }
  if (b.charge > 0) {
    b.charge -= dt; b.vx = b.cx * 600; b.vy = b.cy * 600;
    if (Math.random() < .7) part(b.x + rand(-40, 40), b.y + 50, 0, -30, .5, b.T.c, 8);
    if (type === 'chamuscado' && Math.random() < .6) fires.push({ x: b.x, y: b.y + 30, r: 26, life: 3 });
    return;
  }
  b.vx = dx / d * b.sp * (enraged ? 1.4 : 1); b.vy = dy / d * b.sp * (enraged ? 1.4 : 1);
  if (type === 'chamuscado' && Math.random() < dt * 6) fires.push({ x: b.x, y: b.y + 30, r: 22, life: 3 });
  if (type === 'fantasma') { b.ang += dt; b.vx += Math.cos(b.ang) * 120; b.vy += Math.sin(b.ang) * 120; }
  if (b.st > 0) { // ráfaga en espiral en curso
    b.st -= dt; b.spT = (b.spT || 0) - dt;
    if (b.spT <= 0) { b.spT = enraged ? .06 : .09; b.pat += .32; for (let k = 0; k < 2; k++) eshot(b, b.pat + k * Math.PI, 230); }
    return;
  }
  if (b.cd > 0) return;
  const pats = ['ring', 'spiral', 'summon', 'charge', 'special'];
  const pt = pick(pats);
  b.cd = (enraged ? 1.6 : 2.4) + rand(0, .6);
  if (pt === 'ring') {
    const n = enraged ? 26 : 18, off = rand(0, TAU);
    for (let i = 0; i < n; i++) eshot(b, off + i / n * TAU, 220);
    if (enraged) setTimeout(() => { if (b.hp > 0 && mode === 'play') for (let i = 0; i < n; i++) eshot(b, off + (i + .5) / n * TAU, 180); }, 350);
  } else if (pt === 'spiral') { b.st = 1.6; }
  else if (pt === 'summon') {
    const n = enraged ? 5 : 3;
    for (let i = 0; i < n; i++) { const a = rand(0, TAU); spawnEnemy(b.type, clamp(b.x + Math.cos(a) * 130, 40, W - 40), clamp(b.y + Math.sin(a) * 130, 40, H - 40)); }
    AU.roar();
  } else if (pt === 'charge') { b.charge = .9; b.cx = dx / d; b.cy = dy / d; shake(6); AU.roar(); }
  else { // ataque propio de cada rey
    if (type === 'podrido') { for (let i = 0; i < 8; i++) { const a = a0 + rand(-.6, .6); ebullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * rand(200, 320), vy: Math.sin(a) * rand(200, 320), r: 9, dmg: 14, life: 3, kind: 'leaf' }); } }
    else if (type === 'chamuscado') { for (let i = 0; i < 10; i++) { const a = rand(0, TAU), r = rand(80, 260); fires.push({ x: p.x + Math.cos(a) * r * .5, y: p.y + Math.sin(a) * r * .5, r: 30, life: 2.5, warn: .8 }); } }
    else if (type === 'ahogado') { for (let i = -2; i <= 2; i++) { const a = a0 + i * .22; ebullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 20, dmg: 18, life: 4, kind: 'bubble', slow: 2 }); } }
    else if (type === 'acorazado') { waves.push({ x: b.x, y: b.y, r: 40, max: 520, sp: 340, dmg: 22, hit: new Set() }); shake(16); AU.boom(); }
    else if (type === 'electrico') { // teletransporte junto al pato y anillo eléctrico
      burst(b.x, b.y, 30, '#fff27a', 300);
      const a = rand(0, TAU); b.x = clamp(p.x + Math.cos(a) * 260, 80, W - 80); b.y = clamp(p.y + Math.sin(a) * 260, 80, H - 80);
      burst(b.x, b.y, 30, '#fff27a', 300);
      setTimeout(() => { if (b.hp > 0 && mode === 'play') for (let i = 0; i < 16; i++) eshot(b, i / 16 * TAU, 300); }, 400);
    } else { for (let i = 0; i < 3; i++) setTimeout(() => { if (b.hp > 0 && mode === 'play') { const q = nearestPlayer(b.x, b.y); if (!q) return; const a = Math.atan2(q.y - b.y, q.x - b.x); for (let k = -3; k <= 3; k++) eshot(b, a + k * .12, 360, 'blade'); } }, i * 300); }
  }
}
function eshot(b, a, s, kind) {
  ebullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 9, dmg: b.boss ? 15 : b.dmg, life: 4, kind: kind || 'orb', color: b.T.c });
  AU.shot();
}

function damageEnemy(e, dmg, fromX, fromY) {
  e.hp -= dmg; e.flash = .07;
  if (!e.boss) { const a = Math.atan2(e.y - fromY, e.x - fromX), k = e.T.ai === 'charger' ? 60 : 160; e.kx += Math.cos(a) * k; e.ky += Math.sin(a) * k; }
  ftext(e.x, e.y - e.r - 10, Math.round(dmg), dmg > 30 ? '#ffcf3a' : '#fff');
  AU.hit();
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  // Pato Podrido: la primera vez que cae, se vuelve a levantar
  if (e.type === 'podrido' && !e.boss && !e.revived) {
    e.revived = true; e.hp = e.maxhp * .5; e.spawn = e.spawnMax = .9; e.kx = e.ky = 0;
    feathers(e.x, e.y, 6, ZSKIN.podrido.body); burst(e.x, e.y, 10, '#b04cff', 120, .5);
    ftext(e.x, e.y - e.r - 20, '¡SE LEVANTA!', '#c6d6a4');
    AU.die();
    return;
  }
  e.dead = true;
  S.kills++;
  if (e.boss) { bossDown(e); return; }
  comboHit();
  const pts = addScore(PTS[e.type] * (e.elite ? 3 : 1));
  ftext(e.x, e.y - e.r - 26, '+' + pts, '#ffd93d');
  const cells = (e.T.ai === 'charger' ? 3 : 2) + Math.floor(lv('pure') / 2) + (e.elite ? 2 : 0);
  purify(e.x, e.y, cells);
  burst(e.x, e.y, 18, e.T.c, 260, .6, 5); burst(e.x, e.y, 10, '#b04cff', 180, .5, 4);
  feathers(e.x, e.y, 8, ZSKIN[e.type].body);
  AU.die(); shake(3);
  const n = e.T.bread * (e.elite ? 4 : 1);
  for (let i = 0; i < n; i++) pickups.push({ x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), vx: rand(-120, 120), vy: rand(-120, 120), kind: 'bread', t: 0 });
  if (Math.random() < .07) pickups.push({ x: e.x, y: e.y, vx: 0, vy: 0, kind: 'corn', t: 0 });
  if (Math.random() < .03) pickups.push({ x: e.x, y: e.y, vx: 0, vy: 0, kind: 'egg', t: 0 });
}
function bossDown(b) {
  boss.hp = 0; zoneState = 'purge';
  AU.boom(); AU.win(); shake(30);
  S.kings = (S.kings || 0) + 1;
  ftext(b.x, b.y - 140, 'REY +' + fmt(addScore(2000)), '#ffd93d', true);
  for (let i = 0; i < 6; i++) setTimeout(() => { burst(b.x + rand(-60, 60), b.y + rand(-60, 60), 40, pick([b.T.c, '#b04cff', '#fff']), 450, 1, 7); feathers(b.x + rand(-50, 50), b.y + rand(-50, 50), 10, ZSKIN[b.type].body); AU.boom(); }, i * 160);
  for (let i = 0; i < 40; i++) pickups.push({ x: b.x, y: b.y, vx: rand(-300, 300), vy: rand(-300, 300), kind: 'bread', t: 0 });
  enemies.forEach(e => { if (!e.boss && !e.dead) { e.dead = true; burst(e.x, e.y, 12, e.T.c, 200); } });
  ebullets = [];
  purge = { x: b.x, y: b.y, r: 0 };
  toast('¡' + ZONES[S.zone].king + ' DERROTADO!', 'good');
}

function updateNests(dt) {
  if (zoneState !== 'nests') return;
  const cur = ORDER[S.zone]; // cada zona solo tiene su propio pato zombi
  const cap = 9 + S.zone * 3;
  for (const n of nests) {
    if (n.hp <= 0) continue;
    n.t += dt; n.flash -= dt; n.spT -= dt; n.corT -= dt;
    // la corrupción se regenera alrededor del nido
    if (n.corT <= 0) {
      n.corT = .35 - S.zone * .03;
      const a = rand(0, TAU), r = rand(0, 7) * CELL;
      setCell(Math.floor((n.x + Math.cos(a) * r) / CELL), Math.floor((n.y + Math.sin(a) * r) / CELL), 1);
    }
    const near = players.some(p => p.alive && Math.hypot(p.x - n.x, p.y - n.y) < 1100);
    if (n.spT <= 0 && enemies.length < cap && near) {
      n.spT = rand(2.2, 3.6) - S.zone * .2;
      const a = rand(0, TAU);
      spawnEnemy(cur, n.x + Math.cos(a) * 60, n.y + Math.sin(a) * 60, Math.random() < .04 + S.zone * .01);
    }
  }
}

function hitNest(n, dmg) {
  n.hp -= dmg; n.flash = .07; AU.hit();
  if (n.hp <= 0) {
    n.hp = 0; AU.nest(); shake(16);
    burst(n.x, n.y, 60, '#b04cff', 420, 1, 6); burst(n.x, n.y, 30, '#ff7ae0', 300, .8, 5);
    purify(n.x, n.y, 6);
    S.nests = (S.nests || 0) + 1;
    ftext(n.x, n.y - 70, 'NIDO +' + fmt(addScore(200)), '#ffd93d', true);
    for (let i = 0; i < 12; i++) pickups.push({ x: n.x, y: n.y, vx: rand(-250, 250), vy: rand(-250, 250), kind: 'bread', t: 0 });
    pickups.push({ x: n.x, y: n.y, vx: 0, vy: 0, kind: 'corn', t: 0 });
    const left = nests.filter(m => m.hp > 0).length;
    if (left) toast(`¡NIDO DESTRUIDO! Quedan ${left}`, 'good');
    else {
      zoneState = 'boss';
      // el rey aparece en el centro de los nidos, lejos de los patos
      let bx = W / 2, by = H / 2, best = 0;
      for (let i = 0; i < 30; i++) { const x = rand(200, W - 200), y = rand(200, H - 200), p = nearestPlayer(x, y), d = p ? Math.hypot(p.x - x, p.y - y) : 0; if (d > best && d < 900) { best = d; bx = x; by = y; } }
      setTimeout(() => { if (mode === 'play' || mode === 'pause') spawnBoss(bx, by); }, 1500);
      toast('¡TODOS LOS NIDOS CAÍDOS! Algo grande se acerca...', 'bad');
      shake(10);
    }
  }
}

function updateBullets(dt) {
  for (const b of bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.x < 0 || b.y < 0 || b.x > W || b.y > H) { b.life = 0; continue; }
    for (const ob of obstacles) if ((b.x - ob.x) ** 2 + (b.y - ob.y) ** 2 < ob.r * ob.r) { b.life = 0; part(b.x, b.y, rand(-60, 60), rand(-60, 60), .2, '#ddd', 3); break; }
    if (b.life <= 0) continue;
    for (const e of enemies) {
      if (e.dead || e.spawn > 0 || e.ghost || b.hit.has(e)) continue;
      if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 < (e.r + 4) ** 2) {
        b.hit.add(e); damageEnemy(e, b.dmg, b.x - b.vx * .02, b.y - b.vy * .02);
        part(b.x, b.y, -b.vx * .1 + rand(-50, 50), -b.vy * .1 + rand(-50, 50), .25, e.T.c, 4);
        if (b.pierce-- <= 0) { b.life = 0; break; }
      }
    }
    if (b.life <= 0) continue;
    for (const n of nests) if (n.hp > 0 && (b.x - n.x) ** 2 + (b.y - n.y) ** 2 < n.r * n.r) { hitNest(n, b.dmg); b.life = 0; part(b.x, b.y, rand(-80, 80), rand(-80, 80), .3, '#ff7ae0', 4); break; }
  }
  bullets = bullets.filter(b => b.life > 0);
  enemies = enemies.filter(e => !e.dead);

  for (const b of ebullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.kind === 'bubble') { b.vx *= 1 - dt * .3; b.vy *= 1 - dt * .3; }
    for (const ob of obstacles) if ((b.x - ob.x) ** 2 + (b.y - ob.y) ** 2 < ob.r * ob.r) { b.life = 0; break; }
    for (const p of players) if (p.alive && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (b.r + p.r * .8) ** 2) {
      if (p.inv <= 0) { hurtPlayer(p, b.dmg, b.x - b.vx, b.y - b.vy, b.slow || 0); b.life = 0; }
    }
  }
  ebullets = ebullets.filter(b => b.life > 0 && b.x > -50 && b.y > -50 && b.x < W + 50 && b.y < H + 50);

  // ondas de choque del Pato Coloso
  for (const w of waves) {
    w.r += w.sp * dt;
    for (const p of players) if (p.alive && !w.hit.has(p)) { const d = Math.hypot(p.x - w.x, p.y - w.y); if (Math.abs(d - w.r) < 22) { w.hit.add(p); hurtPlayer(p, w.dmg, w.x, w.y); } }
  }
  waves = waves.filter(w => w.r < w.max);
}

function updateEggs(dt) {
  for (const g of eggs) {
    g.t += dt;
    if (g.t >= g.dur) {
      g.done = true;
      const x = g.x1, y = g.y1, r = g.r, dmg = 80 * (1 + lv('dmg') * .15);
      AU.boom(); shake(12);
      burst(x, y, 40, '#ffd93d', 380, .7, 6); burst(x, y, 25, '#fff6dc', 300, .6, 5); burst(x, y, 10, '#ee8130', 200, .5, 8);
      for (let i = 0; i < 8; i++) part(x, y, rand(-200, 200), rand(-300, -100), 1, '#fff6dc', 6, 500, 'shell');
      for (const e of enemies) if (!e.dead && !e.ghost && e.spawn <= 0 && Math.hypot(e.x - x, e.y - y) < r + e.r) damageEnemy(e, e.boss ? dmg * .6 : dmg, x, y);
      for (const n of nests) if (n.hp > 0 && Math.hypot(n.x - x, n.y - y) < r + n.r) hitNest(n, dmg * 1.2);
      purify(x, y, Math.round(r / CELL));
      fires.push({ x, y, r: r * .9, life: .35, boom: true });
    }
  }
  eggs = eggs.filter(g => !g.done);
  enemies = enemies.filter(e => !e.dead);
}

function updateMisc(dt) {
  // fuego (Patos Chamuscados)
  for (const f of fires) {
    f.life -= dt;
    if (f.warn > 0) { f.warn -= dt; continue; }
    if (f.boom) continue;
    for (const p of players) if (p.alive && p.dashT <= 0 && Math.hypot(p.x - f.x, p.y - f.y) < f.r + 10) { p.hp -= 18 * dt; p.hurtT = 0; if (Math.random() < dt * 8) part(p.x, p.y, 0, -60, .4, '#ff8a3a', 4); }
  }
  fires = fires.filter(f => f.life > 0);

  // recoger pan / maíz / huevos
  const mr = 90 * (1 + lv('magnet') * .6);
  for (const k of pickups) {
    k.t += dt;
    k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= .9; k.vy *= .9;
    const p = nearestPlayer(k.x, k.y); if (!p) continue;
    const d = Math.hypot(p.x - k.x, p.y - k.y);
    if (k.t > .3 && (d < mr || zoneState === 'purge' || zoneState === 'clear')) { const s = zoneState === 'nests' || zoneState === 'boss' ? 520 : 900; k.x += (p.x - k.x) / d * s * dt; k.y += (p.y - k.y) / d * s * dt; }
    if (d < 22 && k.t > .3) {
      k.got = true;
      if (k.kind === 'bread') { S.bread++; AU.pick(); }
      else if (k.kind === 'corn') { players.forEach(q => { if (q.alive) q.hp = Math.min(q.maxhp, q.hp + 30); }); AU.heal(); ftext(p.x, p.y - 40, '+30', '#7dff8a', true); }
      else { p.eggs = Math.min(p.maxEggs, p.eggs + 1); AU.heal(); ftext(p.x, p.y - 40, '+1 HUEVO', '#fff6dc'); }
    }
    if (k.t > 25 && k.kind === 'bread') k.got = true;
  }
  pickups = pickups.filter(k => !k.got);

  for (const q of parts) {
    q.life -= dt; q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
    if (q.kind === 'feather') { q.vx *= .96; q.vy = Math.min(q.vy, 40); q.x += Math.sin(q.life * 8) * 30 * dt; }
    else if (q.kind === 'shell') { q.vx *= .95; }
    else { q.vx *= .92; q.vy *= .92; }
  }
  parts = parts.filter(q => q.life > 0);
  for (const t of texts) { t.life -= dt; t.y -= 50 * dt; }
  texts = texts.filter(t => t.life > 0);
}

function updateZone(dt) {
  if (zoneState === 'purge' && purge) {
    purge.r += 900 * dt;
    const rc = Math.ceil(purge.r / CELL), cx = Math.floor(purge.x / CELL), cy = Math.floor(purge.y / CELL);
    const inner = Math.max(0, rc - 3);
    for (let dy = -rc; dy <= rc; dy++) for (let dx = -rc; dx <= rc; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > rc * rc || d2 < inner * inner) continue;
      if (setCell(cx + dx, cy + dy, 0) && Math.random() < .08) part((cx + dx + .5) * CELL, (cy + dy + .5) * CELL, 0, -rand(30, 80), 1, '#b8ffb0', 4);
    }
    if (purge.r > Math.hypot(W, H)) {
      // bonus de zona: más puntos cuanto más rápido la hayas liberado
      const bonus = addScore(1000 + Math.max(0, 300 - zoneT) * 5, false);
      setTimeout(() => toast('BONUS DE ZONA +' + fmt(bonus), 'good'), 600);
      purge = null; zoneState = 'clear'; zoneT = 0;
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) setCell(x, y, 0);
      players.forEach(p => { if (!p.alive) { p.alive = true; p.hp = p.maxhp * .5; } });
      banner('¡ZONA LIBERADA!', 'La Plaga retrocede. El mundo vuelve a respirar aquí.');
    }
  }
  if (zoneState === 'clear' && zoneT > 3.2 && mode === 'play') {
    S.zone++;
    if (S.zone >= ZONES.length) victory(); else openShop();
  }
}

function updateCamera(dt) {
  const alive = players.filter(p => p.alive), focus = alive.length ? alive : players;
  let tx = 0, ty = 0; focus.forEach(p => { tx += p.x; ty += p.y; }); tx /= focus.length; ty /= focus.length;
  // la cámara se adelanta un poco hacia donde apuntas
  if (alive.length) { tx += (mouse.wx - tx) * .18; ty += (mouse.wy - ty) * .18; }
  const gx = vw > W ? (W - vw) / 2 : clamp(tx - vw / 2, 0, W - vw), gy = vh > H ? (H - vh) / 2 : clamp(ty - vh / 2, 0, H - vh);
  cam.x = lerp(cam.x, gx, Math.min(1, dt * 6)); cam.y = lerp(cam.y, gy, Math.min(1, dt * 6));
  cam.shake = Math.max(0, cam.shake - dt * 40);
}

// ---------------------------------------------------------------------
// RENDER
// ---------------------------------------------------------------------
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120a1e'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (!players.length) return;
  const sx = cam.shake ? rand(-cam.shake, cam.shake) * .5 : 0, sy = cam.shake ? rand(-cam.shake, cam.shake) * .5 : 0;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, -(cam.x + sx) * scale * dpr, -(cam.y + sy) * scale * dpr);
  ctx.imageSmoothingEnabled = false;
  const x0 = Math.max(0, Math.floor(cam.x)), y0 = Math.max(0, Math.floor(cam.y));
  const w0 = Math.min(W - x0, Math.ceil(vw) + 2), h0 = Math.min(H - y0, Math.ceil(vh) + 2);
  if (w0 > 0 && h0 > 0) ctx.drawImage(ground, x0, y0, w0, h0, x0, y0, w0, h0);
  ctx.imageSmoothingEnabled = true;
  // borde del mundo
  ctx.strokeStyle = '#2a2640'; ctx.lineWidth = 8; ctx.strokeRect(-4, -4, W + 8, H + 8);

  // charcos de fuego
  for (const f of fires) {
    if (f.boom) { ctx.fillStyle = `rgba(255,240,180,${f.life * 2})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.2 - f.life), 0, TAU); ctx.fill(); continue; }
    if (f.warn > 0) { ctx.strokeStyle = `rgba(255,90,58,${.4 + Math.sin(time * 30) * .3})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.stroke(); continue; }
    const a = Math.min(1, f.life);
    const g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.r);
    g.addColorStop(0, `rgba(255,230,120,${.9 * a})`); g.addColorStop(.5, `rgba(238,129,48,${.7 * a})`); g.addColorStop(1, 'rgba(176,76,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y + Math.sin(time * 20 + f.x) * 2, f.r, 0, TAU); ctx.fill();
  }
  // ondas de choque
  for (const w of waves) { ctx.strokeStyle = `rgba(192,140,63,${1 - w.r / w.max})`; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, TAU); ctx.stroke(); }

  // pan, maíz, huevos
  for (const k of pickups) drawPickup(k);

  // nidos
  for (const n of nests) drawNest(n);

  // entidades ordenadas por Y
  const list = [];
  obstacles.forEach(o => list.push({ y: o.y, f: () => drawObstacle(o) }));
  enemies.forEach(e => list.push({ y: e.y + e.r, f: () => drawEnemy(e) }));
  players.forEach(p => list.push({ y: p.y + 18, f: () => drawPlayer(p) }));
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());

  // balas de los patos
  ctx.lineCap = 'round';
  for (const b of bullets) {
    ctx.strokeStyle = b.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(b.x - b.vx * .018, b.y - b.vy * .018); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x - b.vx * .008, b.y - b.vy * .008); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // balas de los patos zombi
  for (const b of ebullets) drawEBullet(b);

  // huevos en vuelo
  for (const g of eggs) {
    const t = g.t / g.dur, x = lerp(g.x0, g.x1, t), y = lerp(g.y0, g.y1, t), h = Math.sin(t * Math.PI) * 110;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 10, 8, 4, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(x, y - h); ctx.rotate(t * 12);
    ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#2a2640'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 10, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,217,61,.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(g.x1, g.y1, g.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }

  // partículas
  for (const q of parts) {
    const a = Math.min(1, q.life / q.max * 1.5);
    ctx.globalAlpha = a; ctx.fillStyle = q.color;
    if (q.kind === 'feather') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.beginPath(); ctx.ellipse(0, 0, q.size, q.size * .35, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(42,38,64,.5)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
    else if (q.kind === 'shell') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillRect(-q.size, -q.size / 2, q.size * 2, q.size); ctx.restore(); }
    else ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
  }
  ctx.globalAlpha = 1;

  // números de daño
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const t of texts) {
    ctx.globalAlpha = Math.min(1, t.life * 2);
    ctx.font = (t.big ? 16 : 11) + 'px "Press Start 2P", monospace';
    ctx.strokeStyle = '#2a2640'; ctx.lineWidth = 4; ctx.strokeText(t.s, t.x, t.y);
    ctx.fillStyle = t.color; ctx.fillText(t.s, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  // indicadores de nidos / rey fuera de pantalla
  const marks = nests.filter(n => n.hp > 0).map(n => ({ x: n.x, y: n.y, c: '#c04cff' }));
  if (boss && boss.hp > 0) marks.push({ x: boss.x, y: boss.y, c: '#e63946' });
  for (const m of marks) {
    if (m.x > cam.x && m.x < cam.x + vw && m.y > cam.y && m.y < cam.y + vh) continue;
    const cx = cam.x + vw / 2, cy = cam.y + vh / 2, a = Math.atan2(m.y - cy, m.x - cx);
    const ex = clamp(m.x, cam.x + 30, cam.x + vw - 30), ey = clamp(m.y, cam.y + 30, cam.y + vh - 30);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = m.c; ctx.strokeStyle = '#2a2640'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }

  // mira (solo J1 con ratón)
  if (mode === 'play' && players[0] && players[0].alive) {
    const p = players[0], mx = mouse.wx, my = mouse.wy;
    ctx.strokeStyle = p.over ? '#e63946' : '#fff'; ctx.lineWidth = 2.5;
    const r = 10 + (p.firing ? 3 + p.d.spread * 30 : 0);
    ctx.beginPath(); ctx.arc(mx, my, r, 0, TAU); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(mx + Math.cos(a) * (r - 4), my + Math.sin(a) * (r - 4)); ctx.lineTo(mx + Math.cos(a) * (r + 6), my + Math.sin(a) * (r + 6)); ctx.stroke(); }
  }

  // viñeta de Corrupción en pantalla
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const corrA = (1 - purePct()) * .45 + (players.some(p => p.alive && corruptAt(p.x, p.y)) ? .12 + Math.sin(time * 4) * .04 : 0);
  const vg = ctx.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * .35, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * .75);
  vg.addColorStop(0, 'rgba(60,10,90,0)'); vg.addColorStop(1, `rgba(60,10,90,${corrA})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, cv.width, cv.height);
  const lowHp = players.find(p => p.alive && p.hp / p.maxhp < .3);
  if (lowHp) { ctx.fillStyle = `rgba(230,57,70,${.08 + Math.sin(time * 6) * .05})`; ctx.fillRect(0, 0, cv.width, cv.height); }
}

function drawPlayer(p) {
  if (!p.alive) {
    // pato caído
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 2); ctx.globalAlpha = .6;
    drawDuck(ctx, p.d, 0, 0, 0, 0, false); ctx.restore(); ctx.globalAlpha = 1;
    return;
  }
  if (p.inv > 0 && p.dashT <= 0 && Math.floor(time * 20) % 2) ctx.globalAlpha = .5;
  drawDuck(ctx, p.d, p.x, p.y, p.aim, time, p.moving, { recoil: p.recoil, spin: p.spin, flash: p.muzzle > 0 });
  ctx.globalAlpha = 1;
}

function drawEnemy(e) {
  ctx.save(); ctx.translate(e.x, e.y);
  if (e.spawn > 0) { const k = 1 - e.spawn / (e.spawnMax || (e.boss ? 1.5 : .4)); ctx.globalAlpha = k; ctx.scale(k, k); }
  else if (e.ghost) ctx.globalAlpha = .3 + Math.sin(time * 20) * .05;
  // aura de corrupción
  const ar = e.r * (e.boss ? 1.6 : 1.3);
  const g = ctx.createRadialGradient(0, e.r * .5, 2, 0, e.r * .5, ar);
  g.addColorStop(0, e.elite || e.boss ? 'rgba(255,60,120,.55)' : 'rgba(176,76,255,.45)'); g.addColorStop(1, 'rgba(176,76,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, e.r * .5, ar, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, e.r * .9, e.r, e.r * .3, 0, 0, TAU); ctx.fill();
  if (e.T.ai === 'charger' && e.st === 1) { ctx.fillStyle = 'rgba(255,60,60,.35)'; ctx.beginPath(); ctx.arc(0, 0, e.r * 1.4, 0, TAU); ctx.fill(); }
  // pato zombi (el Pato Fantasma flota)
  const s = e.boss ? 3.2 : e.r / 20;
  if (e.T.ai === 'orbiter') ctx.translate(0, -8 * s + Math.sin(e.t * 3) * 3);
  ctx.scale(s, s);
  drawZombieDuck(ctx, e.type, e.t, -e.face, { flash: e.flash > 0, boss: e.boss, elite: e.elite, xeye: e.xeye, fast: e.T.ai === 'dasher' || e.T.ai === 'trail' });
  ctx.restore();
  // barra de vida para élites
  if (e.elite && !e.boss && e.hp < e.maxhp) {
    ctx.fillStyle = '#3b3654'; ctx.fillRect(e.x - 24, e.y - e.r - 34, 48, 6);
    ctx.fillStyle = '#e63946'; ctx.fillRect(e.x - 23, e.y - e.r - 33, 46 * e.hp / e.maxhp, 4);
  }
}

function drawNest(n) {
  if (n.hp <= 0) {
    ctx.fillStyle = 'rgba(42,38,64,.6)'; ctx.beginPath(); ctx.ellipse(n.x, n.y + 10, 40, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a4a6a'; for (let i = 0; i < 5; i++) { const a = i * 1.3; ctx.fillRect(n.x + Math.cos(a) * 24 - 5, n.y + Math.sin(a) * 10, 10, 8); }
    return;
  }
  const pul = 1 + Math.sin(n.t * 3) * .06;
  const g = ctx.createRadialGradient(n.x, n.y, 5, n.x, n.y, 110 * pul);
  g.addColorStop(0, 'rgba(255,90,220,.45)'); g.addColorStop(1, 'rgba(176,76,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, 110 * pul, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(n.x, n.y + 26, 44, 14, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2a2640'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  const crystals = [[-26, 10, 14, 40], [24, 8, 13, 36], [-10, 14, 12, 30], [10, 16, 11, 26], [0, 6, 18, 62]];
  for (const [ox, oy, w, h] of crystals) {
    ctx.fillStyle = n.flash > 0 ? '#fff' : '#6a2a9a';
    ctx.beginPath(); ctx.moveTo(n.x + ox - w / 2, n.y + oy); ctx.lineTo(n.x + ox, n.y + oy - h * pul); ctx.lineTo(n.x + ox + w / 2, n.y + oy); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = n.flash > 0 ? '#fff' : '#b04cff';
    ctx.beginPath(); ctx.moveTo(n.x + ox - w / 4, n.y + oy - 2); ctx.lineTo(n.x + ox, n.y + oy - h * pul + 6); ctx.lineTo(n.x + ox + w / 6, n.y + oy - 2); ctx.closePath(); ctx.fill();
  }
  // ojo
  const p = nearestPlayer(n.x, n.y), la = p ? Math.atan2(p.y - n.y, p.x - n.x) : 0;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(n.x, n.y - 22, 9, 6 * Math.abs(Math.sin(n.t * .7) * .5 + .6), 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(n.x + Math.cos(la) * 3, n.y - 22 + Math.sin(la) * 2, 3, 0, TAU); ctx.fill();
  if (n.hp < n.maxhp) {
    ctx.fillStyle = '#3b3654'; ctx.fillRect(n.x - 32, n.y - 82, 64, 8);
    ctx.fillStyle = '#ff7ae0'; ctx.fillRect(n.x - 31, n.y - 81, 62 * n.hp / n.maxhp, 6);
  }
  if (Math.random() < .2) part(n.x + rand(-30, 30), n.y + rand(-40, 10), 0, -rand(20, 60), 1, '#c04cff', 3);
}

function drawObstacle(o) {
  const c = corruptAt(o.x, o.y), r = o.r, x = o.x, y = o.y;
  ctx.strokeStyle = '#2a2640'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + r * .6, r * 1.05, r * .35, 0, 0, TAU); ctx.fill();
  switch (o.kind) {
    case 'tree':
      ctx.fillStyle = c ? '#3a2a3a' : '#7a4a2a'; ctx.fillRect(x - r * .2, y - r * .6, r * .4, r * 1.1); ctx.strokeRect(x - r * .2, y - r * .6, r * .4, r * 1.1);
      if (c) { ctx.strokeStyle = '#5a2a7a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - r * .5); ctx.lineTo(x - r * .8, y - r * 1.4); ctx.moveTo(x, y - r * .6); ctx.lineTo(x + r * .7, y - r * 1.5); ctx.moveTo(x, y - r * .5); ctx.lineTo(x + r * .1, y - r * 1.8); ctx.stroke(); }
      else { ctx.fillStyle = '#3a9a3a'; ctx.beginPath(); ctx.arc(x, y - r * 1.2, r * .95, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5cc85c'; ctx.beginPath(); ctx.arc(x - r * .3, y - r * 1.45, r * .4, 0, TAU); ctx.fill(); }
      break;
    case 'rock': case 'pillar': {
      const h = o.kind === 'pillar' ? r * 2.2 : r * 1.1;
      ctx.fillStyle = c ? '#4a3a5a' : (o.kind === 'pillar' ? '#b07a4a' : '#6a5a5a');
      ctx.beginPath(); ctx.moveTo(x - r, y + r * .3); ctx.lineTo(x - r * .8, y - h); ctx.lineTo(x + r * .6, y - h - r * .2); ctx.lineTo(x + r, y + r * .3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c ? '#b04cff' : 'rgba(255,255,255,.18)'; ctx.fillRect(x - r * .5, y - h * .7, r * .3, r * .5);
      break; }
    case 'reed':
      ctx.fillStyle = c ? '#4a2a6a' : '#4a9aaa'; ctx.beginPath(); ctx.ellipse(x, y, r, r * .55, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = c ? '#7a3aaa' : '#3a8a3a'; ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * r * .3, y); ctx.lineTo(x + i * r * .4 + Math.sin(time * 2 + i) * 3, y - r * 1.4 + Math.abs(i) * 6); ctx.stroke(); }
      break;
    case 'rod':
      ctx.fillStyle = c ? '#3a2a4a' : '#7a7a8a'; ctx.fillRect(x - 6, y - r * 2.4, 12, r * 2.6); ctx.strokeRect(x - 6, y - r * 2.4, 12, r * 2.6);
      ctx.fillStyle = c ? '#b04cff' : '#f7d02c'; ctx.beginPath(); ctx.arc(x, y - r * 2.4, 9 + Math.sin(time * 8 + o.seed * 9) * 2, 0, TAU); ctx.fill(); ctx.stroke();
      break;
    default: // nube sólida
      ctx.fillStyle = c ? '#6a4a8a' : '#ffffff';
      ctx.beginPath(); ctx.arc(x - r * .5, y - r * .3, r * .6, 0, TAU); ctx.arc(x + r * .4, y - r * .4, r * .7, 0, TAU); ctx.arc(x, y - r * .8, r * .6, 0, TAU); ctx.fill();
  }
}

function drawPickup(k) {
  const y = k.y + Math.sin(k.t * 6) * 2;
  ctx.strokeStyle = '#2a2640'; ctx.lineWidth = 2;
  if (k.kind === 'bread') {
    ctx.fillStyle = '#e8b25a'; ctx.beginPath(); ctx.ellipse(k.x, y, 8, 5.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#a86a2a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(k.x - 3, y - 4); ctx.lineTo(k.x - 1, y); ctx.moveTo(k.x + 2, y - 4); ctx.lineTo(k.x + 4, y); ctx.stroke();
  } else if (k.kind === 'corn') {
    ctx.fillStyle = 'rgba(125,255,138,.3)'; ctx.beginPath(); ctx.arc(k.x, y, 18 + Math.sin(k.t * 5) * 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.ellipse(k.x, y, 6, 12, .3, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4dc04d'; ctx.beginPath(); ctx.ellipse(k.x - 6, y + 4, 4, 10, -.4, 0, TAU); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.ellipse(k.x, y, 7, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
}

function drawEBullet(b) {
  if (b.kind === 'bubble') {
    ctx.fillStyle = 'rgba(120,180,255,.35)'; ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .25, 0, TAU); ctx.fill();
  } else if (b.kind === 'blade') {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#e8f6ff'; ctx.strokeStyle = '#6a3aaa'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.quadraticCurveTo(0, -10, -10, -3); ctx.quadraticCurveTo(0, 0, -10, 3); ctx.quadraticCurveTo(0, 10, 12, 0); ctx.fill(); ctx.stroke(); ctx.restore();
  } else if (b.kind === 'leaf') {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(time * 10);
    ctx.fillStyle = '#7a3aaa'; ctx.strokeStyle = '#4dc04d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 5, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  } else {
    ctx.fillStyle = '#2a2640'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2, 0, TAU); ctx.fill();
    ctx.fillStyle = b.color || '#c04cff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b04cff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * .45, 0, TAU); ctx.fill();
  }
}

// ---------------------------------------------------------------------
// PANTALLAS
// ---------------------------------------------------------------------
let previewRAF = 0;
function openSelect() {
  mode = 'select'; showHud(false);
  // los 9 patos: los desbloqueados se pueden elegir; los demás salen en sombra
  // con su precio y se compran en la Tienda del menú
  const sh = loadShop(), own = DUCKS.map(d => duckOwned(d, sh));
  const html = `<h1>ESCUADRÓN CUAC</h1>
    <div class="sub">Elige a tu pato. Una Plaga ha convertido a los demás patos en zombis: es hora de recuperar el mundo a ráfagas.</div>
    <div class="ducks d9">${DUCKS.map((d, i) => `
      <div class="opt duck ${own[i] ? '' : 'locked'}" title="${d.desc}">
        <canvas width="216" height="186"></canvas>
        <div class="dinfo"><div class="dn">${d.n}</div><div class="dg">${d.gun}</div>
        ${['CADENCIA', 'DAÑO', 'AGUANTE', 'AGILIDAD'].map((s, k) => `<div class="stat"><span>${s}</span><div><i style="width:${d.st[k] * 20}%"></i></div></div>`).join('')}</div>
        ${own[i] ? '' : `<span class="lock">🔒 ${FEATHER_SVG(12)} ${fmt(d.price)}</span>`}
      </div>`).join('')}</div>
    <div class="selfoot">${FEATHER_SVG(16)} <b>${fmt(sh.plumas)}</b> plumas de oro · ${own.filter(Boolean).length}/${DUCKS.length} patos · consigue más en la <b>TIENDA</b> del menú</div>`;
  const p = openPanel(html, { cols: 3, sel: 0 });
  menu.opts.forEach((el, i) => on(el, () => {
    if (!own[i]) {
      el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope');
      AU.hurt(); toast('🔒 Desbloquea a ' + DUCKS[i].n + ' en la TIENDA del menú', 'bad');
      return;
    }
    AU.quack();
    S.ducks = [DUCKS[i].id];
    cancelAnimationFrame(previewRAF);
    closePanel(); startZone();
  }));
  const cvs = [...p.querySelectorAll('canvas')];
  const t0 = performance.now();
  const anim = () => {
    const t = (performance.now() - t0) / 1000;
    cvs.forEach((c, i) => {
      const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      g.setTransform(2.15, 0, 0, 2.15, 0, 0);
      const sel = menu && menu.sel === i && own[i];
      drawDuck(g, DUCKS[i], 44, 52, sel ? Math.sin(t * 2) * .3 : -.2, sel ? t : 0, sel, { spin: t * 30, flash: sel && Math.floor(t * 12) % 2 === 0 });
      if (!own[i]) { // silueta
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(42,38,64,.88)'; g.fillRect(0, 0, c.width, c.height);
        g.globalCompositeOperation = 'source-over';
      }
    });
    if (mode === 'select') previewRAF = requestAnimationFrame(anim);
  };
  anim();
}

function openShop() {
  mode = 'shop'; showHud(false);
  players.forEach(p => { p.firing = false; });
  const Z = ZONES[S.zone], ZT = TYPES[Z.boss];
  const fx = { jump: 0, happy: 0 }; // animación del pato al comprar

  const pips = l => Array.from({ length: MAXLV }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
  const card = u => `<div class="opt up" style="--c:${UPG_LOOK[u.id].c}">
      <div class="uicon">${svgIcon(u.id, 30)}</div>
      <div class="ui"><div class="un">${u.n}</div><div class="ud">${u.d}</div><div class="pips">${pips(lv(u.id))}</div></div>
      <div class="uc"></div><div class="stamp">MÁX</div></div>`;

  const html = `<div class="shophead">
      <canvas class="sduck" width="260" height="190"></canvas>
      <div class="shtitle"><h1 class="green">CUARTEL DE LA CHARCA</h1>
        <div class="sub">¡Zona liberada! Los patos supervivientes te cambian mejoras por pan.</div></div>
      <div class="wallet"><div class="wico">${BREAD_SVG(40)}</div><div><b class="wnum">${S.bread}</b><small>PAN</small></div></div>
    </div>
    <div class="shopbody">
      <div class="shop">${UPG.map(card).join('')}</div>
      <div class="sdetail"></div>
    </div>
    <div class="nextzone">
      <canvas class="szomb" width="200" height="170"></canvas>
      <div class="nzinfo"><div class="nzt">SIGUIENTE · ZONA ${S.zone + 1} · ${Z.name}</div>
        <div class="nzn">${ZT.pl}</div><div class="nzh">${ZT.hab}</div></div>
      <div class="opt go">¡A LA BATALLA! ▶</div>
    </div>`;

  // pinta el estado de una tarjeta (precio, pips, si está al máximo o no te llega el pan)
  const paint = (el, u) => {
    const l = lv(u.id), max = l >= MAXLV, cost = upCost(u, l);
    el.classList.toggle('max', max);
    el.classList.toggle('poor', !max && S.bread < cost);
    el.querySelector('.uc').innerHTML = max ? '' : `${BREAD_SVG(16)}<span>${cost}</span>`;
    el.querySelector('.pips').innerHTML = pips(l);
  };
  // panel de detalle de la mejora seleccionada
  const detail = i => {
    const d = $('#panel .sdetail'); if (!d) return;
    if (i >= UPG.length) {
      d.style.setProperty('--c', '#3a9a4a');
      d.innerHTML = `<div class="dicon go">▶</div><div class="dname">¿LISTO?</div>
        <div class="ddesc">Sal a la zona ${S.zone + 1} y acaba con los ${ZT.pl.toLowerCase()}.</div>
        <div class="dhint">ENTER o CLIC para empezar</div>`;
      return;
    }
    const u = UPG[i], L = UPG_LOOK[u.id], l = lv(u.id), max = l >= MAXLV, cost = upCost(u, l), poor = !max && S.bread < cost;
    d.style.setProperty('--c', L.c);
    d.innerHTML = `<div class="dicon">${svgIcon(u.id, 54)}</div>
      <div class="dname">${u.n}</div><div class="ddesc">${u.d}</div>
      <div class="dlv">NIVEL <b>${l}</b> / ${MAXLV}</div>
      <div class="dval">${max ? `<span class="now">${L.v(l)}</span>` : `<span class="now">${L.v(l)}</span><span class="arr">▼</span><span class="next">${L.v(l + 1)}</span>`}</div>
      ${max ? '<div class="dcost max">¡MEJORA COMPLETA!</div>'
        : `<div class="dcost ${poor ? 'poor' : ''}">${BREAD_SVG(22)} ${cost} ${poor ? `<small>(te faltan ${cost - S.bread})</small>` : ''}</div>
           <div class="dhint">${poor ? 'Consigue más pan en la próxima zona' : 'ENTER o CLIC para comprar'}</div>`}`;
  };
  // número del monedero que baja poco a poco
  let shown = S.bread;
  const countWallet = () => {
    const w = $('#panel .wnum'); if (!w) return;
    const step = () => { if (mode !== 'shop') return; shown = shown > S.bread ? Math.max(S.bread, shown - Math.ceil((shown - S.bread) / 6)) : S.bread; w.textContent = shown; if (shown !== S.bread) requestAnimationFrame(step); };
    step();
  };
  // efectos al comprar: confeti del color de la mejora y "-coste" flotando sobre el pan
  const celebrate = (el, color, cost) => {
    el.classList.remove('bought'); void el.offsetWidth; el.classList.add('bought');
    for (let k = 0; k < 14; k++) {
      const s = document.createElement('i'); s.className = 'confetti';
      s.style.cssText = `--c:${k % 3 ? color : '#ffd93d'};--x:${rand(-120, 120)}px;--y:${rand(-110, -30)}px;--r:${rand(-300, 300)}deg;left:${rand(20, 80)}%`;
      el.appendChild(s); setTimeout(() => s.remove(), 800);
    }
    const w = $('#panel .wallet'), m = document.createElement('span'); m.className = 'minus'; m.textContent = '-' + cost;
    w.appendChild(m); setTimeout(() => m.remove(), 900);
    w.classList.remove('pay'); void w.offsetWidth; w.classList.add('pay');
    fx.jump = 1; fx.happy = 1.2;
  };
  const nope = el => { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); };

  openPanel(html, { cols: 2, sel: UPG.length, onSel: detail });
  $('#panel .panel').classList.add('shoppanel');
  menu.opts.forEach((el, i) => {
    if (i < UPG.length) paint(el, UPG[i]);
    on(el, () => {
      if (i === UPG.length) { closePanel(); AU.quack(); startZone(); return; }
      const u = UPG[i], l = lv(u.id);
      if (l >= MAXLV) { nope(el); AU.nav(); return; }
      const c = upCost(u, l);
      if (S.bread < c) { nope(el); toast('¡No tienes pan suficiente!', 'bad'); AU.hurt(); return; }
      S.bread -= c; S.upg[u.id] = l + 1; AU.buy(); AU.quack();
      menu.opts.forEach((o, j) => { if (j < UPG.length) paint(o, UPG[j]); });
      celebrate(el, UPG_LOOK[u.id].c, c);
      countWallet(); detail(i);
      if (S.upg[u.id] >= MAXLV) toast('¡' + u.n.toUpperCase() + ' AL MÁXIMO!', 'good');
    });
  });

  // previsualización animada: tu pato (o los dos) y el pato zombi de la siguiente zona
  const cd = $('#panel .sduck'), cz = $('#panel .szomb'), t0 = performance.now();
  let lastT = t0;
  const anim = now => {
    if (mode !== 'shop' || !cd.isConnected) return;
    const t = (now - t0) / 1000, dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    fx.jump = Math.max(0, fx.jump - dt * 2.2); fx.happy = Math.max(0, fx.happy - dt);
    let g = cd.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cd.width, cd.height);
    const ds = S.ducks.map(id => DUCKS.find(d => d.id === id));
    ds.forEach((d, k) => {
      const sc = ds.length > 1 ? 2.3 : 3, x = ds.length > 1 ? 60 + k * 120 : 120, y = 128 - Math.sin(fx.jump * Math.PI) * 26;
      g.setTransform(sc, 0, 0, sc, 0, 0);
      drawDuck(g, d, x / sc, y / sc, fx.happy > 0 ? -1.2 + Math.sin(t * 20) * .2 : Math.sin(t * 1.5) * .25 - .1, t, fx.happy > 0, { spin: t * 30, flash: fx.happy > 0 && Math.floor(t * 14) % 2 === 0 });
    });
    g = cz.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cz.width, cz.height);
    g.setTransform(2.9, 0, 0, 2.9, 100, 100 + (ZT.ai === 'orbiter' ? Math.sin(t * 3) * 6 - 10 : 0));
    drawZombieDuck(g, Z.boss, t, -1, { fast: ZT.ai === 'dasher' || ZT.ai === 'trail' });
    requestAnimationFrame(anim);
  };
  requestAnimationFrame(anim);
}

function openPause() {
  if (mode !== 'play') return;
  mode = 'pause'; mouse.down = false;
  const html = `<h1>PAUSA</h1><div class="sub">Zona actual: ${S.zone + 1}/6 · Pan: ${S.bread}<br>Si sales al menú, la partida no se guarda.</div>
    <div class="mtitle">CONTROLES</div>
    <div class="sub" style="font-size:14px;text-align:left;max-width:520px;margin:0 auto 18px">
      WASD o flechas mover · ratón apuntar · clic izq. disparar · ESPACIO esquivar · Q / clic dcho. huevo-granada<br>
      Mantén la metralleta por debajo del límite de <b>CALOR</b>. En suelo violeta pierdes vida; en suelo limpio te curas.</div>
    <div class="btns"><div class="opt">CONTINUAR</div><div class="opt">REINICIAR ZONA</div><div class="opt">SALIR AL MENÚ</div></div>`;
  openPanel(html, { onBack: closePause });
  const [c, r, s] = menu.opts;
  on(c, closePause);
  on(r, () => { closePanel(); restartZone(); });
  on(s, () => { location.href = '../index.html'; });
}
function closePause() { closePanel(); mode = 'play'; }

function restartZone() {
  if (zoneSnap) S = JSON.parse(zoneSnap);
  startZone();
}

function gameOver() {
  if (mode === 'dead' || mode === 'win' || mode === 'shop' || players.some(p => p.alive)) return;
  closePanel();
  mode = 'dead'; showHud(false);
  AU.over();
  showResults(false);
}

function victory() {
  mode = 'win'; showHud(false); AU.win();
  showResults(true);
}

// ---------------------------------------------------------------------
// CUADRO DE PUNTUACIÓN FINAL + TABLA DE RÉCORDS (como en el Tetris)
// Cada partida (runId) ocupa un solo puesto: si reintentas la zona y vuelves
// a morir, se actualiza tu puesto en lugar de añadir otro.
// ---------------------------------------------------------------------
function showResults(win) {
  const score = Math.round(S.score || 0);
  const recs = loadRecords();
  const mine = recs.find(r => r.id === S.runId);
  const prevBest = recs.filter(r => r.id !== S.runId).reduce((m, r) => Math.max(m, r.score), 0);
  const best = Math.max(score, mine ? mine.score : 0);
  const others = recs.filter(r => r.id !== S.runId);
  const entry = { id: S.runId, name: mine ? mine.name : '', score: best, zone: S.zone + (win ? 0 : 1), win: win || (mine && mine.win) };
  const table = others.concat([entry]).sort((a, b) => b.score - a.score);
  const rank = table.indexOf(entry) + 1, inTop = rank <= MAXREC && score > 0;
  const newBest = score > 0 && score > prevBest && score >= best;
  const needName = inTop && !entry.name;
  if (inTop && entry.name) saveRecords(table);
  const pl = awardPlumas(score); // plumas de oro para la Tienda del menú

  const m = Math.floor(S.time / 60), s = Math.floor(S.time % 60);
  const stats = [
    ['ZONA', win ? '6/6 ✓' : `${S.zone + 1}/6`], ['ZOMBIS', S.kills], ['NIDOS', S.nests || 0],
    ['REYES', S.kings || 0], ['MEJOR COMBO', S.bestCombo || 0], ['TIEMPO', `${m}:${String(s).padStart(2, '0')}`],
  ];
  const badge = newBest ? '<div class="gobadge best">★ ¡NUEVO RÉCORD! ★</div>'
    : inTop ? `<div class="gobadge top">¡PUESTO #${rank} DEL TOP ${MAXREC}!</div>`
    : `<div class="gobadge no">Récord a batir: ${fmt(prevBest)}</div>`;

  // cabecera (ancho completo) + columna izquierda con la puntuación
  const head = `<div class="gorays"></div>
    <div class="gohead"><h1 class="gotitle">${win ? '¡VICTORIA!' : 'GAME OVER'}</h1>
    <div class="gosub">${win ? 'El Escuadrón Cuac ha salvado el mundo de los patos zombi.' : `Los ${TYPES[ORDER[S.zone]].pl.toLowerCase()} os han devorado en la zona ${S.zone + 1}.`}</div></div>
    <div class="goleft">
      <div class="goscore"><small>PUNTUACIÓN FINAL</small><b class="gonum">0</b></div>
      ${badge}
      <div class="goplumas">${FEATHER_SVG(18)} <b>+${fmt(pl.add)}</b> PLUMAS DE ORO <small>· tienes ${fmt(pl.total)}</small></div>
      <div class="gostats">${stats.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
    </div>`;

  const tableHtml = list => `<div class="gotable"><div class="gtt">MEJORES PUNTUACIONES</div>${
    list.length ? list.slice(0, MAXREC).map((r, i) => `<div class="grow ${r.id === S.runId ? 'me' : ''}">
      <span class="gp">${i + 1}</span><span class="gn">${r.name || '???'}</span><span class="gz">${r.win ? '★' : 'Z' + r.zone}</span><span class="gs">${fmt(r.score)}</span></div>`).join('')
    : '<div class="gempty">Todavía no hay récords. ¡Sé el primero!</div>'}</div>`;

  const buttons = win
    ? '<div class="btns"><div class="opt">NUEVA PARTIDA</div><div class="opt">VOLVER AL MENÚ</div></div>'
    : '<div class="btns"><div class="opt">REINTENTAR ZONA</div><div class="opt">NUEVA PARTIDA</div><div class="opt">VOLVER AL MENÚ</div></div>';

  // contador que sube rápido, como en las recreativas
  const countUp = () => {
    const el = $('#panel .gonum'); if (!el) return;
    const t0 = performance.now(), dur = Math.min(2200, 600 + score / 20);
    const step = now => {
      if (!el.isConnected) return;
      const k = Math.min(1, (now - t0) / dur), v = Math.round(score * (1 - Math.pow(1 - k, 3)));
      el.textContent = fmt(v);
      if (k < 1) { if (Math.random() < .5) AU.pick(); requestAnimationFrame(step); }
      else { el.classList.add('done'); if (newBest) { AU.win(); shake(10); } else AU.buy(); }
    };
    requestAnimationFrame(step);
  };

  const finish = (animate) => {
    const html = `<div class="results ${win ? 'win' : ''} ${newBest ? 'record' : ''}">${head}<div class="goright">${tableHtml(loadRecords())}</div>${buttons}</div>`;
    openPanel(html);
    $('#panel .panel').classList.add('resultpanel');
    if (animate) countUp(); else { const el = $('#panel .gonum'); el.textContent = fmt(score); el.classList.add('done'); }
    const o = menu.opts;
    if (win) {
      on(o[0], () => { closePanel(); S = newSave(); openSelect(); });
      on(o[1], () => { location.href = '../index.html'; });
    } else {
      on(o[0], () => { closePanel(); restartZone(); });
      on(o[1], () => { closePanel(); S = newSave(); openSelect(); });
      on(o[2], () => { location.href = '../index.html'; });
    }
  };

  if (!needName) { finish(true); return; }

  // ---- nombre escrito a mano: 3 casillas de una letra (A-Z, Ñ y números) ----
  const clean = s => s.toUpperCase().replace(/[^A-Z0-9Ñ]/g, '');
  const html = `<div class="results ${win ? 'win' : ''} ${newBest ? 'record' : ''}">${head}
    <div class="goright goname"><div class="gnt">¡ENTRAS EN LA TABLA!<br>ESCRIBE TU NOMBRE</div>
      <div class="letters">${[0, 1, 2].map(i => `<input class="letter" placeholder="_" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Letra ${i + 1} del nombre">`).join('')}</div>
      <div class="gnh">Escribe hasta 3 letras o números · ENTER para guardar</div>
      <div class="gnok">GUARDAR ✓</div></div></div>`;
  openPanel(html);
  $('#panel .panel').classList.add('resultpanel');
  countUp();
  typingName = true;
  const boxes = [...document.querySelectorAll('#panel .letter')];
  const last = clean(localStorage.getItem(NAME_KEY) || '').slice(0, 3);
  boxes.forEach((b, i) => { b.value = last[i] || ''; });
  const focusBox = i => { const b = boxes[Math.max(0, Math.min(2, i))]; b.focus(); b.select(); };
  const confirm = () => {
    const nm = boxes.map(b => b.value).join('');
    if (!nm) { const g = $('#panel .letters'); g.classList.remove('nope'); void g.offsetWidth; g.classList.add('nope'); AU.hurt(); focusBox(0); return; }
    typingName = false;
    entry.name = nm;
    localStorage.setItem(NAME_KEY, nm);
    saveRecords(table);
    AU.quack();
    finish(false);
  };
  boxes.forEach((b, i) => {
    b.addEventListener('focus', () => b.select());
    b.addEventListener('input', () => {
      const v = clean(b.value);
      b.value = v.slice(-1);
      if (v) { AU.nav(); if (i < 2) focusBox(i + 1); }
    });
    b.addEventListener('paste', e => { // pegar un nombre entero lo reparte en las casillas
      e.preventDefault();
      const v = clean((e.clipboardData || window.clipboardData).getData('text')).slice(0, 3 - i);
      [...v].forEach((c, k) => { boxes[i + k].value = c; });
      focusBox(i + v.length);
    });
    b.addEventListener('keydown', e => {
      e.stopPropagation(); // que el juego no use estas teclas (M = sonido, flechas, etc.)
      if (e.key === 'Enter') { e.preventDefault(); confirm(); }
      else if (e.key === 'Backspace' && !b.value && i > 0) { e.preventDefault(); boxes[i - 1].value = ''; focusBox(i - 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); focusBox(i - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); focusBox(i + 1); }
    });
  });
  $('#panel .gnok').addEventListener('click', confirm);
  setTimeout(() => focusBox(last.length >= 3 ? 0 : last.length), 50);
}

// ---------------------------------------------------------------------
// BUCLE PRINCIPAL
// ---------------------------------------------------------------------
let last = performance.now();
function loop(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now;
  // updateHud solo si seguimos jugando: al ganar la última zona, S.zone pasa a 6 y no existe ZONES[6]
  if (mode === 'play') { update(dt); if (mode === 'play') updateHud(); }
  else if (mode === 'pause' || mode === 'dead' || mode === 'shop') { /* congelado */ }
  if (mode !== 'select') render();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------
// ARRANQUE
// ---------------------------------------------------------------------
// Ganchos de depuración (solo con ?debug en la URL)
if (/[?&]debug\b/.test(location.search)) window.__patos = {
  state: () => ({ mode, zone: S && S.zone, zoneState, enemies: enemies.length, nests: nests.filter(n => n.hp > 0).length, boss: boss ? Math.round(boss.hp) : null, bread: S && S.bread, pure: Math.round(purePct() * 100), hp: players.map(p => Math.round(p.hp)), kills: S && S.kills }),
  god: () => players.forEach(p => { p.hp = p.maxhp = 99999; }),
  killNests: () => nests.forEach(n => n.hp > 0 && hitNest(n, 1e9)),
  killBoss: () => boss && boss.hp > 0 && damageEnemy(boss, 1e9, boss.x, boss.y),
};

(async function boot() {
  localStorage.removeItem('patos_save_v1'); // partidas guardadas de versiones anteriores
  S = newSave();
  openSelect();
  $('#fade').classList.add('off');
  requestAnimationFrame(loop);
})();

})();
