// Se carga en <head> sin defer para poner el tema antes de pintar y evitar el parpadeo.
(function () {
  var CLAVE = 'cm-tema';
  var raiz = document.documentElement;

  function leer() {
    try { return localStorage.getItem(CLAVE); } catch (e) { return null; }
  }
  function guardar(t) {
    try { localStorage.setItem(CLAVE, t); } catch (e) { /* sin guardar: vale solo esta visita */ }
  }
  function delSistema() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'oscuro';
  }

  var guardado = leer();
  raiz.setAttribute('data-tema', guardado === 'claro' || guardado === 'oscuro' ? guardado : delSistema());

  document.addEventListener('DOMContentLoaded', function () {
    var boton = document.getElementById('tema');
    if (!boton) return;
    function rotular() {
      var claro = raiz.getAttribute('data-tema') === 'claro';
      boton.setAttribute('aria-label', claro ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
      boton.textContent = claro ? '☾' : '☀';
    }
    rotular();
    boton.addEventListener('click', function () {
      var nuevo = raiz.getAttribute('data-tema') === 'claro' ? 'oscuro' : 'claro';
      raiz.setAttribute('data-tema', nuevo);
      guardar(nuevo);
      rotular();
    });
  });
})();
