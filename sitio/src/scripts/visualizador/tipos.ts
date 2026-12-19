/** Datos de un modelo que la página del visualizador entrega al script (en #vz-datos). */
export interface ModeloVisualizador {
  slug: string;
  marca: string;
  nombre: string;
  /** Nombre sin variantes de color, p. ej. "Amani". */
  base: string;
  /** Texto del formato, p. ej. "60 × 120 cm". */
  formato: string;
  /** Medida real en cm: [lado corto, lado largo]. */
  medida: [number, number];
  acabados: string[];
  apariencia: string;
  /** Cada variante de color con las fotos de sus caras de pieza. */
  variantes: { nombre: string; caras: string[] }[];
}
