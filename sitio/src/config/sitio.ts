/**
 * Datos generales del sitio: identidad, contacto, redes y navegación.
 * Es la única fuente de estos valores; los componentes los importan de aquí.
 */

export const SITIO = {
  nombre: 'Baldosarq',
  lema: 'Pisos y recubrimientos',
  tituloPorDefecto: 'Pisos y recubrimientos en Culiacán, Sinaloa',
  descripcionPie:
    'Pisos, azulejos, muebles de baño y grifería. Asesoría, diseño en 3D e instalación en Culiacán.',
  sitioOficial: 'https://baldosarq.com/',
  colorTema: '#1c1b19',
} as const;

export const CONTACTO = {
  /** WhatsApp de las sucursales de Culiacán (formato internacional, sin "+"). */
  whatsappCuliacan: '526674019987',
  whatsappCuliacanTexto: '667 401 9987',
  telefonoPrincipal: { enlace: 'tel:+526674019987', sucursal: 'Costera' },
} as const;

export const REDES = [
  { nombre: 'Instagram', icono: 'instagram', url: 'https://www.instagram.com/baldosarq/' },
  { nombre: 'Facebook', icono: 'facebook', url: 'https://www.facebook.com/Baldosarq/' },
] as const;

export interface EnlaceMenu {
  texto: string;
  ruta: string;
  submenu?: readonly { texto: string; ruta: string }[];
}

/** Menú principal, en el orden en que se muestra. */
export const NAVEGACION: readonly EnlaceMenu[] = [
  {
    texto: 'Productos',
    ruta: '/productos/',
    submenu: [
      { texto: 'Pisos y azulejos', ruta: '/pisos-y-azulejos/' },
      { texto: 'Muebles de baño', ruta: '/muebles-de-bano/' },
      { texto: 'Grifería', ruta: '/griferia/' },
    ],
  },
  {
    texto: 'Inspiración',
    ruta: '/inspiracion/',
    submenu: [
      { texto: 'Ideas y ambientes', ruta: '/inspiracion/' },
      { texto: 'Guías y consejos', ruta: '/guias/' },
      { texto: '¿Qué piso va contigo?', ruta: '/que-piso-va-contigo/' },
    ],
  },
  {
    texto: 'Visualizador',
    ruta: '/visualizador/',
    submenu: [
      { texto: 'Visualizador 3D', ruta: '/visualizador/' },
      { texto: 'Pruébalo en tu cuarto', ruta: '/pruebalo-en-tu-cuarto/' },
    ],
  },
  { texto: 'Servicios', ruta: '/servicios/' },
  { texto: 'Catálogos', ruta: '/catalogos/' },
  { texto: 'Sucursales', ruta: '/sucursales/' },
];

/** Columnas de enlaces del pie de página. */
export const PIE_COLUMNAS = [
  {
    titulo: 'Productos',
    enlaces: [
      { texto: 'Pisos y azulejos', ruta: '/pisos-y-azulejos/' },
      { texto: 'Muebles de baño', ruta: '/muebles-de-bano/' },
      { texto: 'Grifería', ruta: '/griferia/' },
      { texto: 'Catálogos', ruta: '/catalogos/' },
    ],
  },
  {
    titulo: 'Baldosarq',
    enlaces: [
      { texto: 'Servicios', ruta: '/servicios/' },
      { texto: 'Inspiración', ruta: '/inspiracion/' },
      { texto: 'Visualizador', ruta: '/visualizador/' },
      { texto: 'Pruébalo en tu cuarto', ruta: '/pruebalo-en-tu-cuarto/' },
      { texto: '¿Qué piso va contigo?', ruta: '/que-piso-va-contigo/' },
      { texto: 'Guías y consejos', ruta: '/guias/' },
      { texto: 'Mis favoritos', ruta: '/favoritos/' },
      { texto: 'Comparar modelos', ruta: '/comparar/' },
      { texto: 'Sucursales', ruta: '/sucursales/' },
    ],
  },
] as const;
