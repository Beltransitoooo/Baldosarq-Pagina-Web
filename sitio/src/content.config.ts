/**
 * Colecciones de contenido del sitio.
 *
 * Cada colección valida sus datos al hacer el build: si falta un campo, sobra uno
 * (los objetos son estrictos, así se detectan errores de dedo) o una marca no existe,
 * el build falla y dice en qué archivo está el problema.
 *
 * Las imágenes se nombran solo por archivo ("tivoli.jpg") y el esquema comprueba que
 * existan: las fotos en src/assets/img/ y las piezas del visualizador en
 * src/assets/piezas/. Se prefirió a `image()` de Astro, que obliga a escribir rutas
 * relativas ("../../assets/img/tivoli.jpg") en cada JSON.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import marcasJson from './data/marcas.json';

/** Nombre de archivo de imagen, sin carpeta, que debe existir en `carpeta` (relativa a sitio/). */
const archivoEn = (carpeta: string) =>
  z
    .string()
    .regex(/^[\w.-]+\.(jpe?g|png|webp|avif)$/i, 'Debe ser un nombre de archivo de imagen, sin carpeta')
    .refine((nombre) => existsSync(join(process.cwd(), carpeta, nombre)), {
      error: (problema) => `No existe ${carpeta}/${String(problema.input)}`,
    });

/** Foto del sitio, en src/assets/img/ (Astro la optimiza). */
const foto = archivoEn('src/assets/img');
/** Cara de pieza del visualizador, en src/assets/piezas/ (el canvas usa el archivo original). */
const pieza = archivoEn('src/assets/piezas');

/** Medida de la pieza en centímetros; el lado corto va en `ancho`. */
const medida = z
  .strictObject({
    ancho: z.number().positive(),
    largo: z.number().positive(),
  })
  .refine((m) => m.ancho <= m.largo, 'El ancho debe ser el lado corto de la pieza');

/**
 * Referencia a una marca de src/data/marcas.json. Astro solo registra una referencia
 * rota sin detener el build; esta validación previa sí lo detiene.
 */
const idsMarcas = marcasJson.map((m) => m.id);
const marca = z
  .string()
  .refine((id) => idsMarcas.includes(id), {
    error: `La marca no existe; usa una de src/data/marcas.json: ${idsMarcas.join(', ')}`,
  })
  .pipe(reference('marcas'));

/** Orden de aparición en el sitio (1 = primero). */
const orden = z.number().int().positive();

/** Tipos de acabado: alimentan los filtros y los reflejos del visualizador. */
export const TIPOS_ACABADO = ['Brillante', 'Satín', 'Semimate', 'Mate', 'Mate estructurado'] as const;

/** Apariencias del catálogo: alimentan los filtros. Una nueva se agrega aquí. */
export const APARIENCIAS = [
  'Mármol',
  'Mármol travertino',
  'Piedra',
  'Cemento',
  'Madera',
  'Blanco total',
] as const;

const productos = defineCollection({
  // Un archivo por modelo; el nombre del archivo es su URL: tivoli.json → /pisos-y-azulejos/tivoli/
  loader: glob({ pattern: '*.json', base: './src/data/productos' }),
  schema: z.strictObject({
    /** Nombre completo, con sus colores o acabados: "Dolomiti Black / Grey / Ivory". */
    nombre: z.string().min(1),
    /** Nombre sin colores ni acabados: "Dolomiti". */
    nombreCorto: z.string().min(1),
    marca,
    medida,
    rectificado: z.boolean(),
    /** Acabado tal como viene en la ficha técnica: "Vitrificado pulido". */
    acabado: z.string().min(1),
    tiposAcabado: z.array(z.enum(TIPOS_ACABADO)).min(1),
    apariencia: z.enum(APARIENCIAS),
    color: z.string().min(1),
    superficie: z.string().min(1),
    uso: z.string().min(1),
    /** Posición en "Modelos destacados" de la portada; sin este campo no aparece ahí. */
    destacado: z.number().int().min(1).max(8).optional(),
    imagenes: z.strictObject({
      /** Foto de la tarjeta en listados. */
      tarjeta: foto,
      ambientes: z.array(foto),
      otras: z.array(foto),
      /** Textura de varias piezas juntas (efecto al pasar el cursor en el listado). */
      textura: foto,
    }),
    /** Variantes de color o diseño; cada una con las caras de pieza que usa el visualizador. */
    variantes: z
      .array(
        z.strictObject({
          nombre: z.string().min(1),
          piezas: z.array(pieza).min(1),
        }),
      )
      .min(1),
    descargas: z
      .strictObject({
        catalogo: z.url().optional(),
        textura3d: z.url().optional(),
      })
      .optional(),
  }),
});

