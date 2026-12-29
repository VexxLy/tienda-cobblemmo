# Tienda de CobbleMMO

Sitio estático de la tienda. Muestra los paquetes de Tebex y cobra con la ventana de pago de Tebex.
No usa npm ni compilación: lo que está en este repositorio es lo que se publica.

## Lo que falta por poner (vuestro)

1. **Las imágenes de los packs.** Cada tarjeta tiene su hueco vacío. Se llena solo: subid la imagen
   del paquete en el panel de Tebex y la web la coge de ahí, sin tocar código.
2. **Las imágenes del gacha** (sección «Monedas y llaves del gacha»). Son tres huecos en
   `index.html`; al lado de cada uno hay un comentario con el `<img>` que va dentro.
3. **El vídeo del mundo** del héroe. `assets/video/mundo.mp4` es un ejemplo hecho con
   `assets/img/fondo.webp`, para que se vea cómo queda. Grabad un recorrido por el mundo (unos 16 s,
   sin sonido, que cierre en bucle, 1600x892 o más), guardadlo con ese mismo nombre y sacad el
   primer fotograma a `assets/img/mundo-poster.jpg`.
4. **Kits, Llaves y Manzanas gacha.** Todavía no existen en Tebex. Creadlas como categorías en el
   panel con esos nombres y salen solas en la tienda, en ese orden, antes de ArceusCoins: la web ya
   no tiene ninguna lista de categorías escrita a mano.
5. **El logo.** `assets/img/logo.png` dice «Cobblemon Legacy» y todo lo demás (Tebex, el repositorio,
   el dominio) dice CobbleMMO. La web usa CobbleMMO en texto. Decidme cuál es el bueno.

## Cómo está hecha la página

- Una sola pantalla por sección: héroe, el nombre del jugador, el gacha, la entrega, el catálogo.
- El catálogo tiene la barra de categorías con su cuenta a la izquierda, la cesta debajo y las
  tarjetas de pack a la derecha, como en el ejemplo que pasasteis.
- El nombre de Minecraft se comprueba antes de cobrar: se pide el perfil a `playerdb.co` y se enseña
  la skin desde `crafatar.com`. Si alguno no contesta, la tienda sigue vendiendo y avisa de que el
  nombre va sin comprobar.
- Las fuentes (Sora, Figtree, Martian Mono) se sirven desde el propio sitio, en `assets/fonts`.
- `assets/system.css`, `assets/motion`, `assets/layout`, `assets/ui` y `assets/moments` son el kit
  de diseño. No se tocan: lo propio de esta página está en `assets/css/tienda.css`.

## La wiki

`wiki.html` es la wiki de Legacy y `wiki-glitch.html` la de Glitch. Comparten `wiki.css` y `wiki.js`; los
colores de Glitch son las variables de `.wiki--glitch`. Cada módulo es un `<article class="modulo" id="…">` y tiene
su enlace propio (`/wiki#clanes`); un apartado también (`/wiki#clanes-terreno`). Para agregar uno hay
que ponerlo en tres sitios del mismo archivo: el menú lateral, el índice y el artículo. El buscador lo
encuentra solo. Los íconos están en `assets/img/wiki` y son los del PokePad y
los del mod de la ruleta. Si cambias `wiki.css` o `wiki.js`, cambia también el `?v=` con que los cargan las
dos páginas: sin eso, el navegador puede seguir con el archivo viejo.

`pokemon.html` es el buscador de apariciones (Kanto/Johto y Survival). Sus datos, `assets/datos/apariciones.json`,
salen de los datapacks y no se tocan a mano: cuando cambie un datapack se generan otra vez con
`C:\Claude\herramientas\apariciones-wiki\generar.py` y se cambia el `?v=` del JSON en `apariciones.js` y el de
`apariciones.js` en `pokemon.html`.

## Publicar en Cloudflare Pages

1. Sube el contenido de este repositorio a la raíz de `tienda-cobblemmo`.
2. En Cloudflare: Workers & Pages → Create application → Pages → Import an existing Git repository.
3. Dale acceso solo a `tienda-cobblemmo`.
4. Nombre del proyecto: `cobblemmo`. Framework preset: None. Build command: vacío. Build output
   directory: `/`.
5. Cada commit a `main` se publica solo.

El archivo `_headers` lo aplica Cloudflare Pages. Con él, cada respuesta lleva:
- política de seguridad de contenido: solo scripts propios, y conexión solo a la API de Tebex y a
  playerdb;
- protección para que la tienda no se pueda meter dentro de otra página;
- HTTPS obligatorio.

GitHub Pages no aplica este archivo.

## Lo que se cambia a mano

- `assets/js/config.js`: dirección del sitio, enlace del Discord y el orden de las categorías. El
  token es el **público** de Tebex; la clave secreta nunca va aquí.
- Si la dirección no queda en `tienda-cobblemmo.pages.dev`, cámbiala también en el pie de
  `index.html`, `ayuda.html`, `gracias.html`, `legal.html` y `404.html`.
- En el lobby, `config/cobblemmo/arceuscoin/tienda.json` usa estas direcciones para el PokePad:
  - `urlCompleta`: `https://tienda-cobblemmo.pages.dev/gracias.html`
  - `urlCancelada`: `https://tienda-cobblemmo.pages.dev/`

## Tebex.js

`assets/js/vendor/tebex-1.11.1.min.js` es la copia oficial del paquete de npm `@tebexio/tebex.js`
1.11.1 (licencia MIT, en `tebex-LICENSE.txt`). Se sirve desde el propio sitio, así que no se carga
código de otro dominio. `index.html` lo carga con `integrity`: si el archivo cambia en un solo byte,
el navegador no lo ejecuta y el botón de pagar usa el enlace de pago de Tebex.

SHA-384: `cHGABhx3z8xBjgHf9B+C/TGARrc7OXXEMQ2xyZkavhJJhRbLS0/YILbIVLpPF2u0`

Para actualizarlo hay que hacer tres cosas:
1. Bajar la versión nueva con `npm pack @tebexio/tebex.js@<versión>` y copiar `dist/tebex.min.js`.
2. Calcular el hash con `openssl dgst -sha384 -binary archivo | base64`.
3. Cambiar el nombre del archivo y el `integrity` en `index.html`.

## Seguridad de las cuentas

Quien entre a tu GitHub o a tu Cloudflare puede cambiar la tienda. En las dos:
- activa la verificación en dos pasos;
- protege la rama `main` (Settings → Branches) para que no se pueda forzar ni borrar.
