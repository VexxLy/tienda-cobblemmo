// Las descripciones de Tebex llegan como HTML. Antes de mostrarlas se reconstruyen desde cero
// con una lista corta de etiquetas permitidas; ningún atributo pasa salvo enlaces https.
const PERMITIDAS = new Set(['P', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'BR', 'A']);
const DESCARTAR = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'TITLE', 'HEAD']);

function enlaceSeguro(href) {
  try {
    const limpio = href.trim();
    return new URL(limpio).protocol === 'https:' ? limpio : null;
  } catch {
    return null;
  }
}

function copiar(origen, destino, doc) {
  for (const nodo of origen.childNodes) {
    if (nodo.nodeType === 3) {
      destino.appendChild(doc.createTextNode(nodo.nodeValue));
      continue;
    }
    if (nodo.nodeType !== 1) continue;
    const tag = nodo.tagName.toUpperCase();
    if (DESCARTAR.has(tag)) continue;
    if (!PERMITIDAS.has(tag)) {
      copiar(nodo, destino, doc);
      continue;
    }
    if (tag === 'A') {
      const href = enlaceSeguro(nodo.getAttribute('href') || '');
      if (!href) {
        copiar(nodo, destino, doc);
        continue;
      }
      const a = doc.createElement('a');
      a.setAttribute('href', href);
      a.setAttribute('rel', 'noopener noreferrer');
      a.setAttribute('target', '_blank');
      copiar(nodo, a, doc);
      destino.appendChild(a);
      continue;
    }
    const el = doc.createElement(tag.toLowerCase());
    copiar(nodo, el, doc);
    destino.appendChild(el);
  }
}

export function limpiarHtml(html, doc = document) {
  const fragmento = doc.createDocumentFragment();
  if (typeof html !== 'string' || !html) return fragmento;
  // DOMParser no ejecuta scripts ni carga imágenes del documento que arma.
  const parseado = new DOMParser().parseFromString(html, 'text/html');
  copiar(parseado.body, fragmento, doc);
  return fragmento;
}
