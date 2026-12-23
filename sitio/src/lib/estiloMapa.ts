/**
 * Estilo del mapa de sucursales: parte del estilo gratuito "Positron" de OpenFreeMap (sin
 * clave de API) y lo pinta con la paleta de Baldosarq. Las etiquetas usan las tipografías
 * del sitio (Open Sans y Urbanist) con la propiedad `font-faces` de MapLibre; lo que esas
 * fuentes no cubren (otros alfabetos) cae en las fuentes de OpenFreeMap.
 *
 * Se recolorea por tipo de capa y por su `source-layer` (no por nombre exacto de capa), para
 * que siga funcionando si OpenFreeMap agrega o renombra capas.
 */
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';

export const ESTILO_BASE = 'https://tiles.openfreemap.org/styles/positron';

/** Paleta del mapa: la de la marca, apagada para que el marcador sea lo que resalte. */
export const PALETA = {
  tierra: '#f4efe6',
  habitacional: '#efe8dc',
  edificio: '#e6dccd',
  edificioBorde: '#dcd1c0',
  parque: '#dfe4c4',
  bosque: '#d4dcb6',
  agua: '#bfd0d2',
  aguaTexto: '#5f7c82',
  calle: '#ffffff',
  calleBorde: '#e2dbcf',
  avenida: '#fbeec2', // amarillo de la marca, suave
  avenidaBorde: '#e8cf86',
  autopista: '#f8d6bd', // naranja de la marca, suave
  autopistaBorde: '#e9a77d',
  sendero: '#e2dbcf',
  via: '#cdc5b8',
  limite: '#c9c0b2',
  texto: '#5d5a55',
  textoFuerte: '#1c1b19',
  halo: '#faf8f4',
} as const;

/** Archivos de fuente (URLs ya resueltas por el empaquetador). */
export interface FuentesMapa {
  texto: string;
  titulos: string;
}

/** Rango latino (incluye acentos y ñ); lo demás cae en las fuentes de OpenFreeMap. */
const LATIN = ['U+0000-00FF', 'U+0131', 'U+0152-0153', 'U+2000-206F', 'U+20AC'];

function pintarCapa(capa: LayerSpecification): LayerSpecification {
  const fuente = 'source-layer' in capa ? (capa['source-layer'] ?? '') : '';
  const id = capa.id;
  const paint: Record<string, unknown> = { ...(capa.paint ?? {}) };
  const layout: Record<string, unknown> | undefined = capa.layout ? { ...capa.layout } : undefined;

  switch (capa.type) {
    case 'background':
      paint['background-color'] = PALETA.tierra;
      break;
    case 'fill':
      if (fuente === 'water') paint['fill-color'] = PALETA.agua;
      else if (fuente === 'park') paint['fill-color'] = PALETA.parque;
      else if (fuente === 'landcover' && /wood|grass|forest/.test(id)) paint['fill-color'] = PALETA.bosque;
      else if (fuente === 'landuse') paint['fill-color'] = PALETA.habitacional;
      else if (fuente === 'building') {
        paint['fill-color'] = PALETA.edificio;
        paint['fill-outline-color'] = PALETA.edificioBorde;
      } else if (fuente === 'transportation') paint['fill-color'] = PALETA.calle;
      break;
    case 'line':
      if (fuente === 'waterway') paint['line-color'] = PALETA.agua;
      else if (fuente === 'boundary') paint['line-color'] = PALETA.limite;
      else if (fuente === 'transportation') {
        const borde = /casing|subtle/.test(id);
        if (/rail/.test(id)) paint['line-color'] = PALETA.via;
        else if (/motorway/.test(id)) paint['line-color'] = borde ? PALETA.autopistaBorde : PALETA.autopista;
        else if (/major/.test(id)) paint['line-color'] = borde ? PALETA.avenidaBorde : PALETA.avenida;
        else if (/path/.test(id)) paint['line-color'] = PALETA.sendero;
        else paint['line-color'] = borde ? PALETA.calleBorde : PALETA.calle;
      }
      break;
    case 'symbol':
      if (/shield/.test(id)) break; // los escudos de carretera conservan su estilo
      if (layout && 'text-field' in layout) {
        // Nombres en español cuando OpenStreetMap los tiene; si no, el nombre local
        // (el estilo base prefiere el inglés).
        layout['text-field'] = ['coalesce', ['get', 'name:es'], ['get', 'name:latin'], ['get', 'name']];
      }
      paint['text-color'] =
        fuente === 'water_name' || fuente === 'waterway'
          ? PALETA.aguaTexto
          : fuente === 'place' && /city|town|country/.test(id)
            ? PALETA.textoFuerte
            : PALETA.texto;
      paint['text-halo-color'] = PALETA.halo;
      paint['text-halo-width'] = 1.4;
      break;
  }
  return { ...capa, ...(layout ? { layout } : {}), paint } as LayerSpecification;
}

/** Devuelve una copia del estilo base pintada con la marca y con sus tipografías. */
export function pintarEstilo(base: StyleSpecification, fuentes: FuentesMapa): StyleSpecification {
  const texto = [{ url: fuentes.texto, 'unicode-range': LATIN }];
  const titulos = [{ url: fuentes.titulos, 'unicode-range': LATIN }];
  return {
    ...base,
    // Se usan los mismos nombres de fuente que pide el estilo base: así, lo que no cubren
    // las fuentes de la marca se completa con las de OpenFreeMap sin pedir archivos inexistentes.
    'font-faces': {
      'Noto Sans Regular': texto,
      'Noto Sans Italic': texto,
      'Noto Sans Bold': titulos,
    },
    layers: base.layers.map(pintarCapa),
  } as StyleSpecification;
}
