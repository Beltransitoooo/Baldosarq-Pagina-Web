/**
 * Visualizador de pisos.
 *
 * El piso se arma pieza por pieza en un <canvas> (piso.ts), a escala real, y se coloca en
 * un espacio 3D que se recorre en 360° (visor.ts y espacios.ts). Este archivo conecta los
 * controles de la página con el visor.
 */
import { NOMBRE_ESPACIO, type IdEscena } from './espacios';
import { esRectangular, pintarPiso, type Colocacion, type Direccion, type Junta } from './piso';
import type { ModeloVisualizador } from './tipos';
import { crearVisor, hayWebGL, type Acabado, type Visor } from './visor';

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

const CAPAS = `
  <div class="vz-divisor" data-vz-divisor hidden>
    <span class="vz-divisor__etiqueta vz-divisor__etiqueta--a" data-etiqueta-a></span>
    <span class="vz-divisor__etiqueta vz-divisor__etiqueta--b" data-etiqueta-b></span>
    <input class="vz-divisor__rango" type="range" min="5" max="95" value="50" aria-label="Divisor de la comparación">
    <span class="vz-divisor__linea" aria-hidden="true"><span class="vz-divisor__manija">⟷</span></span>
  </div>
  <p class="vz-escena__pista" aria-hidden="true"><span class="vz-escena__pista-icono">⟲</span> Arrastra para mirar alrededor · 360°</p>
  <div class="vz-giro" role="group" aria-label="Girar la vista">
    <button type="button" class="vz-giro__boton" data-vz-girar="1" aria-label="Girar a la izquierda">‹</button>
    <button type="button" class="vz-giro__boton vz-giro__boton--centro" data-vz-reiniciar aria-label="Volver a la vista inicial">360°</button>
    <button type="button" class="vz-giro__boton" data-vz-girar="-1" aria-label="Girar a la derecha">›</button>
  </div>
  <p class="vz-escena__etiqueta" data-vz-etiqueta aria-hidden="true"></p>
  <p class="vz-escena__aviso">Simulación ilustrativa · piezas tomadas de baldosarq.com (imágenes externas, propiedad de su titular)</p>`;

function iniciar(raiz: HTMLElement, modelos: ModeloVisualizador[], visor: Visor) {
  const $ = <T extends Element = HTMLElement>(selector: string, contexto: ParentNode = document) =>
    contexto.querySelector<T>(selector)!;
  const $$ = <T extends Element = HTMLElement>(selector: string, contexto: ParentNode = document) => [
    ...contexto.querySelectorAll<T>(selector),
  ];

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

  raiz.insertAdjacentHTML('beforeend', CAPAS);
  const cargando = $('[data-vz-cargando]', raiz);
  let medidas = { ancho: 0, fondo: 0 };

  function acabado(): Acabado {
    const nombre = (estado.modelo.acabados[estado.acabado] ?? '').toLowerCase();
    return ACABADOS.find(([clave]) => nombre.startsWith(clave))?.[1] ?? ACABADOS.at(-1)![1];
  }

  /* ---------- Textos y enlaces ---------- */
  const nombreEl = $('[data-vz-nombre]');
  const datosEl = $('[data-vz-datos]');
  // Copia corta del nombre sobre la escena: en celular la escena se queda fija y tapa el resumen.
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

  /* ---------- Render ---------- */
  let turno = 0;
  async function render({ espacio = false } = {}) {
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
      visor.ponerPiso(textura, acabado());
    } catch {
      if (!vigente()) return;
      cargando.textContent = 'No se pudieron cargar las piezas de este modelo.';
      cargando.hidden = false;
      return;
    }
    raiz.classList.remove('vz-cambiando');
    cargando.hidden = true;
  }

  /* ---------- Girar la vista ---------- */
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
    botonComparar.textContent = estado.comparando ? 'Dejar de comparar' : 'Comparar';
    divisor.hidden = ayuda.hidden = !estado.comparando;
    raiz.classList.toggle('vz-comparando', estado.comparando);
    // El lado A se queda con el piso actual; los cambios siguientes van al lado B.
    visor.comparar(estado.comparando);
    if (estado.comparando) {
      $('[data-etiqueta-a]', raiz).textContent = `A · ${describir().titulo}`;
      ponerDivisor(50);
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

  /** Avisa con un desvanecido si hay más modelos arriba o abajo de lo visible. */
  function marcarBordes() {
    const resto = lista.scrollHeight - lista.clientHeight - lista.scrollTop;
    lista.classList.toggle('hay-arriba', lista.scrollTop > 2);
    lista.classList.toggle('hay-abajo', resto > 2);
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
  botonLuz.addEventListener('click', () => {
    estado.noche = !estado.noche;
    botonLuz.setAttribute('aria-pressed', String(estado.noche));
    botonLuz.textContent = estado.noche ? 'Día' : 'Noche';
    raiz.classList.toggle('es-noche', estado.noche);
    visor.ponerNoche(estado.noche);
  });

  $('[data-vz-pantalla]').addEventListener('click', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void raiz.requestFullscreen?.();
  });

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
    }),
  );

  /* ---------- Inicio: modelo pedido en ?modelo= o el primero ---------- */
  const pedido = new URLSearchParams(location.search).get('modelo');
  const inicial = opciones.find((op) => op.value === pedido) ?? opciones[0]!;
  inicial.checked = true;
  estado.modelo = modelos.find((m) => m.slug === inicial.value) ?? modelos[0]!;
  if (pedido) mostrarEnLista(inicial.closest('label')!);
  prepararModelo();
  marcarColor();
  void render({ espacio: true });
}

/* ---------- Arranque ---------- */
const raiz = document.querySelector<HTMLElement>('[data-vz-escena]');
const fuente = document.getElementById('vz-datos');
if (raiz && fuente) {
  if (hayWebGL()) {
    const visor = crearVisor(raiz);
    iniciar(raiz, JSON.parse(fuente.textContent ?? '[]') as ModeloVisualizador[], visor);
  } else {
    raiz.querySelector('[data-vz-cargando]')!.textContent =
      'Tu navegador no puede mostrar la vista 3D. Prueba con una versión reciente de Chrome, Safari o Edge.';
  }
}
