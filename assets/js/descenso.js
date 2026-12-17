// El descenso de la portada: inercia al bajar, la cascada en canvas, los Pokémon que flotan y
// se apartan del ratón, el título que sube letra a letra y la luz que sigue al cursor.
// Todo se queda quieto si el sistema pide menos movimiento.
import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);
const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = 'cubic-bezier(.2, .8, .2, 1)';

const raton = { x: -9999, y: -9999 };
let alturaEscena = 0;

// ---------------------------------------------------------------- el contenido

function modos() {
  const ul = $('modos-lista');
  if (!ul) return;
  ul.replaceChildren(...CONFIG.modos.map((m) => {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = m.nombre;
    const p = document.createElement('span');
    p.textContent = m.linea;
    li.append(b, p);
    if (m.estado === 'pronto') {
      const chapa = document.createElement('span');
      chapa.className = 'pronto';
      chapa.textContent = 'Pronto';
      li.appendChild(chapa);
    }
    return li;
  }));
}

function comunidad() {
  const caja = $('comunidad-acciones');
  if (!caja) return;
  const hijos = CONFIG.discords.map((d, i) => {
    const a = document.createElement('a');
    a.className = i === 0 ? 'boton' : 'boton boton--hueco';
    a.href = d.enlace;
    a.rel = 'noopener noreferrer';
    a.target = '_blank';
    a.textContent = `Discord de ${d.nombre}`;
    return a;
  });
  if (CONFIG.wiki) {
    const w = document.createElement('a');
    w.className = 'boton boton--hueco';
    w.href = CONFIG.wiki;
    w.rel = 'noopener noreferrer';
    w.target = '_blank';
    w.textContent = 'Abrir la wiki';
    hijos.push(w);
  }
  caja.replaceChildren(...hijos);
}

function launcher() {
  const a = $('bajar-launcher');
  if (!a) return;
  const l = CONFIG.launcher || {};
  if (l.enlace) { a.href = l.enlace; return; }
  a.href = '#entrar';
  a.classList.add('boton--apagado');
  a.setAttribute('aria-disabled', 'true');
  a.textContent = 'Launcher próximamente';
}

// La IP, en el héroe y en el bloque de entrar a mano.
function ip() {
  const dir = String(CONFIG.ip || '').trim();
  for (const [t, b] of [['ip-texto', 'copiar-ip'], ['ip-texto-2', 'copiar-ip-2']]) {
    const texto = $(t);
    const boton = $(b);
    if (!texto || !boton) continue;
    if (!dir) { texto.textContent = 'IP próximamente'; boton.hidden = true; continue; }
    texto.textContent = dir;
    boton.hidden = false;
    let espera = null;
    boton.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(dir); boton.textContent = 'Copiada'; }
      catch { boton.textContent = 'Cópiala a mano'; }
      clearTimeout(espera);
      espera = setTimeout(() => { boton.textContent = 'Copiar'; }, 2000);
    });
  }
}

// ---------------------------------------------------------------- la cascada

// Cada chorro se dibuja con rayas que caen y vuelven a empezar arriba, así no se ve el bucle.
function prepararAgua() {
  const sprites = [0, 1].map((i) => {
    const c = document.createElement('canvas');
    c.width = 8; c.height = 160;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 160);
    if (i === 0) {
      grad.addColorStop(0, 'rgba(190,240,255,0)');
      grad.addColorStop(.35, 'rgba(210,248,255,.95)');
      grad.addColorStop(1, 'rgba(120,200,255,0)');
    } else {
      grad.addColorStop(0, 'rgba(120,190,255,0)');
      grad.addColorStop(.5, 'rgba(140,215,255,.8)');
      grad.addColorStop(1, 'rgba(90,150,255,0)');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 8, 160);
    return c;
  });

  const chorros = [...document.querySelectorAll('canvas[data-agua]')].map((cv) => {
    const g = cv.getContext('2d', { alpha: true });
    return { cv, g, vel: Number(cv.dataset.vel) || 1, rayas: [], w: 0, h: 0 };
  });

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    for (const ch of chorros) {
      const r = ch.cv.getBoundingClientRect();
      ch.w = Math.max(1, Math.round(r.width));
      ch.h = Math.max(1, Math.round(r.height));
      ch.cv.width = Math.round(ch.w * dpr);
      ch.cv.height = Math.round(ch.h * dpr);
      ch.g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cuantas = Math.max(8, Math.round(ch.w / 2.2) * 2);
      ch.rayas = Array.from({ length: cuantas }, () => ({
        x: Math.random() * ch.w,
        grosor: .8 + Math.random() * 3.2,
        largo: 60 + Math.random() * 220,
        v: (420 + Math.random() * 340) * ch.vel,
        fase: Math.random() * 2000,
        alfa: .18 + Math.random() * .55,
        sprite: sprites[Math.random() < .45 ? 0 : 1],
      }));
    }
  }

  function dibujar(t) {
    for (const ch of chorros) {
      const r = ch.cv.getBoundingClientRect();
      if (r.bottom < -50 || r.top > window.innerHeight + 50) continue;
      ch.g.clearRect(0, 0, ch.w, ch.h);
      ch.g.globalCompositeOperation = 'lighter';
      for (const ra of ch.rayas) {
        const vuelta = ch.h + ra.largo;
        const y = ((t * ra.v + ra.fase) % vuelta) - ra.largo;
        const centro = 1 - Math.pow(Math.abs(ra.x / ch.w - .5) * 2, 2) * .6;
        ch.g.globalAlpha = ra.alfa * centro;
        ch.g.drawImage(ra.sprite, ra.x, y, ra.grosor, ra.largo);
        ch.g.drawImage(ra.sprite, ra.x, y - vuelta, ra.grosor, ra.largo);
      }
      ch.g.globalAlpha = 1;
    }
  }

  // Los canvas se colocan en porcentaje de la escena, para que sigan a la ilustración.
  for (const cv of document.querySelectorAll('canvas[data-agua]')) {
    cv.style.left = cv.dataset.x + '%';
    cv.style.top = cv.dataset.y + '%';
    cv.style.width = cv.dataset.w + '%';
    cv.style.height = cv.dataset.h + '%';
  }

  return { medir, dibujar };
}

