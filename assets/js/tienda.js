import { CONFIG, llano } from './config.js';
import { crearApi, ErrorTebex } from './api.js';
import { crearCesta, crearAlmacen } from './cesta.js';
import { limpiarHtml } from './limpiar.js';
import { esNombreValido, permiteCantidad } from './validar.js';
import { buscarJugador } from './jugador.js';
import { crearPuesto } from './puesto.js';
// La IP y los datos oficiales (sitio y Discord) los pinta barra.js, igual que en las demás páginas.
import './barra.js';

const $ = (id) => document.getElementById(id);

function sesion() {
  try { return window.sessionStorage; } catch { return null; }
}

// "4,99 USD". Intl con locale "es" escribe "4,99 US$", que en el juego no lo lee nadie así.
function precio(valor, moneda = 'USD') {
  const n = Number(valor);
  if (!Number.isFinite(n)) return `${valor} ${moneda}`;
  const [enteros, centavos] = n.toFixed(2).split('.');
  const miles = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${miles},${centavos} ${moneda}`;
}

function mensaje(e) {
  return e instanceof ErrorTebex ? e.mensaje : (e && e.message) || 'Algo salió mal. Inténtalo de nuevo.';
}

// Un <p class="field__error"> o .form__status: con texto se ve, vacío se esconde.
function mostrar(el, texto) {
  if (!el) return;
  el.textContent = texto || '';
  el.hidden = !texto;
}

const api = crearApi({ fetch: window.fetch.bind(window) });
// Tebex devuelve al jugador a la dirección oficial desde la que compra (el dominio o la de
// Pages): la cesta se guarda por dirección y en la otra no estaría. Fuera de ellas, la oficial.
const origen = (CONFIG.oficiales || []).includes(location.host) ? location.origin : CONFIG.sitio;
const cesta = crearCesta({
  api,
  almacen: crearAlmacen(sesion()),
  urls: { completa: `${origen}/gracias.html`, cancelada: `${origen}/tienda.html` },
});

let categorias = [];
let activa = null;
// El puesto: la pantalla de entrada. Se arma en iniciar().
let puesto = null;
// Banderas del pago: sin ellas, un segundo clic abría otra ventana de cobro.
let pagando = false;
let pagado = false;
let escuchandoTebex = false;

// ---------- el catálogo ----------

// La descripción de Tebex llega como HTML. Para la fila se resume en una línea: los puntos de la
// lista separados por "·", o el primer párrafo si no hay lista. El HTML nunca se inyecta: se pasa
// por limpiarHtml y de ahí solo se lee el texto.
function detalles(html) {
  const frag = limpiarHtml(html || '', document);
  const caja = document.createElement('div');
  caja.appendChild(frag);
  const puntos = [...caja.querySelectorAll('li')].map((li) => li.textContent.trim()).filter(Boolean);
  if (puntos.length) return puntos;
  const p = caja.querySelector('p');
  const texto = p ? p.textContent.trim() : '';
  return texto ? [texto] : [];
}

// El precio sin la moneda, para poder ponerla más pequeña al lado.
function importe(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return String(valor);
  const [enteros, centavos] = n.toFixed(2).split('.');
  return `${enteros.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
}

function pintarFamilias() {
  const cont = $('categorias');
  cont.replaceChildren();
  for (const cat of categorias) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'familias__uno';
    b.id = `familia-${cat.id}`;
    b.setAttribute('aria-current', cat.id === activa ? 'true' : 'false');
    const nombre = document.createElement('span');
    nombre.textContent = cat.name;
    const cuenta = document.createElement('span');
    cuenta.className = 'familias__n';
    cuenta.textContent = String((cat.packages || []).length);
    b.append(nombre, cuenta);
    b.addEventListener('click', () => elegir(cat.id, false));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const i = categorias.findIndex((c) => c.id === cat.id);
      elegir(categorias[(i + d + categorias.length) % categorias.length].id, true);
    });
    li.appendChild(b);
    cont.appendChild(li);
  }
}

// La guía que acompaña a cada zona, por el nombre de la categoría o de la zona del puesto.
function claveGuia(nombre) {
  const n = llano(nombre);
  if (n.includes('manzana')) return 'manzanas';
  if (n.includes('dominio') || n.includes('sello')) return 'dominios';
  if (n.includes('arceus') || n.includes('coin')) return 'arceuscoin';
  if (n.includes('rango')) return 'rangos';
  if (n === 'revivir' || n === 'protecciones') return n;
  return null;
}

// Enseña la guía de esa zona y esconde las demás. Las manzanas, los sellos y los rangos se
// entregan dentro del juego (los rangos, en un servidor de su modo), así que ahí no vale el
// "llega aunque no estés conectado".
function mostrarGuia(clave) {
  for (const g of document.querySelectorAll('[data-guia]')) g.hidden = g.dataset.guia !== clave;
  const sello = $('sello-entrega');
  if (sello) sello.hidden = ['manzanas', 'dominios', 'rangos', 'revivir', 'protecciones'].includes(clave);
}

// La rareza de un pack por su nombre, con su color de la guía de precios.
const RAREZAS = [
  [/\btrascendentes?\b/, 'Trascendente', '#BFF4FF'],
  [/\bmiticas?\b/, 'Mítica', '#FF4FA0'],
  [/\blegendari[ao]s?\b/, 'Legendaria', '#FFAA00'],
  [/\bepic[ao]s?\b/, 'Épica', '#C061FF'],
  [/\b(sellos?|dominios?)\b/, 'Dominio', '#E040FF'],
  [/\brar[ao]s?\b/, 'Rara', '#55AAFF'],
];
function rarezaDe(nombre) {
  const n = llano(nombre);
  const r = RAREZAS.find(([re]) => re.test(n));
  return r ? { nombre: r[1], color: r[2] } : null;
}

