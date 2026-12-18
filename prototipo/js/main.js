// Fase 1: menú en celular y año automático del pie (hallazgo 7).
const boton = document.querySelector('.menu-boton');
const menu = document.getElementById('menu');

if (boton && menu) {
  boton.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    boton.setAttribute('aria-expanded', String(abierto));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) {
      menu.classList.remove('abierto');
      boton.setAttribute('aria-expanded', 'false');
      boton.focus();
    }
  });
}

const anio = document.getElementById('anio');
if (anio) anio.textContent = new Date().getFullYear();