// ---------------------------------------------------------------- el suelo de la primera escena

// El pasto y las flores se siembran a mano, no al azar: así la fila no sale con huecos ni
// amontonada. Cada mata tiene su sitio, su tamaño y su velocidad al mecerse.
// Cada planta, calcada de la imagen de referencia:
// [archivo, izquierda %, arriba %, ancho %, abajo %]  -- todo en tanto por ciento de la capa.
const PLANTAS = [
  ['pasto/pasto_01_grande.png', 45.01, 54.00, 5.38, 60.20],
  ['flor/flor_blanca_pequena.png', 21.18, 54.10, 2.75, 61.71],
  ['flor/flor_blanca_pequena.png', 46.78, 56.98, 1.72, 61.74],
  ['flor/flor_rosa_pequena.png', 23.99, 54.99, 2.84, 62.33],
  ['flor/flor_rosa_pequena.png', 98.13, 63.84, 1.35, 67.34],
  ['flor/flor_rosa_pequena.png', 94.16, 58.74, 3.58, 68.00],
  ['flor/flor_blanca_pequena.png', 13.66, 56.79, 4.32, 68.78],
  ['flor/flor_rosa_pequena.png', 47.72, 63.55, 2.16, 69.14],
  ['pasto/pasto_10_ancho.png', 5.65, 60.40, 13.52, 70.99],
  ['pasto/pasto_10_ancho.png', 45.46, 69.14, 5.14, 73.17],
  ['pasto/pasto_10_ancho.png', 78.03, 69.27, 5.25, 73.38],
  ['pasto/pasto_10_ancho.png', 9.07, 69.94, 6.21, 74.80],
  ['pasto/pasto_01_grande.png', 75.42, 66.91, 9.02, 77.31],
  ['pasto/pasto_09_brote.png', 81.84, 72.46, 2.04, 77.49],
  ['pasto/pasto_01_grande.png', 42.91, 72.88, 9.57, 83.91],
  ['pasto/pasto_09_brote.png', 97.42, 75.85, 3.60, 84.71],
  ['pasto/pasto_09_brote.png', -0.16, 72.63, 4.93, 84.74],
  ['pasto/pasto_09_brote.png', 93.02, 72.05, 6.01, 86.84],
  ['pasto/pasto_01_grande.png', 96.20, 83.37, 3.17, 87.02],
  ['pasto/pasto_04_mediano.png', -1.77, 80.26, 5.63, 87.53],
  ['pasto/pasto_09_brote.png', 2.31, 74.56, 5.60, 88.32],
  ['flor/flor_rosa_pequena.png', 2.12, 69.62, 7.56, 89.19],
  ['pasto/pasto_02_mediano.png', 3.41, 83.79, 5.27, 91.06],
  ['pasto/pasto_06_pequeno.png', 93.47, 85.78, 4.32, 92.02],
  ['pasto/pasto_01_grande.png', 94.86, 86.60, 5.49, 92.93],
  ['pasto/pasto_01_grande.png', 80.91, 73.44, 17.01, 93.05],
  ['pasto/pasto_09_brote.png', 74.75, 83.31, 4.27, 93.81],
  ['pasto/pasto_09_brote.png', 72.50, 85.29, 3.56, 94.05],
  ['flor/flor_blanca_pequena.png', 85.75, 70.43, 8.58, 94.24],
  ['pasto/pasto_01_grande.png', 75.40, 90.13, 3.86, 94.59],
  ['pasto/pasto_06_pequeno.png', 94.08, 90.65, 3.17, 95.23],
  ['pasto/pasto_10_ancho.png', 74.59, 83.71, 14.75, 95.25],
  ['pasto/pasto_09_brote.png', 69.47, 79.86, 6.28, 95.31],
  ['pasto/pasto_01_grande.png', 21.12, 91.10, 4.23, 95.98],
  ['pasto/pasto_06_pequeno.png', 76.25, 89.56, 4.97, 96.75],
  ['pasto/pasto_09_brote.png', 2.56, 68.83, 11.51, 97.13],
  ['flor/flor_blanca_pequena.png', 80.12, 78.49, 6.86, 97.54],
  ['pasto/pasto_01_grande.png', 3.15, 83.15, 12.53, 97.60],
  ['pasto/pasto_05_pequeno.png', 45.37, 86.01, 9.51, 97.85],
  ['flor/flor_rosa_pequena.png', 8.37, 79.76, 7.09, 98.11],
  ['pasto/pasto_06_pequeno.png', 17.13, 88.65, 6.64, 98.25],
  ['pasto/pasto_01_grande.png', -3.03, 85.55, 11.44, 98.74],
  ['pasto/pasto_04_mediano.png', 60.16, 86.12, 10.06, 99.13],
  ['pasto/pasto_02_mediano.png', 33.16, 85.14, 10.35, 99.43],
  ['pasto/pasto_06_pequeno.png', 69.01, 91.07, 5.81, 99.46],
  ['pasto/pasto_05_pequeno.png', 14.02, 85.65, 11.32, 99.76],
  ['pasto/pasto_09_brote.png', 2.24, 91.22, 3.47, 99.76],
  ['pasto/pasto_05_pequeno.png', 56.70, 91.32, 6.93, 99.95],
  ['pasto/pasto_01_grande.png', 36.90, 86.09, 12.09, 100.03],
  ['pasto/pasto_01_grande.png', 23.76, 90.25, 8.58, 100.14],
  ['pasto/pasto_09_brote.png', 65.86, 84.65, 6.33, 100.21],
  ['pasto/pasto_10_ancho.png', 29.64, 94.56, 7.23, 100.23],
  ['pasto/pasto_09_brote.png', 20.01, 85.18, 6.28, 100.62],
  ['pasto/pasto_09_brote.png', 83.81, 77.99, 9.42, 101.14],
  ['pasto/pasto_07_mini.png', 47.60, 86.56, 12.10, 101.40],
  ['pasto/pasto_09_brote.png', 71.01, 86.33, 6.24, 101.67],
  ['pasto/pasto_09_brote.png', 73.49, 83.54, 7.51, 102.01],
];