// El dibujo propio de los rangos y las bendiciones, el mismo del juego: cada rango de pago lleva
// la placa de su prefix (la que sale junto al nombre del jugador), con la de su modo, y cada
// bendición su Pokémon. Se busca por el nombre del paquete y de su categoría: los paquetes de
// Glitch se llaman igual que los de Legacy y el modo lo dice la categoría ("Rangos Glitch").
// Si Tebex trae imagen, manda la de Tebex. Las placas son las de insignias.json del servidor.
const PLACAS_RANGO = [
  // [rango, placa en Legacy, placa en Glitch]
  ['leyenda', 'darkrai', 'zygarde'],
  ['campeon', 'cresselia', 'ho_oh'],
  ['alto mando', 'shaymin_cielo', 'lugia'],
  ['lider', 'magearna', 'latios'],
  ['ranger', 'keldeo', 'latias'],
  ['investigador', 'moltres', 'regice'],
  ['criador', 'zapdos', 'registeel'],
  ['entrenador', 'articuno', 'regirock'],
];
const BENDICIONES = ['cresselia', 'celebi', 'arceus'];
// Los packs de AC llevan el mismo dibujo que en la Tienda del PokePad (icono de tienda.json).
const PACKS_AC = [
  ['pizca', 'pequeno'], ['bolsa', 'pequeno'], ['saco', 'mediano'],
  ['cofre', 'grande'], ['baul', 'grande'], ['tesoro', 'mega'],
];
// Las manzanas del gacha y los Sellos de Dominio, con su textura del juego (cobblemmo_variantes).
const MANZANAS = ['rara', 'epica', 'legendaria', 'mitica', 'trascendente', 'negra'];
const SELLOS = ['abyssgaze', 'astralorrery', 'clockwork', 'cybercore', 'dawnmind', 'dragonlair',
  'dreamnebula', 'eternalbloom', 'eventhorizon', 'finalverdict', 'glacialthrone', 'grandmaster',
  'hauntedshrine', 'infernocrown', 'infinitum', 'knotmind', 'leviathan', 'mirage', 'mirrorrealm',
  'moonhowl', 'neondominion', 'nocturne', 'primeval', 'prismvault', 'scarletcourt', 'solaris',
  'soulgrave', 'starterstadium', 'stormsovereign', 'velocityzone'];
function arteLocal(nombre, categoria = '') {
  const n = llano(nombre).replace(/[-_]/g, ' ');
  const todo = `${n} ${llano(categoria)}`;
  if (todo.includes('bendicion')) {
    const b = BENDICIONES.find((x) => new RegExp(`\\b${x}\\b`).test(n));
    if (b) return { src: `assets/img/bendiciones/${b}.png`, clase: 'arte--bendicion' };
  }
  if (todo.includes('rango')) {
    const r = PLACAS_RANGO.find(([clave]) => new RegExp(`\\b${clave}\\b`).test(n));
    const glitch = /\bglitch\b/.test(todo);
    if (r) return { src: `assets/img/placas/${glitch ? r[2] : r[1]}.png`, clase: 'arte--placa' };
  }
  if (/\bpase\b/.test(todo)) {
    const t = n.match(/\b(?:season|temporada)\s*(\d+)/);
    const temporada = t ? Number(t[1]) : CONFIG.pase.temporada;
    return { src: `assets/img/pase/boleto-s${temporada}.webp`, respaldo: 'assets/img/pase/boleto.webp', clase: 'arte--pase' };
  }
  if (/arceus ?coins?|\bac\b/.test(todo)) {
    const p = PACKS_AC.find(([clave]) => new RegExp(`\\b${clave}\\b`).test(n));
    if (p) return { src: `assets/img/packs/${p[1]}.webp`, clase: 'arte--pack' };
  }
  if (todo.includes('manzana')) {
    const m = MANZANAS.find((x) => new RegExp(`\\b${x}s?\\b`).test(n));
    if (m) return { src: `assets/img/manzanas/${m}.png`, clase: 'arte--objeto' };
  }
  if (/\b(sellos?|dominios?)\b/.test(todo)) {
    // "Sello Abyss Gaze" -> abyssgaze: el nombre del dominio va sin espacios en el id.
    const junto = n.replace(/\s+/g, '');
    const d = SELLOS.find((x) => junto.includes(x));
    if (d) return { src: `assets/img/sellos/${d}.png`, clase: 'arte--objeto' };
  }
  return null;
}

// Pone el dibujo propio en el marco. El boleto del Pase trae la temporada dibujada en la imagen
// (boleto-sN.webp); si esa temporada todavía no tiene su imagen, sale el boleto sin número.
function pintarArte(marco, local, alt) {
  marco.classList.add(local.clase);
  const img = document.createElement('img');
  img.src = local.src;
  if (local.respaldo) img.addEventListener('error', () => { img.src = local.respaldo; }, { once: true });
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  marco.appendChild(img);
}

