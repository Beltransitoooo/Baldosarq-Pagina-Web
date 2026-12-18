// Portada (fase 2): menú en celular, franja de promoción con fecha de fin y año del pie.
const boton = document.querySelector('.menu-boton');
const menu = document.getElementById('menu');

function cerrarMenu(devolverFoco = false) {
  menu.classList.remove('abierto');
  boton.setAttribute('aria-expanded', 'false');
  if (devolverFoco) boton.focus();
}

if (boton && menu) {
  boton.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    boton.setAttribute('aria-expanded', String(abierto));
  });
  // Al elegir una sección del menú, se cierra.
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) cerrarMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) cerrarMenu(true);
  });
}

// La franja de promoción solo aparece si tiene fecha de fin (AAAA-MM-DD) y no ha vencido.
// Así no vuelve a quedar una promoción vencida en la portada (hallazgo 1).
const promo = document.querySelector('.promo');
if (promo && promo.dataset.fin) {
  const fin = new Date(promo.dataset.fin + 'T23:59:59');
  if (new Date() <= fin) promo.hidden = false;
}

// La barra fija de WhatsApp aparece cuando los botones del hero salen de la pantalla.
const ctaFijo = document.querySelector('.cta-fijo');
const botonesHero = document.querySelector('.hero__botones');
if (ctaFijo && botonesHero && 'IntersectionObserver' in window) {
  ctaFijo.classList.add('oculto');
  new IntersectionObserver(([entrada]) => {
    ctaFijo.classList.toggle('oculto', entrada.isIntersecting);
  }).observe(botonesHero);
}

const anio = document.getElementById('anio');
if (anio) anio.textContent = new Date().getFullYear();
