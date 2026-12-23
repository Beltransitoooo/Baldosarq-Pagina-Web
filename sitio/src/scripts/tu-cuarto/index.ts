/**
 * «Pruébalo en tu cuarto»: foto, esquinas, pincel y ajustes del piso. El dibujo está en
 * lienzo.ts; el piso pieza por pieza lo arma el mismo generador del visualizador 3D.
 */
import { esRectangular, pintarPiso, type Colocacion, type Direccion, type Junta } from '../visualizador/piso';
import type { ModeloVisualizador } from '../visualizador/tipos';
import {
  alcanceAlFrente,
  crearLienzo,
  esConvexo,
  hayWebGL2,
  type Esquinas,
  type Lienzo,
  type Punto,
} from './lienzo';

interface Ejemplo {
  url: string;
  esquinas: Esquinas;
  medidas: { ancho: number; fondo: number };
  recuperar: Punto[][];
}

/** Lado mayor con que se trabaja la foto (más grande no se nota y pesa en el teléfono). */
const LADO_FOTO = 2048;
/** Lado mayor de la máscara del pincel. */
const LADO_MASCARA = 1024;
/** Esquinas iniciales para una foto nueva: un trapecio en la mitad de abajo. */
const ESQUINAS_INICIALES: Esquinas = [
  [0.18, 0.55],
  [0.82, 0.55],
  [0.96, 0.9],
  [0.04, 0.9],
];
/** Densidad máxima del piso pintado, en píxeles por centímetro. */
const RESOLUCION_MAXIMA = 3;