// Una tarjeta por pack: el dibujo del artículo, el nombre, el precio en grande y lo que trae.
function tarjeta(paquete, categoria = '') {
  const li = document.createElement('li');
  li.className = 'pack card m-nolift';

  // El dibujo del pack sale de Tebex: en el panel, cada paquete puede llevar su imagen. Mientras
  // no la tenga, el marco se queda vacío en vez de inventar un dibujo.
  const marco = document.createElement('div');
  marco.className = 'arte';
  const propia = typeof paquete.image === 'string' && /^https:\/\//.test(paquete.image) ? paquete.image : null;
  const local = propia ? null : arteLocal(paquete.name, categoria);
  if (propia) {
    marco.classList.add('arte--propia');
    const arte = document.createElement('img');
    arte.src = propia;
    arte.alt = `${paquete.name}, como lo enseña Tebex`;
    arte.loading = 'lazy';
    arte.decoding = 'async';
    marco.appendChild(arte);
  } else if (local) {
    pintarArte(marco, local, paquete.name);
  } else {
    // Sin imagen en Tebex, el marco queda en blanco y dice qué va dentro.
    marco.dataset.hueco = 'Aquí producto';
    marco.setAttribute('aria-hidden', 'true');
  }
  li.appendChild(marco);

  const rareza = rarezaDe(paquete.name);
  if (rareza) {
    li.classList.add('pack--rareza');
    li.style.setProperty('--rareza', rareza.color);
    const chapa = document.createElement('p');
    chapa.className = 'pack__rareza';
    chapa.textContent = rareza.nombre;
    li.appendChild(chapa);
  }

  const titulo = document.createElement('h3');
  titulo.className = 't-card';
  titulo.textContent = paquete.name;
  li.appendChild(titulo);

  const precioEl = document.createElement('p');
  precioEl.className = 'pack__precio';
  const final = Number(paquete.total_price ?? paquete.base_price);
  const cifra = document.createElement('strong');
  cifra.textContent = importe(paquete.total_price ?? paquete.base_price);
  const moneda = document.createElement('span');
  moneda.textContent = paquete.currency || 'USD';
  precioEl.append(cifra, ' ', moneda);
  // En oferta, Tebex descuenta el importe de "discount": el precio normal va tachado al lado.
  const rebaja = Number(paquete.discount);
  if (Number.isFinite(final) && rebaja > 0) {
    const antes = document.createElement('s');
    antes.className = 'pack__antes';
    antes.textContent = importe(final + rebaja);
    const voz = document.createElement('span');
    voz.className = 'solo-voz';
    voz.textContent = 'Antes ';
    precioEl.prepend(voz, antes, ' ');
    li.classList.add('pack--oferta');
  }
  li.appendChild(precioEl);

  const puntos = detalles(paquete.description);
  if (puntos.length) {
    const ul = document.createElement('ul');
    ul.className = 'pack__trae';
    for (const t of puntos.slice(0, 5)) {
      const p = document.createElement('li');
      p.textContent = t;
      ul.appendChild(p);
    }
    li.appendChild(ul);
  }

  const accion = document.createElement('div');
  accion.className = 'pack__accion';

  let cantidad = null;
  if (permiteCantidad(paquete)) {
    const caja = document.createElement('div');
    caja.className = 'pack__campo';
    const etiqueta = document.createElement('label');
    etiqueta.className = 'pack__etiqueta';
    etiqueta.htmlFor = `cantidad-${paquete.id}`;
    etiqueta.textContent = 'Cantidad';
    cantidad = document.createElement('input');
    cantidad.type = 'number';
    cantidad.id = `cantidad-${paquete.id}`;
    cantidad.className = 'pack__cantidad';
    cantidad.min = '1';
    cantidad.max = String(CONFIG.maxCantidad);
    cantidad.step = '1';
    cantidad.value = '1';
    cantidad.inputMode = 'numeric';
    caja.append(etiqueta, cantidad);
    accion.appendChild(caja);
  }

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'btn btn--secondary';
  boton.textContent = 'Añadir a la cesta';
  boton.addEventListener('click', () => agregar(paquete, cantidad ? Number(cantidad.value) : 1, boton));
  accion.appendChild(boton);

  li.appendChild(accion);
  return li;
}

function elegir(id, foco) {
  const cat = categorias.find((c) => c.id === id);
  if (!cat) return;
  activa = id;
  for (const li of $('categorias').children) {
    const b = li.firstElementChild;
    if (!b) continue;
    const on = b.id === `familia-${id}`;
    b.setAttribute('aria-current', on ? 'true' : 'false');
    if (on && foco) b.focus();
  }
  const d = $('categoria-descripcion');
  d.replaceChildren(limpiarHtml(cat.description || '', document));
  $('paquetes').replaceChildren(...(cat.packages || []).map((p) => tarjeta(p, cat.name)));
  mostrarGuia(claveGuia(cat.name));
  // Venías de una zona del puesto que todavía no tiene categoría: ya no toca el aviso.
  const vacio = document.getElementById('aviso-vacio');
  if (vacio) vacio.hidden = true;
}

// Una zona del puesto sin categoría propia en el panel. Promociones junta lo que tenga
// descuento ahora mismo, sea de la categoría que sea; las demás lo dicen y enseñan su guía.
const AVISO_VACIO = 'Todavía no hay packs de esta zona a la venta en la web. Vuelve al puesto y mira en otra parte.';
function zonaSinCategoria(zona) {
  const vacio = document.getElementById('aviso-vacio');
  if (vacio) vacio.textContent = AVISO_VACIO;
  mostrarGuia(claveGuia(zona));
  if (zona !== 'promociones') return;
  const ofertas = [];
  for (const c of categorias) {
    for (const p of c.packages || []) if (Number(p.discount) > 0) ofertas.push(tarjeta(p, c.name));
  }
  if (ofertas.length) {
    $('paquetes').replaceChildren(...ofertas);
    if (vacio) vacio.hidden = true;
  } else if (vacio) {
    vacio.textContent = 'Ahora mismo no hay ninguna promoción. Cuando un pack tenga descuento, sale aquí.';
  }
}

