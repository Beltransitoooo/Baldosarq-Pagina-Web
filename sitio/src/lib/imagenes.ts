/**
 * Fotos del sitio, en src/assets/img/. Los datos las nombran solo por archivo
 * ("tivoli.jpg"); aquí se resuelven a la imagen que Astro optimiza.
 *
 * Mientras no haya fotos autorizadas del cliente, todas llevan estampada la leyenda
 * "IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL" (ver herramientas/README.md).
 */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

// Carga diferida: solo se procesan las fotos que alguna página usa.
const fotos = import.meta.glob<{ default: ImageMetadata }>('/src/assets/img/*.{jpg,jpeg,png,webp,avif}');

/** La foto con ese nombre de archivo. Falla el build si no existe. */
export async function obtenerFoto(nombre: string): Promise<ImageMetadata> {
  const cargar = fotos[`/src/assets/img/${nombre}`];
  if (!cargar) throw new Error(`No existe la foto src/assets/img/${nombre}`);
  return (await cargar()).default;
}

/** Anchos que se generan para el srcset; nunca se amplía una foto. */
const ANCHOS = [400, 640, 960, 1280, 1600];

export function anchosPara(foto: ImageMetadata): number[] {
  return [...new Set([...ANCHOS.filter((a) => a < foto.width), Math.min(foto.width, 1600)])];
}

/** URL de la versión grande (WebP, hasta 1600 px) para la galería con zoom. */
export async function urlGrande(nombre: string): Promise<string> {
  const foto = await obtenerFoto(nombre);
  return (await getImage({ src: foto, width: Math.min(foto.width, 1600), format: 'webp' })).src;
}
