/** Reglas de presentación de un modelo de piso, compartidas por tarjetas, fichas y galerías. */
import type { Producto } from './datos';
import { tonosDeColor, type PerfilModelo } from './cuestionario';
import { textoMedida } from './formato';

/** URL de la ficha: /pisos-y-azulejos/tivoli/ */
export const urlProducto = (id: string): string => `/pisos-y-azulejos/${id}/`;

/** "60 × 120 cm" */
export const formatoProducto = (p: Producto): string => textoMedida(p.data.medida);

/** "Brillante / Satín" */
export const textoAcabados = (p: Producto): string => p.data.tiposAcabado.join(' / ');

/** Fotos del modelo instalado: ambientes y otras tomas. */
export const fotosAmbiente = (p: Producto): string[] => [
  ...p.data.imagenes.ambientes,
  ...p.data.imagenes.otras,
];

/**
 * Estilo de la foto principal de la ficha para la transición entre páginas: se une con la
 * foto de la tarjeta que se abrió (scripts/transiciones.ts le pone el mismo nombre).
 */
export const nombreTransicion = (id: string): string =>
  `view-transition-name: piso-${id}; view-transition-class: piso`;

/** Foto de ambiente para tarjetas; si no hay, la foto de la pieza. */
export const fotoTarjeta = (p: Producto): string => fotosAmbiente(p)[0] ?? p.data.imagenes.tarjeta;

/** Todas las fotos de la ficha: ambientes, caras de pieza y textura, sin repetir. */
export function fotosFicha(p: Producto): string[] {
  const piezas = p.data.variantes.flatMap((v) => v.piezas);
  return [...new Set([...fotosAmbiente(p), ...piezas, p.data.imagenes.textura])];
}

/**
 * Hasta 4 modelos relacionados: primero los de la misma apariencia y después los del
 * mismo formato (la misma regla del prototipo).
 */
export function relacionados(p: Producto, todos: Producto[], cuantos = 4): Producto[] {
  const otros = todos.filter((x) => x.id !== p.id);
  const misma = otros.filter((x) => x.data.apariencia === p.data.apariencia);
  const formato = formatoProducto(p);
  const mismoFormato = otros.filter((x) => !misma.includes(x) && formatoProducto(x) === formato);
  return [...misma, ...mismoFormato].slice(0, cuantos);
}

/**
 * Especificaciones de un modelo, en el orden en que se muestran (ficha y comparador).
 * La marca se pasa ya resuelta porque es una referencia a otra colección.
 */
export function especificaciones(p: Producto, marca: string): [string, string][] {
  return [
    ['Marca', marca],
    ['Formato', formatoProducto(p)],
    ['Rectificado', p.data.rectificado ? 'Sí' : 'No'],
    ['Acabado', p.data.acabado],
    ['Color', p.data.color],
    ['Apariencia', p.data.apariencia],
    ['Textura', p.data.superficie],
    ['Uso', p.data.uso],
  ];
}

/** Perfil de un modelo para las reglas del cuestionario (también lo usan las páginas «Pisos para…»). */
export function perfilModelo(p: Producto): PerfilModelo {
  return {
    id: p.id,
    apariencia: p.data.apariencia,
    tonos: tonosDeColor(p.data.color),
    acabados: p.data.tiposAcabado,
    superficie: p.data.superficie,
    largo: p.data.medida.largo,
    formato: formatoProducto(p),
    destacado: p.data.destacado,
  };
}