// El añadido de última hora: solo con el carrito empezado, justo encima del botón de pagar.
// Ofrece de categorías que no estás mirando y nunca algo que ya llevas.
function recomendados() {
  const caja = $('recomendados');
  const lista = $('recomendados-lista');
  if (!caja || !lista) return;

  const c = cesta.actual();
  const dentro = new Set(((c && c.packages) || []).map((p) => p.id));
  if (!dentro.size) { caja.hidden = true; return; }

  const otros = [];
  for (const cat of categorias) {
    if (cat.id === activa) continue;
    for (const p of cat.packages || []) {
      if (dentro.has(p.id)) continue;
      otros.push({ p, categoria: cat.name });
    }
  }
  if (!otros.length) { caja.hidden = true; return; }

  // Los más baratos de cada categoría: es lo que mejor entra de añadido.
  const porCategoria = new Map();
  for (const x of otros) {
    const v = Number(x.p.total_price ?? x.p.base_price);
    const antes = porCategoria.get(x.categoria);
    if (!antes || v < Number(antes.p.total_price ?? antes.p.base_price)) porCategoria.set(x.categoria, x);
  }
  const elegidos = [...porCategoria.values()].slice(0, 3);

  lista.replaceChildren(...elegidos.map(({ p, categoria }) => {
    const li = document.createElement('li');
    li.className = 'recomendado';

    const marco = document.createElement('div');
    marco.className = 'arte arte--chico';
    const propia = typeof p.image === 'string' && /^https:\/\//.test(p.image) ? p.image : null;
    const local = propia ? null : arteLocal(p.name, categoria);
    if (propia) {
      marco.classList.add('arte--propia');
      const img = document.createElement('img');
      img.src = propia; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      marco.appendChild(img);
    } else if (local) {
      pintarArte(marco, local, '');
    } else {
      marco.dataset.hueco = 'Aquí producto';
      marco.setAttribute('aria-hidden', 'true');
    }

    const texto = document.createElement('div');
    texto.className = 'recomendado__texto';
    const cat = document.createElement('p');
    cat.className = 't-label';
    cat.textContent = categoria;
    const nombre = document.createElement('p');
    nombre.className = 'recomendado__nombre';
    nombre.textContent = p.name;
    const valor = document.createElement('p');
    valor.className = 'recomendado__precio';
    valor.textContent = precio(p.total_price ?? p.base_price, p.currency);
    texto.append(cat, nombre, valor);

    const mas = document.createElement('button');
    mas.type = 'button';
    mas.className = 'recomendado__mas';
    mas.setAttribute('aria-label', `Añadir ${p.name} al carrito`);
    mas.textContent = '+';
    mas.addEventListener('click', () => agregar(p, 1, mas));

    li.append(marco, texto, mas);
    return li;
  }));
  caja.hidden = false;
}

// El "desde X" del héroe sale del catálogo, no de un número escrito a mano que se queda viejo.
function pintarDesde() {
  const el = document.querySelector('[data-precio-minimo]');
  if (!el) return;
  let min = Infinity;
  let moneda = 'USD';
  for (const c of categorias) {
    for (const p of c.packages || []) {
      const v = Number(p.total_price ?? p.base_price);
      if (Number.isFinite(v) && v > 0 && v < min) { min = v; moneda = p.currency || moneda; }
    }
  }
  if (min !== Infinity) el.textContent = precio(min, moneda);
}

// "Bendiciones Glitch" -> true; "Bendiciones" o "Bendiciones Legacy" -> false.
function soloLegacyEnOtroModo(nombre) {
  const n = llano(nombre);
  return n.includes('bendicion') && /\bglitch\b/.test(n);
}

async function cargarCatalogo() {
  $('aviso-error').hidden = true;
  $('cargando').hidden = false;
  try {
    // Las Bendiciones son solo de Legacy: una categoría de Bendiciones de otro modo no se enseña.
    categorias = (await api.categorias()).filter((c) => !soloLegacyEnOtroModo(c.name));
    if (!categorias.length) throw new Error('La tienda no tiene packs publicados ahora mismo.');
    activa = categorias[0].id;
    pintarFamilias();
    elegir(activa, false);
    pintarDesde();
    if (puesto) puesto.conCategorias(categorias);
  } catch (e) {
    mostrar($('aviso-texto'), `No pudimos cargar los packs. ${mensaje(e)}`);
    $('aviso-error').hidden = false;
    // Sin catálogo no hay a dónde llevar: las zonas del puesto se apagan.
    if (puesto) puesto.conCategorias([]);
  } finally {
    $('cargando').hidden = true;
  }
}

// ---------- el jugador ----------

function pintarJugador() {
  const n = cesta.nombre();
  const para = document.querySelector('[data-cesta-para]');
  if (para) {
    para.textContent = n ? `Para ${n}` : '';
    para.hidden = !n;
  }
  const boton = $('abrir-jugador');
  const nombre = $('cuenta-nombre');
  if (nombre) nombre.textContent = n || 'Entrar';
  if (boton) boton.setAttribute('aria-label', n ? `Comprando como ${n}. Cambiar de usuario` : 'Entrar con tu usuario de Minecraft');
}