function iniciar(raiz: HTMLElement, modelos: ModeloVisualizador[]) {
  const $ = <T extends Element = HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...raiz.querySelectorAll<T>(s)];

  if (!hayWebGL2()) {
    $('[data-tc-sin-webgl]').hidden = false;
    $('[data-tc-inicio]').hidden = true;
    return;
  }

  const ejemplo = JSON.parse(raiz.dataset.ejemplo ?? 'null') as Ejemplo;
  const inicio = $('[data-tc-inicio]');
  const trabajo = $('[data-tc-trabajo]');
  const marco = $('[data-tc-marco]');
  const escena = $('[data-tc-escena]');
  const canvas = $<HTMLCanvasElement>('[data-tc-lienzo]');
  const poligono = $<SVGPolygonElement>('[data-tc-poligono]');
  const manijas = $$<HTMLButtonElement>('[data-tc-esquina]');
  const cursor = $('[data-tc-cursor]');
  const error = $('[data-tc-error]');
  const lienzo: Lienzo = crearLienzo(canvas);

  const estado = {
    modelo: modelos.find((m) => m.slug === raiz.dataset.inicial) ?? modelos[0]!,
    variante: 0,
    colocacion: 'recta' as Colocacion,
    direccion: 'ancho' as Direccion,
    junta: 'gris' as Junta,
    ancho: 4,
    fondo: 4,
    esquinas: ESQUINAS_INICIALES.map((p) => [...p]) as Esquinas,
    modo: 'esquinas' as 'esquinas' | 'pincel',
    pincel: 'recuperar' as 'recuperar' | 'borrar',
    tamano: 40,
    hayFoto: false,
    /** Hasta qué «fondo» está pintado el piso actual (1 = la zona marcada). */
    alcancePintado: 0,
  };

  const mascara = document.createElement('canvas');
  const ctxMascara = mascara.getContext('2d')!;

  // ---------- Dibujo (agrupado en un cuadro de animación) ----------
  let pendiente = false;
  function pedirDibujo() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      lienzo.dibujar();
    });
  }

  // ---------- Piso ----------
  let turno = 0;
  async function pintar() {
    if (!estado.hayFoto) return;
    const mio = ++turno;
    // Se pinta un poco más de lo que se ve, para no repintar con cada ajuste de esquinas.
    const alcance = Math.ceil(alcanceAlFrente(estado.esquinas) * 2 + 0.5) / 2;
    const anchoCm = estado.ancho * 100;
    const fondoCm = estado.fondo * 100 * alcance;
    const resolucion = Math.min(RESOLUCION_MAXIMA, lienzo.maximoTextura / Math.max(anchoCm, fondoCm));
    const piso = await pintarPiso(
      { ancho: anchoCm, fondo: fondoCm, resolucion },
      {
        modelo: estado.modelo,
        variante: estado.variante,
        colocacion: estado.colocacion,
        direccion: estado.direccion,
        junta: estado.junta,
      },
      () => mio === turno,
    );
    if (!piso || mio !== turno) return;
    estado.alcancePintado = alcance;
    lienzo.ponerPiso(piso.color, alcance - 1);
    pedirDibujo();
  }

  // ---------- Escena: tamaño, esquinas y guía ----------
  let foto: HTMLCanvasElement | null = null;

  function acomodar() {
    if (!foto) return;
    const disponible = marco.clientWidth - 44;
    const altoMax = Math.max(260, window.innerHeight * (window.innerWidth >= 1060 ? 0.72 : 0.62));
    const proporcion = foto.width / foto.height;
    const ancho = Math.min(disponible, altoMax * proporcion);
    const alto = ancho / proporcion;
    escena.style.width = `${ancho}px`;
    escena.style.height = `${alto}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.medir(Math.round(ancho * dpr), Math.round(alto * dpr));
    pedirDibujo();
  }

  function mostrarEsquinas() {
    estado.esquinas.forEach(([x, y], i) => {
      manijas[i]!.style.left = `${x * 100}%`;
      manijas[i]!.style.top = `${y * 100}%`;
    });
    poligono.setAttribute('points', estado.esquinas.map(([x, y]) => `${x},${y}`).join(' '));
  }

  /** Cuánto pueden salir las esquinas fuera de la foto (lo que mide el margen del marco). */
  function limites() {
    const r = escena.getBoundingClientRect();
    return { x: 22 / r.width, y: 22 / r.height };
  }

  function moverEsquina(i: number, punto: Punto) {
    const l = limites();
    const nuevo: Punto = [
      Math.min(1 + l.x, Math.max(-l.x, punto[0])),
      Math.min(1 + l.y, Math.max(-l.y, punto[1])),
    ];
    const prueba = estado.esquinas.map((p, j) => (j === i ? nuevo : p)) as Esquinas;
    if (!esConvexo(prueba)) return;
    estado.esquinas = prueba;
    mostrarEsquinas();
    lienzo.ponerEsquinas(estado.esquinas);
    pedirDibujo();
    // Si el piso visible pasa de lo pintado, se repinta con más fondo.
    if (alcanceAlFrente(estado.esquinas) > estado.alcancePintado) pintarDiferido();
  }

  let espera: ReturnType<typeof setTimeout> | undefined;
  function pintarDiferido() {
    clearTimeout(espera);
    espera = setTimeout(pintar, 120);
  }

  const puntoEn = (evento: PointerEvent): Punto => {
    const r = escena.getBoundingClientRect();
    return [(evento.clientX - r.left) / r.width, (evento.clientY - r.top) / r.height];
  };

  manijas.forEach((manija, i) => {
    manija.addEventListener('pointerdown', (evento) => {
      if (estado.modo !== 'esquinas') return;
      evento.preventDefault();
      manija.setPointerCapture(evento.pointerId);
      manija.classList.add('arrastrando');
    });
    manija.addEventListener('pointermove', (evento) => {
      if (manija.hasPointerCapture(evento.pointerId)) moverEsquina(i, puntoEn(evento));
    });
    const soltar = () => manija.classList.remove('arrastrando');
    manija.addEventListener('pointerup', soltar);
    manija.addEventListener('pointercancel', soltar);
    manija.addEventListener('keydown', (evento) => {
      const paso = evento.shiftKey ? 0.02 : 0.005;
      const d: Record<string, Punto> = {
        ArrowLeft: [-paso, 0],
        ArrowRight: [paso, 0],
        ArrowUp: [0, -paso],
        ArrowDown: [0, paso],
      };
      const delta = d[evento.key];
      if (!delta) return;
      evento.preventDefault();
      const [x, y] = estado.esquinas[i]!;
      moverEsquina(i, [x + delta[0], y + delta[1]]);
    });
  });

  // ---------- Pincel ----------
  let trazo: Punto | null = null;
  let mascaraPendiente = false;
  function subirMascara() {
    if (mascaraPendiente) return;
    mascaraPendiente = true;
    requestAnimationFrame(() => {
      mascaraPendiente = false;
      lienzo.actualizarMascara(mascara);
      lienzo.dibujar();
    });
  }

  function pintarTrazo(desde: Punto, hasta: Punto) {
    const radio = (estado.tamano / escena.getBoundingClientRect().width) * mascara.width;
    ctxMascara.globalCompositeOperation = estado.pincel === 'recuperar' ? 'source-over' : 'destination-out';
    ctxMascara.strokeStyle = '#fff';
    ctxMascara.lineCap = 'round';
    ctxMascara.lineJoin = 'round';
    ctxMascara.lineWidth = radio;
    ctxMascara.beginPath();
    ctxMascara.moveTo(desde[0] * mascara.width, desde[1] * mascara.height);
    ctxMascara.lineTo(hasta[0] * mascara.width + 0.01, hasta[1] * mascara.height);
    ctxMascara.stroke();
    subirMascara();
  }

  function moverCursor(evento: PointerEvent) {
    const r = escena.getBoundingClientRect();
    cursor.style.left = `${evento.clientX - r.left}px`;
    cursor.style.top = `${evento.clientY - r.top}px`;
    cursor.style.width = cursor.style.height = `${estado.tamano}px`;
  }

  escena.addEventListener('pointerdown', (evento) => {
    if (estado.modo !== 'pincel') return;
    evento.preventDefault();
    escena.setPointerCapture(evento.pointerId);
    trazo = puntoEn(evento);
    pintarTrazo(trazo, trazo);
  });
  escena.addEventListener('pointermove', (evento) => {
    if (estado.modo !== 'pincel') return;
    cursor.hidden = evento.pointerType === 'touch';
    moverCursor(evento);
    if (!trazo) return;
    const punto = puntoEn(evento);
    pintarTrazo(trazo, punto);
    trazo = punto;
  });
  const terminarTrazo = () => {
    trazo = null;
  };
  escena.addEventListener('pointerup', terminarTrazo);
  escena.addEventListener('pointercancel', terminarTrazo);
  escena.addEventListener('pointerleave', () => {
    cursor.hidden = true;
  });

  // ---------- Modo, pincel y foto original ----------
  function ponerModo(modo: 'esquinas' | 'pincel') {
    estado.modo = modo;
    raiz.dataset.modo = modo;
    $$('[data-tc-modo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tcModo === modo)));
    $('[data-tc-pincel-opciones]').hidden = modo !== 'pincel';
    $('[data-tc-ayuda]').innerHTML =
      modo === 'pincel'
        ? 'Pinta encima de muebles, tapetes o personas para que <b>vuelvan a verse</b> sobre el piso nuevo. Lo recuperado se marca en naranja mientras usas el pincel.'
        : 'Arrastra los 4 puntos a las esquinas del piso: <b>1 y 2</b> al fondo, <b>3 y 4</b> al frente. El piso sigue hasta la orilla de abajo de la foto.';
    lienzo.ajustes({ verMascara: modo === 'pincel' });
    pedirDibujo();
  }
  $$('[data-tc-modo]').forEach((b) =>
    b.addEventListener('click', () => ponerModo(b.dataset.tcModo as 'esquinas' | 'pincel')),
  );
  $$('[data-tc-pincel]').forEach((b) =>
    b.addEventListener('click', () => {
      estado.pincel = b.dataset.tcPincel as 'recuperar' | 'borrar';
      $$('[data-tc-pincel]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    }),
  );
  $<HTMLInputElement>('[data-tc-tamano]').addEventListener('input', (e) => {
    estado.tamano = Number((e.target as HTMLInputElement).value);
  });
  const antes = $('[data-tc-antes]');
  antes.addEventListener('click', () => {
    const original = antes.getAttribute('aria-pressed') !== 'true';
    antes.setAttribute('aria-pressed', String(original));
    lienzo.ajustes({ mostrarPiso: !original });
    pedirDibujo();
  });

  // ---------- Foto ----------
  function usarFoto(fuente: CanvasImageSource & { width: number; height: number }, opciones?: Ejemplo) {
    const escala = Math.min(1, LADO_FOTO / Math.max(fuente.width, fuente.height));
    foto = document.createElement('canvas');
    foto.width = Math.round(fuente.width * escala);
    foto.height = Math.round(fuente.height * escala);
    foto.getContext('2d')!.drawImage(fuente, 0, 0, foto.width, foto.height);

    const escalaMascara = Math.min(1, LADO_MASCARA / Math.max(foto.width, foto.height));
    mascara.width = Math.round(foto.width * escalaMascara);
    mascara.height = Math.round(foto.height * escalaMascara);
    ctxMascara.clearRect(0, 0, mascara.width, mascara.height);
    if (opciones) {
      ctxMascara.fillStyle = '#fff';
      // Orilla suave, para que lo recuperado no se vea recortado con tijera.
      ctxMascara.filter = 'blur(1.5px)';
      for (const zona of opciones.recuperar) {
        ctxMascara.beginPath();
        zona.forEach(([x, y], i) =>
          i
            ? ctxMascara.lineTo(x * mascara.width, y * mascara.height)
            : ctxMascara.moveTo(x * mascara.width, y * mascara.height),
        );
        ctxMascara.closePath();
        ctxMascara.fill();
      }
      ctxMascara.filter = 'none';
      estado.ancho = opciones.medidas.ancho;
      estado.fondo = opciones.medidas.fondo;
      $<HTMLInputElement>('[data-tc-ancho]').value = String(estado.ancho);
      $<HTMLInputElement>('[data-tc-fondo]').value = String(estado.fondo);
    }
    estado.esquinas = (opciones?.esquinas ?? ESQUINAS_INICIALES).map((p) => [...p]) as Esquinas;

    estado.hayFoto = true;
    inicio.hidden = true;
    trabajo.hidden = false;
    lienzo.ponerFoto(foto);
    lienzo.actualizarMascara(mascara);
    lienzo.ponerEsquinas(estado.esquinas);
    mostrarEsquinas();
    actualizarResumen();
    ponerModo('esquinas');
    acomodar();
    void pintar();
    trabajo.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function mostrarError(texto: string) {
    inicio.hidden = false;
    trabajo.hidden = true;
    error.textContent = texto;
    error.hidden = false;
  }

  $$<HTMLInputElement>('[data-tc-archivo]').forEach((entrada) =>
    entrada.addEventListener('change', async () => {
      const archivo = entrada.files?.[0];
      entrada.value = '';
      if (!archivo) return;
      error.hidden = true;
      try {
        const imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
        usarFoto(imagen);
        imagen.close();
      } catch {
        mostrarError('No pudimos abrir esa foto. Prueba con una en formato JPG o PNG.');
      }
    }),
  );

  $('[data-tc-ejemplo]').addEventListener('click', async () => {
    error.hidden = true;
    const imagen = new Image();
    imagen.src = ejemplo.url;
    try {
      await imagen.decode();
      usarFoto(imagen, ejemplo);
    } catch {
      mostrarError('No se pudo cargar la foto de ejemplo. Revisa tu conexión e inténtalo de nuevo.');
    }
  });

  // ---------- Modelo y ajustes ----------
  const tarjetas = $$('[data-tc-modelo]');
  const variantes = $('[data-tc-variantes]');

  function elegirModelo(slug: string) {
    const modelo = modelos.find((m) => m.slug === slug);
    if (!modelo) return;
    estado.modelo = modelo;
    estado.variante = 0;
    tarjetas.forEach((t) => t.setAttribute('aria-checked', String(t.dataset.tcModelo === slug)));
    variantes.hidden = modelo.variantes.length < 2;
    variantes.replaceChildren(
      ...modelo.variantes.map((v, i) => {
        const etiqueta = document.createElement('label');
        etiqueta.className = 'chip';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'tc-variante';
        radio.value = String(i);
        radio.checked = i === 0;
        radio.addEventListener('change', () => {
          estado.variante = i;
          actualizarResumen();
          void pintar();
        });
        const texto = document.createElement('span');
        texto.textContent = v.nombre;
        etiqueta.append(radio, texto);
        return etiqueta;
      }),
    );
    $('[data-tc-ajuste="direccion"]').hidden = !esRectangular(modelo);
    actualizarResumen();
    void pintar();
  }
  tarjetas.forEach((t) => t.addEventListener('click', () => elegirModelo(t.dataset.tcModelo!)));

  $$<HTMLInputElement>('[data-tc-ajuste] input[type="radio"]').forEach((radio) =>
    radio.addEventListener('change', () => {
      const ajuste = radio.closest<HTMLElement>('[data-tc-ajuste]')!.dataset.tcAjuste!;
      if (ajuste === 'colocacion') estado.colocacion = radio.value as Colocacion;
      if (ajuste === 'direccion') estado.direccion = radio.value as Direccion;
      if (ajuste === 'junta') estado.junta = radio.value as Junta;
      actualizarResumen();
      void pintar();
    }),
  );

  const medida = (sel: string) => {
    const entrada = $<HTMLInputElement>(sel);
    entrada.addEventListener('input', () => {
      const valor = Number.parseFloat(entrada.value);
      if (!Number.isFinite(valor) || valor < 0.5 || valor > 30) return;
      if (sel === '[data-tc-ancho]') estado.ancho = valor;
      else estado.fondo = valor;
      actualizarResumen();
      pintarDiferido();
    });
  };
  medida('[data-tc-ancho]');
  medida('[data-tc-fondo]');

  $<HTMLInputElement>('[data-tc-luz]').addEventListener('input', (e) => {
    lienzo.ajustes({ luz: Number((e.target as HTMLInputElement).value) / 100 });
    pedirDibujo();
  });

  // ---------- Resumen, cotizar y guardar ----------
  const m2 = () => Math.round(estado.ancho * estado.fondo * 10) / 10;
  function actualizarResumen() {
    const m = estado.modelo;
    const variante = m.variantes.length > 1 ? ` ${m.variantes[estado.variante]!.nombre}` : '';
    $('[data-tc-elegido]').textContent = `${m.base}${variante} · ${m.formato}`;
    $('[data-tc-m2]').textContent = `${m2().toLocaleString('es-MX')} m²`;
    const colocacion = { recta: 'recta', '1/2': 'trabada a ½', '1/3': 'trabada a ⅓' }[estado.colocacion];
    const q = new URLSearchParams({
      modelo: m.slug,
      m2: String(m2()),
      nota: `Lo probé en una foto de mi espacio con «Pruébalo en tu cuarto»: ${m.base}${variante}, colocación ${colocacion}, junta ${estado.junta}.`,
    });
    $<HTMLAnchorElement>('[data-tc-cotizar]').href = `/cotizar/?${q}`;
    $<HTMLAnchorElement>('[data-tc-ficha]').href = `/pisos-y-azulejos/${m.slug}/`;
  }

  $('[data-tc-guardar]').addEventListener('click', async () => {
    const blob = await lienzo.exportar();
    if (!blob) return;
    const archivo = new File([blob], `baldosarq-${estado.modelo.slug}.jpg`, { type: 'image/jpeg' });
    // En el teléfono se ofrece compartir o guardar en fotos; en computadora, se descarga.
    if (navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], title: `Mi piso con ${estado.modelo.base}` });
        return;
      } catch {
        // Si la persona cancela, no se hace nada más.
        return;
      }
    }
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = archivo.name;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  });

  new ResizeObserver(acomodar).observe(marco);

  const pedido = new URLSearchParams(location.search).get('modelo');
  elegirModelo(pedido && modelos.some((m) => m.slug === pedido) ? pedido : estado.modelo.slug);
  // El modelo elegido queda a la vista dentro del carrusel, sin mover la página.
  const lista = $('[data-tc-modelos]');
  const elegida = tarjetas.find((t) => t.getAttribute('aria-checked') === 'true');
  if (elegida) lista.scrollLeft = elegida.offsetLeft - (lista.clientWidth - elegida.clientWidth) / 2;
}

const raiz = document.querySelector<HTMLElement>('[data-tu-cuarto]');
const fuente = document.getElementById('tc-datos');
if (raiz && fuente) iniciar(raiz, JSON.parse(fuente.textContent ?? '[]') as ModeloVisualizador[]);