function sembrar() {
  const suelo = document.querySelector('[data-suelo]');
  if (!suelo) return { mecer() {} };
  const matas = PLANTAS.map(([img, x, y, w, abajo], i) => {
    const el = document.createElement('img');
    // La escena del campo ya no es la primera: su pasto puede esperar a que se acerque.
    el.loading = 'lazy';
    el.decoding = 'async';
    el.src = 'assets/img/escena/' + img;
    el.alt = '';
    el.decoding = 'async';
    el.className = 'mata';
    el.style.left = x + '%';
    el.style.top = y + '%';
    el.style.width = w + '%';
    // Lo que pisa mas abajo esta mas cerca, y tapa a lo que queda detras.
    el.style.zIndex = String(Math.max(1, Math.round(abajo * 0.42)));
    const cerca = Math.min(1, Math.max(0, (abajo - 55) / 45));
    return { el, fase: i * 0.6, x, fuerza: 0.35 + 0.65 * cerca };
  });
  for (const m of matas) suelo.appendChild(m.el);
  if (quieto) return { mecer() {} };
  return {
    mecer(t) {
      for (const m of matas) {
        // Dos cosas a la vez: la brisa de siempre, que nunca para...
        const brisa = Math.sin(t * 1.3 + m.fase) * 2;
        // ...y la racha, que cruza de izquierda a derecha y las empuja de golpe.
        const onda = Math.max(0, Math.sin(t * 0.9 - m.x * 0.045));
        const racha = onda * onda * 8;
        const giro = (brisa + racha) * m.fuerza;
        // Al doblarse se encogen un pelo: asi parece que se tumban, no que giran.
        const baja = 1 - Math.abs(giro) * 0.0016;
        m.el.style.transform = 'rotate(' + giro.toFixed(2) + 'deg) scaleY(' + baja.toFixed(4) + ')';
      }
    },
  };
}

// ---------------------------------------------------------------- los Pokémon

function prepararPokes() {
  // Los Pokemon van quietos, cada uno en su sitio de la imagen de referencia.
  for (const el of document.querySelectorAll('[data-poke]')) {
    el.style.left = el.dataset.x + '%';
    el.style.top = el.dataset.y + '%';
    el.style.width = el.dataset.w + '%';
  }
  return { mover() {} };
}

// ---------------------------------------------------------------- las luces de la noche

