// Datos de la red. Todo lo que hay que cambiar está aquí: direcciones, Discord, modos y launcher.
// El token es el PÚBLICO de la pasarela: se puede ver sin riesgo. La clave secreta nunca va aquí.
//
// TODO VEXX: casi todo lo de abajo son EJEMPLOS para que la página se vea entera.
// Cambia los textos, las direcciones y los números por los de verdad.
export const CONFIG = Object.freeze({
  token: '14ane-0e3e080cd6f84d5aaed930e34ec153976833302a',
  api: 'https://headless.tebex.io/api',

  // Dirección oficial del sitio. Cambiarla si Cloudflare Pages da otro nombre.
  sitio: 'https://tienda-cobblemmo.pages.dev',

  // Dirección para entrar a jugar. Vacía mientras no haya dominio: la página dice
  // "IP próximamente" y esconde el botón de copiar.
  ip: '',

  // El launcher propio. enlace vacío = el botón queda apagado con su aviso.
  launcher: Object.freeze({
    enlace: '',
    peso: 'Windows 10 y 11',
    requisitos: ['Minecraft Java', 'Cuenta premium y no premium', 'Se actualiza solo'],
  }),

  // La wiki de la red.
  wiki: '',

  // Los dos Discord, uno por servidor. Van juntos: quien entra a uno entra al otro.
  discords: Object.freeze([
    { nombre: 'Glich Survival', enlace: 'https://discord.gg/5XY9MJxad', linea: 'El Discord del survival: soporte, avisos y eventos.' },
    { nombre: 'Cobblemon', enlace: 'https://discord.gg/5XY9MJxad', linea: 'El Discord de Cobblemon: torneos, intercambios y ayuda.' },
  ]),

  // Los modos de la red. estado: 'abierto' o 'pronto'.
  modos: Object.freeze([
    {
      clave: 'glich',
      nombre: 'Glich Survival',
      estado: 'abierto',
      linea: 'Survival con claims, economía y eventos de temporada.',
      puntos: ['Claims por bloques', 'Economía con tienda de jugadores', 'Eventos cada temporada'],
    },
    {
      clave: 'cobblemon',
      nombre: 'Cobblemon',
      estado: 'abierto',
      linea: 'Captura, cría y combate con Pokémon dentro de Minecraft.',
      puntos: ['Gimnasios y Alto Mando', 'Gacha diario y cofres', 'Shinies con probabilidad mejorada'],
    },
    {
      clave: 'cobblemmo',
      nombre: 'CobbleMMO',
      estado: 'pronto',
      linea: 'La red grande: todo lo de Cobblemon con progresión entre servidores.',
      puntos: ['Progresión compartida', 'Rangos en toda la red', 'PokePad dentro del juego'],
    },
  ]),

  // Comprobación del nombre de Minecraft. playerdb responde con CORS abierto; la API de Mojang
  // no, así que desde el navegador no sirve. Si playerdb no contesta, la tienda sigue vendiendo.
  perfil: 'https://playerdb.co/api/player/minecraft/',
  skin: (uuid) => `https://crafatar.com/renders/body/${uuid}?size=256&overlay`,
  skinPorDefecto: 'assets/img/skin-ejemplo.png',
  cabeza: (uuid) => `https://crafatar.com/avatars/${uuid}?size=48&overlay`,
  caraPorDefecto: 'assets/img/cabeza-ejemplo.png',

  maxCantidad: 10,

  // El orden en que se muestran las categorías, por palabra en el nombre que llega del panel,
  // no por id: así una categoría nueva sale sola y en su sitio.
  orden: Object.freeze(['kit', 'llave', 'manzana', 'arceuscoin', 'moneda', 'rango', 'pase', 'bendicion']),
});

// "Bendición de Arceus" -> "bendicion de arceus": para buscar sin depender de tildes ni mayúsculas.
export function llano(texto) {
  return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// En qué puesto del orden cae una categoría, por su nombre.
function puesto(nombre) {
  const n = llano(nombre);
  const i = CONFIG.orden.findIndex((p) => n.includes(llano(p)));
  return i === -1 ? CONFIG.orden.length : i;
}

// Las categorías en el orden de CONFIG.orden; las que no encajan en ninguna van al final,
// en el orden en que llegan.
export function ordenar(categorias) {
  return categorias
    .map((c, i) => ({ c, i }))
    .sort((a, b) => puesto(a.c && a.c.name) - puesto(b.c && b.c.name) || a.i - b.i)
    .map((x) => x.c);
}