function cara(src) {
  const img = $('cuenta-cara');
  if (!img) return;
  if (!src) { img.src = CONFIG.caraPorDefecto; return; }
  const prueba = new Image();
  prueba.onload = () => { img.src = src; };
  prueba.src = src;
}

const NOTAS = {
  premium: 'Con cuenta premium comprobamos que exista y te enseñamos su skin antes de que pagues nada.',
  'no-premium': 'Sin cuenta premium no podemos comprobar el nombre: se usa tal cual lo escribas, así que cópialo del launcher con sus mayúsculas y minúsculas.',
};

function pintarTipo() {
  const t = cesta.tipo();
  for (const b of document.querySelectorAll('.tipo__uno')) {
    b.setAttribute('aria-pressed', String(b.dataset.tipo === t));
  }
  const nota = $('tipo-nota');
  if (nota) nota.textContent = NOTAS[t] || NOTAS.premium;
}

function elegirTipo(t) {
  cesta.fijarTipo(t);
  pintarTipo();
  mostrar($('nombre-error'), '');
  const estado = document.querySelector('[data-estado-jugador]');
  if (estado) estado.textContent = '';
  const marco = $('dialogo-skin');
  if (marco && t === 'no-premium') marco.hidden = true;
  const campo = $('nombre');
  if (campo) { campo.removeAttribute('aria-invalid'); campo.focus(); }
  const boton = $('confirmar-nombre');
  if (boton) boton.textContent = 'Entrar a la tienda';
}

// Sin nombre la tienda está cerrada: la ventana no se puede descartar y no hay equis.
function portonCerrado() { return !cesta.nombre(); }

function pintarPorton() {
  const cerrar = $('cerrar-jugador');
  if (cerrar) cerrar.hidden = portonCerrado();
  document.body.classList.toggle('sin-entrar', portonCerrado());
}

// La misma ventana sirve para entrar y para cambiar de cuenta: cambian las palabras y el aviso.
function vestirJugador() {
  const n = cesta.nombre();
  const titulo = $('dialogo-titulo');
  const linea = $('dialogo-linea');
  const boton = $('confirmar-nombre');
  const salir = $('salir-jugador');
  const aviso = $('jugador-aviso');

  if (titulo) titulo.textContent = n ? 'Cambiar de cuenta' : 'Entra con tu usuario';
  if (linea) {
    linea.textContent = n
      ? `Ahora estás comprando como ${n}. Escribe otro nombre para cambiar de cuenta.`
      : 'Escribe tu nombre de usuario de Minecraft. Lo que compres entra en esa cuenta, así que tiene que estar igual que en el juego.';
  }
  if (boton) boton.textContent = n ? 'Cambiar de cuenta' : 'Entrar a la tienda';
  if (salir) salir.hidden = !n;

  // Cambiar de cuenta tira el carrito: en la pasarela, cada carrito es de un nombre.
  const c = cesta.actual();
  const cuantos = ((c && c.packages) || []).length;
  if (aviso) {
    const hay = Boolean(n) && cuantos > 0;
    aviso.textContent = hay
      ? `Si cambias de cuenta se vacía el carrito: lo que llevas (${cuantos} ${cuantos === 1 ? 'pack' : 'packs'}) va a nombre de ${n}.`
      : '';
    aviso.hidden = !hay;
  }

  // Nada del intento anterior se queda a la vista.
  mostrar($('nombre-error'), '');
  const estado = document.querySelector('[data-estado-jugador]');
  if (estado) estado.textContent = '';
  const marco = $('dialogo-skin');
  if (marco) marco.hidden = true;
  const campo = $('nombre');
  if (campo) campo.removeAttribute('aria-invalid');
}

function abrirJugador() {
  const dlg = $('dialogo-jugador');
  if (!dlg) return;
  pintarPorton();
  vestirJugador();
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  const campo = $('nombre');
  if (campo) { campo.value = cesta.nombre() || campo.value; campo.focus(); campo.select(); }
}

// Salir: se olvida el nombre y vuelve el portón.
function salirJugador() {
  cesta.salir();
  cara(null);
  skin(null, 'La skin por defecto de Minecraft, de cuerpo entero');
  $('dialogo-skin').hidden = true;
  const campo = $('nombre');
  if (campo) campo.value = '';
  pintarJugador();
  pintarCesta();
  pintarPorton();
  vestirJugador();
  if (campo) campo.focus();
}

function abrirCesta() {
  const dlg = $('dialogo-cesta');
  if (!dlg) return;
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
}

function cerrarCesta() {
  const dlg = $('dialogo-cesta');
  if (!dlg) return;
  // Se deja salir el cajón antes de quitarlo del todo.
  dlg.classList.add('cajon--saliendo');
  const fin = () => { dlg.classList.remove('cajon--saliendo'); dlg.close(); };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { fin(); return; }
  setTimeout(fin, 220);
}

function cerrarJugador() {
  const dlg = $('dialogo-jugador');
  if (!dlg || portonCerrado()) return;
  if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
}

function skin(src, alt) {
  const img = $('skin');
  const marco = $('dialogo-skin');
  if (!img) return;
  img.alt = alt;
  if (marco) marco.hidden = false;
  if (!src) { img.src = CONFIG.skinPorDefecto; return; }
  const prueba = new Image();
  prueba.onload = () => { img.src = src; };
  prueba.onerror = () => { img.src = CONFIG.skinPorDefecto; };
  prueba.src = src;
}