const marcas = defineCollection({
  loader: file('src/data/marcas.json'),
  schema: z.strictObject({
    id: z.string(),
    nombre: z.string().min(1),
    logo: foto,
    orden,
  }),
});

const catalogos = defineCollection({
  loader: file('src/data/catalogos.json'),
  schema: z.strictObject({
    id: z.string(),
    nombre: z.string().min(1),
    marca,
    pdf: z.url(),
    /** Peso del PDF en MB; arriba de 15 se avisa que es pesado para datos móviles. */
    pesoMb: z.number().positive(),
    orden,
  }),
});

const sucursales = defineCollection({
  loader: file('src/data/sucursales.json'),
  schema: z.strictObject({
    id: z.string(),
    nombre: z.string().min(1),
    ciudad: z.string().min(1),
    direccion: z.string().min(1),
    /**
     * Identificador de la ficha de la sucursal en Google Maps (el "cid"): abre el lugar exacto
     * en "Cómo llegar" y en el mapa. Es el número decimal del segundo valor de `ftid` en el
     * enlace que se copia de Google Maps (0x…:0xbc26… → 13557544655186550582).
     */
    lugarGoogle: z.string().regex(/^\d+$/, 'El cid de Google Maps: solo dígitos'),
    /**
     * Ubicación del local para el marcador del mapa (grados decimales, 6 decimales ≈ 10 cm).
     * En Google Maps: clic derecho sobre el local y copiar los números (latitud, longitud).
     */
    coordenadas: z.strictObject({
      lat: z.number().min(14).max(33, 'Latitud fuera de México'),
      lng: z.number().min(-119).max(-86, 'Longitud fuera de México'),
    }),
    /** 10 dígitos, sin espacios ni lada de país. */
    telefono: z.string().regex(/^\d{10}$/, 'Teléfono de 10 dígitos, sin espacios'),
    /** Número de WhatsApp con lada de país: 52 + 10 dígitos. */
    whatsapp: z.string().regex(/^52\d{10}$/, 'WhatsApp con 52 + 10 dígitos, sin espacios'),
    orden,
    /** Nota interna de lo que falta confirmar con el cliente; no se muestra en el sitio. */
    porConfirmar: z.string().optional(),
  }),
});

const formatos = defineCollection({
  // Formatos de "Explora por formato" (páginas ocultas del sitio actual).
  loader: file('src/data/formatos.json'),
  schema: z.strictObject({
    id: z.string().regex(/^[\d.]+x[\d.]+$/, 'El id es la medida: 60x120'),
    medida,
    modelos: z
      .array(
        z.strictObject({
          nombre: z.string().min(1),
          imagen: foto,
        }),
      )
      .min(1),
  }),
});

/** Guías de compra: un archivo Markdown por guía; el nombre del archivo es su URL (/guias/<archivo>/). */
const guias = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/data/guias' }),
  schema: z.strictObject({
    titulo: z.string().min(1).max(70),
    /** Meta descripción para buscadores. */
    descripcion: z.string().min(50).max(160),
    /** Frase de la tarjeta en el índice de guías. */
    resumen: z.string().min(1).max(160),
    orden,
    /** Fecha de la última revisión del texto (AAAA-MM-DD). */
    actualizado: z.coerce.date(),
  }),
});

/**
 * Páginas «Pisos para…» (/pisos-para/<id>/). El id debe ser un espacio del cuestionario
 * (sala, recamara, cocina, bano): los modelos recomendados salen de sus mismas reglas.
 */
const espacios = defineCollection({
  loader: file('src/data/espacios.json'),
  schema: z.strictObject({
    id: z.enum(['sala', 'recamara', 'cocina', 'bano']),
    nombre: z.string().min(1),
    titulo: z.string().min(1),
    descripcion: z.string().min(50).max(160),
    intro: z.string().min(1).max(340),
    consejos: z
      .array(z.strictObject({ titulo: z.string().min(1), texto: z.string().min(1).max(240) }))
      .length(4),
  }),
});

export const collections = { productos, marcas, catalogos, sucursales, formatos, guias, espacios };
