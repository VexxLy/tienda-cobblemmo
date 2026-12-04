import { CONFIG, ordenar } from './config.js';

// Error que entiende la interfaz: estado 0 = sin conexión.
export class ErrorTebex extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.name = 'ErrorTebex';
    this.estado = estado;
    this.mensaje = mensaje;
  }
}

const GENERICO = 'No se pudo hablar con la tienda';

// Cliente de la Headless API. Solo usa el token público; nada aquí es secreto.
export function crearApi({ fetch, token = CONFIG.token, api = CONFIG.api } = {}) {
  const cuenta = `${api}/accounts/${encodeURIComponent(token)}`;

  async function pedir(url, metodo = 'GET', cuerpo) {
    let r;
    try {
      r = await fetch(url, {
        method: metodo,
        headers: cuerpo ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
        credentials: 'omit',
        referrerPolicy: 'strict-origin-when-cross-origin',
      });
    } catch {
      throw new ErrorTebex(0, GENERICO);
    }
    let json = null;
    try { json = await r.json(); } catch { json = null; }
    if (!r.ok) {
      const msg = json && typeof (json.detail || json.title) === 'string' ? (json.detail || json.title) : GENERICO;
      throw new ErrorTebex(r.status, msg);
    }
    return json && json.data !== undefined ? json.data : json;
  }

  return {
    // Todas las categorías publicadas, con sus paquetes, en el orden de CONFIG.familias.
    // No hay lista de ids: lo que Vexx publique en el panel sale aquí sin tocar el código.
    async categorias() {
      const data = await pedir(`${cuenta}/categories?includePackages=1`);
      const lista = (Array.isArray(data) ? data : []).filter((c) => c && Array.isArray(c.packages) && c.packages.length);
      return ordenar(lista);
    },

    crearCesta(nombre, completeUrl, cancelUrl) {
      return pedir(`${cuenta}/baskets`, 'POST', {
        username: nombre, complete_url: completeUrl, cancel_url: cancelUrl, complete_auto_redirect: true,
      });
    },

    async agregar(ident, packageId, cantidad) {
      const cuerpo = { package_id: String(packageId), quantity: cantidad };
      const id = encodeURIComponent(ident);
      try {
        return await pedir(`${api}/baskets/${id}/packages`, 'POST', cuerpo);
      } catch (e) {
        if (!(e instanceof ErrorTebex) || e.estado !== 404) throw e;
        return pedir(`${cuenta}/baskets/${id}/packages`, 'POST', cuerpo);
      }
    },

    quitar(ident, packageId) {
      return pedir(`${api}/baskets/${encodeURIComponent(ident)}/packages/remove`, 'POST', { package_id: String(packageId) });
    },

    cesta(ident) {
      return pedir(`${cuenta}/baskets/${encodeURIComponent(ident)}`);
    },
  };
}
