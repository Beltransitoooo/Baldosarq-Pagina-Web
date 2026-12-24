/**
 * Visualizador de pisos.
 *
 * El piso se arma pieza por pieza en un <canvas> (piso.ts), a escala real, y se coloca en
 * un espacio 3D que se recorre en 360° (visor.ts y espacios.ts). Este archivo conecta los
 * controles de la página con el visor: pestañas, catálogo, ajustes, herramientas de la
 * escena, pantalla completa, foto y enlace para compartir.
 *
 * La combinación elegida queda en la dirección de la página (?modelo=…&espacio=…), así se
 * puede compartir y abrir tal cual.
 */
import { NOMBRE_ESPACIO, type IdEscena } from './espacios';
import { esRectangular, pintarPiso, type Colocacion, type Direccion, type Junta } from './piso';
import type { ModeloVisualizador } from './tipos';
import { crearVisor, haySensorOrientacion, hayWebGL, type Acabado, type Visor } from './visor';

/* ---------- Constantes ---------- */

/** Cómo se ve cada acabado (se compara con el inicio del nombre, en minúsculas). */
const ACABADOS: [string, Acabado][] = [
  ['brillante', { reflejo: 1, aspereza: 0.08, desenfoque: 0.6 }],
  ['pulido', { reflejo: 1, aspereza: 0.08, desenfoque: 0.6 }],
  ['satín', { reflejo: 0.45, aspereza: 0.24, desenfoque: 2.8 }],
  ['semimate', { reflejo: 0.2, aspereza: 0.4, desenfoque: 4.5 }],
  ['mate estructurado', { reflejo: 0, aspereza: 0.78, desenfoque: 0 }],
  ['mate', { reflejo: 0, aspereza: 0.62, desenfoque: 0 }],
];
const MERMA = 1.1; // 10 % extra para cortes.
const TEXTO_COLOCACION: Record<Colocacion, string> = {
  recta: 'recta',
  '1/2': 'trabada a 1/2',
  '1/3': 'trabada a 1/3',
};
const ESPACIOS: IdEscena[] = ['sala', 'cocina', 'bano'];
const COLOCACIONES: Colocacion[] = ['recta', '1/2', '1/3'];
const DIRECCIONES: Direccion[] = ['ancho', 'largo'];
const JUNTAS: Junta[] = ['gris', 'clara', 'oscura'];

/** El divisor de la comparación se crea aquí: solo existe con JavaScript. */
const DIVISOR = `
  <div class="vz-divisor" data-vz-divisor hidden>
    <span class="vz-divisor__etiqueta vz-divisor__etiqueta--a" data-etiqueta-a></span>
    <span class="vz-divisor__etiqueta vz-divisor__etiqueta--b" data-etiqueta-b></span>
    <input class="vz-divisor__rango" type="range" min="5" max="95" value="50" aria-label="Divisor de la comparación">
    <span class="vz-divisor__linea" aria-hidden="true"><span class="vz-divisor__manija"></span></span>
  </div>`;

const minusculas = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

