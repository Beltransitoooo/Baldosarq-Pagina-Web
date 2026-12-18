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

/* =====================================================================
   FASE 3 — Interacción
   ===================================================================== */
const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Aparecer al hacer scroll ----------
// Solo si hay IntersectionObserver y no se pidió reducir movimiento.
if (!reducirMovimiento && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('anim');

  // Retraso escalonado para los elementos de cada grupo (máximo 6 pasos).
  document.querySelectorAll('[data-aparecer-grupo]').forEach((grupo) => {
    [...grupo.children].forEach((hijo, i) => hijo.style.setProperty('--i', Math.min(i, 6)));
  });

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      // También se muestra si ya quedó arriba de la pantalla (p. ej., al saltar con el menú).
      if (entrada.isIntersecting || entrada.boundingClientRect.top < 0) {
        entrada.target.classList.add('visible');
        observador.unobserve(entrada.target); // se anima una sola vez
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

  document.querySelectorAll('[data-aparecer], [data-aparecer-grupo]').forEach((el) => observador.observe(el));
}

// ---------- Galería con zoom ----------
const galeria = document.querySelector('.galeria');
if (galeria && typeof galeria.showModal === 'function') {
  const imagen = galeria.querySelector('.galeria__imagen');
  const titulo = galeria.querySelector('.galeria__titulo');
  const contador = galeria.querySelector('.galeria__contador');
  let elementos = [];
  let actual = 0;
  let origenFoco = null;

  const textura = (el) => {
    const conTextura = el.classList.contains('foto') ? el : el.querySelector('.foto');
    return [...conTextura.classList].find((c) => c.startsWith('textura--'));
  };
  const nombre = (el) =>
    el.querySelector('.ambiente__nombre')?.textContent.trim() ||
    el.closest('.producto')?.querySelector('h3')?.textContent.trim() || '';

  function quitarZoom() {
    imagen.classList.remove('zoom');
    imagen.style.transformOrigin = '';
  }

  function mostrar(indice) {
    actual = (indice + elementos.length) % elementos.length;
    const el = elementos[actual];
    quitarZoom();
    imagen.className = 'galeria__imagen foto ' + textura(el);
    imagen.setAttribute('aria-label', nombre(el) + ' (foto pendiente)');
    titulo.textContent = nombre(el);
    contador.textContent = `${actual + 1} de ${elementos.length}`;
  }

  document.querySelectorAll('[data-galeria]').forEach((disparador) => {
    disparador.addEventListener('click', () => {
      elementos = [...document.querySelectorAll(`[data-galeria="${disparador.dataset.galeria}"]`)];
      origenFoco = disparador;
      mostrar(elementos.indexOf(disparador));
      galeria.showModal();
    });
  });

  galeria.addEventListener('close', () => { quitarZoom(); origenFoco?.focus(); });

  galeria.addEventListener('click', (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'cerrar') galeria.close();
    else if (accion === 'anterior') mostrar(actual - 1);
    else if (accion === 'siguiente') mostrar(actual + 1);
    else if (e.target === galeria) galeria.close(); // clic fuera de la imagen (fondo)
  });

  galeria.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(actual - 1);
    if (e.key === 'ArrowRight') mostrar(actual + 1);
  });

  // Zoom: un toque acerca en el punto tocado; mover el puntero recorre la imagen.
  function origenDesde(e) {
    const r = imagen.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    imagen.style.transformOrigin = `${Math.max(0, Math.min(100, x))}% ${Math.max(0, Math.min(100, y))}%`;
  }

  // Deslizar para cambiar de imagen (cuando no hay zoom).
  let inicioX = null;
  let movio = false;
  imagen.addEventListener('pointerdown', (e) => { inicioX = e.clientX; movio = false; });
  imagen.addEventListener('pointermove', (e) => {
    if (imagen.classList.contains('zoom')) origenDesde(e);
    else if (inicioX !== null && Math.abs(e.clientX - inicioX) > 10) movio = true;
  });
  imagen.addEventListener('pointerup', (e) => {
    const dx = inicioX === null ? 0 : e.clientX - inicioX;
    inicioX = null;
    if (!imagen.classList.contains('zoom') && Math.abs(dx) > 50) {
      mostrar(actual + (dx < 0 ? 1 : -1));
      return;
    }
    if (movio) return;
    if (imagen.classList.contains('zoom')) {
      quitarZoom();
    } else {
      origenDesde(e);
      imagen.classList.add('zoom');
    }
  });
}

// ---------- Visualizador de pisos ----------
const escena = document.querySelector('.escena');
if (escena) {
  const nombreViz = escena.querySelector('[data-viz-nombre]');
  const datosViz = escena.querySelector('[data-viz-datos]');
  document.querySelectorAll('input[name="piso"]').forEach((opcion) => {
    opcion.addEventListener('change', () => {
      const aplicar = () => {
        escena.dataset.piso = opcion.value;
        nombreViz.textContent = opcion.dataset.nombre;
        datosViz.textContent = opcion.dataset.datos;
        escena.classList.remove('cambiando');
      };
      if (reducirMovimiento) return aplicar();
      escena.classList.add('cambiando');
      setTimeout(aplicar, 180); // breve fundido entre modelos
    });
  });
}
