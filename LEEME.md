# Tienda de CobbleMMO

Sitio estático de la tienda. Muestra los paquetes de Tebex y cobra con la ventana de pago de Tebex. No usa npm ni compilación: lo que está en este repositorio es lo que se publica.

## Publicar en Cloudflare Pages

1. Sube el contenido de este zip a la raíz del repositorio `tienda-cobblemmo`.
2. En Cloudflare: Workers & Pages → Create application → Pages → Import an existing Git repository.
3. Dale acceso solo a `tienda-cobblemmo`.
4. Nombre del proyecto: `cobblemmo`. Framework preset: None. Build command: vacío. Build output directory: `/`.
5. Cada commit a `main` se publica solo.

El archivo `_headers` lo aplica Cloudflare Pages. Con él, cada respuesta lleva:
- política de seguridad de contenido: solo scripts propios y conexión solo a la API de Tebex;
- protección para que la tienda no se pueda meter dentro de otra página;
- HTTPS obligatorio.

GitHub Pages no aplica este archivo.

## Lo que se cambia a mano

- `assets/js/config.js`: dirección del sitio y enlace del Discord. El token es el **público** de Tebex; la clave secreta nunca va aquí.
- Si la dirección no queda en `tienda-cobblemmo.pages.dev`, cámbiala también en el pie de `index.html`, `ayuda.html`, `gracias.html`, `legal.html` y `404.html` (buscar `tienda-cobblemmo.pages.dev`).
- En el lobby, `config/cobblemmo/arceuscoin/tienda.json` usa estas direcciones para el PokePad:
  - `urlCompleta`: `https://tienda-cobblemmo.pages.dev/gracias.html`
  - `urlCancelada`: `https://tienda-cobblemmo.pages.dev/`

## Tebex.js

`assets/js/vendor/tebex-1.11.1.min.js` es la copia oficial del paquete de npm `@tebexio/tebex.js` 1.11.1 (licencia MIT, en `tebex-LICENSE.txt`). Se sirve desde el propio sitio, así que no se carga código de otro dominio. `index.html` lo carga con `integrity`: si el archivo cambia en un solo byte, el navegador no lo ejecuta y el botón de pagar usa el enlace de pago de Tebex.

SHA-384: `cHGABhx3z8xBjgHf9B+C/TGARrc7OXXEMQ2xyZkavhJJhRbLS0/YILbIVLpPF2u0`

Para actualizarlo hay que hacer tres cosas:
1. Bajar la versión nueva con `npm pack @tebexio/tebex.js@<versión>` y copiar `dist/tebex.min.js`.
2. Calcular el hash con `openssl dgst -sha384 -binary archivo | base64`.
3. Cambiar el nombre del archivo y el `integrity` en `index.html`.

## Seguridad de las cuentas

Quien entre a tu GitHub o a tu Cloudflare puede cambiar la tienda. En las dos:
- activa la verificación en dos pasos;
- protege la rama `main` (Settings → Branches) para que no se pueda forzar ni borrar.
