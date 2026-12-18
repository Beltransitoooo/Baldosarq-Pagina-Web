// Baldosarq — interacción del prototipo (sin frameworks).
const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

/* ---------- Menú en celular ---------- */
const botonMenu = $('.menu-boton');
const menu = $('#menu');
function cerrarMenu(devolverFoco = false) {
  menu.classList.remove('abierto');
  botonMenu.setAttribute('aria-expanded', 'false');
  if (devolverFoco) botonMenu.focus();
}
if (botonMenu && menu) {
  botonMenu.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    botonMenu.setAttribute('aria-expanded', String(abierto));
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) cerrarMenu(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) cerrarMenu(true);
  });
}

/* ---------- Franja de promoción: solo si tiene fecha de fin vigente ---------- */
const promo = $('.promo');
if (promo && promo.dataset.fin && new Date() <= new Date(promo.dataset.fin + 'T23:59:59')) promo.hidden = false;

/* ---------- CTA fijo de WhatsApp ----------
   En inicio aparece cuando los botones del hero salen de pantalla; en las demás páginas, tras bajar un poco. */
const ctaFijo = $('[data-cta-fijo]');
if (ctaFijo && 'IntersectionObserver' in window) {
  const referencia = $('.hero__botones') || $('.cabecera') || $('.ficha__acciones');
  if (referencia) {
    ctaFijo.classList.add('oculto');
    new IntersectionObserver(([entrada]) => ctaFijo.classList.toggle('oculto', entrada.isIntersecting)).observe(referencia);
  }
}

/* ---------- Aparecer al hacer scroll ---------- */
if (!reducirMovimiento && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('anim');
  $$('[data-aparecer-grupo]').forEach((grupo) => {
    [...grupo.children].forEach((hijo, i) => hijo.style.setProperty('--i', Math.min(i, 6)));
  });
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      // También se muestra si ya quedó arriba de la pantalla (p. ej., al saltar con el menú).
      if (entrada.isIntersecting || entrada.boundingClientRect.top < 0) {
        entrada.target.classList.add('visible');
        observador.unobserve(entrada.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('[data-aparecer], [data-aparecer-grupo]').forEach((el) => observador.observe(el));
}

/* ---------- Galería con zoom ---------- */
const galeria = $('.galeria');
const abrirGaleria = (() => {
  if (!galeria || typeof galeria.showModal !== 'function') return () => {};
  const imagen = $('.galeria__imagen', galeria);
  const titulo = $('.galeria__titulo', galeria);
  const contador = $('.galeria__contador', galeria);
  let elementos = [];
  let actual = 0;
  let origenFoco = null;

  const quitarZoom = () => { imagen.classList.remove('zoom'); imagen.style.transformOrigin = ''; };
  function mostrar(indice) {
    actual = (indice + elementos.length) % elementos.length;
    const el = elementos[actual];
    quitarZoom();
    imagen.src = el.dataset.src;
    imagen.alt = el.dataset.titulo || '';
    titulo.textContent = el.dataset.titulo || '';
    contador.textContent = `${actual + 1} de ${elementos.length}`;
    // Precarga la siguiente para que el cambio sea inmediato.
    const sig = elementos[(actual + 1) % elementos.length];
    if (sig) new Image().src = sig.dataset.src;
  }
  function abrir(grupo, indice, foco) {
    elementos = $$(`[data-galeria="${grupo}"]`);
    if (!elementos.length) return;
    origenFoco = foco || document.activeElement;
    mostrar(indice);
    galeria.showModal();
  }
  document.addEventListener('click', (e) => {
    const disparador = e.target.closest('[data-galeria]');
    if (!disparador || disparador.hidden) return;
    const grupo = disparador.dataset.galeria;
    abrir(grupo, $$(`[data-galeria="${grupo}"]`).indexOf(disparador), disparador);
  });
  galeria.addEventListener('close', () => { quitarZoom(); origenFoco?.focus({ preventScroll: true }); });
  galeria.addEventListener('click', (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'cerrar') galeria.close();
    else if (accion === 'anterior') mostrar(actual - 1);
    else if (accion === 'siguiente') mostrar(actual + 1);
    else if (e.target === galeria || e.target.classList.contains('galeria__lienzo') || e.target.classList.contains('galeria__marco')) galeria.close();
  });
  galeria.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(actual - 1);
    if (e.key === 'ArrowRight') mostrar(actual + 1);
  });

  function origenDesde(e) {
    const r = imagen.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
    imagen.style.transformOrigin = `${x}% ${y}%`;
  }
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
    if (!imagen.classList.contains('zoom') && Math.abs(dx) > 50) { mostrar(actual + (dx < 0 ? 1 : -1)); return; }
    if (movio) return;
    if (imagen.classList.contains('zoom')) quitarZoom();
    else { origenDesde(e); imagen.classList.add('zoom'); }
  });
  return abrir;
})();

