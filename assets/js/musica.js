// La música de fondo: un botón que la enciende y la apaga. Cada página trae su tema
// (data-src en el botón). Los navegadores no dejan sonar nada antes del primer gesto,
// así que si la última vez la dejaste encendida, arranca con tu primer clic o tecla.
const CLAVE = 'cobblemmo-musica';
const boton = document.getElementById('musica');

if (boton && boton.dataset.src) {
  const texto = boton.querySelector('.musica__texto');
  const audio = new Audio(boton.dataset.src);
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0;
  const VOLUMEN = 0.32;
  let suena = false;
  let fundido = 0;

  // Sube y baja el volumen poco a poco: un corte seco suena a fallo.
  function fundir(hasta, alTerminar) {
    cancelAnimationFrame(fundido);
    const desde = audio.volume;
    const t0 = performance.now();
    (function paso(t) {
      const k = Math.min((t - t0) / 700, 1);
      audio.volume = desde + (hasta - desde) * k;
      if (k < 1) fundido = requestAnimationFrame(paso);
      else if (alTerminar) alTerminar();
    })(t0);
  }

  function pintar() {
    boton.setAttribute('aria-pressed', String(suena));
    boton.classList.toggle('musica--suena', suena);
    // El estado lo dice aria-pressed; el texto visible no cambia, así lo que se lee y lo que se oye coinciden.
    const tema = boton.dataset.tema ? `: ${boton.dataset.tema}` : '';
    boton.title = (suena ? 'Apagar la música' : 'Poner la música') + tema;
    if (texto) texto.textContent = 'Música';
  }

  async function encender() {
    try {
      await audio.play();
      suena = true;
      fundir(VOLUMEN);
    } catch {
      suena = false;
    }
    pintar();
    localStorage.setItem(CLAVE, suena ? 'si' : 'no');
  }

  function apagar() {
    suena = false;
    pintar();
    localStorage.setItem(CLAVE, 'no');
    fundir(0, () => audio.pause());
  }

  boton.addEventListener('click', (e) => {
    e.stopPropagation();
    boton.classList.remove('musica--invita');
    if (suena) apagar(); else encender();
  });

  // La última vez estaba encendida: suena en cuanto el navegador lo permita.
  if (localStorage.getItem(CLAVE) === 'si') {
    const primerGesto = () => {
      window.removeEventListener('pointerdown', primerGesto, true);
      window.removeEventListener('keydown', primerGesto, true);
      if (!suena) encender();
    };
    window.addEventListener('pointerdown', primerGesto, true);
    window.addEventListener('keydown', primerGesto, true);
  } else if (localStorage.getItem(CLAVE) === null) {
    boton.classList.add('musica--invita');
  }

  // Si cambias de pestaña, se calla; al volver, sigue donde iba.
  document.addEventListener('visibilitychange', () => {
    if (!suena) return;
    if (document.hidden) audio.pause(); else audio.play().catch(() => {});
  });

  pintar();
}