// Cada foco esta medido sobre la propia ilustracion, no puesto a ojo:
// [tipo, izquierda %, arriba %, diametro % del ancho, segundos del ciclo].
const LUCES = [
  // El hueco de la puerta: un halo grande y flojo detras de todo lo demas.
  ['puerta', 69.00, 46.00, 30.0, 11.0],

  // Los faroles de los pilares.
  ['calida', 54.42, 45.00, 10.5, 3.1],
  ['calida', 54.40, 49.40,  8.5, 2.6],
  ['calida', 47.49, 61.74,  9.5, 3.4],
  ['calida', 49.40, 62.70,  8.0, 2.9],
  ['calida', 76.11, 56.85, 10.5, 3.2],
  ['calida', 77.90, 57.50,  6.0, 2.2],
  ['calida', 78.83, 52.71,  7.0, 2.7],
  // El farol que lleva en la mano: el punto mas vivo de la escena.
  ['calida', 59.69, 82.84, 12.0, 2.8],

  // La espada encendida, de la empunadura a la punta.
  ['filo', 41.30, 79.00, 7.0, 2.4],
  ['filo', 43.00, 76.30, 7.5, 3.0],
  ['filo', 44.70, 73.80, 7.5, 2.6],
  ['filo', 46.30, 71.60, 6.5, 2.1],

  // El Charizard: el vientre de lava y el ala que arde.
  ['fuego', 88.00, 47.30, 26.0, 4.2],
  ['fuego', 94.90, 24.00,  9.0, 3.3],

  // La cruz del portal, el baston y los cristales de la escalera.
  ['morada', 68.70, 48.90, 12.0, 4.0],
  ['morada', 68.90, 61.60, 10.0, 3.0],
  ['morada', 72.90, 65.00,  7.0, 3.6],
  ['morada', 71.90, 67.80,  7.0, 4.1],
  ['morada', 77.50, 73.90,  8.0, 3.3],
  ['morada', 61.60, 69.60,  7.0, 3.8],
  ['morada', 63.20, 60.60,  6.0, 3.1],
  ['morada', 64.30, 62.40,  6.0, 4.4],
  // La flecha en el aire.
  ['morada', 22.10, 63.20,  5.0, 2.0],
  // Las setas de la derecha.
  ['morada', 97.60, 79.90, 15.0, 4.6],
  ['morada', 82.80, 87.60, 13.0, 3.9],
  ['morada', 94.70, 88.00, 13.0, 4.3],
  ['morada', 79.90, 92.80, 11.0, 3.5],
  ['morada', 85.80, 91.20, 10.0, 5.0],

  // Lo frio de la izquierda: los dos bichos de hielo y las flores blancas.
  ['fria', 11.40, 37.00, 17.0, 5.2],
  ['fria', 20.20, 41.50, 12.0, 4.4],
  ['fria',  3.90, 40.00, 11.0, 6.0],
  ['fria', 25.70, 49.40, 10.0, 5.6],
];

// De donde salen las motas: [tipo, x %, y %, cuanto se desparraman %, cuantas].
const FOCOS = [
  ['brasa',  54.4, 46.0,  5, 3],
  ['brasa',  48.3, 61.5,  5, 3],
  ['brasa',  76.5, 56.5,  5, 3],
  ['brasa',  59.7, 82.0,  6, 4],
  ['brasa',  88.0, 49.0, 13, 5],
  ['brasa',  43.5, 75.5,  6, 3],
  ['brasa',  94.9, 25.0,  7, 3],
  ['espora', 90.0, 86.0, 16, 5],
  ['espora', 73.0, 67.0, 12, 4],
  ['espora', 64.0, 64.0, 10, 3],
];

function encender() {
  const caja = document.querySelector('[data-luces]');
  if (!caja) return;
  const trozos = LUCES.map(([tipo, x, y, w, seg]) => {
    const s = document.createElement('span');
    s.className = 'luz luz--' + tipo;
    s.style.left = x + '%';
    s.style.top = y + '%';
    s.style.width = w + '%';
    s.style.animationDuration = seg + 's';
    // Arrancadas en desorden: si laten a la vez se nota el truco.
    s.style.animationDelay = '-' + (Math.random() * seg).toFixed(2) + 's';
    return s;
  });
  caja.append(...trozos);
}

function motear() {
  const caja = document.querySelector('[data-motas]');
  if (!caja || quieto) return;
  const motas = [];
  for (const [tipo, x, y, radio, cuantas] of FOCOS) {
    for (let i = 0; i < cuantas; i++) {
      const s = document.createElement('span');
      s.className = 'mota mota--' + tipo;
      s.style.left = (x + (Math.random() - .5) * radio).toFixed(2) + '%';
      s.style.top = (y + (Math.random() - .5) * radio * .7).toFixed(2) + '%';
      s.style.width = (tipo === 'brasa' ? .45 + Math.random() * .55 : .55 + Math.random() * .6).toFixed(2) + '%';
      // El recorrido va en alto de pantalla: asi no depende del tamano de la mota.
      const dx = (Math.random() - .5) * (tipo === 'brasa' ? 7 : 10);
      const dy = tipo === 'brasa' ? 14 + Math.random() * 22 : 4 + Math.random() * 9;
      const seg = tipo === 'brasa' ? 5 + Math.random() * 6 : 9 + Math.random() * 8;
      s.style.setProperty('--dx', dx.toFixed(2) + 'vh');
      s.style.setProperty('--dy', dy.toFixed(2) + 'vh');
      s.style.animationDuration = seg.toFixed(2) + 's';
      s.style.animationDelay = '-' + (Math.random() * seg).toFixed(2) + 's';
      motas.push(s);
    }
  }
  caja.append(...motas);
}

// ---------------------------------------------------------------- el texto que sube

function partirTitulo() {
  const h1 = document.querySelector('[data-titulo]');
  if (!h1) return [];
  const texto = h1.textContent.trim();
  h1.textContent = '';
  return [...texto].map((c) => {
    const s = document.createElement('span');
    s.className = 'letra';
    // El espacio va como espacio duro: dentro de un inline-block, el normal se pierde.
    s.textContent = c === ' ' ? ' ' : c;
    if (c === ' ') s.classList.add('letra--hueco');
    h1.appendChild(s);
    return s;
  });
}