/* ---------- Ficha de producto: miniaturas y foto principal ---------- */
const fotoPrincipal = $('[data-foto-principal]');
if (fotoPrincipal) {
  const minis = $$('.ficha__mini');
  let indiceFicha = 0;
  minis.forEach((mini, i) => mini.addEventListener('click', () => {
    indiceFicha = i;
    fotoPrincipal.removeAttribute('srcset');
    fotoPrincipal.src = mini.dataset.foto;
    minis.forEach((m) => m.classList.toggle('activa', m === mini));
  }));
  $('[data-abrir-ficha]').addEventListener('click', (e) => abrirGaleria('ficha', indiceFicha, e.currentTarget));
}

/* ---------- Filtros de pisos ---------- */
const filtros = $('.filtros');
if (filtros) {
  const tarjetas = $$('[data-filtrable] > .tarjeta-prod');
  const contador = $('[data-contador]');
  const vacio = $('.sin-resultados');
  function aplicar() {
    const f = Object.fromEntries(new FormData(filtros));
    let visibles = 0;
    tarjetas.forEach((t) => {
      const ok = (!f.formato || t.dataset.formato === f.formato) &&
        (!f.apariencia || t.dataset.apariencia === f.apariencia) &&
        (!f.acabado || t.dataset.acabado === f.acabado);
      t.hidden = !ok;
      if (ok) visibles++;
    });
    contador.textContent = visibles;
    vacio.hidden = visibles > 0;
  }
  filtros.addEventListener('change', aplicar);
  filtros.addEventListener('reset', () => setTimeout(aplicar));
  $('[data-limpiar]')?.addEventListener('click', () => filtros.reset());
}

/* ---------- Filtro de modelos por formato ---------- */
$$('[data-filtro-formato]').forEach((chip) => chip.addEventListener('click', () => {
  $$('[data-filtro-formato]').forEach((c) => c.classList.toggle('activo', c === chip));
  $$('.formatos-rejilla > li').forEach((li) => { li.hidden = !!chip.dataset.filtroFormato && li.dataset.formato !== chip.dataset.filtroFormato; });
}));