function iniciar(raiz: HTMLElement, modelos: ModeloVisualizador[], visor: Visor, herramientas: Herramientas) {
  const $ = <T extends Element = HTMLElement>(selector: string, contexto: ParentNode = document) =>
    contexto.querySelector<T>(selector)!;
  const $$ = <T extends Element = HTMLElement>(selector: string, contexto: ParentNode = document) => [
    ...contexto.querySelectorAll<T>(selector),
  ];
  const marco = $('[data-vz]');

  /* ---------- Estado ---------- */
  const estado = {
    modelo: modelos[0]!,
    variante: 0,
    acabado: 0,
    espacio: 'sala' as IdEscena,
    colocacion: 'recta' as Colocacion,
    direccion: 'ancho' as Direccion,
    junta: 'gris' as Junta,
    noche: false,
    comparando: false,
  };

  raiz.insertAdjacentHTML('beforeend', DIVISOR);
  const cargando = $('[data-vz-cargando]', raiz);
  const textoCargando = $('[data-vz-cargando-texto]', raiz);
  let medidas = { ancho: 0, fondo: 0 };

  function acabado(): Acabado {
    const nombre = (estado.modelo.acabados[estado.acabado] ?? '').toLowerCase();
    return ACABADOS.find(([clave]) => nombre.startsWith(clave))?.[1] ?? ACABADOS.at(-1)![1];
  }

  /* ---------- Aviso flotante (foto guardada, enlace copiado…) ---------- */
  const mensaje = $('[data-vz-mensaje]', raiz);
  let temporizador = 0;
  function avisar(texto: string) {
    mensaje.textContent = texto;
    mensaje.classList.add('visible');
    clearTimeout(temporizador);
    temporizador = window.setTimeout(() => mensaje.classList.remove('visible'), 2600);
  }

  /* ---------- Textos y enlaces ---------- */
  const nombreEl = $('[data-vz-nombre]');
  const datosEl = $('[data-vz-datos]');
  const etiquetaEl = $('[data-vz-etiqueta]', raiz);
  const cotizarEl = $<HTMLAnchorElement>('[data-vz-cotizar]');
  const fichaEl = $<HTMLAnchorElement>('[data-vz-ficha]');

  function describir() {
    const m = estado.modelo;
    const variante = m.variantes[estado.variante]!.nombre;
    const detalle = [
      m.formato,
      m.acabados[estado.acabado],
      `colocación ${TEXTO_COLOCACION[estado.colocacion]}`,
      esRectangular(m) ? (estado.direccion === 'ancho' ? 'a lo ancho' : 'a lo largo') : null,
      `junta ${estado.junta}`,
    ]
      .filter(Boolean)
      .join(' · ');
    return { titulo: `${m.marca} ${m.base}${m.variantes.length > 1 ? ` ${variante}` : ''}`, detalle };
  }

  /** Dirección de la página con la combinación actual (para compartir y para volver). */
  function enlaceActual() {
    const m = estado.modelo;
    const q = new URLSearchParams({ modelo: m.slug });
    if (m.variantes.length > 1) q.set('color', minusculas(m.variantes[estado.variante]!.nombre));
    if (estado.acabado > 0) q.set('acabado', String(estado.acabado));
    if (estado.espacio !== 'sala') q.set('espacio', estado.espacio);
    if (estado.colocacion !== 'recta') q.set('colocacion', estado.colocacion);
    if (estado.direccion !== 'ancho' && esRectangular(m)) q.set('direccion', estado.direccion);
    if (estado.junta !== 'gris') q.set('junta', estado.junta);
    if (estado.noche) q.set('noche', '1');
    return `${location.origin}${location.pathname}?${q}`;
  }

  function actualizarTextos() {
    const { titulo, detalle } = describir();
    nombreEl.textContent = titulo;
    datosEl.textContent = detalle;
    const m = estado.modelo;
    const color = m.variantes.length > 1 ? ` ${m.variantes[estado.variante]!.nombre}` : '';
    etiquetaEl.textContent = `${m.base}${color} · ${m.formato}`;
    fichaEl.href = `/pisos-y-azulejos/${estado.modelo.slug}/`;
    const m2 = calcular();
    const q = new URLSearchParams({ modelo: estado.modelo.slug, espacio: NOMBRE_ESPACIO[estado.espacio] });
    if (m2) q.set('m2', m2.toFixed(2));
    q.set('nota', `Desde el visualizador: ${titulo} · ${detalle}`);
    cotizarEl.href = `/cotizar/?${q}`;
    $('[data-etiqueta-b]', raiz).textContent = `B · ${titulo}`;
    // La dirección de la página sigue a la combinación, sin llenar el historial.
    history.replaceState(history.state, '', enlaceActual());
  }

  /** Crea los botones de color o acabado del modelo; el grupo se oculta si solo hay uno. */
  function botonesDinamicos(contenedor: HTMLElement, nombre: string, valores: string[], actual: number) {
    contenedor.replaceChildren(
      ...valores.map((texto, i) => {
        const opcion = document.createElement('label');
        opcion.className = 'segmento__opcion';
        const input = Object.assign(document.createElement('input'), {
          type: 'radio',
          name: nombre,
          value: String(i),
          checked: i === actual,
        });
        const span = document.createElement('span');
        span.textContent = texto;
        opcion.append(input, span);
        return opcion;
      }),
    );
    contenedor.closest('fieldset')!.hidden = valores.length < 2;
  }

  function prepararModelo() {
    const m = estado.modelo;
    botonesDinamicos(
      $('[data-vz-variantes]'),
      'vz-variante',
      m.variantes.map((v) => v.nombre),
      estado.variante,
    );
    botonesDinamicos($('[data-vz-acabados]'), 'vz-acabado', m.acabados, estado.acabado);
    $('[data-solo-rectangular]').hidden = !esRectangular(m);
  }

  /** Marca en los radios lo que dice el estado (al abrir un enlace compartido). */
  function marcarControles() {
    const marcar = (nombre: string, valor: string) => {
      const input = $$<HTMLInputElement>(`input[name="${nombre}"]`).find((i) => i.value === valor);
      if (input) input.checked = true;
    };
    marcar('vz-espacio', estado.espacio);
    marcar('vz-colocacion', estado.colocacion);
    marcar('vz-direccion', estado.direccion);
    marcar('vz-junta', estado.junta);
  }

  /* ---------- Render ---------- */
  let turno = 0;
  async function render({ espacio = false, revelar = true } = {}) {
    const mio = ++turno;
    if (espacio) medidas = visor.ponerEspacio(estado.espacio);
    raiz.classList.toggle('es-noche', estado.noche);
    actualizarTextos();
    raiz.classList.add('vz-cambiando');
    const lado = visor.ladoTextura();
    const vigente = () => mio === turno; // si llega otro cambio, este dibujo ya no sirve
    try {
      const textura = await pintarPiso(
        { ...medidas, resolucion: lado / Math.max(medidas.ancho, medidas.fondo) },
        estado,
        vigente,
      );
      if (!textura || !vigente()) return;
      // Al cambiar de cuarto el piso aparece completo; al cambiar de piso, se extiende.
      await visor.ponerPiso(textura, acabado(), { revelar: revelar && !espacio });
      await visor.listo();
      if (!vigente()) return;
    } catch {
      if (!vigente()) return;
      textoCargando.textContent = 'No se pudieron cargar las piezas de este modelo.';
      cargando.hidden = false;
      return;
    }
    raiz.classList.remove('vz-cambiando');
    if (!cargando.hidden) {
      cargando.hidden = true;
      raiz.classList.add('vz-listo');
    }
  }

  /* ---------- Pestañas del panel ---------- */
  const pestanas = $$<HTMLButtonElement>('[role="tab"]');
  function abrirPestana(boton: HTMLButtonElement, foco = false) {
    for (const p of pestanas) {
      const activa = p === boton;
      p.setAttribute('aria-selected', String(activa));
      p.tabIndex = activa ? 0 : -1;
      document.getElementById(p.getAttribute('aria-controls')!)!.hidden = !activa;
    }
    if (foco) boton.focus();
  }
  pestanas.forEach((p, i) => {
    p.addEventListener('click', () => abrirPestana(p));
    p.addEventListener('keydown', (e) => {
      const salto = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (salto === undefined) return;
      e.preventDefault();
      abrirPestana(pestanas[(i + salto + pestanas.length) % pestanas.length]!, true);
    });
  });

  /* ---------- Girar la vista y brújula ---------- */
  $$<HTMLButtonElement>('[data-vz-girar]', raiz).forEach((b) =>
    b.addEventListener('click', () => visor.girar(Number(b.dataset.vzGirar) * (Math.PI / 4))),
  );
  $('[data-vz-reiniciar]', raiz).addEventListener('click', () => visor.reiniciar());

  /* ---------- Comparar ---------- */
  const divisor = $('[data-vz-divisor]', raiz);
  const rango = $<HTMLInputElement>('input', divisor);
  const botonComparar = $('[data-vz-comparar]');
  const ayuda = $('[data-vz-ayuda]');

  const ponerDivisor = (valor: number) => {
    raiz.style.setProperty('--vz-divisor', `${valor}%`);
    rango.value = String(valor);
    visor.ponerDivisor(valor / 100);
  };

  botonComparar.addEventListener('click', () => {
    estado.comparando = !estado.comparando;
    botonComparar.setAttribute('aria-pressed', String(estado.comparando));
    divisor.hidden = ayuda.hidden = !estado.comparando;
    raiz.classList.toggle('vz-comparando', estado.comparando);
    // El lado A se queda con el piso actual; los cambios siguientes van al lado B.
    visor.comparar(estado.comparando);
    if (estado.comparando) {
      $('[data-etiqueta-a]', raiz).textContent = `A · ${describir().titulo}`;
      ponerDivisor(50);
      avisar('Elige otro piso para el lado derecho');
    }
  });
  rango.addEventListener('input', () => ponerDivisor(Number(rango.value)));
  divisor.addEventListener('pointerdown', (inicio) => {
    const mover = (e: PointerEvent) => {
      const r = raiz.getBoundingClientRect();
      ponerDivisor(Math.min(95, Math.max(5, ((e.clientX - r.left) / r.width) * 100)));
    };
    mover(inicio);
    divisor.setPointerCapture(inicio.pointerId);
    divisor.addEventListener('pointermove', mover);
    divisor.addEventListener('pointerup', () => divisor.removeEventListener('pointermove', mover), {
      once: true,
    });
  });

  /* ---------- Calculadora ---------- */
  const calc = $<HTMLFormElement>('[data-vz-calc]');
  const resultado = $('[data-vz-resultado]');
  const campoCalc = (nombre: string) => calc.elements.namedItem(nombre) as HTMLInputElement;

  /** Muestra m² y piezas aproximadas; devuelve los m² (0 si faltan medidas). */
  function calcular(): number {
    const largo = Number.parseFloat(campoCalc('largo').value);
    const ancho = Number.parseFloat(campoCalc('ancho').value);
    if (!(largo > 0 && ancho > 0)) {
      resultado.textContent = 'Escribe las medidas de tu espacio.';
      return 0;
    }
    const [a, b] = estado.modelo.medida;
    const m2 = largo * ancho;
    const piezas = Math.ceil((m2 * MERMA) / ((a * b) / 10000));
    const fuerte = (texto: string) => Object.assign(document.createElement('strong'), { textContent: texto });
    const nota = Object.assign(document.createElement('span'), {
      textContent: 'Las piezas por caja dependen del modelo: confírmalo en sucursal.',
    });
    resultado.replaceChildren(
      fuerte(`${m2.toFixed(2)} m²`),
      ' · aprox. ',
      fuerte(`${piezas.toLocaleString('es-MX')} piezas`),
      ` de ${estado.modelo.formato}, con 10 % extra para cortes. `,
      nota,
    );
    return m2;
  }
  calc.addEventListener('input', actualizarTextos);
  calc.addEventListener('submit', (e) => e.preventDefault());

  /* ---------- Menú de modelos ---------- */
  const opciones = $$<HTMLInputElement>('input[name="piso"]');
  const lista = $('[data-vz-modelos]');
  const tarjetasModelo = $$<HTMLLabelElement>('.vz-modelo', lista);
  const cuenta = $('[data-vz-cuenta]');

  /** Desplaza solo la lista (no la página) para que la tarjeta quede a la vista. */
  function mostrarEnLista(tarjeta: HTMLElement) {
    const l = lista.getBoundingClientRect();
    const r = tarjeta.getBoundingClientRect();
    const margen = 8;
    if (r.top < l.top || r.bottom > l.bottom) lista.scrollTop += r.top - l.top - margen;
    if (r.left < l.left || r.right > l.right) lista.scrollLeft += r.left - l.left - margen;
  }

  /** Avisa con un desvanecido si hay más modelos en alguna dirección. */
  function marcarBordes() {
    const restoAbajo = lista.scrollHeight - lista.clientHeight - lista.scrollTop;
    const restoDerecha = lista.scrollWidth - lista.clientWidth - lista.scrollLeft;
    lista.classList.toggle('hay-arriba', lista.scrollTop > 2);
    lista.classList.toggle('hay-abajo', restoAbajo > 2);
    lista.classList.toggle('hay-izquierda', lista.scrollLeft > 2);
    lista.classList.toggle('hay-derecha', restoDerecha > 2);
  }
  lista.addEventListener('scroll', marcarBordes, { passive: true });
  new ResizeObserver(marcarBordes).observe(lista);

  /** Marca, en la tarjeta del modelo elegido, el punto del color que se ve en la escena. */
  function marcarColor() {
    const tarjeta = opciones.find((op) => op.checked)?.closest('label');
    tarjeta
      ?.querySelectorAll('.vz-modelo__color')
      .forEach((punto, i) => punto.classList.toggle('activo', i === estado.variante));
  }

  function elegirModelo(slug: string) {
    estado.modelo = modelos.find((m) => m.slug === slug) ?? modelos[0]!;
    estado.variante = 0;
    estado.acabado = 0;
    prepararModelo();
    marcarColor();
    void render();
  }
  opciones.forEach((op) => op.addEventListener('change', () => elegirModelo(op.value)));

  /* ---------- Controles ---------- */
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    switch (t.name) {
      case 'vz-espacio':
        estado.espacio = t.value as IdEscena;
        void render({ espacio: true });
        break;
      case 'vz-colocacion':
        estado.colocacion = t.value as Colocacion;
        void render();
        break;
      case 'vz-direccion':
        estado.direccion = t.value as Direccion;
        void render();
        break;
      case 'vz-junta':
        estado.junta = t.value as Junta;
        void render();
        break;
      case 'vz-variante':
        estado.variante = Number(t.value);
        marcarColor();
        void render();
        break;
      case 'vz-acabado':
        estado.acabado = Number(t.value);
        actualizarTextos();
        visor.ponerAcabado(acabado());
        break;
    }
  });

  const botonLuz = $('[data-vz-luz]');
  function ponerNoche(valor: boolean) {
    estado.noche = valor;
    botonLuz.setAttribute('aria-pressed', String(valor));
    botonLuz.setAttribute('aria-label', valor ? 'Ver de día' : 'Ver de noche');
    raiz.classList.toggle('es-noche', valor);
    visor.ponerNoche(valor);
    actualizarTextos();
  }
  botonLuz.addEventListener('click', () => ponerNoche(!estado.noche));

  /* ---------- Recorrido y giroscopio ---------- */
  const botonRecorrido = $('[data-vz-recorrido]');
  herramientas.alInteractuar = () => botonRecorrido.setAttribute('aria-pressed', 'false');
  botonRecorrido.addEventListener('click', () => {
    const activo = botonRecorrido.getAttribute('aria-pressed') !== 'true';
    const quedo = visor.ponerRecorrido(activo);
    botonRecorrido.setAttribute('aria-pressed', String(quedo));
    if (quedo) {
      void visor.ponerGiroscopio(false);
      botonGiro.setAttribute('aria-pressed', 'false');
    }
  });

  const botonGiro = $<HTMLButtonElement>('[data-vz-giroscopio]');
  if (haySensorOrientacion()) {
    botonGiro.hidden = false;
    botonGiro.addEventListener('click', async () => {
      const activo = botonGiro.getAttribute('aria-pressed') !== 'true';
      const quedo = await visor.ponerGiroscopio(activo);
      botonGiro.setAttribute('aria-pressed', String(quedo));
      if (quedo) {
        botonRecorrido.setAttribute('aria-pressed', 'false');
        avisar('Mueve el teléfono para mirar alrededor');
      } else if (activo) avisar('Tu teléfono no dio permiso para usar el movimiento');
    });
  }

  /* ---------- Pantalla completa ---------- */
  // Se usa la de la página cuando el navegador la tiene; en iPhone (que no la permite para
  // estos elementos) el visualizador ocupa la pantalla con CSS.
  const botonPantalla = $('[data-vz-pantalla]');
  function ponerInmersivo(valor: boolean) {
    marco.classList.toggle('vz-inmersivo', valor);
    document.documentElement.classList.toggle('vz-bloqueo', valor);
    botonPantalla.setAttribute('aria-pressed', String(valor));
    botonPantalla.setAttribute('aria-label', valor ? 'Salir de pantalla completa' : 'Pantalla completa');
    visor.ponerInmersivo(valor);
  }
  botonPantalla.addEventListener('click', async () => {
    const activo = !marco.classList.contains('vz-inmersivo');
    if (!activo) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      ponerInmersivo(false);
      return;
    }
    ponerInmersivo(true);
    if (marco.requestFullscreen) await marco.requestFullscreen().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && marco.classList.contains('vz-inmersivo')) ponerInmersivo(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && marco.classList.contains('vz-inmersivo') && !document.fullscreenElement)
      ponerInmersivo(false);
  });

  /* ---------- Foto y enlace ---------- */
  /** La vista actual con una franja de marca abajo: modelo, ajustes y aviso de simulación. */
  function componerFoto(): HTMLCanvasElement {
    const escena = visor.capturar();
    const w = escena.width;
    const franja = Math.round(Math.max(64, w * 0.07));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = escena.height + franja;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(escena, 0, 0);
    ctx.fillStyle = '#1c1b19';
    ctx.fillRect(0, escena.height, w, franja);
    const { titulo, detalle } = describir();
    const pad = franja * 0.35;
    const base = escena.height + franja / 2;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5cf3a';
    ctx.font = `800 ${Math.round(franja * 0.3)}px Urbanist, system-ui, sans-serif`;
    ctx.fillText('Baldosarq', pad, base - franja * 0.16);
    const anchoMarca = ctx.measureText('Baldosarq  ').width;
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(franja * 0.26)}px Urbanist, system-ui, sans-serif`;
    ctx.fillText(titulo, pad + anchoMarca, base - franja * 0.16);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `400 ${Math.round(franja * 0.2)}px "Open Sans", system-ui, sans-serif`;
    ctx.fillText(`${NOMBRE_ESPACIO[estado.espacio]} · ${detalle}`, pad, base + franja * 0.2);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `400 ${Math.round(franja * 0.17)}px "Open Sans", system-ui, sans-serif`;
    ctx.fillText('Simulación ilustrativa', w - pad, base + franja * 0.2);
    return c;
  }

  const puedeCompartir = (datos: ShareData) => !!navigator.canShare?.(datos);
  // En celular la hoja de compartir permite mandarla por WhatsApp o guardarla en Fotos;
  // en computadora se descarga directo.
  const esTactil = matchMedia('(pointer: coarse)').matches;

  $('[data-vz-foto]').addEventListener('click', async () => {
    const c = componerFoto();
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
    if (!blob) return;
    const nombre = `baldosarq-${estado.modelo.slug}-${estado.espacio}.jpg`;
    const archivo = new File([blob], nombre, { type: 'image/jpeg' });
    const datos = {
      files: [archivo],
      title: describir().titulo,
      text: 'Así se ve en el visualizador de Baldosarq',
    };
    if (esTactil && puedeCompartir(datos)) {
      await navigator.share(datos).catch(() => {});
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    avisar('Foto guardada en tus descargas');
  });

  $('[data-vz-compartir]').addEventListener('click', async () => {
    const url = enlaceActual();
    const datos = { title: describir().titulo, text: 'Mira este piso en el visualizador de Baldosarq', url };
    if (puedeCompartir(datos)) {
      await navigator.share(datos).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      avisar('Enlace copiado: ábrelo y verás esta misma combinación');
    } catch {
      avisar('No se pudo copiar el enlace');
    }
  });

  /* ---------- Filtros del catálogo ---------- */
  const chips = $$<HTMLButtonElement>('[data-filtro-viz]');
  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      const elegida = chip.dataset.filtroViz;
      chips.forEach((c) => {
        c.classList.toggle('activo', c === chip);
        c.setAttribute('aria-pressed', String(c === chip));
      });
      tarjetasModelo.forEach((l) => (l.hidden = !!elegida && l.dataset.apariencia !== elegida));
      const visibles = tarjetasModelo.filter((l) => !l.hidden).length;
      cuenta.textContent = `${visibles} ${visibles === 1 ? 'modelo' : 'modelos'}`;
      // La lista vuelve al inicio; si el modelo elegido sigue visible, se muestra ese.
      lista.scrollTo({ top: 0, left: 0 });
      const elegido = opciones.find((op) => op.checked)?.closest('label');
      if (elegido && !elegido.hidden) mostrarEnLista(elegido);
      marcarBordes();
    }),
  );

  /* ---------- Inicio: combinación de la dirección (?modelo=…) o la primera ---------- */
  const q = new URLSearchParams(location.search);
  const inicial = opciones.find((op) => op.value === q.get('modelo')) ?? opciones[0]!;
  inicial.checked = true;
  estado.modelo = modelos.find((m) => m.slug === inicial.value) ?? modelos[0]!;
  const color = q.get('color');
  if (color) {
    const i = estado.modelo.variantes.findIndex((v) => minusculas(v.nombre) === minusculas(color));
    if (i >= 0) estado.variante = i;
  }
  const acabadoPedido = Number(q.get('acabado'));
  if (acabadoPedido > 0 && acabadoPedido < estado.modelo.acabados.length) estado.acabado = acabadoPedido;
  const elegir = <T extends string>(valor: string | null, permitidos: readonly T[], porOmision: T) =>
    permitidos.includes(valor as T) ? (valor as T) : porOmision;
  estado.espacio = elegir(q.get('espacio'), ESPACIOS, 'sala');
  estado.colocacion = elegir(q.get('colocacion'), COLOCACIONES, 'recta');
  estado.direccion = elegir(q.get('direccion'), DIRECCIONES, 'ancho');
  estado.junta = elegir(q.get('junta'), JUNTAS, 'gris');
  marcarControles();
  if (q.has('modelo')) mostrarEnLista(inicial.closest('label')!);
  prepararModelo();
  marcarColor();
  marcarBordes();
  void render({ espacio: true });
  if (q.get('noche') === '1') ponerNoche(true);
}

/** Lo que el visor avisa a la página (se conecta después de crear los controles). */
interface Herramientas {
  alInteractuar: () => void;
}

/* ---------- Arranque ---------- */
const raiz = document.querySelector<HTMLElement>('[data-vz-escena]');
const fuente = document.getElementById('vz-datos');
if (raiz && fuente) {
  if (hayWebGL()) {
    const herramientas: Herramientas = { alInteractuar: () => {} };
    const brujula = raiz.querySelector<HTMLElement>('[data-vz-brujula]');
    const visor = crearVisor(raiz, {
      alInteractuar: () => herramientas.alInteractuar(),
      // La aguja de la brújula apunta hacia la vista inicial.
      alDibujar: ({ yaw, inicial }) => brujula?.style.setProperty('--vz-giro', `${yaw - inicial}rad`),
    });
    iniciar(raiz, JSON.parse(fuente.textContent ?? '[]') as ModeloVisualizador[], visor, herramientas);
  } else {
    raiz.querySelector('[data-vz-cargando-texto]')!.textContent =
      'Tu navegador no puede mostrar la vista 3D. Prueba con una versión reciente de Chrome, Safari o Edge.';
  }
}
