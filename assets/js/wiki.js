// Cada wiki (Legacy y Glitch) es una sola página. La dirección (#clanes, #clanes-terreno) decide qué módulo se ve,
// así cada uno tiene su propio enlace. Sin este archivo se ven todos seguidos.
document.documentElement.classList.add('con-js');

const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

document.addEventListener('DOMContentLoaded', () => {
  const indice = document.getElementById('inicio');
  const modulos = [...document.querySelectorAll('.modulo')];
  const menu = [...document.querySelectorAll('.lado a[href^="#"]')];
  const caja = document.getElementById('buscar');
  const hallazgos = document.getElementById('hallazgos');
  const titulo = document.title;

  function abrir(mover) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id === 'contenido') return;
    const destino = id && document.getElementById(id);
    const modulo = destino ? destino.closest('.modulo') : null;

    caja.value = '';
    hallazgos.hidden = true;
    indice.hidden = Boolean(modulo);
    modulos.forEach((m) => m.classList.toggle('abierto', m === modulo));
    const actual = `#${modulo ? modulo.id : 'inicio'}`;
    menu.forEach((a) => {
      if (a.getAttribute('href') === actual) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    const marcado = menu.find((a) => a.hasAttribute('aria-current'));
    const lado = marcado.closest('.lado');
    if (marcado.offsetTop < lado.scrollTop || marcado.offsetTop + 40 > lado.scrollTop + lado.clientHeight) {
      lado.scrollTop = marcado.offsetTop - lado.clientHeight / 2;
    }
    document.title = modulo ? `${modulo.querySelector('h2').textContent} · ${titulo}` : titulo;

    if (modulo && destino !== modulo) destino.scrollIntoView();
    else if (mover) {
      scrollTo(0, 0);
      (modulo || indice).querySelector('[tabindex="-1"]').focus({ preventScroll: true });
    }
  }

  // Un trozo por apartado: el texto que va desde un título hasta el siguiente.
  const trozos = modulos.flatMap((m) => {
    const nombre = m.querySelector('h2').textContent;
    const lista = [{ id: m.id, nombre, texto: '' }];
    for (const n of m.children) {
      if (n.matches('.seguir')) continue;
      if (n.tagName === 'H3') lista.push({ id: n.id, nombre: `${nombre}: ${n.textContent}`, texto: '' });
      else {
        // Cada fila, dato o punto de lista por separado: textContent los pegaría sin espacio.
        const partes = n.querySelectorAll('tr, .ficha > div, li, header p');
        const piezas = partes.length ? [...partes].map((x) => (x.children.length > 1 && x.matches('tr, div') ? [...x.children].map((c) => c.textContent).join(': ') : x.textContent)) : [n.textContent];
        lista.at(-1).texto += `${piezas.map((x) => x.replace(/\.$/, '')).join('. ')}. `;
      }
    }
    return lista;
  }).map((t) => {
    const texto = t.texto.replace(/\s+/g, ' ').trim();
    return { ...t, texto, busca: plano(texto), titulo: plano(t.nombre) };
  });

  function extracto(t, palabra) {
    const span = document.createElement('span');
    // plano() conserva el largo solo si el texto viene compuesto (NFC); así las posiciones coinciden.
    const i = t.busca.indexOf(palabra);
    if (i < 0) {
      span.textContent = t.texto.slice(0, 130);
      return span;
    }
    const desde = i > 50 ? t.texto.indexOf(' ', i - 50) + 1 : 0;
    const resto = t.texto.slice(i + palabra.length);
    const corte = resto.length > 90 ? resto.lastIndexOf(' ', 90) : resto.length;
    const marca = document.createElement('mark');
    marca.textContent = t.texto.slice(i, i + palabra.length);
    span.append(desde ? '…' : '', t.texto.slice(desde, i), marca, resto.slice(0, corte), corte < resto.length ? '…' : '');
    return span;
  }

  function buscar() {
    const palabras = plano(caja.value).split(/\s+/).filter((x) => x.length > 1);
    if (!palabras.length) {
      abrir(false);
      return;
    }
    const frase = palabras.join(' ');
    // Primero lo que lleva las palabras en el título, después lo que las trae seguidas en el texto.
    const puntos = (t) => 2 * palabras.filter((x) => t.titulo.includes(x)).length / palabras.length + t.busca.split(frase).length - 1;
    const salen = trozos
      .filter((t) => palabras.every((x) => t.titulo.includes(x) || t.busca.includes(x)))
      .sort((a, b) => puntos(b) - puntos(a))
      .slice(0, 20);

    const cuenta = document.createElement('p');
    cuenta.textContent = salen.length ? `${salen.length} ${salen.length === 1 ? 'resultado' : 'resultados'}` : 'No hay nada con esas palabras. Prueba con una sola, o con el nombre del objeto.';
    const ul = document.createElement('ul');
    ul.append(...salen.map((t) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      const nombre = document.createElement('strong');
      nombre.textContent = t.nombre;
      a.href = `#${t.id}`;
      a.append(nombre, extracto(t, t.busca.includes(frase) ? frase : palabras[0]));
      li.append(a);
      return li;
    }));
    hallazgos.replaceChildren(cuenta, ul);
    hallazgos.hidden = false;
    indice.hidden = true;
    modulos.forEach((m) => m.classList.remove('abierto'));
  }

  // Si el enlace lleva a donde ya estamos, la dirección no cambia y no salta hashchange.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) abrir(true);
  });
  caja.addEventListener('input', buscar);
  addEventListener('hashchange', () => abrir(true));
  abrir(false);
});
