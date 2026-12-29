// Buscador de apariciones. Los datos salen de los datapacks de cada servidor (assets/datos/apariciones.json).
// Cada aparición es [rareza, nivel mínimo, nivel máximo, condiciones, biomas].
const RAREZA = ['Común', 'Poco común', 'Raro', 'Ultra raro'];
const SERVIDOR = { k: 'Kanto/Johto', s: 'Survival' };
const COLOR = {
  bug: '#a3b32a', dark: '#6f6472', dragon: '#6d6bf0', electric: '#f7cf3c', fairy: '#ee9be4', fighting: '#d8703c', fire: '#ec5a3a', flying: '#8fb8f0', ghost: '#8a5fa8',
  grass: '#58ad46', ground: '#a87742', ice: '#5fd0e4', normal: '#a9a9a3', poison: '#a553cf', psychic: '#ef5f92', rock: '#b8ac85', steel: '#7fa9bd', water: '#3f8bea',
};

const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const enlace = (t) => plano(t.replace('♀', '-hembra').replace('♂', '-macho')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const $ = (id) => document.getElementById(id);

function crear(etiqueta, clase, ...hijos) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  e.append(...hijos);
  return e;
}

function irA(nombre) {
  const a = crear('a', '', nombre);
  a.href = `#${enlace(nombre)}`;
  return a;
}

function barras(rareza) {
  const b = crear('span', 'barras', ...[0, 1, 2, 3].map((i) => crear('i', i < 4 - rareza ? 'si' : '')));
  b.setAttribute('aria-hidden', 'true');
  return b;
}

const unir = (lista) => (lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : lista[0]);
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function porQueNoSale(p) {
  if (p.h) return ['Fuera de los hábitats no sale en ningún servidor.'];
  if (p.l) return ['No sale en estado salvaje. Los legendarios y míticos se consiguen en ', Object.assign(crear('a', '', 'Dungeons'), { href: 'wiki.html#dungeons' }), ', en ', Object.assign(crear('a', '', 'Tesoros'), { href: 'wiki.html#tesoros' }), ' y en eventos del staff.'];
  if (p.e) return ['No sale en estado salvaje. Se consigue evolucionando a ', irA(p.e), '.'];
  if (p.c) return ['No sale en estado salvaje. Se consigue criando a ', irA(p.c), '.'];
  if (p.f) return ['No sale en estado salvaje. Se revive a partir de fósiles.'];
  return ['Por ahora no sale en estado salvaje en ningún servidor de Legacy.'];
}

function ficha(p, datos) {
  const cerrar = crear('a', 'hoja__cerrar', 'Volver a la lista');
  cerrar.href = '#';
  const tipos = crear('ul', 'tipos', ...p.t.map((t) => {
    const li = crear('li', '', datos.tipos[t][1]);
    li.style.setProperty('--c', COLOR[datos.tipos[t][0]]);
    return li;
  }));
  const partes = [cerrar, crear('p', 'hoja__num', `N.º ${p.d}`), crear('h2', '', p.n), tipos];

  for (const s of ['k', 's']) {
    if (!p[s]) continue;
    const cuerpo = crear('tbody', '', ...p[s].map(([rareza, min, max, como, biomas]) => crear('tr', '',
      crear('td', '', barras(rareza), RAREZA[rareza]),
      crear('td', '', min === max ? `Nv. ${min}` : `Nv. ${min} a ${max}`),
      crear('td', '', biomas.length ? biomas.map((b) => datos.biomas[b]).join(', ') : 'Cualquier bioma'),
      crear('td', '', mayuscula(como)))));
    const cabeza = crear('thead', '', crear('tr', '', ...['Rareza', 'Nivel', 'Dónde', 'Cuándo y cómo'].map((t) => Object.assign(crear('th', '', t), { scope: 'col' }))));
    partes.push(crear('h3', '', SERVIDOR[s]), crear('div', 'tabla', crear('table', '', cabeza, cuerpo)));
  }
  if (!p.k && !p.s) partes.push(crear('p', '', ...porQueNoSale(p)));
  if (p.h) partes.push(crear('h3', '', 'Hábitats del Survival'), crear('p', '', `${unir(p.h.map((h) => datos.habitats[h]))}.`));
  if (p.a) {
    const alfa = Object.assign(crear('a', '', 'alfa'), { href: 'wiki.html#jefes' });
    partes.push(crear('h3', '', 'Alfa'), crear('p', '', 'También sale como ', alfa, ` en ${['', 'Kanto/Johto', 'Survival', 'los dos servidores'][p.a]}.`));
  }
  return partes;
}

