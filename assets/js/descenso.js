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
    s.animate(
      [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }],
      { duration: 1200, delay: 250 + i * 70, easing: EASE, fill: 'backwards' },
    );
  });
  const resto = document.querySelectorAll('.heroe__sub, .heroe__acciones, .heroe__ip');
  resto.forEach((el, i) => {
    el.animate(
      [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 900, delay: 900 + i * 90, easing: EASE, fill: 'backwards' },
    );
  });
}

// Cada bloque de texto sube línea a línea la primera vez que entra en pantalla.
function prepararLineas() {
  const bloques = [...document.querySelectorAll('.copia')];
  for (const b of bloques) {
    for (const el of b.querySelectorAll('[data-lineas]')) {
      const s = document.createElement('span');
      s.innerHTML = el.innerHTML;
      el.textContent = '';
      el.classList.add('ln');
      el.appendChild(s);
      if (!quieto) s.style.transform = 'translateY(105%)';
    }
    const raya = b.querySelector('[data-raya]');
    if (raya && !quieto) raya.style.transform = 'scaleX(0)';
  }

  const vistos = new WeakSet();
  return function revisar() {
    if (quieto) return;
    for (const b of bloques) {
      if (vistos.has(b)) continue;
      const r = b.getBoundingClientRect();
      if (r.top > window.innerHeight * .8) continue;
      vistos.add(b);
      b.querySelectorAll('.ln > span').forEach((s, i) => {
        s.style.transform = '';
        s.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }],
          { duration: 1000, delay: i * 80, easing: EASE, fill: 'backwards' });
      });
      const raya = b.querySelector('[data-raya]');
      if (raya) {
        raya.style.transform = '';
        raya.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          { duration: 1100, delay: 160, easing: EASE, fill: 'backwards' });
      }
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
      const foco = Number(capa.dataset.foco) || 0.5;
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
      capa.style.top = Math.floor(h - ch) + 'px';
      capa.style.width = Math.ceil(cw) + 1 + 'px';
      capa.style.height = Math.ceil(ch) + 1 + 'px';
    }
  }

  const suelo = sembrar();
  encender();
  motear();
  const letras = partirTitulo();
  const revisarLineas = prepararLineas();
  const heroe = document.querySelector('.escena');
  const heroeTexto = document.querySelector('.heroe__texto');
  const heroeArte = heroe && heroe.querySelector('.escena__arte');
  // El glitch solo trabaja cuando su escena esta a la vista; si no, gasta de balde.
  const distorsion = document.querySelector('.escena--distorsion');
  let distorsionVisible = null;
  // Lo mismo con las luces de la noche: decenas de halos latiendo no pueden
  // estar encendidos mientras estas tres pantallas mas arriba.
  const noche = document.querySelector('.escena--noche');
  let nocheVisible = null;

  function medir() {
    document.body.style.height = rail.offsetHeight + 'px';
    alturaEscena = heroe ? heroe.offsetHeight : window.innerHeight;
    agua.medir();
    ajustarCapa();
  }

  let actual = 0;
  let ultimo = performance.now();

  function paso(ahora) {
    const dt = Math.min((ahora - ultimo) / 1000, .05);
    ultimo = ahora;
    const t = ahora / 1000;

    const destino = window.scrollY;
    if (quieto) actual = destino;
    else {
      actual += (destino - actual) * (1 - Math.exp(-7.5 * dt));
      if (Math.abs(destino - actual) < .05) actual = destino;
    }
    rail.style.transform = `translate3d(0, ${-actual}px, 0)`;

    // El héroe se queda un poco atrás y su título se abre al bajar.
    if (heroeArte && !quieto) heroeArte.style.transform = `translate3d(0, ${actual * .3}px, 0)`;
    if (heroeTexto && !quieto) {
      heroeTexto.style.transform = `translateX(-50%) translateY(${actual * .5}px)`;
      const p = Math.max(0, Math.min(actual / Math.max(alturaEscena, 1), 1));
      heroeTexto.style.setProperty('--lsx', (p * .14).toFixed(4) + 'em');
    }

    if (distorsion) {
      const verse = actual > alturaEscena * 0.35 && actual < alturaEscena * 2.1;
      if (verse !== distorsionVisible) {
        distorsionVisible = verse;
        distorsion.classList.toggle('distorsion--activa', verse);
      }
    }

    if (noche) {
      const verse = actual > alturaEscena * 1.35;
      if (verse !== nocheVisible) {
        nocheVisible = verse;
        noche.classList.toggle('noche--activa', verse);
      }
    }

    agua.dibujar(t);
    pokes.mover(t, dt);
    suelo.mecer(t);
    revisarLineas();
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
  entrada(letras);
  requestAnimationFrame(paso);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();
