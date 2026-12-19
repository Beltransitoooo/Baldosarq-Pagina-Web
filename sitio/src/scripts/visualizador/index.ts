/**
 * Visualizador de pisos.
 *
 * El piso se arma pieza por pieza en un <canvas> (piso.ts) y se pone en perspectiva con
 * CSS 3D. La cámara mira de frente a la pared del fondo: la pared coincide con el plano
 * de la pantalla y el piso es un plano a 90°. Los muebles (escenas.ts) se colocan con la
 * misma proyección, así que quedan apoyados en el piso.
 */
import { ARTE, ESCENAS, type IdEscena } from './escenas';
import {
  esRectangular,
  pintarPiso,
  type Colocacion,
  type Direccion,
  type Geometria,
  type Junta,
} from './piso';
import type { ModeloVisualizador } from './tipos';

/* ---------- Constantes ---------- */

const CAMARA = {
  anchoPared: 560, // cm de pared visibles a lo ancho
  ojo: 150, // altura de los ojos (cm)
  distancia: 520, // de la cámara a la pared (cm)
  base: 0.62, // dónde termina la pared, como fracción del alto de la escena
};

/** Intensidad del reflejo según el acabado (se compara con el inicio del nombre). */
const BRILLO: Record<string, number> = { brillante: 0.42, pulido: 0.42, satín: 0.2, semimate: 0.1 };
const MERMA = 1.1; // 10 % extra para cortes.
const ALTO_ZOCLO = 8; // cm
const TEXTO_COLOCACION: Record<Colocacion, string> = {
  recta: 'recta',
  '1/2': 'trabada a 1/2',
  '1/3': 'trabada a 1/3',
};