function rellenar(datos) {
  const lugar = (b) => (/Nether/.test(b) ? 'Nether' : /End/.test(b) ? 'End' : 'Mundo normal');
  for (const nombre of ['Mundo normal', 'Nether', 'End']) {
    const grupo = document.createElement('optgroup');
    grupo.label = nombre;
    datos.biomas.forEach((b, i) => { if (lugar(b) === nombre && !b.startsWith('Cualquier')) grupo.append(new Option(b, i)); });
    $('bioma').append(grupo);
  }
  datos.tipos.map((t, i) => [t[1], i]).sort((a, b) => a[0].localeCompare(b[0], 'es')).forEach(([t, i]) => $('tipo').append(new Option(t, i)));
}

function filtrar(datos) {
  const texto = plano($('nombre').value.trim());
  const [servidor, bioma, rareza, tipo] = ['servidor', 'bioma', 'rareza', 'tipo'].map((id) => $(id).value);
  const conLugar = servidor || bioma || rareza;
  const salen = [];
  for (const p of datos.pokemon) {
    if (texto && !p.plano.includes(texto) && String(p.d) !== texto) continue;
    if (tipo && !p.t.includes(Number(tipo))) continue;
    const filas = ['k', 's'].filter((s) => !servidor || s === servidor).flatMap((s) => (p[s] || [])
      .filter((f) => (!bioma || f[4].includes(Number(bioma))) && (!rareza || f[0] === Number(rareza)))
      .map((f) => ({ s, rareza: f[0] })));
    // Los que no salen solo se enseñan a quien los busca por nombre.
    if (!filas.length && (conLugar || !texto)) continue;
    salen.push({ p, rareza: filas.length ? Math.min(...filas.map((f) => f.rareza)) : null, donde: [...new Set(filas.map((f) => SERVIDOR[f.s]))].join(' y ') });
  }
  if (bioma) salen.sort((a, b) => a.rareza - b.rareza || a.p.d - b.p.d);
  if (texto) salen.sort((a, b) => b.p.plano.startsWith(texto) - a.p.plano.startsWith(texto));
  return salen;
}

function pintarLista(datos) {
  const salen = filtrar(datos);
  $('cuenta').textContent = salen.length ? `${salen.length} Pokémon` : 'Ninguno cumple con eso. Quita algún filtro.';
  $('lista').replaceChildren(...salen.map(({ p, rareza, donde }) => {
    const a = crear('a', '', crear('span', 'lista__num', String(p.d).padStart(4, '0')),
      crear('span', '', crear('strong', '', p.n), crear('small', '', rareza === null ? (p.h ? 'Solo en hábitats' : 'No sale salvaje') : `${RAREZA[rareza]} en ${donde}`)),
      rareza === null ? '' : barras(rareza));
    a.href = `#${p.id}`;
    return crear('li', '', a);
  }));
  $('lista').scrollTop = 0;
  marcar();
}

function marcar() {
  $('lista').querySelectorAll('a').forEach((a) => a.toggleAttribute('aria-current', a.hash === location.hash && a.hash.length > 1));
}

function abrir(datos, mover) {
  const id = decodeURIComponent(location.hash.slice(1));
  const p = datos.pokemon.find((x) => x.id === id);
  document.body.classList.toggle('con-ficha', Boolean(p));
  $('hoja').replaceChildren(...(p ? ficha(p, datos) : [crear('p', 'hoja__vacio', 'Elige un Pokémon de la lista para ver dónde sale.')]));
  document.title = p ? `Dónde sale ${p.n} · Wiki de Legacy` : 'Dónde sale cada Pokémon · Wiki de Legacy';
  marcar();
  if (p && mover) {
    $('hoja').focus({ preventScroll: true });
    if (matchMedia('(max-width: 767px)').matches) scrollTo(0, 0);
  }
}

async function empezar() {
  let datos;
  try {
    const r = await fetch('assets/datos/apariciones.json?v=8f2b0224');
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    datos = await r.json();
  } catch (e) {
    console.error('apariciones.json', e);
    $('cuenta').textContent = 'No se pudo cargar la lista. Recarga la página para intentarlo de nuevo.';
    return;
  }
  datos.pokemon.forEach((p) => { p.id = enlace(p.n); p.plano = plano(p.n); });
  rellenar(datos);
  document.querySelector('.filtros').addEventListener('input', () => pintarLista(datos));
  document.querySelector('.filtros').addEventListener('submit', (e) => e.preventDefault());
  addEventListener('hashchange', () => abrir(datos, true));
  pintarLista(datos);
  abrir(datos, false);
}
empezar();
