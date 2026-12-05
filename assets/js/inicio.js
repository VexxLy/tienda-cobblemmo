// La portada: modos, launcher y comunidad salen de CONFIG, para que Vexx solo toque config.js.
import { CONFIG } from './config.js';
import './barra.js';

const $ = (id) => document.getElementById(id);

function modos() {
  const lista = $('modos-lista');
  if (!lista) return;
  lista.replaceChildren(...CONFIG.modos.map((m) => {
    const li = document.createElement('li');
    li.className = 'modo card';
    if (m.estado === 'pronto') li.classList.add('modo--pronto');

    const marco = document.createElement('div');
    marco.className = 'arte';
    marco.dataset.hueco = 'Aquí imagen del modo';
    marco.setAttribute('aria-hidden', 'true');
    li.appendChild(marco);

    const cabeza = document.createElement('div');
    cabeza.className = 'modo__cabeza';
    const h = document.createElement('h3');
    h.className = 't-card';
    h.textContent = m.nombre;
    cabeza.appendChild(h);
    if (m.estado === 'pronto') {
      const chapa = document.createElement('span');
      chapa.className = 'chapa';
      chapa.textContent = 'Próximamente';
      cabeza.appendChild(chapa);
    }
    li.appendChild(cabeza);

    const p = document.createElement('p');
    p.textContent = m.linea;
    li.appendChild(p);

    const ul = document.createElement('ul');
    ul.className = 'modo__puntos';
    for (const punto of m.puntos || []) {
      const x = document.createElement('li');
      x.textContent = punto;
      ul.appendChild(x);
    }
    li.appendChild(ul);
    return li;
  }));
}

function comunidad() {
  const lista = $('comunidad-lista');
  if (!lista) return;
  lista.replaceChildren(...CONFIG.discords.map((d) => {
    const li = document.createElement('li');
    li.className = 'card discordia';
    const h = document.createElement('h3');
    h.className = 't-card';
    h.textContent = d.nombre;
    const p = document.createElement('p');
    p.textContent = d.linea;
    const a = document.createElement('a');
    a.className = 'btn btn--secondary';
    a.href = d.enlace;
    a.rel = 'noopener noreferrer';
    a.target = '_blank';
    a.textContent = `Entrar al Discord de ${d.nombre}`;
    li.append(h, p, a);
    return li;
  }));
}

function launcher() {
  const boton = $('bajar-launcher');
  const nota = $('launcher-nota');
  const reqs = $('launcher-requisitos');
  const l = CONFIG.launcher || {};

  if (boton) {
    if (l.enlace) {
      boton.href = l.enlace;
      boton.removeAttribute('aria-disabled');
    } else {
      boton.href = '#entrar';
      boton.setAttribute('aria-disabled', 'true');
      boton.classList.add('btn--apagado');
      boton.textContent = 'Launcher próximamente';
    }
  }
  if (nota) nota.textContent = l.enlace ? `Gratis · ${l.peso || ''}`.trim() : 'TODO VEXX: pon el enlace del launcher en config.js y este botón se enciende solo.';
  if (reqs) {
    reqs.replaceChildren(...(l.requisitos || []).map((t) => {
      const li = document.createElement('li');
      li.textContent = t;
      return li;
    }));
  }
}

function wiki() {
  const a = $('ir-wiki');
  if (!a) return;
  if (CONFIG.wiki) {
    a.href = CONFIG.wiki;
    a.rel = 'noopener noreferrer';
    a.target = '_blank';
  } else {
    a.setAttribute('aria-disabled', 'true');
    a.classList.add('btn--apagado');
    a.textContent = 'Wiki próximamente';
  }
}

// La segunda IP, la del bloque de entrar a mano: barra.js solo pinta la primera.
function segundaIp() {
  const texto = $('ip-texto-2');
  const boton = $('copiar-ip-2');
  if (!texto || !boton) return;
  const ip = String(CONFIG.ip || '').trim();
  if (!ip) { texto.textContent = 'IP próximamente'; boton.hidden = true; return; }
  texto.textContent = ip;
  boton.hidden = false;
  let espera = null;
  boton.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(ip); boton.textContent = 'Copiada'; }
    catch { boton.textContent = 'Cópiala a mano'; }
    clearTimeout(espera);
    espera = setTimeout(() => { boton.textContent = 'Copiar'; }, 2000);
  });
}

function mundo() {
  const video = document.querySelector('.hero--mundo .hero__bg');
  const boton = $('pausa-mundo');
  if (!video || !boton) return;
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  function rotular() {
    const pausado = video.paused;
    boton.setAttribute('aria-label', pausado ? 'Poner el fondo en marcha' : 'Pausar el fondo');
    boton.setAttribute('aria-pressed', String(pausado));
    boton.dataset.estado = pausado ? 'pausado' : 'andando';
  }
  if (quieto.matches) { try { video.pause(); } catch { /* nada */ } }
  boton.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {}); else video.pause();
    rotular();
  });
  video.addEventListener('play', rotular);
  video.addEventListener('pause', rotular);
  rotular();
}

function iniciar() {
  modos();
  comunidad();
  launcher();
  wiki();
  segundaIp();
  mundo();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