/* ---------- Visualizador con texturas reales ---------- */
const escena = $('.escena--real');
if (escena) {
  const ESCALA = { 1: '240px', 4: '460px', 9: '620px' }; // tamaño aproximado de la composición de piezas
  const nombre = $('[data-viz-nombre]');
  const datos = $('[data-viz-datos]');
  const cotizar = $('[data-viz-cotizar]');
  const ficha = $('[data-viz-ficha]');
  const opciones = $$('input[name="piso"]');
  function aplicarPiso(op) {
    const cambiar = () => {
      // URL absoluta: una ruta relativa dentro de una variable CSS se resolvería desde css/.
      escena.style.setProperty('--textura', `url("${new URL(op.dataset.textura, location.href).href}")`);
      escena.style.setProperty('--escala', ESCALA[op.dataset.escala] || '460px');
      nombre.textContent = op.dataset.nombre;
      datos.textContent = op.dataset.datos;
      cotizar.href = `cotizar.html?modelo=${op.value}`;
      ficha.href = `pisos/${op.value}.html`;
      escena.classList.remove('cambiando');
    };
    if (reducirMovimiento) return cambiar();
    const precarga = new Image();
    precarga.src = op.dataset.textura;
    escena.classList.add('cambiando');
    const listo = () => setTimeout(cambiar, 120);
    precarga.complete ? listo() : (precarga.onload = precarga.onerror = listo);
  }
  opciones.forEach((op) => op.addEventListener('change', () => aplicarPiso(op)));
  const inicial = new URLSearchParams(location.search).get('modelo');
  const elegida = opciones.find((op) => op.value === inicial);
  if (elegida) { elegida.checked = true; aplicarPiso(elegida); elegida.closest('label').scrollIntoView({ block: 'nearest' }); }
  else if (opciones[0]) aplicarPiso(opciones[0]);

  $$('[data-filtro-viz]').forEach((chip) => chip.addEventListener('click', () => {
    $$('[data-filtro-viz]').forEach((c) => c.classList.toggle('activo', c === chip));
    $$('.selector__opcion').forEach((l) => { l.hidden = !!chip.dataset.filtroViz && l.dataset.apariencia !== chip.dataset.filtroViz; });
  }));
}

/* ---------- Formulario de cotización → WhatsApp ---------- */
const form = $('#form-cotizar');
if (form) {
  const resumen = $('[data-resumen]');
  const merma = $('[data-merma]');
  const modelo = form.elements.modelo;
  const pre = new URLSearchParams(location.search).get('modelo');
  if (pre && [...modelo.options].some((o) => o.value === pre)) modelo.value = pre;

  function calcular() {
    const largo = parseFloat(form.elements.largo.value);
    const ancho = parseFloat(form.elements.ancho.value);
    if (largo > 0 && ancho > 0) form.elements.m2.value = (largo * ancho).toFixed(2);
    const m2 = parseFloat(form.elements.m2.value);
    merma.textContent = m2 > 0
      ? `Recomendación general: considera alrededor de ${(m2 * 1.1).toFixed(1)} m² (10% extra para cortes y reposición).`
      : '';
  }
  function mensaje() {
    const f = form.elements;
    const productos = $$('input[name="producto"]:checked', form).map((c) => c.value);
    const opModelo = modelo.selectedOptions[0];
    const lineas = [
      'Hola, quiero una cotización.',
      f.nombre.value.trim() && `Nombre: ${f.nombre.value.trim()}`,
      productos.length && `Producto: ${productos.join(', ')}`,
      opModelo && opModelo.value && `Modelo: ${opModelo.dataset.texto}`,
      f.espacio.value && `Espacio: ${f.espacio.value} (${f.proyecto.value.toLowerCase()})`,
      f.m2.value && `Superficie: ${f.m2.value} m²`,
      `Instalación: ${form.querySelector('input[name="instalacion"]:checked').value}`,
      `Sucursal: ${f.sucursal.selectedOptions[0].textContent}`,
      f.comentarios.value.trim() && `Comentarios: ${f.comentarios.value.trim()}`,
    ];
    return lineas.filter(Boolean).join('\n');
  }
  function actualizar() { calcular(); resumen.textContent = mensaje(); }
  form.addEventListener('input', actualizar);
  form.addEventListener('change', actualizar);
  actualizar();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const espacio = form.elements.espacio;
    const error = espacio.closest('.campo').querySelector('.campo__error');
    if (!espacio.value) {
      espacio.setAttribute('aria-invalid', 'true');
      error.hidden = false;
      espacio.focus();
      return;
    }
    espacio.removeAttribute('aria-invalid');
    error.hidden = true;
    const numero = form.elements.sucursal.selectedOptions[0].dataset.wa;
    window.open(`https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensaje())}`, '_blank', 'noopener');
  });
}

/* ---------- Año del pie ---------- */
const anio = $('#anio');
if (anio) anio.textContent = new Date().getFullYear();
