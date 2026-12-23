/**
 * Datos estructurados (schema.org en JSON-LD) para que Google entienda el negocio: la
 * empresa, cada sucursal como negocio local, cada piso como producto y las migas de pan.
 * Todo sale de los archivos de datos; no se agrega nada que no esté en ellos (por ejemplo,
 * no hay horarios ni precios, así que no se declaran).
 *
 * Las URL deben ser absolutas: se arman con `site` de astro.config.mjs.
 */
import { REDES, SITIO } from '../config/sitio';
import type { Producto, Sucursal } from './datos';
import { enlaceMapa } from './formato';
import { especificaciones, urlProducto } from './productos';

type Nodo = Record<string, unknown>;

const absoluta = (ruta: string, base: URL) => new URL(ruta, base).href;
const idOrganizacion = (base: URL) => absoluta('/#organizacion', base);
const idSucursal = (s: Sucursal, base: URL) => absoluta(`/sucursales/#${s.id}`, base);

/** La empresa y el sitio. */
export function organizacion(base: URL): Nodo[] {
  return [
    {
      '@type': 'Organization',
      '@id': idOrganizacion(base),
      name: SITIO.nombre,
      description: SITIO.descripcionPie,
      url: absoluta('/', base),
      logo: absoluta('/favicon.svg', base),
      sameAs: REDES.map((r) => r.url),
    },
    {
      '@type': 'WebSite',
      '@id': absoluta('/#sitio', base),
      name: SITIO.nombre,
      url: absoluta('/', base),
      inLanguage: 'es-MX',
      publisher: { '@id': idOrganizacion(base) },
    },
  ];
}

/**
 * Separa la dirección guardada en un solo texto ("Calle 123, Colonia, C.P. 80000, Culiacán,
 * Sin.") en las partes que pide schema.org.
 */
function direccionPostal(s: Sucursal): Nodo {
  const partes = s.data.direccion.split(',').map((p) => p.trim());
  const iCp = partes.findIndex((p) => /^C\.?P\.?\s*\d{5}$/i.test(p));
  const calle = (iCp >= 0 ? partes.slice(0, iCp) : partes.slice(0, -2)).join(', ');
  return {
    '@type': 'PostalAddress',
    streetAddress: calle,
    postalCode: iCp >= 0 ? partes[iCp]!.replace(/\D/g, '') : undefined,
    addressLocality: s.data.ciudad,
    addressRegion: 'Sinaloa',
    addressCountry: 'MX',
  };
}

/** Cada sucursal como tienda de pisos (negocio local) de la empresa. */
export function sucursales(lista: Sucursal[], base: URL): Nodo[] {
  return lista.map((s) => ({
    '@type': 'HomeAndConstructionBusiness',
    '@id': idSucursal(s, base),
    name: `${SITIO.nombre} ${s.data.nombre}`,
    url: absoluta(`/sucursales/#${s.id}`, base),
    parentOrganization: { '@id': idOrganizacion(base) },
    address: direccionPostal(s),
    geo: {
      '@type': 'GeoCoordinates',
      latitude: s.data.coordenadas.lat,
      longitude: s.data.coordenadas.lng,
    },
    telephone: `+52${s.data.telefono}`,
    hasMap: enlaceMapa(s.data.lugarGoogle),
    image: absoluta('/favicon.svg', base),
  }));
}

/** Un modelo de piso como producto (sin precio: el sitio no publica precios). */
export function producto(p: Producto, marca: string, imagenes: string[], base: URL): Nodo {
  return {
    '@type': 'Product',
    '@id': absoluta(`${urlProducto(p.id)}#producto`, base),
    name: `${marca} ${p.data.nombre}`,
    url: absoluta(urlProducto(p.id), base),
    image: imagenes.map((i) => absoluta(i, base)),
    brand: { '@type': 'Brand', name: marca },
    category: 'Pisos y azulejos',
    material: 'Porcelanato',
    color: p.data.color,
    description: `Piso ${marca} ${p.data.nombre}, ${especificaciones(p, marca)
      .filter(([etiqueta]) => etiqueta !== 'Marca')
      .map(([etiqueta, valor]) => `${etiqueta.toLowerCase()}: ${valor}`)
      .join('; ')}.`,
    additionalProperty: especificaciones(p, marca)
      .filter(([etiqueta]) => etiqueta !== 'Marca')
      .map(([name, value]) => ({ '@type': 'PropertyValue', name, value })),
  };
}

/** Una guía de compra como artículo, publicado por la empresa. */
export function articulo(
  g: { titulo: string; descripcion: string; actualizado: Date },
  actual: URL,
  base: URL,
): Nodo {
  const fecha = g.actualizado.toISOString().slice(0, 10);
  return {
    '@type': 'Article',
    headline: g.titulo,
    description: g.descripcion,
    inLanguage: 'es-MX',
    datePublished: fecha,
    dateModified: fecha,
    url: actual.href,
    author: { '@id': idOrganizacion(base) },
    publisher: { '@id': idOrganizacion(base) },
  };
}

/** Migas de pan; el último paso es la página actual. */
export function migas(pasos: { texto: string; href?: string }[], actual: URL, base: URL): Nodo {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: pasos.map((paso, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: paso.texto,
      item: absoluta(paso.href ?? actual.pathname, base),
    })),
  };
}

/** El bloque JSON-LD listo para insertar (escapa "<" para que no cierre el <script>). */
export function jsonLd(nodos: Nodo[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodos }).replace(/</g, '\\u003c');
}
