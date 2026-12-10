// Las dos marcas que el kit pone en <html> antes del primer pintado: la entrada del héroe y el
// guardián de los momentos. Iban en línea dentro del <head>, pero la CSP del sitio es
// script-src 'self' y el navegador las bloqueaba, así que la entrada y el momento no arrancaban.
// En un archivo propio corren igual de pronto: este <script> no lleva defer ni async.
document.documentElement.classList.add('m-enter');
setTimeout(() => document.documentElement.classList.add('m-enter-done'), 700);

document.documentElement.classList.add('mo-js');
setTimeout(() => document.documentElement.classList.add('mo-safe'), 2500);
