/**
 * Mapa de sucursales con MapLibre GL JS y el estilo gratuito de OpenFreeMap (sin clave).
 *
 * - MapLibre (unos 250 KB) se descarga solo cuando el mapa está por entrar en pantalla.
 * - Cada sucursal tiene un marcador propio (círculo con el logotipo) que cae con un rebote
 *   y abre una tarjeta con dirección, horario y botones.
 * - Las tarjetas de la página tienen "Ver en el mapa", que lleva al marcador y lo abre.
 */
export interface SucursalMapa {
  id: string;
  nombre: string;
  ciudad: string;
  direccion: string;
  lat: number;
  lng: number;
  telefono: string;
  enlaceTelefono: string;
  enlaceComoLlegar: string;
  enlaceHorario: string;
}

const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Altura del marcador (círculo + punta); debe coincidir con MapaSucursales.astro. */
const alturaPin = () => (window.matchMedia('(max-width: 640px)').matches ? -52 : -62);

/** Textos de los controles del mapa en español. */
const TEXTOS = {
  'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda para acercar el mapa',
  'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda para acercar el mapa',
  'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
  'NavigationControl.ZoomIn': 'Acercar',
  'NavigationControl.ZoomOut': 'Alejar',
  'NavigationControl.ResetBearing': 'Orientar al norte',
  'Popup.Close': 'Cerrar',
  'AttributionControl.ToggleAttribution': 'Mostrar créditos',
};

function el<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(etiqueta);
  e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

function enlace(href: string, clase: string, texto: string, externo = false) {
  const a = el('a', clase, texto);
  a.href = href;
  if (externo) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
  return a;
}

/** Contenido de la tarjeta que abre cada marcador. */
function tarjeta(s: SucursalMapa) {
  const t = el('div', 'mapa-tarjeta');
  t.append(
    el('p', 'mapa-tarjeta__ciudad', s.ciudad),
    el('h3', 'mapa-tarjeta__nombre', `Sucursal ${s.nombre}`),
  );
  t.append(el('p', 'mapa-tarjeta__direccion', s.direccion));
  const horario = el('p', 'mapa-tarjeta__horario');
  horario.append(el('strong', '', 'Horario: '), 'pregúntalo por WhatsApp.');
  t.append(horario);
  const acciones = el('div', 'mapa-tarjeta__acciones');
  acciones.append(
    enlace(s.enlaceHorario, 'mapa-tarjeta__boton mapa-tarjeta__boton--wa', 'Preguntar horario', true),
    enlace(s.enlaceComoLlegar, 'mapa-tarjeta__boton', 'Cómo llegar', true),
    enlace(s.enlaceTelefono, 'mapa-tarjeta__boton', `Llamar · ${s.telefono}`),
  );
  t.append(acciones);
  return t;
}

/** Marcador: círculo con el logotipo y punta; el rebote va en un elemento interior. */
function marcador(s: SucursalMapa, orden: number) {
  const boton = el('button', 'mapa-pin');
  boton.type = 'button';
  boton.setAttribute('aria-label', `Sucursal ${s.nombre}: ver dirección y horario`);
  const cuerpo = el('span', 'mapa-pin__cuerpo');
  cuerpo.append(el('span', 'mapa-pin__foto'));
  boton.append(cuerpo, el('span', 'mapa-pin__sombra'));
  boton.style.setProperty('--retraso', `${orden * 160}ms`);
  return boton;
}