function entrada(letras) {
  if (quieto) return;
  letras.forEach((s, i) => {
    s.animate([
      { transform: 'translateY(.45em) scale(.55) rotate(-10deg)', opacity: 0 },
      { transform: 'translateY(-.06em) scale(1.06) rotate(1.5deg)', opacity: 1, offset: .62 },
      { transform: 'none', opacity: 1 },
    ], { duration: 820, delay: 180 + i * 55, easing: 'cubic-bezier(.25, .7, .3, 1)', fill: 'backwards' });
  });
  const red = document.querySelector('.portada__red');
  if (red) {
    red.animate([{ letterSpacing: '.9em', opacity: 0 }, { letterSpacing: '.32em', opacity: 1 }],
      { duration: 1100, delay: 520, easing: EASE, fill: 'backwards' });
  }
  const resto = document.querySelectorAll('.heroe__sub, .heroe__acciones, .heroe__ip');
  resto.forEach((el, i) => {
    el.animate(
      [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 800, delay: 760 + i * 80, easing: EASE, fill: 'backwards' },
    );
  });
}

// Cada cristal de texto entra cada vez que llega su escena: primero el cristal, luego sus líneas.
function prepararRevelado() {
  for (const b of document.querySelectorAll('.copia')) {
    for (const el of b.querySelectorAll('[data-lineas]')) {
      const s = document.createElement('span');
      s.innerHTML = el.innerHTML;
      el.textContent = '';
      el.classList.add('ln');
      el.appendChild(s);
    }
  }
  return function revelar(sec, retraso) {
    if (quieto || !sec) return;
    const d = retraso || 0;
    const caja = sec.querySelector('.copia');
    if (caja) {
      caja.animate([
        { transform: 'translateY(34px) scale(.97)', opacity: 0, filter: 'blur(6px)' },
        { transform: 'none', opacity: 1, filter: 'blur(0)' },
      ], { duration: 900, delay: d, easing: EASE, fill: 'backwards' });
      caja.querySelectorAll('.ln > span').forEach((s, i) => {
        s.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }],
          { duration: 900, delay: d + 160 + i * 90, easing: EASE, fill: 'backwards' });
      });
      caja.querySelectorAll('.tipo, .copia__lista li').forEach((el, i) => {
        el.animate([{ transform: 'translateY(10px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 600, delay: d + 260 + i * 60, easing: 'cubic-bezier(.3, 1.4, .5, 1)', fill: 'backwards' });
      });
    }
    // El dibujo se asienta: llega un poco grande y se coloca en su sitio.
    const arte = sec.querySelector('.capa') || sec.querySelector('.portada__video');
    if (arte) {
      arte.animate([{ transform: 'scale(1.07)' }, { transform: 'none' }],
        { duration: 1700, delay: Math.max(0, d - 300), easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' });
    }
  };
}

// ---------------------------------------------------------------- el movimiento

function arrancar() {
  modos(); comunidad(); launcher(); ip();

  const rail = $('rail');
  const farol = $('farol');
  const agua = prepararAgua();
  const pokes = prepararPokes();
  // ---------------------------------------------------------------- el encuadre

  // Cada fondo se recorta para llenar la pantalla. Su capa copia ese recorte,
  // asi que todo lo que va dentro cae donde cae en la imagen original.
  function ajustarCapa() {
    for (const capa of document.querySelectorAll('[data-capa]')) {
      const caja = capa.parentElement;
      if (!caja) continue;
      const w = caja.clientWidth;
      const h = caja.clientHeight;
      const razon = (Number(capa.dataset.ancho) || 1672) / (Number(capa.dataset.alto) || 941);
      // Punto de la imagen que no se quiere perder nunca.
      const foco = Number((w < 768 && capa.dataset.focoMovil) || capa.dataset.foco) || 0.5;
      let cw = w;
      let ch = w / razon;
      if (ch < h) {
        // Haria falta agrandar para llenar el alto. En pantallas muy altas (telefonos)
        // eso dejaria la escena comiendose todo, asi que se limita.
        const tope = w < 900 ? w * 2.1 : Infinity;
        cw = Math.min(h * razon, tope);
        ch = cw / razon;
      }
      // Se apoya abajo: el suelo siempre toca el borde inferior.
      let x = w / 2 - foco * cw;
      x = Math.max(Math.min(x, 0), Math.min(0, w - cw));
      // Se redondea hacia arriba: si no, queda una raya de un pixel en el borde.
      capa.style.left = Math.floor(x) + 'px';
      // De qué altura se recorta lo que sobra: 1 apoya el suelo abajo, 0.5 corta igual arriba y abajo.
      const focoY = capa.dataset.focoY ? Number(capa.dataset.focoY) : 1;
      const sobra = h - ch;
      capa.classList.toggle('capa--sobra', sobra > 1);
      capa.style.top = Math.floor(sobra < 0 ? sobra * focoY : sobra) + 'px';
      capa.style.width = Math.ceil(cw) + 1 + 'px';
      capa.style.height = Math.ceil(ch) + 1 + 'px';
    }
  }

  const suelo = sembrar();
  encender();
  motear();
  const letras = partirTitulo();
  const revelar = prepararRevelado();
  const heroe = document.querySelector('.escena');
  // El glitch solo trabaja cuando su escena esta a la vista; si no, gasta de balde.
  const distorsion = document.querySelector('.escena--distorsion');
  let distorsionVisible = null;
  // Lo mismo con las luces de la noche: decenas de halos latiendo no pueden
  // estar encendidos mientras estas tres pantallas mas arriba.
  const noche = document.querySelector('.escena--noche');
  let nocheVisible = null;
  // Y Latios y Latias solo vuelan mientras su escena asoma.
  const dia = document.querySelector('.escena--dia');
  let diaVisible = null;

  // Asoma por la pantalla si alguna parte suya cae dentro de lo que se ve.
  function aLaVista(sec) {
    if (cruce && cruce.b === sec) return true;
    return actual + window.innerHeight > sec.offsetTop && actual < sec.offsetTop + sec.offsetHeight;
  }

  // El viaje de una escena a otra. No se desliza la tira entera, que dejaba ver la
  // costura entre dos dibujos: la escena nueva aparece encima de la que se va, fundiéndose
  // mientras se asienta, y la de atrás se acerca un poco. Al terminar, la tira salta a la
  // escena nueva, que ya estaba en ese mismo sitio, así que el salto no se ve.
  const escenas = [...rail.children].filter((el) => el.matches('section'));
  const CRUCE_MS = 950;
  const CRUCE_CURVA = 'cubic-bezier(.65, 0, .35, 1)';
  let tween = null;
  let cruce = null;
  function escenaEn(y) {
    let e = null;
    for (const sec of escenas) if (sec.offsetTop <= y + 1) e = sec;
    return e;
  }
  function terminarCruce() {
    if (!cruce) return;
    const c = cruce;
    cruce = null;
    c.anims.forEach((an) => an.cancel());
    for (const el of [c.a, c.b]) { el.style.transform = ''; el.style.zIndex = ''; }
    actual = c.y;
  }
  function mover(y, suave) {
    terminarCruce();
    tween = null;
    if (!suave || quieto) { actual = y; return; }
    const a = escenaEn(actual);
    const b = escenaEn(y);
    // Un reajuste dentro de la misma escena se desliza, como antes.
    if (!a || !b || a === b) { tween = { de: actual, a: y, t0: performance.now(), dur: 700 }; return; }
    const encima = actual - b.offsetTop;
    const dir = y > actual ? 1 : -1;
    b.style.zIndex = '2';
    a.style.zIndex = '1';
    b.style.transform = `translate3d(0, ${encima}px, 0)`;
    const anims = [
      b.animate([
        { opacity: 0, transform: `translate3d(0, ${encima + dir * 48}px, 0) scale(1.06)` },
        { opacity: 1, transform: `translate3d(0, ${encima}px, 0) scale(1)` },
      ], { duration: CRUCE_MS, easing: CRUCE_CURVA }),
      a.animate([
        { transform: 'scale(1)' },
        { transform: `translate3d(0, ${-dir * 24}px, 0) scale(1.05)` },
      ], { duration: CRUCE_MS, easing: CRUCE_CURVA }),
      // El texto de la escena que se va se apaga antes, para que no asome a traves de la nueva.
      ...[...a.querySelectorAll('.copia, .portada, .pausa, .pie-escena')].map((t) => t.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: CRUCE_MS * .45, easing: 'ease-out', fill: 'forwards' })),
    ];
    cruce = { a, b, y, anims };
    anims[0].finished.then(() => { if (cruce && cruce.anims === anims) terminarCruce(); }).catch(() => {});
  }
  // Las escenas vecinas cargan su dibujo antes de hacer falta: con el fundido aparecen de
  // golpe en pantalla, y una imagen a medio bajar se veria vacia.
  function precargar(i) {
    for (const k of [i - 1, i + 1]) {
      const sec = escenas[k];
      if (!sec) continue;
      for (const img of sec.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager';
    }
  }
  const viaje = prepararViaje(rail, mover, (sec, i) => {
    precargar(i);
    revelar(sec, 420);
    if (i === 0) entrada(letras);
  });
  nevar();
  burbujear();

  function medir() {
    document.body.style.height = rail.offsetHeight + 'px';
    if (viaje) viaje.alinear();
    alturaEscena = heroe ? heroe.offsetHeight : window.innerHeight;
    agua.medir();
    ajustarCapa();
  }

  let actual = window.scrollY;
  let ultimo = performance.now();

  function paso(ahora) {
    const dt = Math.min((ahora - ultimo) / 1000, .05);
    ultimo = ahora;
    const t = ahora / 1000;

    const destino = window.scrollY;
    if (quieto) actual = destino;
    else if (cruce) { /* la tira se queda quieta mientras la escena nueva se funde encima */ }
    else if (tween) {
      const p = Math.min((ahora - tween.t0) / tween.dur, 1);
      const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      actual = tween.de + (tween.a - tween.de) * e;
      if (p >= 1) tween = null;
    } else {
      actual += (destino - actual) * (1 - Math.exp(-7.5 * dt));
      if (Math.abs(destino - actual) < .05) actual = destino;
    }
    rail.style.transform = `translate3d(0, ${-actual}px, 0)`;

    // (El fondo de la portada ya no se queda atrás al bajar: con el fundido entre escenas
    // no hay deslizamiento, y al volver arriba el video aparecía corrido y luego saltaba.)

    // Cada escena con efectos trabaja solo mientras asoma por la pantalla.
    if (distorsion) {
      const verse = aLaVista(distorsion);
      if (verse !== distorsionVisible) {
        distorsionVisible = verse;
        distorsion.classList.toggle('distorsion--activa', verse);
      }
    }
    if (dia) {
      const verse = aLaVista(dia);
      if (verse !== diaVisible) {
        diaVisible = verse;
        dia.classList.toggle('dia--activa', verse);
      }
    }
    if (noche) {
      const verse = aLaVista(noche);
      if (verse !== nocheVisible) {
        nocheVisible = verse;
        noche.classList.toggle('noche--activa', verse);
      }
    }
    viaje.mirar(actual);

    agua.dibujar(t);
    pokes.mover(t, dt);
    suelo.mecer(t);
    requestAnimationFrame(paso);
  }

  // La luz del cursor.
  if (fino && !quieto && farol) {
    let fx = -9999, fy = -9999;
    (function seguir() {
      fx += (raton.x - fx) * .18;
      fy += (raton.y - fy) * .18;
      farol.style.transform = `translate3d(${fx}px, ${fy}px, 0)`;
      requestAnimationFrame(seguir);
    })();
  }

  window.addEventListener('pointermove', (e) => { raton.x = e.clientX; raton.y = e.clientY; }, { passive: true });
  window.addEventListener('resize', medir);
  window.addEventListener('load', medir);

  medir();
  requestAnimationFrame(paso);
  // Si se llega con una escena en la dirección (index.html#nosotros), se va directo a ella.
  viaje.irAHash();
  // Un enlace a otra escena de esta misma página (index.html#glitch) también viaja.
  window.addEventListener('hashchange', () => viaje.irAHash(true));
}

// ---------------------------------------------------------------- el viaje entre escenas

// Una escena por gesto: la rueda, el dedo, el teclado, las flechas y los puntos
// llevan siempre a una escena entera, nunca a medio camino entre dos.
function prepararViaje(rail, mover, alLlegar) {
  // El navegador no repone por su cuenta dónde estabas: la escena la decide la dirección.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const escenas = [...rail.children].filter((el) => el.matches('section'));
  const arriba = $('flecha-arriba');
  const abajo = $('flecha-abajo');
  const puntos = [...document.querySelectorAll('#puntos [data-ir]')];
  const barra = $('barra');
  const menu = $('barra-menu');
  const nav = $('barra-nav');
  const ULTIMA = escenas.length - 1;
  let indice = -1;      // la escena que se ve
  let destino = 0;      // la escena a la que se va
  let esperado = 0;     // el scroll que pusimos nosotros
  let bloqueo = 0;      // hasta cuándo se ignoran los gestos
  let abajoBarra = null;

  function cual(y) {
    let i = 0;
    escenas.forEach((sec, k) => { if (sec.offsetTop <= y + window.innerHeight * .35) i = k; });
    return i;
  }
  function cercana(y) {
    let i = 0;
    escenas.forEach((sec, k) => { if (Math.abs(sec.offsetTop - y) < Math.abs(escenas[i].offsetTop - y)) i = k; });
    return i;
  }
  function alto(i) {
    const tope = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(escenas[i].offsetTop, tope));
  }

  // Un cambio a la vez. Si llega otro mientras una escena todavía se está fundiendo
  // (un clic rápido en las flechas o en los puntos), espera a que termine en vez de
  // cortarla a medias, que era lo que hacía saltar la imagen.
  let pendiente = null;
  function ir(i, suave = true) {
    i = Math.max(0, Math.min(i, ULTIMA));
    const ahora = performance.now();
    if (suave && ahora < bloqueo) {
      if (pendiente) clearTimeout(pendiente.t);
      pendiente = { i, t: setTimeout(() => { const p = pendiente; pendiente = null; if (p) ir(p.i); }, bloqueo - ahora + 20) };
      return;
    }
    if (pendiente) { clearTimeout(pendiente.t); pendiente = null; }
    const cambia = i !== destino;
    destino = i;
    esperado = alto(i);
    window.scrollTo({ top: esperado, behavior: 'instant' });
    mover(esperado, suave);
    bloqueo = performance.now() + (suave ? 1000 : 0);
    if (cambia || !suave) alLlegar(escenas[i], i);
  }
  // Con un cambio en espera, el siguiente salto cuenta desde ese, no desde el que se ve.
  const saltar = (dir) => { const base = pendiente ? pendiente.i : destino; if (base + dir >= 0 && base + dir <= ULTIMA) ir(base + dir); };

  function irA(id) {
    const i = escenas.findIndex((sec) => sec.id === id);
    if (i >= 0) ir(i);
    return i >= 0;
  }

  arriba && arriba.addEventListener('click', () => saltar(-1));
  abajo && abajo.addEventListener('click', () => saltar(1));

  // La rueda: un gesto, una escena. Un trackpad suelta decenas de eventos que se van
  // apagando; solo cuenta como gesto nuevo el que llega tras una pausa o empuja más fuerte.
  let ultimaRueda = 0;
  let ultimoEmpuje = 0;
  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const ahora = performance.now();
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : 0;
    const fuerza = Math.abs(d);
    const nuevo = ahora - ultimaRueda > 200 || fuerza > ultimoEmpuje * 1.4 + 2 || (fuerza >= 100 && fuerza >= ultimoEmpuje);
    ultimaRueda = ahora;
    ultimoEmpuje = fuerza;
    if (!d || fuerza < 3 || ahora < bloqueo || !nuevo) return;
    saltar(d > 0 ? 1 : -1);
  }, { passive: false });

  // El dedo: se desliza y suelta.
  let y0 = null;
  let x0 = 0;
  window.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (nav && nav.classList.contains('barra__nav--abierta') && e.target.closest('#barra-nav')) return;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', (e) => {
    if (y0 === null) return;
    const dy = y0 - e.changedTouches[0].clientY;
    const dx = x0 - e.changedTouches[0].clientX;
    y0 = null;
    if (Math.abs(dy) < 40 || Math.abs(dy) < Math.abs(dx) || performance.now() < bloqueo) return;
    saltar(dy > 0 ? 1 : -1);
  }, { passive: true });

  // El teclado, salvo si se está escribiendo o pulsando un botón.
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    const sobreControl = t && t.closest && t.closest('button, a, summary');
    let dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    else if (e.key === ' ' && !sobreControl) dir = e.shiftKey ? -1 : 1;
    else if (e.key === 'Home') { e.preventDefault(); ir(0); return; }
    else if (e.key === 'End') { e.preventDefault(); ir(ULTIMA); return; }
    if (!dir) return;
    e.preventDefault();
    if (performance.now() >= bloqueo) saltar(dir);
  });

  // Si algo mueve la página por su cuenta (buscar en la página, por ejemplo),
  // al pararse se acomoda en la escena más cercana.
  let reposo;
  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - esperado) < 2) return;
    clearTimeout(reposo);
    reposo = setTimeout(() => ir(cercana(window.scrollY)), 160);
  }, { passive: true });

  for (const a of document.querySelectorAll('[data-ir]')) {
    a.addEventListener('click', (e) => {
      if (!irA(a.dataset.ir)) return;
      e.preventDefault();
      history.replaceState(null, '', a.dataset.ir === 'top' ? location.pathname : '#' + a.dataset.ir);
      cerrarMenu();
    });
  }

  function cerrarMenu() {
    if (!menu || !nav) return;
    nav.classList.remove('barra__nav--abierta');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Abrir el menú');
  }
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const abierto = nav.classList.toggle('barra__nav--abierta');
      menu.setAttribute('aria-expanded', String(abierto));
      menu.setAttribute('aria-label', abierto ? 'Cerrar el menú' : 'Abrir el menú');
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarMenu(); });
  }

  return {
    mirar(y) {
      const i = cual(y);
      if (i !== indice) {
        indice = i;
        puntos.forEach((p) => p.setAttribute('aria-current', String(p.dataset.ir === escenas[i].id)));
      }
      if (arriba) arriba.hidden = destino === 0;
      if (abajo) abajo.hidden = destino === ULTIMA;
      const bajo = y > 30;
      if (barra && bajo !== abajoBarra) {
        abajoBarra = bajo;
        barra.classList.toggle('barra--abajo', bajo);
      }
    },
    // Tras cambiar el tamaño de la ventana, la escena vuelve a quedar justa.
    alinear() {
      esperado = alto(destino);
      window.scrollTo({ top: esperado, behavior: 'instant' });
      mover(esperado, false);
    },
    irAHash(suave = false) {
      const id = decodeURIComponent(location.hash.slice(1));
      const i = id ? escenas.findIndex((sec) => sec.id === id) : -1;
      ir(i >= 0 ? i : cercana(window.scrollY), suave);
    },
  };
}

