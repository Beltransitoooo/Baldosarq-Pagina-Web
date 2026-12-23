/**
 * Búsqueda del catálogo de pisos: sin importar acentos ni mayúsculas, y con sinónimos para
 * que "gris" encuentre "Grey" o "madera" encuentre los tipo madera. Se usa al generar las
 * tarjetas (texto donde buscar) y en el navegador (lo que escribe la persona).
 */

/**
 * Minúsculas, sin acentos y con espacios simples: "Mármol  Gris" → "marmol gris".
 * Las medidas quedan como números sueltos: "60×120", "60 x 120" y "60x120" → "60 120".
 */
export function normalizar(texto: string): string {
  return texto
    .replace(/(\d)\s*[x×]\s*(?=\d)/gi, '$1 ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, ' ')
    .trim();
}

/**
 * Palabras que la gente escribe y cómo aparecen en los nombres de los modelos (muchos
 * vienen en inglés de la fábrica). Todo ya normalizado.
 */
const SINONIMOS: Record<string, string[]> = {
  gris: ['grey', 'gray', 'antracita', 'cemento'],
  negro: ['black', 'antracita'],
  blanco: ['white', 'ivory', 'carrara'],
  marfil: ['ivory', 'beige'],
  crema: ['ivory', 'beige'],
  cafe: ['brown', 'roble', 'cherry', 'madera'],
  dorado: ['gold'],
  madera: ['roble', 'cherry', 'fresno', 'wood'],
  marmol: ['carrara', 'marble', 'travertino'],
  piedra: ['stone'],
  brillante: ['pulido', 'brillo'],
  pulido: ['brillante', 'brillo'],
  mate: ['matte'],
};

/** ¿El texto de un modelo coincide con lo que se buscó? Todas las palabras deben aparecer. */
export function coincide(textoModelo: string, busqueda: string): boolean {
  const palabras = normalizar(busqueda).split(' ').filter(Boolean);
  return palabras.every((p) => [p, ...(SINONIMOS[p] ?? [])].some((s) => textoModelo.includes(s)));
}
