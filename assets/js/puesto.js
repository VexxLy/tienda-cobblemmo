// El puesto: la pantalla por la que se entra a la tienda.
//
// Cada zona del dibujo (las manzanas, los dominios, los tres carteles del tablón) lleva a
// su categoría del catálogo. La categoría no se escribe a mano: se busca por el nombre que
// llega del panel, igual que hace CONFIG.orden. Si una todavía no existe, la zona sigue
// pulsándose y el catálogo lo dice; apagarla dejaba media tienda muerta sin explicar por qué.
import { llano } from './config.js';

// Cada zona, con las palabras por las que reconoce a su categoría.
const ZONAS = [
  { zona: 'manzanas', nombre: 'Manzanas', claves: ['manzana'] },
  { zona: 'dominios', nombre: 'Dominios', claves: ['dominio', 'sello', 'pergamino'] },
  { zona: 'promociones', nombre: 'Promociones', claves: ['promo', 'oferta', 'descuento'] },
  { zona: 'rangos', nombre: 'Rangos', claves: ['rango'] },
  { zona: 'arceuscoin', nombre: 'Arceus Coin', claves: ['arceuscoin', 'arceus coin', 'arceus', 'moneda', 'coin'] },
];

// Los carteles que ya están dibujados: encabezan su catálogo.
const CARTELES = {
  promociones: 'assets/img/puesto/cartel-promociones.png',
  rangos: 'assets/img/puesto/cartel-rangos.png',
  arceuscoin: 'assets/img/puesto/cartel-arceuscoin.png',
};

// Qué punto del dibujo no se quiere perder nunca al recortar de lado. 0.5 = el centro.
const FOCO_X = 0.5;
// Cada capa dice en su HTML lo suyo: el tamaño del dibujo (data-ancho, data-alto) y
// la franja que tiene que verse SIEMPRE entera (data-banda), en tanto por uno de su
// alto. Esa franja va de un poco por encima de los muebles a la base del mostrador.
// Si el recorte se la comiera, se achica el dibujo y lo que sobra a los lados se
// pinta del color de la pared. Antes no existía y el rótulo de las manzanas se iba
// por encima de la pantalla.
function encuadre(capa) {
  const banda = (capa.dataset.banda || '0.16,0.81').split(',').map(Number);
  return {
    ancho: Number(capa.dataset.ancho) || 1672,
    alto: Number(capa.dataset.alto) || 941,
    a: banda[0],
    b: banda[1],
  };
}

function categoriaDe(claves, categorias) {
  for (const clave of claves) {
    const c = categorias.find((cat) => llano(cat && cat.name).includes(llano(clave)));
    if (c) return c;
  }
  return null;
}

