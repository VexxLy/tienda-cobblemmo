// Barra de arriba y datos oficiales de todas las páginas: IP del servidor, Discord y dirección del sitio.
// La tienda lo importa; las demás páginas lo cargan solo.
import { CONFIG } from './config.js';

async function copiar(texto) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }
  // Navegadores sin portapapeles moderno: se copia desde un campo temporal.
  const campo = document.createElement('textarea');
  campo.value = texto;
  campo.setAttribute('readonly', '');
  campo.style.position = 'fixed';
  campo.style.opacity = '0';
  document.body.appendChild(campo);
  campo.select();
  try { document.execCommand('copy'); } finally { campo.remove(); }
}

function pintarIp() {
  const texto = document.getElementById('ip-texto');
  const boton = document.getElementById('copiar-ip');
  if (!texto || !boton) return;
  const ip = String(CONFIG.ip || '').trim();
  if (!ip) {
    texto.textContent = 'IP próximamente';
    boton.hidden = true;
    return;
  }
  texto.textContent = ip;
  boton.hidden = false;
  let espera = null;
  boton.addEventListener('click', async () => {
    try {
      await copiar(ip);
      boton.textContent = 'Copiada';
    } catch {
      boton.textContent = 'Cópiala a mano';
    }
    clearTimeout(espera);
    espera = setTimeout(() => { boton.textContent = 'Copiar'; }, 2000);
  });
}

function enlazarDatosOficiales() {
  const host = new URL(CONFIG.sitio).host;
  for (const el of document.querySelectorAll('[data-sitio]')) el.textContent = host;
  for (const a of document.querySelectorAll('a[data-discord]')) a.href = CONFIG.discord;
}

function iniciarBarra() {
  pintarIp();
  enlazarDatosOficiales();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarBarra);
else iniciarBarra();
