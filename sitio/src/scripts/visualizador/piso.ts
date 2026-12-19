/**
 * Dibujo del piso en un <canvas>: pieza por pieza, a escala real, con las fotos de las
 * caras de cada modelo. El canvas se coloca después en perspectiva con CSS 3D.
 */
import type { ModeloVisualizador } from './tipos';

/** Geometría de la escena para el tamaño actual (ver `medir` en index.ts). */
export interface Geometria {
  /** Ancho y alto de la escena en px. */
  W: number;
  H: number;
  /** px por cm sobre la pared. */
  esc: number;
  /** Altura en px donde termina la pared. */
  yb: number;
  /** Altura en px del punto de fuga (ojos). */
  y0: number;
  /** Perspectiva CSS en px. */
  P: number;
  /** Profundidad y ancho del piso que hay que dibujar, en cm. */
  fondo: number;
  ancho: number;
}

export type Colocacion = 'recta' | '1/2' | '1/3';
export type Direccion = 'ancho' | 'largo';
export type Junta = 'gris' | 'clara' | 'oscura';

export interface OpcionesPiso {
  modelo: ModeloVisualizador;
  variante: number;
  colocacion: Colocacion;
  direccion: Direccion;
  junta: Junta;
}

const COLOR_JUNTA: Record<Junta, string> = { gris: '#8f8981', clara: '#e9e4dc', oscura: '#34312d' };
const DESFASE: Record<Colocacion, number> = { recta: 0, '1/2': 1 / 2, '1/3': 1 / 3 };
/** A partir de esta proporción largo/corto la pieza se considera rectangular. */
export const PROPORCION_RECTANGULAR = 1.15;
/** Ancho de la junta en cm. */
const JUNTA_CM = 0.3;
/** Variación de tono entre piezas (±3 %), como en un piso real. */
const VARIACION_TONO = 0.06;
/** Tiempo máximo de dibujo seguido (ms) antes de ceder el turno al navegador. */
const TRAMO_MS = 12;

export const esRectangular = (m: ModeloVisualizador) => m.medida[1] / m.medida[0] > PROPORCION_RECTANGULAR;

const imagenes = new Map<string, Promise<HTMLImageElement>>();
function cargarImagen(src: string): Promise<HTMLImageElement> {
  let promesa = imagenes.get(src);
  if (!promesa) {
    const im = new Image();
    im.src = src;
    // decode() descomprime la foto fuera del hilo principal antes de dibujarla.
    promesa = im.decode().then(() => im);
    imagenes.set(src, promesa);
  }
  return promesa;
}

/** Generador pseudoaleatorio estable: el mismo modelo siempre se acomoda igual. */
function aleatorio(semilla: number) {
  let t = semilla >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (texto: string) =>
  [...texto].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261);

/**
 * Dibuja el piso en `destino` y le da tamaño y posición dentro de la escena.
 * Dibuja por tramos cortos para no congelar la página; si `vigente()` deja de ser
 * verdadero (llegó otro cambio), se detiene y devuelve `false`.
 */
export async function pintarPiso(
  destino: HTMLCanvasElement,
  geo: Geometria,
  o: OpcionesPiso,
  vigente: () => boolean = () => true,
): Promise<boolean> {
  const m = o.modelo;
  const caras = await Promise.all(m.variantes[o.variante]!.caras.map(cargarImagen));
  const [corto, largo] = m.medida;
  const rectangular = esRectangular(m);
  const aLoAncho = !rectangular || o.direccion === 'ancho';
  const pw = aLoAncho ? largo : corto; // a lo ancho de la escena (eje x)
  const pd = aLoAncho ? corto : largo; // hacia la cámara (eje z)

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = geo.ancho * geo.esc;
  const cssH = geo.fondo * geo.esc;
  const R = Math.min(2.6 * dpr * geo.esc, 3600 / geo.ancho); // px de canvas por cm
  destino.width = Math.round(geo.ancho * R);
  destino.height = Math.round(geo.fondo * R);
  Object.assign(destino.style, {
    width: `${cssW}px`,
    height: `${cssH}px`,
    left: `${geo.W / 2 - cssW / 2}px`,
    top: `${geo.yb}px`,
  });

  const ctx = destino.getContext('2d')!;
  ctx.fillStyle = COLOR_JUNTA[o.junta];
  ctx.fillRect(0, 0, destino.width, destino.height);
  const junta = Math.max(1, JUNTA_CM * R);
  const azar = aleatorio(hash(m.slug + o.variante));
  const desfase = DESFASE[o.colocacion];
  const centro = geo.ancho / 2;
  let inicioTramo = performance.now();

  for (let fila = 0, z = 0; z < geo.fondo; fila += 1, z += pd) {
    if (performance.now() - inicioTramo > TRAMO_MS) {
      await new Promise((r) => setTimeout(r));
      if (!vigente()) return false;
      inicioTramo = performance.now();
    }
    const corrimiento = ((fila * desfase) % 1) * pw;
    // La primera pieza de cada fila arranca centrada en la pared (como se traza en obra).
    for (let x = centro - pw / 2 + corrimiento - Math.ceil(centro / pw + 1) * pw; x < geo.ancho; x += pw) {
      const cara = caras[Math.floor(azar() * caras.length)]!;
      const giro = azar() < 0.5 ? 0 : Math.PI;
      const px = x * R + junta / 2;
      const pz = z * R + junta / 2;
      const w = pw * R - junta;
      const d = pd * R - junta;
      // Las fotos de pieza vienen acostadas o paradas; se giran 90° si no coinciden con la dirección.
      const girada = rectangular && aLoAncho !== cara.naturalWidth >= cara.naturalHeight;
      const [dw, dh] = girada ? [d, w] : [w, d];
      ctx.save();
      ctx.translate(px + w / 2, pz + d / 2);
      ctx.rotate(giro + (girada ? Math.PI / 2 : 0));
      ctx.drawImage(cara, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      const tono = (azar() - 0.5) * VARIACION_TONO;
      ctx.fillStyle = tono > 0 ? `rgba(255,255,255,${tono})` : `rgba(0,0,0,${-tono})`;
      ctx.fillRect(px, pz, w, d);
    }
  }
  return true;
}