export function crearPuesto({ alElegir, alVacio = () => {} }) {
  const seccionPuesto = document.getElementById('puesto');
  const seccionTienda = document.getElementById('tienda');
  const volver = document.getElementById('volver-puesto');
  const cartel = document.getElementById('volver-cartel');
  if (!seccionPuesto || !seccionTienda) return { conCategorias() {}, alPuesto() {} };

  // zona -> categoría encontrada. Vacío mientras el catálogo no haya cargado.
  const encontradas = new Map();
  const capas = [...seccionPuesto.querySelectorAll('[data-capa]')];

  // La que esté puesta para esta pantalla: la apaisada o la de pie.
  function capaViva() {
    return capas.find((c) => c.offsetParent !== null || getComputedStyle(c).display !== 'none');
  }

  // El puesto ocupa lo que queda de pantalla por debajo de la barra, y el dibujo
  // se recorta para llenarlo. La capa copia ese recorte: dentro de ella todo va en
  // tanto por ciento, así que las zonas caen donde caen en la imagen original.
  //
  // La página no se desplaza mientras se ve el puesto, así que lo que no entre aquí
  // no se ve de ninguna manera: por eso el recorte respeta la franja de arriba.
  function medir() {
    if (seccionPuesto.hidden) return;
    const capa = capaViva();
    if (!capa) return;
    const { ancho: ANCHO, alto: ALTO, a: BANDA_A, b: BANDA_B } = encuadre(capa);
    const FOCO_Y = (BANDA_A + BANDA_B) / 2;

    const arriba = seccionPuesto.getBoundingClientRect().top + window.scrollY;
    const alto = Math.max(380, Math.round(window.innerHeight - arriba));
    // El min-height también, o la hoja de la tienda (que pone 100svh a sus
    // secciones) manda sobre el alto y el puesto se sale de la pantalla.
    seccionPuesto.style.height = alto + 'px';
    seccionPuesto.style.minHeight = alto + 'px';

    const w = seccionPuesto.clientWidth;
    const razon = ANCHO / ALTO;
    const maxCh = alto / (BANDA_B - BANDA_A);
    let cw = w;
    let ch = w / razon;

    if (ch > alto) {
      // Sobra dibujo por arriba y por abajo: hay que recortar. Se recorta solo hasta
      // donde la franja entera siga cabiendo; si no cabe, se achica el dibujo.
      if (ch > maxCh) { ch = maxCh; cw = ch * razon; }
    } else if (ch < alto) {
      // Falta dibujo para llenar el alto: se agranda, pero solo hasta que la franja
      // deje de caber. Pasado eso, bandas de color de pared a los lados.
      ch = Math.min(alto, maxCh);
      cw = ch * razon;
    }

    // De lado: si tapa de sobra se pega al borde, y si no llega se centra.
    const x = cw >= w ? Math.max(Math.min(w / 2 - FOCO_X * cw, 0), w - cw) : (w - cw) / 2;

    let y;
    if (ch > alto) {
      // La ventana visible va de -y a -y+alto sobre el dibujo. Que contenga la franja.
      const tope = -BANDA_A * ch;          // no cortar por encima de donde empieza
      const suelo = alto - BANDA_B * ch;   // ni por debajo de donde acaba
      y = Math.min(Math.max(alto / 2 - FOCO_Y * ch, suelo), tope);
      y = Math.max(Math.min(y, 0), alto - ch);
    } else {
      y = (alto - ch) / 2;
    }

    // Se redondea hacia arriba: si no, queda una raya de un pixel en el borde.
    capa.style.left = Math.floor(x) + 'px';
    capa.style.top = Math.floor(y) + 'px';
    capa.style.width = Math.ceil(cw) + 1 + 'px';
    capa.style.height = Math.ceil(ch) + 1 + 'px';
  }

  function botones(zona) {
    return document.querySelectorAll(`[data-zona="${zona}"]`);
  }

  function alPuesto(empujar) {
    seccionTienda.hidden = true;
    seccionPuesto.hidden = false;
    // Mientras se ve el puesto: sin desplazar, sin carrito, sin pie.
    document.body.classList.add('en-puesto');
    if (cartel) { cartel.hidden = true; cartel.removeAttribute('src'); }
    const texto = document.getElementById('tienda-h-texto');
    if (texto) texto.classList.remove('solo-voz');
    if (empujar) history.pushState({ puesto: true }, '');
    window.scrollTo(0, 0);
    // Estando oculta no se podía medir: ahora que se ve, sí.
    medir();
  }

  function alCatalogo(zona, empujar) {
    const cat = encontradas.get(zona);
    const vacio = document.getElementById('aviso-vacio');
    if (cat) {
      alElegir(cat.id);
      if (vacio) vacio.hidden = true;
    } else {
      // La zona existe en el dibujo pero su categoría todavía no está en el panel.
      // Se entra igual y se dice, en vez de dejar el botón muerto sin explicación.
      const packs = document.getElementById('paquetes');
      if (packs) packs.replaceChildren();
      const desc = document.getElementById('categoria-descripcion');
      if (desc) desc.replaceChildren();
      // Ninguna de la lista de al lado es la que estás mirando.
      for (const b of document.querySelectorAll('#categorias [aria-current="true"]')) {
        b.setAttribute('aria-current', 'false');
      }
      if (vacio) vacio.hidden = false;
      alVacio(zona);
    }
    seccionPuesto.hidden = true;
    seccionTienda.hidden = false;
    document.body.classList.remove('en-puesto');
    // El título del catálogo es la zona de la que vienes. Las tres que tienen
    // cartel dibujado lo llevan de rótulo; las otras, su nombre escrito.
    const nombre = (ZONAS.find((z) => z.zona === zona) || {}).nombre || (cat && cat.name) || 'Tienda';
    const texto = document.getElementById('tienda-h-texto');
    if (texto) texto.textContent = nombre;
    if (cartel) {
      const src = CARTELES[zona];
      if (src) { cartel.src = src; cartel.alt = nombre; cartel.hidden = false; }
      else { cartel.hidden = true; cartel.removeAttribute('src'); }
      if (texto) texto.classList.toggle('solo-voz', Boolean(src));
    }
    if (empujar) history.pushState({ puesto: false, zona }, '');
    window.scrollTo(0, 0);
    if (volver) volver.focus();
  }

  // Todas las zonas se pulsan siempre. Lo que cambia es lo que cuentan: las que
  // tienen categoría dicen cuántos packs llevan; las que no, que todavía no hay nada.
  function conCategorias(categorias) {
    encontradas.clear();
    for (const { zona, nombre, claves } of ZONAS) {
      const cat = categoriaDe(claves, categorias || []);
      if (cat) encontradas.set(zona, cat);
      for (const el of botones(zona)) {
        if (cat) {
          el.removeAttribute('title');
          const n = (cat.packages || []).length;
          el.setAttribute('aria-label', `${nombre}: ${n} ${n === 1 ? 'pack' : 'packs'}`);
        } else {
          el.setAttribute('aria-label', `${nombre}: todavía no hay nada a la venta`);
          el.title = 'Todavía no hay nada a la venta aquí';
        }
      }
    }
  }

  for (const el of document.querySelectorAll('[data-zona]')) {
    el.addEventListener('click', () => alCatalogo(el.dataset.zona, true));
  }

  if (volver) volver.addEventListener('click', () => alPuesto(true));

  // El botón de atrás del navegador hace lo mismo que el de la página.
  window.addEventListener('popstate', (e) => {
    const s = e.state;
    if (!s || s.puesto !== false) alPuesto(false);
    else alCatalogo(s.zona, false);
  });

  history.replaceState({ puesto: true }, '');
  if (!seccionPuesto.hidden) document.body.classList.add('en-puesto');
  window.addEventListener('resize', medir);
  window.addEventListener('load', medir);
  medir();
  return { conCategorias, alPuesto: () => alPuesto(false), medir };
}
