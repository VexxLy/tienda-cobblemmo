// La página del launcher: copiar las huellas y el enlace al informe de VirusTotal.
import { CONFIG } from './config.js';

for (const b of document.querySelectorAll('[data-copiar]')) {
  b.addEventListener('click', async () => {
    const texto = document.getElementById(b.dataset.copiar)?.textContent.trim() || '';
    let ok = false;
    try { await navigator.clipboard.writeText(texto); ok = true; } catch {
      // Sin permiso para el portapapeles: deja la huella seleccionada para copiarla a mano.
      const r = document.createRange();
      r.selectNodeContents(document.getElementById(b.dataset.copiar));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    }
    b.textContent = ok ? 'Copiado' : 'Selecciónalo';
    b.classList.toggle('huella__copiar--hecho', ok);
    setTimeout(() => { b.textContent = 'Copiar'; b.classList.remove('huella__copiar--hecho'); }, 1800);
  });
}

const vt = document.getElementById('virustotal');
const enlace = String((CONFIG.launcher || {}).virustotal || '').trim();
if (vt && /^https:\/\/(www\.)?virustotal\.com\//.test(enlace)) {
  vt.href = enlace;
  vt.rel = 'noopener noreferrer';
  vt.target = '_blank';
  vt.removeAttribute('aria-disabled');
  vt.replaceChildren('Ver el informe de VirusTotal');
} else if (vt) {
  vt.addEventListener('click', (e) => e.preventDefault());
}
