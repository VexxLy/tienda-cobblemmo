import { CONFIG } from './config.js';

// Mismo formato que acepta Minecraft: letras, números y guion bajo, de 3 a 16.
const NOMBRE = /^[A-Za-z0-9_]{3,16}$/;

export function esNombreValido(nombre) {
  return typeof nombre === 'string' && NOMBRE.test(nombre);
}

// Los paquetes sin cantidad (rangos, pase, bendiciones) solo se compran de a uno.
export function cantidadValida(cantidad, permiteCantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1) return false;
  return permiteCantidad ? cantidad <= CONFIG.maxCantidad : cantidad === 1;
}