async function iniciar(contenedor: HTMLElement, sucursales: SucursalMapa[]) {
  const [maplibre, { ESTILO_BASE, pintarEstilo }, fuenteTexto, fuenteTitulos, worker] = await Promise.all([
    import('maplibre-gl'),
    import('../lib/estiloMapa'),
    import('@fontsource/open-sans/files/open-sans-latin-400-normal.woff2?url'),
    import('@fontsource/urbanist/files/urbanist-latin-700-normal.woff2?url'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    import('maplibre-gl/dist/maplibre-gl.css'),
  ]);
  maplibre.setWorkerUrl(worker.default);

  const respuesta = await fetch(ESTILO_BASE);
  if (!respuesta.ok) throw new Error(`Estilo del mapa: ${respuesta.status}`);
  const estilo = pintarEstilo(await respuesta.json(), {
    texto: new URL(fuenteTexto.default, location.href).href,
    titulos: new URL(fuenteTitulos.default, location.href).href,
  });

  const limites = new maplibre.LngLatBounds();
  sucursales.forEach((s) => limites.extend([s.lng, s.lat]));

  const mapa = new maplibre.Map({
    container: contenedor,
    style: estilo,
    bounds: limites,
    fitBoundsOptions: { padding: { top: 110, bottom: 50, left: 60, right: 60 }, maxZoom: 14 },
    maxZoom: 18,
    // La rueda y un dedo desplazan la página; el mapa se mueve con Ctrl/⌘ + rueda o dos dedos.
    cooperativeGestures: true,
    attributionControl: { compact: false },
    locale: TEXTOS,
    dragRotate: false,
    pitchWithRotate: false,
  });
  mapa.touchZoomRotate.disableRotation();
  mapa.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');

  const marcadores = new Map<
    string,
    { pin: InstanceType<typeof maplibre.Marker>; popup: InstanceType<typeof maplibre.Popup> }
  >();
  mapa.on('load', () => {
    sucursales.forEach((s, i) => {
      const popup = new maplibre.Popup({
        offset: [0, alturaPin()],
        maxWidth: '320px',
        focusAfterOpen: false,
      }).setDOMContent(tarjeta(s));
      const pin = new maplibre.Marker({ element: marcador(s, i), anchor: 'bottom' })
        .setLngLat([s.lng, s.lat])
        .setPopup(popup)
        .addTo(mapa);
      // Al abrir la tarjeta, el mapa se recorre para que quepa completa sobre el marcador.
      popup.on('open', () =>
        mapa.easeTo({
          center: pin.getLngLat(),
          offset: [0, mapa.getContainer().clientHeight * 0.28],
          duration: reducir ? 0 : 500,
        }),
      );
      marcadores.set(s.id, { pin, popup });
    });
    contenedor.classList.add('mapa-listo');
    contenedor.closest('[data-mapa-seccion]')?.querySelector('[data-mapa-cargando]')?.remove();
  });

  // "Ver en el mapa" en las tarjetas de la página.
  document.querySelectorAll<HTMLButtonElement>('[data-ver-en-mapa]').forEach((b) =>
    b.addEventListener('click', () => {
      const elegido = marcadores.get(b.dataset.verEnMapa ?? '');
      if (!elegido) return;
      contenedor.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'center' });
      marcadores.forEach((o) => o.popup.isOpen() && o.popup.remove());
      const destino = { center: elegido.pin.getLngLat(), zoom: 15 };
      if (reducir) mapa.jumpTo(destino);
      else mapa.flyTo({ ...destino, duration: 1200 });
      mapa.once('moveend', () => {
        if (!elegido.popup.isOpen()) elegido.pin.togglePopup();
      });
    }),
  );
}

/* ---------- Arranque: cuando el mapa está por verse ---------- */
const contenedor = document.querySelector<HTMLElement>('[data-mapa]');
const fuente = document.getElementById('mapa-datos');
if (contenedor && fuente) {
  const sucursales = JSON.parse(fuente.textContent ?? '[]') as SucursalMapa[];
  const fallar = () => {
    const aviso = contenedor.closest('[data-mapa-seccion]')?.querySelector('[data-mapa-cargando]');
    if (aviso) aviso.textContent = 'No se pudo cargar el mapa. Usa “Cómo llegar” en cada sucursal.';
  };
  const arrancar = () => iniciar(contenedor, sucursales).catch(fallar);
  if (!('IntersectionObserver' in window)) void arrancar();
  else {
    const vigia = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        vigia.disconnect();
        void arrancar();
      },
      { rootMargin: '400px' },
    );
    vigia.observe(contenedor);
  }
}
