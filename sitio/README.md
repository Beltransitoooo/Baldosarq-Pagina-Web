# Sitio Baldosarq (Astro)

Sitio nuevo para Baldosarq, hecho desde cero con [Astro](https://astro.build) y salida
estática. El plan completo está en [`../docs/08-plan-astro.md`](../docs/08-plan-astro.md).

## Requisitos

- Node.js 24 (ver `.nvmrc`; el mínimo que pide Astro está en `package.json` → `engines`).
- Google Chrome instalado, para las pruebas (Playwright lo usa en lugar de descargar un navegador).

## Comandos

Desde esta carpeta (`sitio/`):

| Comando             | Qué hace                                                        |
| ------------------- | --------------------------------------------------------------- |
| `npm install`       | Instala dependencias.                                           |
| `npm run dev`       | Servidor de desarrollo en http://localhost:4321/.               |
| `npm run build`     | Genera el sitio estático en `dist/`.                            |
| `npm run preview`   | Sirve `dist/` para revisarlo como quedará publicado.            |
| `npm run check`     | Revisa tipos y errores de Astro.                                |
| `npm run format`    | Da formato a todo el código con Prettier.                       |
| `npm run verificar` | Formato + revisión + build: correrlo antes de cada commit.      |
| `npm run pruebas`   | Pruebas de Playwright sobre `dist/` (correr después del build). |

Las pruebas (`pruebas/`) recorren cada página en celular (390 px) y computadora (1366 px):
respuesta, un solo `h1`, aviso de prototipo, `noindex`, imágenes rotas, desplazamiento
hacia los lados y errores de consola; además revisan todos los enlaces internos y las
funciones interactivas (menú, galería, ficha, filtros, cotización, visualizador,
cuestionario y favoritos).

Para probar el sitio ya publicado: `URL_SITIO=https://tu-url.vercel.app npm run pruebas`.
La prueba de que la foto del piso viaja a la ficha corre solo así: `astro preview` envía
`Cache-Control: no-cache` y con eso Chrome omite la transición entre páginas.

## Notas de código

- Al compactar el HTML, Astro elimina el salto de línea entre un texto y una etiqueta en
  línea. Si un enlace va después de un texto en otra línea, escribe `{' '}` al final del
  texto para conservar el espacio.
- La transición entre páginas es CSS (`@view-transition` en `src/styles/base.css`); la foto
  principal de la ficha se llama `piso-<id>` y `src/scripts/transiciones.ts` le da ese
  nombre solo a la tarjeta que se abre. Un elemento nuevo que deba "viajar" necesita un
  nombre único en cada página.
- El cuestionario recomienda con los datos de cada modelo (`src/lib/cuestionario.ts`): el
  tono se deduce del campo `color`. Un color con una palabra nueva (por ejemplo "verde")
  se agrega en `TONOS_POR_PALABRA`.
- Los favoritos viven en el navegador de cada persona (`localStorage`); no se envían a
  ningún lado.
- El visualizador es 3D con [three.js](https://threejs.org) (única dependencia fuera de
  Astro; solo se carga en `/visualizador/`). Archivos en `src/scripts/visualizador/`:
  - `piso.ts` arma la textura del piso pieza por pieza, a escala real, y una máscara de
    juntas (relieve, brillo y reflejo).
  - `espacios.ts` modela la sala, la cocina y el baño completos (cuatro muros), en metros.
  - `texturas.ts` dibuja en `<canvas>` la madera, la tela, la piedra, el cielo y los cuadros.
  - `visor.ts` dibuja la escena: sol por la ventana con sombras, luces de noche, reflejo
    real del cuarto en el piso (cámara espejo), vista 360° y comparación lado a lado. Solo
    dibuja cuando algo cambia.
  - `index.ts` conecta los controles de la página.
- Buscador del listado de pisos: `src/lib/buscar.ts` normaliza el texto (sin acentos ni
  mayúsculas) y tiene la lista de sinónimos en español ("gris" → Grey). Para que una palabra
  nueva encuentre modelos, se agrega ahí.
- Comparador (`/comparar/`): `src/scripts/comparar.ts`. Usa las mismas especificaciones
  que la ficha (`especificaciones()` en `src/lib/productos.ts`).
- Fotos del hero de la portada: la lista está al inicio de `src/pages/index.astro`
  (`fotosHero`); el movimiento, en `src/scripts/portada.ts`.
- Datos estructurados para Google: `src/lib/datosEstructurados.ts`. Usan `site` de
  `astro.config.mjs`; al lanzar en el dominio final, se cambia ahí.
- El mapa de sucursales usa [MapLibre GL JS](https://maplibre.org) con el estilo gratuito
  Positron de [OpenFreeMap](https://openfreemap.org) (sin clave de API). Solo se descarga en
  `/sucursales/` cuando el mapa está por verse.
  - `src/lib/estiloMapa.ts` recolorea el estilo con la paleta de la marca y le pone las
    tipografías del sitio con la propiedad `font-faces` de MapLibre.
  - `src/scripts/mapa-sucursales.ts` crea el mapa, los marcadores y sus tarjetas.
  - `src/components/MapaSucursales.astro` tiene la estructura y los estilos.
  - Las coordenadas de cada sucursal están en `src/data/sucursales.json` (`coordenadas`).
  - El worker de MapLibre se importa con `?worker&url` y se registra con `setWorkerUrl`,
    porque Vite no resuelve solo su ruta.
- Las pruebas del visualizador están marcadas como lentas: el navegador de pruebas dibuja
  el 3D por software, sin tarjeta gráfica.

## Contenido

Los datos viven en `src/data/` y se validan al hacer el build (`src/content.config.ts`).
Si algo está mal, el build se detiene y dice en qué archivo.

| Cambio                             | Archivo                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Agregar o editar un modelo de piso | `src/data/productos/<slug>.json` (el nombre es su URL)                                                   |
| Modelos destacados de la portada   | Campo `destacado` (1 a 8) en el modelo                                                                   |
| Promoción                          | `src/data/promociones.json`: `texto`, `inicio` y `fin` (AAAA-MM-DD), y opcional `enlace` + `textoEnlace` |
| Sucursal, teléfono o WhatsApp      | `src/data/sucursales.json`                                                                               |
| Catálogo PDF                       | `src/data/catalogos.json`                                                                                |
| Marca                              | `src/data/marcas.json`                                                                                   |
| Aviso de privacidad                | `src/data/aviso-de-privacidad.md`                                                                        |
| Guía de compra                     | `src/data/guias/<slug>.md` (el nombre es su URL; `orden` decide el lugar)                                |
| Espacio de «Pisos para…»           | `src/data/espacios.json` (sala, recámara, cocina, baño; 4 consejos cada uno)                             |

Una apariencia o un tipo de acabado nuevo se agrega primero en las listas de
`src/content.config.ts`.

## Despliegue

En Vercel: proyecto con _Root Directory_ `sitio` y preset **Astro**. `vercel.json` fija el
comando de build y la carpeta de salida (`dist`), así que no dependen de lo que diga el
panel, y agrega los encabezados `noindex` y la caché de los archivos generados.

El primer build tarda unos 15 minutos en Vercel porque genera las versiones de las 210
fotos (1,605 archivos); en los siguientes, la caché de imágenes debería acortarlo.

## Mientras sea prototipo

El sitio no se indexa (`robots.txt`, `X-Robots-Tag` y `<meta name="robots">`) y debe
mostrar en todas las páginas que no es el sitio oficial de Baldosarq.
