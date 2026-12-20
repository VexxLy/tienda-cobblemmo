import { esNombreValido, cantidadValida, permiteCantidad } from './validar.js';

const CLAVE = 'cm-cesta';

// Solo se manda al jugador a pagar a un dominio de Tebex por https.
function enlaceTebex(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname === 'tebex.io' || u.hostname.endsWith('.tebex.io')) ? u.href : null;
  } catch {
    return null;
  }
}

// Envuelve sessionStorage. Si el navegador no deja guardar (modo privado, permisos),
// sigue en memoria y la tienda funciona igual, solo que no recuerda la cesta al recargar.
export function crearAlmacen(storage) {
  const memoria = new Map();
  return {
    get(k) {
      let crudo = null;
      try { crudo = storage ? storage.getItem(k) : null; } catch { crudo = memoria.get(k) ?? null; }
      if (crudo === null || crudo === undefined) crudo = memoria.get(k) ?? null;
      if (crudo === null) return null;
      try { return JSON.parse(crudo); } catch { return null; }
    },
    set(k, v) {
      const texto = JSON.stringify(v);
      memoria.set(k, texto);
      try { if (storage) storage.setItem(k, texto); } catch { /* queda en memoria */ }
    },
    remove(k) {
      memoria.delete(k);
      try { if (storage) storage.removeItem(k); } catch { /* nada que hacer */ }
    },
  };
}

export function crearCesta({ api, almacen, urls }) {
  const guardado = almacen.get(CLAVE);
  let nombre = guardado && esNombreValido(guardado.nombre) ? guardado.nombre : null;
  let ident = nombre && typeof guardado.ident === 'string' ? guardado.ident : null;
  let tipo = guardado && guardado.tipo === 'no-premium' ? 'no-premium' : 'premium';
  let actual = null;

  function guardar() {
    if (nombre) almacen.set(CLAVE, { nombre, ident, tipo });
    else almacen.remove(CLAVE);
  }

  async function asegurarCesta() {
    if (!nombre) throw new Error('Primero confirma tu nombre de usuario.');
    if (!ident) {
      actual = await api.crearCesta(nombre, urls.completa, urls.cancelada);
      ident = actual.ident;
      guardar();
    }
    return ident;
  }

  return {
    nombre: () => nombre,
    tipo: () => tipo,

    // Premium o no premium. Solo cambia cómo se comprueba el nombre, no lo que cobra Tebex.
    fijarTipo(t) {
      tipo = t === 'no-premium' ? 'no-premium' : 'premium';
      guardar();
    },

    actual: () => actual,
    enlacePago: () => (actual && actual.links ? enlaceTebex(actual.links.checkout) : null),

    async fijarNombre(n) {
      if (!esNombreValido(n)) throw new Error('Ese nombre de usuario no es válido.');
      if (n !== nombre) {
        // Otra persona u otro nombre: nunca se reutiliza la cesta anterior.
        nombre = n;
        ident = null;
        actual = null;
      }
      guardar();
    },

    // Salir: se olvida el nombre y la cesta que iba con él.
    salir() {
      nombre = null;
      ident = null;
      actual = null;
      almacen.remove(CLAVE);
    },

    // Recupera la cesta guardada. Si Tebex ya no la reconoce, se empieza de cero.
    async cargar() {
      if (!ident) return null;
      try {
        actual = await api.cesta(ident);
      } catch {
        ident = null;
        actual = null;
        guardar();
      }
      // Una cesta que ya se pagó (por ejemplo, si el pago terminó en otra pestaña o con la
      // ventana cerrada) no sirve para otra compra: Tebex la rechaza. Se empieza una nueva.
      if (actual && actual.complete) {
        ident = null;
        actual = null;
        guardar();
      }
      return actual;
    },

    async agregar(paquete, cantidad) {
      if (!nombre) throw new Error('Primero confirma tu nombre de usuario.');
      if (!cantidadValida(cantidad, permiteCantidad(paquete))) throw new Error('Esa cantidad no está permitida para este paquete.');
      // Tebex suma la cantidad si el pack ya está en la cesta, y eso daría 2 del mismo pack.
      const yaEsta = actual && Array.isArray(actual.packages)
        && actual.packages.some((p) => String(p.id) === String(paquete.id));
      if (yaEsta && !permiteCantidad(paquete)) throw new Error('Ese pack ya está en tu carrito. Si quieres más monedas, elige un pack más grande.');
      const id = await asegurarCesta();
      await api.agregar(id, paquete.id, cantidad);
      // La respuesta de agregar a veces llega sin el paquete recién puesto; la cesta se vuelve a leer.
      actual = await api.cesta(id);
      return actual;
    },

    // Cambiar la cantidad sin sacar el pack y volver a meterlo a mano.
    async cambiar(paquete, cantidad) {
      if (!ident) return actual;
      if (cantidad < 1) return this.quitar(paquete.id);
      if (!cantidadValida(cantidad, permiteCantidad(paquete))) throw new Error('Esa cantidad no está permitida para este pack.');
      await api.quitar(ident, paquete.id);
      await api.agregar(ident, paquete.id, cantidad);
      actual = await api.cesta(ident);
      return actual;
    },

    // Pregunta a Tebex si la cesta de ahora ya se pagó, sin cambiar nada.
    async pagada() {
      if (!ident) return false;
      const c = await api.cesta(ident);
      return Boolean(c && c.complete);
    },

    // Una cesta pagada no se reutiliza: la siguiente compra arranca con una nueva.
    olvidar() {
      ident = null;
      actual = null;
      guardar();
    },

    async quitar(packageId) {
      if (!ident) return actual;
      await api.quitar(ident, packageId);
      actual = await api.cesta(ident);
      return actual;
    },
  };
}
