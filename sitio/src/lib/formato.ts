/** Textos y enlaces derivados de los datos, para no guardarlos dos veces. */

/** "59.6" o "60": sin ceros de más. */
const numero = (n: number): string => String(Number(n.toFixed(1)));

/** { ancho: 60, largo: 120 } → "60 × 120 cm". */
export function textoMedida(m: { ancho: number; largo: number }): string {
  return `${numero(m.ancho)} × ${numero(m.largo)} cm`;
}

/** "6674019987" → "667 401 9987". */
export function textoTelefono(telefono: string): string {
  return telefono.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
}

/** "6674019987" → "tel:+526674019987". */
export function enlaceTelefono(telefono: string): string {
  return `tel:+52${telefono}`;
}

/** Abre la ficha de la sucursal en Google Maps, con su botón de cómo llegar. */
export function enlaceMapa(lugarGoogle: string): string {
  return `https://maps.google.com/?cid=${lugarGoogle}`;
}

/** Mapa incrustable de Google Maps con la ficha de la sucursal, sin llave de API. */
export function enlaceMapaIncrustado(lugarGoogle: string): string {
  return `https://maps.google.com/maps?cid=${lugarGoogle}&output=embed`;
}
