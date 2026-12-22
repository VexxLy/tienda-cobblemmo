// Datos de la red. Todo lo que hay que cambiar está aquí: direcciones, Discord, modos y launcher.
// El token es el PÚBLICO de la pasarela: se puede ver sin riesgo. La clave secreta nunca va aquí.
//
// El launcher: launcher.html enlaza a su release de GitHub. El informe de VirusTotal va en launcher.virustotal.
export const CONFIG = Object.freeze({
  token: '14ane-0e3e080cd6f84d5aaed930e34ec153976833302a',
  api: 'https://headless.tebex.io/api',

  // Dirección oficial del sitio: el dominio propio. La de Cloudflare Pages sigue sirviendo
  // la misma web, y las dos cuentan como oficiales.
  sitio: 'https://incnovadittos.net',
  oficiales: Object.freeze(['incnovadittos.net', 'tienda-cobblemmo.pages.dev']),

  // Dirección para entrar a jugar, sin puerto: lo da el registro SRV del dominio.
  // Vacía = la página dice "IP próximamente" y esconde el botón de copiar.
  ip: 'incnovadittos.net',

  // El launcher propio. enlace vacío = el botón queda apagado con su aviso.
  launcher: Object.freeze({
    enlace: 'launcher.html',
    version: '2.1.1',
    // El informe de VirusTotal del launcher (el del ZIP portable, la descarga principal).
    // Vacío = el botón queda apagado con "próximamente". Cada huella enlaza además a su informe.
    virustotal: 'https://www.virustotal.com/gui/file/9599d4fcbadaf80f1c41de414e598ea92b254c7400b30137bb8b5f430d0b9014',
    peso: 'Windows 10 y 11',
    requisitos: ['Minecraft Java', 'Cuenta premium y no premium', 'Se actualiza solo'],
  }),

  // La wiki de la red.
  wiki: '',

  // El Discord de la red.
  discords: Object.freeze([
    { nombre: 'CobbleMMO', enlace: 'https://discord.gg/PDzhV7CnhG', linea: 'Soporte, avisos y eventos de la red.' },
  ]),

  // Los modos de la red. estado: 'abierto' o 'pronto'.
  modos: Object.freeze([
    {
      clave: 'legacy',
      nombre: 'Legacy',
      estado: 'pronto',
      linea: 'Cobblemon con todo lo de la red: regiones, PokePad y clasificatorias.',
      puntos: ['Regiones que se desbloquean al vencer al campeón', 'PokePad dentro del juego', 'Clasificatorias por temporadas'],
    },
    {
      clave: 'glitch',
      nombre: 'Glitch',
      estado: 'pronto',
      linea: 'Servidor hardcore. Superarlo da objetos exclusivos para Legacy.',
      puntos: ['Modo hardcore', 'Objetos exclusivos que llegan a Legacy', 'ArceusCoins compartidas con Legacy; los rangos son de cada modo'],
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

  // El Pase Premium: el boleto de la tienda enseña "Season N". Si el nombre del paquete en Tebex
  // lleva la temporada ("Pase de Batalla Premium Season 2" o "Temporada 2"), manda esa; si no,
  // sale este número. El número va dibujado en assets/img/pase/boleto-sN.webp (hay del 1 al 5); para
  // una temporada mayor hay que agregar su imagen, o sale el boleto sin número.
  pase: Object.freeze({ temporada: 1 }),

  // El orden en que se muestran las categorías, por palabra en el nombre que llega del panel,
  // no por id: así una categoría nueva sale sola y en su sitio.
  orden: Object.freeze(['kit', 'llave', 'manzana', 'dominio', 'sello', 'arceuscoin', 'moneda', 'rango', 'pase', 'bendicion']),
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
