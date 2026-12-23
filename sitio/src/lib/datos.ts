/**
 * Consultas a las colecciones, ya ordenadas como se muestran en el sitio.
 * Las páginas usan estas funciones en lugar de llamar a getCollection directamente,
 * para que el orden y las reglas vivan en un solo lugar.
 */
import { getCollection, type CollectionEntry } from 'astro:content';

export type Producto = CollectionEntry<'productos'>;
export type Marca = CollectionEntry<'marcas'>;
export type Catalogo = CollectionEntry<'catalogos'>;
export type Sucursal = CollectionEntry<'sucursales'>;
export type Formato = CollectionEntry<'formatos'>;
export type Guia = CollectionEntry<'guias'>;
export type Espacio = CollectionEntry<'espacios'>;

const porOrden = <T extends { data: { orden: number } }>(a: T, b: T) => a.data.orden - b.data.orden;

/** Los modelos de piso en orden alfabético. */
export async function obtenerProductos(): Promise<Producto[]> {
  const productos = await getCollection('productos');
  return productos.sort((a, b) => a.data.nombre.localeCompare(b.data.nombre, 'es'));
}

/** Los modelos de la portada, en la posición indicada por `destacado`. */
export async function obtenerDestacados(): Promise<Producto[]> {
  const destacados = (await getCollection('productos')).filter((p) => p.data.destacado !== undefined);
  const posiciones = destacados.map((p) => p.data.destacado);
  const repetida = posiciones.find((n, i) => posiciones.indexOf(n) !== i);
  if (repetida !== undefined) {
    throw new Error(
      `Dos modelos usan la posición destacada ${repetida}; cada posición va en un solo modelo.`,
    );
  }
  return destacados.sort((a, b) => a.data.destacado! - b.data.destacado!);
}

export async function obtenerMarcas(): Promise<Marca[]> {
  return (await getCollection('marcas')).sort(porOrden);
}

export async function obtenerCatalogos(): Promise<Catalogo[]> {
  return (await getCollection('catalogos')).sort(porOrden);
}

export async function obtenerSucursales(): Promise<Sucursal[]> {
  return (await getCollection('sucursales')).sort(porOrden);
}

/** Formatos de menor a mayor superficie de pieza. */
export async function obtenerFormatos(): Promise<Formato[]> {
  const area = (f: Formato) => f.data.medida.ancho * f.data.medida.largo;
  return (await getCollection('formatos')).sort((a, b) => area(a) - area(b));
}

/** Ciudades con sucursal, sin repetir y en orden ("Culiacán"; "Culiacán y Mazatlán" si hubiera dos). */
export async function textoCiudades(): Promise<string> {
  const ciudades = [...new Set((await obtenerSucursales()).map((s) => s.data.ciudad))];
  return new Intl.ListFormat('es', { type: 'conjunction' }).format(ciudades);
}

/** Guías de compra, en su orden. */
export async function obtenerGuias(): Promise<Guia[]> {
  return (await getCollection('guias')).sort(porOrden);
}

/** Espacios de «Pisos para…», en el orden del archivo. */
export async function obtenerEspacios(): Promise<Espacio[]> {
  return getCollection('espacios');
}