async function confirmarNombre(e) {
  e.preventDefault();
  const campo = $('nombre');
  const error = $('nombre-error');
  const estado = document.querySelector('[data-estado-jugador]');
  const boton = $('confirmar-nombre');
  const escrito = campo.value.trim();

  // Ya comprobado y sin cambios: el botón solo cierra y te devuelve a la tienda.
  if (escrito && escrito === cesta.nombre()) { cerrarJugador(); return; }

  if (!esNombreValido(escrito)) {
    campo.setAttribute('aria-invalid', 'true');
    mostrar(error, 'Escribe el nombre tal cual lo usas en Minecraft: de 3 a 16 letras, números o guion bajo.');
    estado.textContent = '';
    campo.focus();
    return;
  }

  campo.removeAttribute('aria-invalid');
  mostrar(error, '');

  // Sin cuenta premium no hay nada contra qué comprobar: el nombre va tal cual se escribe.
  if (cesta.tipo() === 'no-premium') {
    try {
      await cesta.fijarNombre(escrito);
    } catch (err) {
      mostrar(error, mensaje(err));
      return;
    }
    skin(null, 'La skin por defecto de Minecraft, de cuerpo entero');
    cara(null);
    estado.textContent = `La compra entra en la cuenta de ${escrito}, tal cual está escrito.`;
    pintarJugador();
    pintarCesta();
    pintarPorton();
    cerrarJugador();
    return;
  }

  boton.disabled = true;
  estado.textContent = 'Comprobando la cuenta…';

  const r = await buscarJugador(escrito);
  boton.disabled = false;

  if (r.estado === 'no-existe') {
    campo.setAttribute('aria-invalid', 'true');
    mostrar(error, `No existe una cuenta de Minecraft llamada “${escrito}”. Repásalo letra a letra.`);
    estado.textContent = '';
    skin(null, 'La skin por defecto de Minecraft, de cuerpo entero');
    campo.focus();
    return;
  }

  const nombre = r.nombre || escrito;
  try {
    await cesta.fijarNombre(nombre);
  } catch (err) {
    mostrar(error, mensaje(err));
    return;
  }

  campo.value = nombre;
  skin(r.skin, r.estado === 'ok' ? `La skin de ${nombre}, de cuerpo entero` : 'La skin por defecto de Minecraft, de cuerpo entero');
  cara(r.cara);
  estado.textContent = r.estado === 'ok'
    ? `Listo: la compra entra en la cuenta de ${nombre}.`
    : `No pudimos comprobar la cuenta ahora mismo. Repasa que “${nombre}” esté bien escrito: la compra entra en esa cuenta.`;

  pintarJugador();
  pintarCesta();
  pintarPorton();
  cerrarJugador();
}

// ---------- la cesta ----------

function paqueteDe(id) {
  for (const c of categorias) {
    for (const p of c.packages || []) if (p.id === id) return p;
  }
  return null;
}

async function cambiarCantidad(paquete, cantidad, boton) {
  mostrar($('cesta-error'), '');
  boton.disabled = true;
  try {
    await cesta.cambiar(paquete, cantidad);
  } catch (e) {
    mostrar($('cesta-error'), mensaje(e));
  } finally {
    pintarCesta();
  }
}

function pintarCesta() {
  const c = cesta.actual();
  const lineas = (c && Array.isArray(c.packages)) ? c.packages : [];
  const ul = $('cesta-lineas');
  ul.replaceChildren(...lineas.map((p) => {
    const li = document.createElement('li');
    const q = (p.in_basket && p.in_basket.quantity) || 1;
    const nombre = document.createElement('span');
    nombre.textContent = q > 1 ? `${p.name} × ${q}` : p.name;
    const monto = document.createElement('span');
    monto.className = 'cesta__monto';
    monto.textContent = precio(((p.in_basket && p.in_basket.price) ?? 0) * q, c.currency);
    const quitar = document.createElement('button');
    quitar.type = 'button';
    quitar.className = 'cesta__quitar';
    quitar.setAttribute('aria-label', `Quitar ${p.name} del carrito`);
    quitar.textContent = '✕';
    quitar.addEventListener('click', () => quitarPaquete(p.id));
    li.append(nombre, monto, quitar);

    // Los packs que admiten varios se suben y bajan desde aquí, sin volver al catálogo.
    const original = paqueteDe(p.id);
    if (original && permiteCantidad(original)) {
      const pie = document.createElement('div');
      pie.className = 'cesta__linea-pie';
      const menos = document.createElement('button');
      menos.type = 'button';
      menos.className = 'cantidad-paso';
      menos.textContent = '−';
      menos.setAttribute('aria-label', `Quitar uno de ${p.name}`);
      menos.addEventListener('click', () => cambiarCantidad(original, q - 1, menos));
      const cuantos = document.createElement('span');
      cuantos.className = 'cantidad-cuantos';
      cuantos.textContent = String(q);
      const mas = document.createElement('button');
      mas.type = 'button';
      mas.className = 'cantidad-paso';
      mas.textContent = '+';
      mas.setAttribute('aria-label', `Añadir otro ${p.name}`);
      mas.disabled = q >= CONFIG.maxCantidad;
      mas.addEventListener('click', () => cambiarCantidad(original, q + 1, mas));
      pie.append(menos, cuantos, mas);
      li.appendChild(pie);
    }
    return li;
  }));

  $('cesta-vacia').hidden = lineas.length > 0;
  // El total lo calcula Tebex: incluye la diferencia de los rangos acumulativos y los impuestos.
  $('cesta-total').textContent = lineas.length ? precio(c.total_price ?? 0, c.currency) : '—';
  $('pagar').disabled = pagando || !(lineas.length && cesta.enlacePago());

  recomendados();

  // La tira de lectura del aparato repite lo justo: quién compra, cuánto lleva y cuánto suma.
  const lc = $('lectura-cuenta');
  const lp = $('lectura-packs');
  const lt = $('lectura-total');
  if (lc) lc.textContent = cesta.nombre() || 'sin entrar';
  if (lp) {
    const packs = lineas.reduce((n, p) => n + ((p.in_basket && p.in_basket.quantity) || 1), 0);
    lp.textContent = `${packs} ${packs === 1 ? 'pack' : 'packs'}`;
  }
  if (lt) lt.textContent = lineas.length ? precio(c.total_price ?? 0, c.currency) : '—';

  const cuenta = document.querySelector('[data-cesta-cuenta]');
  if (cuenta) {
    const total = lineas.reduce((n, p) => n + ((p.in_basket && p.in_basket.quantity) || 1), 0);
    if (cuenta.textContent !== String(total) && total > 0) {
      cuenta.classList.remove('late');
      void cuenta.offsetWidth;
      cuenta.classList.add('late');
    }
    cuenta.textContent = String(total);
    cuenta.hidden = total === 0;
  }
}

