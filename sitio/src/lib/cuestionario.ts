/**
 * Cuestionario "¿Qué piso va contigo?": preguntas, perfil de cada modelo y puntuación.
 *
 * Todo se calcula con los datos que ya tiene cada modelo (apariencia, color, acabados,
 * superficie y medida); no hay campos nuevos que mantener. Se usa en el build (para armar
 * los perfiles) y en el navegador (para recomendar).
 */

export interface Opcion {
  valor: string;
  texto: string;
  detalle?: string;
}

export interface Pregunta {
  id: 'espacio' | 'estilo' | 'tono' | 'acabado';
  titulo: string;
  opciones: Opcion[];
}

export const PREGUNTAS: Pregunta[] = [
  {
    id: 'espacio',
    titulo: '¿Para qué espacio es?',
    opciones: [
      { valor: 'sala', texto: 'Sala o comedor' },
      { valor: 'recamara', texto: 'Recámara' },
      { valor: 'cocina', texto: 'Cocina' },
      { valor: 'bano', texto: 'Baño' },
    ],
  },
  {
    id: 'estilo',
    titulo: '¿Qué estilo te gusta?',
    opciones: [
      { valor: 'marmol', texto: 'Elegante', detalle: 'Como mármol' },
      { valor: 'madera', texto: 'Cálido', detalle: 'Como madera' },
      { valor: 'piedra', texto: 'Natural', detalle: 'Como piedra' },
      { valor: 'cemento', texto: 'Moderno', detalle: 'Como cemento' },
      { valor: 'cualquiera', texto: 'Aún no sé' },
    ],
  },
  {
    id: 'tono',
    titulo: '¿Qué tono buscas?',
    opciones: [
      { valor: 'claro', texto: 'Claro', detalle: 'Blancos y marfiles' },
      { valor: 'gris', texto: 'Gris' },
      { valor: 'oscuro', texto: 'Oscuro', detalle: 'Negros y antracita' },
      { valor: 'calido', texto: 'Cálido', detalle: 'Beiges y maderas' },
      { valor: 'cualquiera', texto: 'Me da igual' },
    ],
  },
  {
    id: 'acabado',
    titulo: '¿Con brillo o mate?',
    opciones: [
      { valor: 'brillante', texto: 'Con brillo', detalle: 'Refleja la luz' },
      { valor: 'mate', texto: 'Mate', detalle: 'Natural, sin reflejos' },
      { valor: 'cualquiera', texto: 'Me da igual' },
    ],
  },
];

export type Respuestas = Record<Pregunta['id'], string>;

/** Datos de un modelo que usa la puntuación. */
export interface PerfilModelo {
  id: string;
  /** Apariencia del catálogo: "Mármol", "Madera"… */
  apariencia: string;
  /** Tonos del modelo, sacados de su color: claro, gris, oscuro, calido. */
  tonos: string[];
  /** Acabados: "Brillante", "Mate"… */
  acabados: string[];
  /** Textura: "Liso", "Antiderrapante / granulado"… */
  superficie: string;
  /** Lado largo de la pieza en cm. */
  largo: number;
  /** "60 × 120 cm" */
  formato: string;
  /** Posición en destacados; desempata a favor de los modelos que el cliente destaca. */
  destacado?: number;
}

/** Estilo de la pregunta 2 que corresponde a cada apariencia del catálogo. */
const ESTILO_DE_APARIENCIA: Record<string, string> = {
  Mármol: 'marmol',
  'Mármol travertino': 'marmol',
  'Blanco total': 'marmol',
  Madera: 'madera',
  Piedra: 'piedra',
  Cemento: 'cemento',
};

/** Palabras del color de cada modelo → tonos de la pregunta 3. */
const TONOS_POR_PALABRA: [RegExp, string[]][] = [
  [/blanco|marfil|ostión/i, ['claro']],
  [/beige/i, ['claro', 'calido']],
  [/gris/i, ['gris']],
  [/negro|antracita/i, ['oscuro']],
  [/cherry|roble/i, ['calido']],
];

/** Tonos de un modelo a partir de su color ("Negro / Gris / Marfil" → oscuro, gris, claro). */
export function tonosDeColor(color: string): string[] {
  const tonos = TONOS_POR_PALABRA.filter(([palabra]) => palabra.test(color)).flatMap(([, t]) => t);
  return [...new Set(tonos)];
}

