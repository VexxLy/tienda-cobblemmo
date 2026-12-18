import { CONFIG } from './config.js';

// Mismo formato que acepta Minecraft: letras, números y guion bajo, de 3 a 16.
const NOMBRE = /^[A-Za-z0-9_]{3,16}$/;

export function esNombreValido(nombre) {
  return typeof nombre === 'string' && NOMBRE.test(nombre);
}

// Ningún pack se vende de a varios. Tebex manda una entrega por unidad con el mismo número de
// pago, y el servidor guarda cada pago y pack una sola vez: la segunda unidad se perdería. Quien
// quiera más ArceusCoins elige un pack más grande.
export function permiteCantidad() {
  return false;
}

export function cantidadValida(cantidad, permiteCantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1) return false;
  return permiteCantidad ? cantidad <= CONFIG.maxCantidad : cantidad === 1;
}
