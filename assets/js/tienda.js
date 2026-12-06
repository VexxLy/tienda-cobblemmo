import { CONFIG } from './config.js';
import { crearApi, ErrorTebex } from './api.js';
import { crearCesta, crearAlmacen } from './cesta.js';
import { limpiarHtml } from './limpiar.js';
import { esNombreValido } from './validar.js';
import './barra.js';

const $ = (id) => document.getElementById(id);

function sesion() {
  try { return window.sessionStorage; } catch { return null; }
}

function precio(valor, moneda = 'USD') {
  try {
    return new Intl.NumberFormat('es', { style: 'currency', currency: moneda }).format(valor);
  } catch {
    return `${Number(valor).toFixed(2).replace('.', ',')} ${moneda}`;
  }
}

function mensaje(e) {
  return e instanceof ErrorTebex ? e.mensaje : (e && e.message) || 'Algo salió mal. Inténtalo de nuevo.';
}

function mostrar(el, texto) {
  el.textContent = texto;
  el.hidden = !texto;
}

const api = crearApi({ fetch: window.fetch.bind(window) });
const cesta = crearCesta({
  api,
  almacen: crearAlmacen(sesion()),
  urls: { completa: `${CONFIG.sitio}/gracias.html`, cancelada: `${CONFIG.sitio}/` },
});

let categorias = [];
let pendiente = null; // nombre esperando confirmación
let pagando = false;
let pagado = false;
let escuchandoTebex = false;

// ---------- Catálogo ----------

function pintarPestanas(activa) {
  const cont = $('categorias');
  cont.replaceChildren();
  for (const cat of categorias) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(cat.id === activa));
    b.className = 'pestana';
    b.textContent = cat.name;
    b.addEventListener('click', () => elegir(cat.id));
    cont.appendChild(b);
  }
}

function tarjeta(paquete) {
  const art = document.createElement('article');
  art.className = 'paquete';

  const titulo = document.createElement('h3');
  titulo.textContent = paquete.name;
  art.appendChild(titulo);

  const desc = document.createElement('div');
  desc.className = 'descripcion';
  desc.appendChild(limpiarHtml(paquete.description || '', document));
  art.appendChild(desc);

  const pie = document.createElement('div');
  pie.className = 'paquete-pie';

  const p = document.createElement('span');
  p.className = 'precio';
  p.textContent = precio(paquete.total_price ?? paquete.base_price, paquete.currency);
  pie.appendChild(p);

  let cantidad = null;
  if (!paquete.disable_quantity) {
    cantidad = document.createElement('input');
    cantidad.type = 'number';
    cantidad.min = '1';
    cantidad.max = String(CONFIG.maxCantidad);
    cantidad.value = '1';
    cantidad.setAttribute('aria-label', `Cantidad de ${paquete.name}`);
    pie.appendChild(cantidad);
  }

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'boton agregar';
  boton.textContent = 'Agregar';
  boton.addEventListener('click', () => agregar(paquete, cantidad ? Number(cantidad.value) : 1, boton));
  pie.appendChild(boton);

  art.appendChild(pie);
  return art;
}

function elegir(id) {
  const cat = categorias.find((c) => c.id === id);
  if (!cat) return;
  pintarPestanas(id);
  const d = $('categoria-descripcion');
  d.replaceChildren(limpiarHtml(cat.description || '', document));
  const cont = $('paquetes');
  cont.replaceChildren(...(cat.packages || []).map(tarjeta));
}

async function cargarCatalogo() {
  $('aviso-error').hidden = true;
  $('cargando').hidden = false;
  try {
    categorias = await api.categorias();
    if (!categorias.length) throw new Error('La tienda no tiene paquetes publicados ahora mismo.');
    elegir(categorias[0].id);
  } catch (e) {
    mostrar($('aviso-texto'), `No pudimos cargar la tienda. ${mensaje(e)}`);
    $('aviso-error').hidden = false;
  } finally {
    $('cargando').hidden = true;
  }
}

// ---------- Nombre ----------

function pintarNombre() {
  const n = cesta.nombre();
  const el = $('nombre-actual');
  el.textContent = n || 'Invitado';
  el.classList.toggle('sin-nombre', !n);
}

