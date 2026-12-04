// Datos de la tienda. Todo lo que hay que cambiar para otro dominio o canal está aquí.
// El token es el PÚBLICO de Tebex: se puede ver sin riesgo. La clave secreta nunca va en este repo.
export const CONFIG = Object.freeze({
  token: '14ane-0e3e080cd6f84d5aaed930e34ec153976833302a',
  api: 'https://headless.tebex.io/api',
  // Dirección oficial del sitio. Cambiarla si Cloudflare Pages te da otro nombre.
  sitio: 'https://tienda-cobblemmo.pages.dev',
  discord: 'https://discord.gg/5XY9MJxad',
  // Dirección del servidor de Minecraft para la barra de arriba. Vacía mientras no haya dominio.
  ip: '',
  // Rangos, Pase de Batalla, ArceusCoins y Bendiciones, en el orden en que se muestran.
  categorias: Object.freeze([3517733, 3517734, 3517735, 3517736]),
  maxCantidad: 10,
});