const CAPAS = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="vz-sombra-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>
  </defs></svg>
  <div class="vz-capa vz-pared" data-capa="pared"></div>
  <div class="vz-capa vz-piso" data-capa="piso"><canvas class="vz-piso__lienzo" data-lienzo="actual"></canvas></div>
  <div class="vz-capa vz-piso vz-piso--a" data-capa="piso-a" hidden><canvas class="vz-piso__lienzo" data-lienzo="fijo"></canvas></div>
  <div class="vz-capa vz-sombreado" data-capa="sombreado"></div>
  <div class="vz-capa vz-reflejos" data-capa="reflejos"></div>
  <div class="vz-capa vz-objetos" data-capa="objetos"></div>
  <div class="vz-capa vz-noche" data-capa="noche"></div>
  <div class="vz-divisor" data-vz-divisor hidden>
    <span class="vz-divisor__etiqueta vz-divisor__etiqueta--a" data-etiqueta-a></span>
    <span class="vz-divisor__etiqueta vz-divisor__etiqueta--b" data-etiqueta-b></span>
    <input class="vz-divisor__rango" type="range" min="5" max="95" value="50" aria-label="Divisor de la comparación">
    <span class="vz-divisor__linea" aria-hidden="true"><span class="vz-divisor__manija">⟷</span></span>
  </div>
  <p class="vz-escena__etiqueta" data-vz-etiqueta aria-hidden="true"></p>
  <p class="vz-escena__aviso">Simulación ilustrativa · piezas tomadas de baldosarq.com (imágenes externas, propiedad de su titular)</p>`;

function iniciar(raiz: HTMLElement, modelos: ModeloVisualizador[]) {
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  const capa = (nombre: string) => $(`[data-capa="${nombre}"]`, raiz);
  const lienzo = $<HTMLCanvasElement>('[data-lienzo="actual"]', raiz);
  const lienzoFijo = $<HTMLCanvasElement>('[data-lienzo="fijo"]', raiz);
  const cargando = $('[data-vz-cargando]', raiz);
  let geo!: Geometria;

  /* ---------- Proyección ---------- */
  function medir(): Geometria {
    const W = raiz.clientWidth;
    const H = raiz.clientHeight;
    const esc = W / CAMARA.anchoPared;
    const yb = H * CAMARA.base;
    const y0 = yb - CAMARA.ojo * esc;
    const P = CAMARA.distancia * esc;
    // Profundidad visible hasta el borde inferior (con margen).
    const k = (H - y0) / (yb - y0);
    const fondo = Math.min(CAMARA.distancia * 0.92, CAMARA.distancia * (1 - 1 / k) + 40);
    return { W, H, esc, yb, y0, P, fondo, ancho: CAMARA.anchoPared * 1.1 };
  }

  function proyectar(x: number, z: number, h: number) {
    const k = CAMARA.distancia / (CAMARA.distancia - z);
    return { X: geo.W / 2 + x * geo.esc * k, Y: geo.y0 + (geo.yb - h * geo.esc - geo.y0) * k, k };
  }

  /* ---------- Escena: pared, muebles, reflejos y luces ---------- */
  function caja(el: HTMLElement, X: number, Ybase: number, w: number, h: number) {
    Object.assign(el.style, {
      left: `${X - w / 2}px`,
      top: `${Ybase - h}px`,
      width: `${w}px`,
      height: `${h}px`,
    });
  }

  function brillo() {
    const acabado = (estado.modelo.acabados[estado.acabado] ?? '').toLowerCase();
    const clave = Object.keys(BRILLO).find((b) => acabado.startsWith(b));
    return clave ? BRILLO[clave]! : 0;
  }

  function armarEscena() {
    const escena = ESCENAS[estado.espacio];
    const pared = capa('pared');
    const objetos = capa('objetos');
    const reflejos = capa('reflejos');
    const noche = capa('noche');
    pared.innerHTML = objetos.innerHTML = reflejos.innerHTML = noche.innerHTML = '';
    pared.style.height = `${geo.yb}px`;
    pared.style.background = `linear-gradient(180deg, ${escena.pared[0]}, ${escena.pared[1]})`;

    const zoclo = document.createElement('div');
    zoclo.className = 'vz-zoclo';
    Object.assign(zoclo.style, {
      top: `${geo.yb - ALTO_ZOCLO * geo.esc}px`,
      height: `${ALTO_ZOCLO * geo.esc}px`,
    });
    pared.append(zoclo);

    for (const o of escena.enPared) {
      const el = document.createElement('div');
      el.className = 'vz-elemento';
      el.innerHTML = o.arte;
      caja(el, geo.W / 2 + o.x * geo.esc, geo.yb - o.h * geo.esc, o.w * geo.esc, o.alto * geo.esc);
      pared.append(el);
    }
    // Reflejo de la pared en pisos brillantes: espejo de la capa respecto a la línea del zoclo.
    const reflejoPared = pared.cloneNode(true) as HTMLElement;
    reflejoPared.className = 'vz-reflejo-pared';
    Object.assign(reflejoPared.style, { top: `${geo.yb}px`, height: `${geo.yb}px` });
    reflejos.append(reflejoPared);

    const luces = (escena.lucesPared ?? []).map((l) => ({ ...proyectar(l.x, 0, l.h), r: l.r }));
    // De atrás hacia adelante, para que lo cercano tape a lo lejano.
    for (const o of [...escena.objetos].sort((a, b) => a.z - b.z)) {
      const base = proyectar(o.x, o.z, o.elev ?? 0);
      const w = o.w * geo.esc * base.k;
      const h = o.h * geo.esc * base.k;
      if (!o.sinSombra) {
        const sombra = document.createElement('div');
        sombra.className = 'vz-sombra';
        caja(sombra, base.X, base.Y + 6 * geo.esc * base.k, w * 1.08, 14 * geo.esc * base.k);
        objetos.append(sombra);
      }
      const el = document.createElement('div');
      el.className = 'vz-elemento';
      el.innerHTML = ARTE[o.arte];
      caja(el, base.X, base.Y, w, h);
      objetos.append(el);
      if (!o.elev) {
        const reflejo = el.cloneNode(true) as HTMLElement;
        reflejo.className = 'vz-elemento vz-reflejo';
        reflejo.style.top = `${base.Y}px`;
        reflejos.append(reflejo);
      }
      if (o.luz) luces.push({ ...proyectar(o.x, o.z, o.luz.h), r: o.luz.r * base.k });
    }

    for (const l of luces) {
      const luz = document.createElement('span');
      luz.className = 'vz-luz';
      const d = l.r * 2 * geo.esc;
      caja(luz, l.X, l.Y + d / 2, d, d);
      noche.append(luz);
    }
    capa('sombreado').style.top = `${geo.yb}px`;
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
    const q = new URLSearchParams({ modelo: estado.modelo.slug, espacio: ESCENAS[estado.espacio].espacio });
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
  async function render({ escena = false } = {}) {
    const mio = ++turno;
    geo = medir();
    if (escena) armarEscena();
    raiz.style.setProperty('--vz-perspectiva', `${geo.P}px`);
    raiz.style.setProperty('--vz-fuga', `${geo.y0}px`);
    raiz.style.setProperty('--vz-base', `${geo.yb}px`);
    raiz.style.setProperty('--vz-brillo', String(brillo()));
    raiz.classList.toggle('es-noche', estado.noche);
    actualizarTextos();
    if (!reducir) lienzo.classList.add('cambiando');
    // Se dibuja fuera de pantalla y se copia al final, para no mostrar un piso a medias.
    const temporal = document.createElement('canvas');
    const vigente = () => mio === turno; // si llega otro cambio, este dibujo ya no sirve
    try {
      if (!(await pintarPiso(temporal, geo, estado, vigente))) return;
    } catch {
      if (!vigente()) return;
      cargando.textContent = 'No se pudieron cargar las piezas de este modelo.';
      cargando.hidden = false;
      return;
    }
    if (!vigente()) return; // llegó otro cambio mientras cargaban las imágenes
    lienzo.width = temporal.width;
    lienzo.height = temporal.height;
    lienzo.style.cssText = temporal.style.cssText;
    lienzo.getContext('2d')!.drawImage(temporal, 0, 0);
    lienzo.classList.remove('cambiando');
    cargando.hidden = true;
    if (estado.comparando) {
      const { width, height, left, top } = lienzo.style;
      Object.assign(lienzoFijo.style, { width, height, left, top });
    }
  }

  /* ---------- Comparar ---------- */
  const divisor = $('[data-vz-divisor]', raiz);
  const rango = $<HTMLInputElement>('input', divisor);
  const botonComparar = $('[data-vz-comparar]');
  const ayuda = $('[data-vz-ayuda]');

  const ponerDivisor = (valor: number) => {
    raiz.style.setProperty('--vz-divisor', `${valor}%`);
    rango.value = String(valor);
  };

  botonComparar.addEventListener('click', () => {
    estado.comparando = !estado.comparando;
    botonComparar.setAttribute('aria-pressed', String(estado.comparando));
    botonComparar.textContent = estado.comparando ? 'Dejar de comparar' : 'Comparar';
    capa('piso-a').hidden = divisor.hidden = ayuda.hidden = !estado.comparando;
    if (estado.comparando) {
      // El lado A se queda con el piso actual; los cambios siguientes van al lado B.
      lienzoFijo.width = lienzo.width;
      lienzoFijo.height = lienzo.height;
      lienzoFijo.style.cssText = lienzo.style.cssText;
      lienzoFijo.getContext('2d')!.drawImage(lienzo, 0, 0);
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
    void render({ escena: true });
  }
  opciones.forEach((op) => op.addEventListener('change', () => elegirModelo(op.value)));

  /* ---------- Controles ---------- */

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    switch (t.name) {
      case 'vz-espacio':
        estado.espacio = t.value as IdEscena;
        void render({ escena: true });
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
        void render();
        break;
    }
  });

  const botonLuz = $('[data-vz-luz]');
  botonLuz.addEventListener('click', () => {
    estado.noche = !estado.noche;
    botonLuz.setAttribute('aria-pressed', String(estado.noche));
    botonLuz.textContent = estado.noche ? 'Día' : 'Noche';
    raiz.classList.toggle('es-noche', estado.noche);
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

  // Al cambiar el tamaño (girar el celular, pantalla completa) se vuelve a dibujar todo.
  let espera: number | undefined;
  new ResizeObserver(() => {
    clearTimeout(espera);
    espera = window.setTimeout(() => void render({ escena: true }), 120);
  }).observe(raiz);

  /* ---------- Inicio: modelo pedido en ?modelo= o el primero ---------- */
  const pedido = new URLSearchParams(location.search).get('modelo');
  const inicial = opciones.find((op) => op.value === pedido) ?? opciones[0]!;
  inicial.checked = true;
  estado.modelo = modelos.find((m) => m.slug === inicial.value) ?? modelos[0]!;
  if (pedido) mostrarEnLista(inicial.closest('label')!);
  prepararModelo();
  marcarColor();
  void render({ escena: true });
}

/* ---------- Arranque ---------- */
const raiz = document.querySelector<HTMLElement>('[data-vz-escena]');
const fuente = document.getElementById('vz-datos');
if (raiz && fuente) iniciar(raiz, JSON.parse(fuente.textContent ?? '[]') as ModeloVisualizador[]);