function pedirConfirmacion() {
  const n = $('nombre').value.trim();
  if (!esNombreValido(n)) {
    mostrar($('nombre-error'), 'Escribe tu nombre tal cual aparece en Minecraft: de 3 a 16 letras, números o guion bajo.');
    return;
  }
  mostrar($('nombre-error'), '');
  pendiente = n;
  $('dialogo-nombre').textContent = n;
  $('dialogo-confirmar').showModal();
}

async function confirmarNombre() {
  $('dialogo-confirmar').close();
  if (!pendiente) return;
  try {
    await cesta.fijarNombre(pendiente);
  } catch (e) {
    mostrar($('nombre-error'), mensaje(e));
  }
  pendiente = null;
  pintarNombre();
  pintarCesta();
}

// ---------- Cesta ----------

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
    monto.className = 'monto';
    monto.textContent = precio(((p.in_basket && p.in_basket.price) ?? 0) * q, c.currency);
    const quitar = document.createElement('button');
    quitar.type = 'button';
    quitar.className = 'quitar';
    quitar.setAttribute('aria-label', `Quitar ${p.name}`);
    quitar.textContent = '✕';
    quitar.addEventListener('click', () => quitarPaquete(p.id));
    li.append(nombre, monto, quitar);
    return li;
  }));
  $('cesta-vacia').hidden = lineas.length > 0;
  // El total lo calcula Tebex (incluye la diferencia de rangos acumulativos e impuestos).
  $('cesta-total').textContent = lineas.length ? precio(c.total_price ?? 0, c.currency) : '—';
  $('pagar').disabled = pagando || !(lineas.length && cesta.enlacePago());
}

async function agregar(paquete, cantidad, boton) {
  mostrar($('cesta-error'), '');
  if (!cesta.nombre()) {
    mostrar($('nombre-error'), 'Primero confirma el nombre de usuario de quien recibe la compra.');
    $('nombre').focus();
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

// ---------- Pago ----------

function soltarPago() {
  pagando = false;
  pintarCesta();
}

function escucharTebex(checkout) {
  if (escuchandoTebex) return;
  escuchandoTebex = true;
  checkout.on('payment:complete', () => {
    pagado = true;
    cesta.olvidar();
  });
  checkout.on('close', () => {
    if (pagado) window.location.assign(`${CONFIG.sitio}/gracias.html`);
    else soltarPago();
  });
}

// Abre la ventana de pago de Tebex. Si Tebex.js no cargó (bloqueado o alterado), se va al
// enlace de pago de la cesta, que también es de Tebex.
async function pagar() {
  const c = cesta.actual();
  const enlace = cesta.enlacePago();
  if (pagando || !c || !enlace) return;
  pagando = true;
  $('pagar').disabled = true;
  const tebex = window.Tebex;
  if (tebex && tebex.checkout && typeof tebex.checkout.launch === 'function') {
    try {
      escucharTebex(tebex.checkout);
      const claro = document.documentElement.getAttribute('data-tema') === 'claro';
      tebex.checkout.init({
        ident: c.ident,
        locale: 'es_ES',
        theme: claro ? 'light' : 'dark',
        colors: [{ name: 'primary', color: claro ? '#b07a1c' : '#e8b84a' }],
      });
      // launch() tarda hasta 10 s en abrir la ventana; sin esperarlo, un segundo clic abría otra.
      await tebex.checkout.launch();
      return;
    } catch {
      // sigue con el enlace
    }
  }
  window.location.assign(enlace);
}

// ---------- Arranque ----------

function iniciar() {
  $('confirmar-nombre').addEventListener('click', pedirConfirmacion);
  $('nombre').addEventListener('keydown', (e) => { if (e.key === 'Enter') pedirConfirmacion(); });
  $('confirmar-si').addEventListener('click', confirmarNombre);
  $('confirmar-no').addEventListener('click', () => { pendiente = null; $('dialogo-confirmar').close(); $('nombre').focus(); });
  $('reintentar').addEventListener('click', cargarCatalogo);
  $('pagar').addEventListener('click', pagar);
  // Al volver con "atrás" desde el pago de Tebex, la página sale de la caché con el botón bloqueado.
  window.addEventListener('pageshow', (e) => { if (e.persisted) soltarPago(); });

  pintarNombre();
  if (cesta.nombre()) {
    $('nombre').value = cesta.nombre();
    cesta.cargar().then(pintarCesta);
  }
  pintarCesta();
  cargarCatalogo();
}

export { cesta };

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
