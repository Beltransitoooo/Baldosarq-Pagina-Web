/**
 * Datos de los modelos para las herramientas que arman el piso pieza por pieza
 * (el visualizador 3D y «Pruébalo en tu cuarto»): medida real, acabados y caras de pieza,
 * más las tarjetas del menú de modelos con su muestra recortada.
 */
import { getEntry } from 'astro:content';
import { obtenerProductos } from './datos';
import { urlMuestra, urlPieza } from './imagenes';
import { formatoProducto } from './productos';
import type { ModeloVisualizador } from '../scripts/visualizador/tipos';

/** Datos que leen los scripts: medida real, acabados y variantes con sus caras de pieza. */
export async function modelosVisualizador(): Promise<ModeloVisualizador[]> {
  const productos = await obtenerProductos();
  return Promise.all(
    productos.map(async (p) => ({
      slug: p.id,
      marca: (await getEntry(p.data.marca)).data.nombre,
      nombre: p.data.nombre,
      base: p.data.nombreCorto,
      formato: formatoProducto(p),
      medida: [p.data.medida.ancho, p.data.medida.largo] as [number, number],
      acabados: p.data.tiposAcabado,
      apariencia: p.data.apariencia,
      variantes: await Promise.all(
        p.data.variantes.map(async (v) => ({
          nombre: v.nombre,
          caras: await Promise.all(v.piezas.map(urlPieza)),
        })),
      ),
    })),
  );
}

export interface TarjetaModelo {
  slug: string;
  nombre: string;
  formato: string;
  apariencia: string;
  /** srcset de la muestra (primera cara de la primera variante, recortada en cuadro). */
  muestra: string;
  /** Muestra de cada variante de color; vacío si el modelo tiene una sola. */
  colores: { nombre: string; url: string }[];
}

/** Lados de la muestra: lista en computadora y carrusel en celular. */
const LADO_MUESTRA = [112, 224];

/** Tarjetas del menú de modelos. */
export async function tarjetasModelos(): Promise<TarjetaModelo[]> {
  const productos = await obtenerProductos();
  return Promise.all(
    productos.map(async (p) => {
      const caras = p.data.variantes.map((v) => v.piezas[0]!);
      const [chica, grande] = await Promise.all(LADO_MUESTRA.map((lado) => urlMuestra(caras[0]!, lado)));
      return {
        slug: p.id,
        nombre: p.data.nombreCorto,
        formato: formatoProducto(p),
        apariencia: p.data.apariencia,
        muestra: `${chica} ${LADO_MUESTRA[0]}w, ${grande} ${LADO_MUESTRA[1]}w`,
        colores:
          caras.length > 1
            ? await Promise.all(
                p.data.variantes.map(async (v) => ({
                  nombre: v.nombre,
                  url: await urlMuestra(v.piezas[0]!, 40),
                })),
              )
            : [],
      };
    }),
  );
}
