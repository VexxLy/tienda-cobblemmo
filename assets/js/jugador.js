import { CONFIG } from './config.js';
import { esNombreValido } from './validar.js';

// Busca la cuenta de Minecraft y devuelve el nombre tal cual lo escribe Mojang, su UUID y su skin.
//
// La API de Mojang no manda cabeceras CORS, así que desde el navegador no se puede llamar.
// playerdb.co sí (Access-Control-Allow-Origin: *) y devuelve el nombre canónico y el UUID.
//
// Si el servicio no contesta, la compra NO se bloquea: se devuelve estado 'sin-comprobar' y la
// tienda avisa de que el nombre va sin comprobar. Un servicio de terceros caído no puede dejar
// la tienda sin vender.
export async function buscarJugador(nombre, { fetch = window.fetch.bind(window), tiempo = 6000 } = {}) {
  if (!esNombreValido(nombre)) return { estado: 'formato' };

  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const reloj = ctl ? setTimeout(() => ctl.abort(), tiempo) : null;

  let r;
  try {
    r = await fetch(CONFIG.perfil + encodeURIComponent(nombre), {
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'strict-origin-when-cross-origin',
      signal: ctl ? ctl.signal : undefined,
    });
  } catch {
    return { estado: 'sin-comprobar', nombre };
  } finally {
    if (reloj) clearTimeout(reloj);
  }

  let json = null;
  try { json = await r.json(); } catch { json = null; }

  // playerdb contesta 400 con code "minecraft.invalid_username" cuando la cuenta no existe.
  if (json && json.code === 'minecraft.invalid_username') return { estado: 'no-existe', nombre };
  if (!r.ok || !json || json.success !== true) return { estado: 'sin-comprobar', nombre };

  const p = json.data && json.data.player;
  const canonico = p && typeof p.username === 'string' ? p.username : null;
  const uuid = p && typeof p.id === 'string' ? p.id : null;
  if (!canonico || !esNombreValido(canonico)) return { estado: 'sin-comprobar', nombre };

  return {
    estado: 'ok',
    nombre: canonico,
    uuid,
    // Solo se acepta una dirección https; el UUID va escapado.
    skin: uuid && /^[0-9a-fA-F-]{32,36}$/.test(uuid) ? CONFIG.skin(encodeURIComponent(uuid)) : null,
    cara: uuid && /^[0-9a-fA-F-]{32,36}$/.test(uuid) ? CONFIG.cabeza(encodeURIComponent(uuid)) : null,
  };
}