const ACABADOS_CON_BRILLO = ['Brillante', 'Satín'];
const NOMBRE_TONO: Record<string, string> = {
  claro: 'claro',
  gris: 'gris',
  oscuro: 'oscuro',
  calido: 'cálido',
};

/** Mate, semimate o con textura: lo que se sugiere donde hay agua. */
function aptoParaAgua(m: PerfilModelo): boolean {
  const sinBrillo = m.acabados.some((a) => !ACABADOS_CON_BRILLO.includes(a));
  return sinBrillo || /antiderrapante|relieve|estructurado/i.test(m.superficie);
}

export interface Recomendacion {
  id: string;
  puntos: number;
  /** Por qué se recomienda, en frases cortas para mostrar. */
  motivos: string[];
}

/** Puntúa un modelo según las respuestas y explica por qué. */
export function puntuar(m: PerfilModelo, r: Respuestas): Recomendacion {
  let puntos = 0;
  const motivos: string[] = [];

  if (r.estilo !== 'cualquiera' && ESTILO_DE_APARIENCIA[m.apariencia] === r.estilo) {
    puntos += 4;
    motivos.push(`Apariencia de ${m.apariencia.toLowerCase()}`);
  }

  if (r.tono !== 'cualquiera' && m.tonos.includes(r.tono)) {
    puntos += 3;
    motivos.push(`Tono ${NOMBRE_TONO[r.tono]}`);
  }

  if (r.acabado === 'brillante' && m.acabados.some((a) => ACABADOS_CON_BRILLO.includes(a))) {
    puntos += 2;
    motivos.push('Con brillo');
  } else if (r.acabado === 'mate' && m.acabados.some((a) => !ACABADOS_CON_BRILLO.includes(a))) {
    puntos += 2;
    motivos.push('Acabado mate');
  }

  if (r.espacio === 'cocina' || r.espacio === 'bano') {
    if (aptoParaAgua(m)) {
      puntos += 2;
      // Si ya se dijo "Acabado mate", basta con explicar por qué conviene.
      motivos.push(
        motivos.includes('Acabado mate')
          ? 'Recomendable donde hay agua'
          : 'Mate o con textura: recomendable donde hay agua',
      );
    } else {
      puntos -= 1;
    }
  } else if (r.espacio === 'sala' && m.largo >= 120) {
    puntos += 1;
    motivos.push(`Pieza grande de ${m.formato}: menos juntas y más amplitud`);
  } else if (r.espacio === 'recamara' && ESTILO_DE_APARIENCIA[m.apariencia] === 'madera') {
    puntos += 1;
    motivos.push('La madera da calidez a una recámara');
  }

  return { id: m.id, puntos, motivos };
}

/** Los `cuantos` modelos que mejor responden; empatan a favor de los destacados y luego por nombre. */
export function recomendar(modelos: PerfilModelo[], r: Respuestas, cuantos = 3): Recomendacion[] {
  const posicion = (m: PerfilModelo) => m.destacado ?? 99;
  return modelos
    .map((m) => ({ m, rec: puntuar(m, r) }))
    .sort(
      (a, b) => b.rec.puntos - a.rec.puntos || posicion(a.m) - posicion(b.m) || a.m.id.localeCompare(b.m.id),
    )
    .slice(0, cuantos)
    .map(({ rec }) => rec);
}

/** Tipo de espacio del formulario de cotizar que corresponde a cada respuesta. */
export const ESPACIO_COTIZAR: Record<string, string> = {
  sala: 'Sala y comedor',
  recamara: 'Recámara',
  cocina: 'Cocina',
  bano: 'Baño',
};

/** Lee las respuestas de la URL (?espacio=…&estilo=…); solo si las cuatro son válidas. */
export function respuestasDeUrl(busqueda: string): Respuestas | null {
  const params = new URLSearchParams(busqueda);
  const r = {} as Respuestas;
  for (const p of PREGUNTAS) {
    const valor = params.get(p.id);
    if (!valor || !p.opciones.some((o) => o.valor === valor)) return null;
    r[p.id] = valor;
  }
  return r;
}
