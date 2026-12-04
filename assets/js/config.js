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
  maxCantidad: 10,

  // Comprobación del nombre de Minecraft. playerdb responde con CORS abierto; la API de Mojang
  // no, así que desde el navegador no sirve. Si playerdb no contesta, la tienda sigue: se valida
  // el formato y se pide confirmación, como antes.
  perfil: 'https://playerdb.co/api/player/minecraft/',
  // Render de cuerpo entero de la skin, por UUID.
  skin: (uuid) => `https://crafatar.com/renders/body/${uuid}?size=256&overlay`,
  skinPorDefecto: 'assets/img/skin-ejemplo.png',
  // La cara, para el botón de la barra.
  cabeza: (uuid) => `https://crafatar.com/avatars/${uuid}?size=48&overlay`,
  caraPorDefecto: 'assets/img/cabeza-ejemplo.png',

  // El orden en que se muestran las categorías. Se buscan por palabra en el nombre que da Tebex,
  // no por id, para que una categoría nueva del panel salga sola y en su sitio.
  // Kits, Llaves y Manzanas todavía no existen en Tebex: en cuanto las creéis, salen aquí solas.
  orden: Object.freeze(['kit', 'llave', 'manzana', 'arceuscoin', 'moneda', 'rango', 'pase', 'bendicion']),
});

// "Bendición de Arceus" -> "bendicion de arceus": para buscar sin depender de tildes ni mayúsculas.
export function llano(texto) {
  return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// En qué puesto del orden cae una categoría de Tebex, por su nombre.
function puesto(nombre) {
  const n = llano(nombre);
  const i = CONFIG.orden.findIndex((p) => n.includes(llano(p)));
  return i === -1 ? CONFIG.orden.length : i;
}

// Las categorías en el orden de CONFIG.orden; las que no encajan en ninguna van al final,
// en el orden que las manda Tebex.
export function ordenar(categorias) {
  return categorias
    .map((c, i) => ({ c, i }))
    .sort((a, b) => puesto(a.c && a.c.name) - puesto(b.c && b.c.name) || a.i - b.i)
    .map((x) => x.c);
}