async function agregar(paquete, cantidad, boton) {
  mostrar($('cesta-error'), '');
  if (!cesta.nombre()) {
    mostrar($('nombre-error'), 'Primero pon el nombre de la cuenta que recibe la compra.');
    abrirJugador();
    return;
  }
  boton.disabled = true;
  try {
    await cesta.agregar(paquete, cantidad);
  } catch (e) {
    mostrar($('cesta-error'), mensaje(e));
  } finally {
    boton.disabled = false;
    pintarCesta();
    if (!$('cesta-error').textContent) {
      const antes = boton.textContent;
      boton.textContent = 'Añadido';
      boton.classList.add('es-anadido');
      setTimeout(() => { boton.textContent = antes; boton.classList.remove('es-anadido'); }, 1400);
      abrirCesta();
    }
  }
}

async function quitarPaquete(id) {
  mostrar($('cesta-error'), '');
  try {
    await cesta.quitar(id);
  } catch (e) {
    mostrar($('cesta-error'), mensaje(e));
  }
  pintarCesta();
}

// ---------- el pago ----------

// ---------- el pago ----------

// Mientras la ventana de cobro está abierta, el cajón lo dice y no deja tocar nada: así nadie
// cambia el carrito a medio pagar.
function estadoPago(estado, texto) {
  const caja = document.querySelector('.cajon__caja');
  const aviso = $('pago-estado');
  const boton = $('pagar');
  if (caja) caja.dataset.pago = estado;
  if (aviso) {
    aviso.textContent = texto || '';
    aviso.hidden = !texto;
  }
  if (boton) {
    boton.disabled = pagando || estado === 'pagado' || !(cesta.actual() && cesta.enlacePago());
    boton.textContent = estado === 'esperando' ? 'Esperando el pago…' : 'Pagar';
  }
}

function pagoHecho() {
  if (pagado) return;
  pagado = true;
  pagando = false;
  pararVigia();
  // Una cesta pagada no se reutiliza: la siguiente compra arranca con una nueva.
  cesta.olvidar();
  pintarCesta();
  estadoPago('pagado', 'Pago recibido. Lo que compraste entra en tu cuenta en cuanto el servidor lo reciba.');
  const pie = document.querySelector('.cajon__pie');
  if (pie && !$('ir-gracias')) {
    const a = document.createElement('a');
    a.className = 'btn btn--primary';
    a.id = 'ir-gracias';
    a.href = 'gracias.html';
    a.textContent = 'Ver qué pasa ahora';
    pie.insertBefore(a, $('pagar'));
  }
  const boton = $('pagar');
  if (boton) boton.hidden = true;
}

// Tebex a veces lleva su ventana a gracias.html al terminar el pago sin avisarle a esta página,
// y el carrito se quedaba en "Esperando el pago". Mientras se espera, se le pregunta a Tebex cada
// pocos segundos (y al volver a esta pestaña) si la cesta ya se pagó.
const VIGIA_CADA_MS = 5000;
const VIGIA_MAX_MS = 30 * 60 * 1000;
let vigia = null;
let vigiaDesde = 0;

function pararVigia() {
  if (vigia) clearInterval(vigia);
  vigia = null;
}

async function comprobarPago() {
  if (pagado || !pagando) return pararVigia();
  if (Date.now() - vigiaDesde > VIGIA_MAX_MS) return pararVigia();
  let hecho = false;
  try { hecho = await cesta.pagada(); } catch { return; }
  if (hecho) pagoHecho();
}

function vigilarPago() {
  pararVigia();
  vigiaDesde = Date.now();
  vigia = setInterval(comprobarPago, VIGIA_CADA_MS);
}

// Al volver con "atrás" desde el pago de Tebex la página sale de la caché con el botón bloqueado:
// si la cesta ya se pagó se muestra como pagada, y si no, se suelta el botón.
async function soltarPago() {
  if (pagado) return;
  let hecho = false;
  try { hecho = await cesta.pagada(); } catch { /* se suelta igual */ }
  if (hecho) { pagoHecho(); return; }
  pagando = false;
  pararVigia();
  estadoPago('', '');
  cesta.cargar().then(pintarCesta);
}