// ---------------------------------------------------------------- nieve y burbujas

// Copos que caen sobre el vídeo de la portada: el mundo del vuelo está nevado.
function nevar() {
  const caja = document.querySelector('[data-copos]');
  if (!caja || quieto) return;
  const n = window.innerWidth < 768 ? 22 : 46;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span');
    c.className = 'copo';
    const t = 2 + Math.random() * 4;
    c.style.cssText = `left:${Math.random() * 100}%;width:${t}px;height:${t}px;` +
      `opacity:${.35 + Math.random() * .55};--deriva:${(Math.random() * 120 - 40).toFixed(0)}px;` +
      `animation-duration:${(7 + Math.random() * 9).toFixed(1)}s;animation-delay:${(-Math.random() * 16).toFixed(1)}s`;
    caja.appendChild(c);
  }
}

// Burbujas que suben en Quiénes somos, como las de un Ditto contento.
function burbujear() {
  const caja = document.querySelector('[data-burbujas]');
  if (!caja || quieto) return;
  for (let i = 0; i < 16; i++) {
    const b = document.createElement('span');
    b.className = 'burbuja';
    const t = 10 + Math.random() * 46;
    b.style.cssText = `left:${Math.random() * 100}%;width:${t}px;height:${t}px;` +
      `--deriva:${(Math.random() * 80 - 40).toFixed(0)}px;` +
      `animation-duration:${(12 + Math.random() * 14).toFixed(1)}s;animation-delay:${(-Math.random() * 26).toFixed(1)}s`;
    caja.appendChild(b);
  }
}

// ---------------------------------------------------------------- el vídeo de la portada

// Se pausa con su botón, y también solo cuando no se ve, para no gastar batería de balde.
function prepararVideo() {
  const v = $('portada-video');
  const b = $('pausar-fondo');
  if (!v || !b) return;
  let pausadoAMano = quieto;
  const texto = b.querySelector('span');
  function pintar() {
    b.setAttribute('aria-pressed', String(pausadoAMano));
    texto.textContent = pausadoAMano ? 'Reanudar fondo' : 'Pausar fondo';
  }
  if (quieto) { v.removeAttribute('autoplay'); v.pause(); }
  pintar();
  b.addEventListener('click', () => {
    pausadoAMano = !pausadoAMano;
    if (pausadoAMano) v.pause(); else v.play().catch(() => {});
    pintar();
  });
  new IntersectionObserver(([e]) => {
    if (pausadoAMano) return;
    if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
  }, { threshold: .05 }).observe(v);
}
prepararVideo();

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();