// Los oyentes de la pasarela se registran una sola vez. Antes se ataban en cada intento, así
// que al segundo pago los avisos salían por duplicado.
function escucharTebex(checkout) {
  if (escuchandoTebex) return;
  escuchandoTebex = true;
  const ev = (window.Tebex && window.Tebex.events) || {};
  checkout.on(ev.PAYMENT_COMPLETE || 'payment:complete', pagoHecho);
  checkout.on(ev.PAYMENT_ERROR || 'payment:error', () => {
    pagando = false;
    pararVigia();
    estadoPago('', '');
    mostrar($('cesta-error'), 'El pago no se pudo completar. No se cobró nada: puedes intentarlo otra vez.');
  });
  checkout.on(ev.CLOSE || 'close', async () => {
    // El aviso de pago hecho puede no haber llegado: antes de decir "sin pagar" se pregunta a Tebex.
    if (!pagado) {
      try { if (await cesta.pagada()) pagoHecho(); } catch { /* se trata como no pagada */ }
    }
    pagando = false;
    pararVigia();
    if (pagado) { window.location.assign('gracias.html'); return; }
    estadoPago('', 'Cerraste la ventana sin pagar. Tu carrito sigue aquí.');
    cesta.cargar().then(pintarCesta);
  });
}

// Abre la ventana de cobro. Si el script de la pasarela no cargó (bloqueado o alterado), se va
// al enlace de pago de la cesta, que es del mismo sitio.
async function pagar() {
  const c = cesta.actual();
  const enlace = cesta.enlacePago();
  if (pagando || !c || !enlace) return;
  mostrar($('cesta-error'), '');
  pagando = true;
  estadoPago('esperando', 'Termina el pago en la ventana que se abrió. No cierres esta página.');
  vigilarPago();

  const tebex = window.Tebex;
  if (tebex && tebex.checkout && typeof tebex.checkout.launch === 'function') {
    try {
      escucharTebex(tebex.checkout);
      tebex.checkout.init({
        ident: c.ident,
        locale: 'es_ES',
        theme: 'dark',
        colors: [{ name: 'primary', color: '#f8c000' }],
      });
      // launch() tarda hasta 10 s en abrir la ventana; sin esperarlo, un segundo clic abría otra.
      await tebex.checkout.launch();
      return;
    } catch {
      pagando = false;
      pararVigia();
      estadoPago('', '');
    }
  }
  window.location.assign(enlace);
}

// ---------- arranque ----------

function iniciar() {
  puesto = crearPuesto({ alElegir: (id) => elegir(id, false), alVacio: zonaSinCategoria, alGuia: mostrarGuia });
  $('form-jugador').addEventListener('submit', confirmarNombre);
  $('abrir-jugador').addEventListener('click', abrirJugador);
  $('salir-jugador').addEventListener('click', salirJugador);
  for (const b of document.querySelectorAll('.tipo__uno')) {
    b.addEventListener('click', () => elegirTipo(b.dataset.tipo));
  }
  const selloTipo = $('abrir-tipo');
  if (selloTipo) selloTipo.addEventListener('click', () => { abrirJugador(); elegirTipo('no-premium'); });
  pintarTipo();
  $('cerrar-jugador').addEventListener('click', cerrarJugador);
  $('abrir-cesta').addEventListener('click', abrirCesta);
  $('cerrar-cesta').addEventListener('click', cerrarCesta);
  $('seguir-comprando').addEventListener('click', cerrarCesta);
  // Un clic fuera de la caja cierra la ventana, como en cualquier diálogo.
  for (const dlg of document.querySelectorAll('dialog.dialogo')) {
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      if (dlg.id === 'dialogo-jugador' && portonCerrado()) return;
      if (dlg.id === 'dialogo-cesta') { cerrarCesta(); return; }
      dlg.close();
    });
  }
  $('reintentar').addEventListener('click', cargarCatalogo);
  $('pagar').addEventListener('click', pagar);
  // Al volver con "atrás" desde el pago de Tebex, la página sale de la caché con el botón bloqueado.
  window.addEventListener('pageshow', (e) => { if (e.persisted) soltarPago(); });
  // Al volver a esta pestaña después de pagar en la ventana de Tebex se mira enseguida.
  window.addEventListener('focus', comprobarPago);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) comprobarPago(); });

  // Las tarjetas del menú llevan a su categoría dentro de #tienda.
  for (const a of document.querySelectorAll('[data-ir-categoria]')) {
    a.addEventListener('click', () => {
      const id = Number(a.dataset.irCategoria);
      if (categorias.some((c) => c.id === id)) elegir(id, false);
    });
  }

  if (cesta.nombre()) {
    $('nombre').value = cesta.nombre();
    pintarJugador();
    if (cesta.tipo() === 'premium') buscarJugador(cesta.nombre()).then((r) => {
      if (r.estado !== 'ok') return;
      skin(r.skin, `La skin de ${r.nombre}, de cuerpo entero`);
      cara(r.cara);
    });
    cesta.cargar().then(pintarCesta);
  }
  pintarCesta();
  pintarPorton();
  cargarCatalogo();

  const porton = $('dialogo-jugador');
  if (porton) {
    porton.addEventListener('cancel', (e) => { if (portonCerrado()) e.preventDefault(); });
  }
  if (portonCerrado()) abrirJugador();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
