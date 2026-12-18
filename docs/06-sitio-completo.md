# Fase 4 — Sitio completo y captación

Prototipo: `prototipo/` (31 páginas) · Cómo abrirlo: ver `README.md`.

El prototipo deja de ser solo la portada: cubre todas las secciones del sitio actual,
con sus fotos, productos y textos reales, rediseñadas con la línea de las fases 1 a 3.

## Mapa del sitio

| Página | Archivo | Qué resuelve |
|---|---|---|
| Inicio | `index.html` | Hero con foto, 4 categorías, 8 modelos destacados, ambientes, servicios, visualizador, marcas, 4 sucursales y cierre. Hallazgos 1, 2, 3, 7, 11, 15. |
| Productos | `productos.html` | Entrada a las 3 líneas, sin el "$" suelto (hallazgo 14). |
| Pisos y azulejos | `pisos-y-azulejos.html` | 19 modelos con filtros por formato, apariencia y acabado; más de 30 líneas adicionales agrupadas por formato (10 × 20 a 120 × 240 cm). |
| Fichas de producto | `pisos/<modelo>.html` (19) | Fotos con zoom, especificaciones, botones de cotizar y WhatsApp, enlace al visualizador, descarga de catálogo y textura 3D, modelos relacionados. |
| Muebles de baño | `muebles-de-bano.html` | Tinas, lavabos y sanitarios con galería. |
| Grifería | `griferia.html` | Monomandos, mezcladoras y regaderas con galería. |
| Inspiración | `inspiracion.html` | Galería de ambientes por espacio y por modelo. |
| Visualizador | `visualizador.html` | Los 19 pisos con textura real sobre una sala; filtra por apariencia y lleva a cotizar o a la ficha. |
| Servicios | `servicios.html` | Ventas, diseño en 3D e instalación, con fotos y el proceso en 4 pasos. |
| Catálogos | `catalogos.html` | 9 catálogos con marca, año y peso del PDF (hallazgo 13). |
| Sucursales | `sucursales.html` | 4 sucursales con mapa, llamada y "Cómo llegar" (hallazgo 5). |
| Cotizar | `cotizar.html` | Formulario de cotización (hallazgo 6). |
| Aviso de privacidad | `aviso-de-privacidad.html` | Texto del aviso actual con formato legible. |

## Formulario de cotización
- Campos: producto, modelo, tipo de espacio (obligatorio), tipo de proyecto, largo y ancho
  (calcula los m²), instalación, sucursal, nombre y comentarios.
- Llega prellenado desde una ficha o desde el visualizador (`cotizar.html?modelo=tivoli`).
- Muestra en vivo el mensaje que se va a enviar y una recomendación general de comprar
  un 10 % extra por cortes y reposiciones.
- Al enviar abre WhatsApp con el mensaje armado, al número de la sucursal elegida.
  **No guarda datos**: no hay servidor ni base de datos.

## Cómo se construye
- `herramientas/construir.py` genera las 31 páginas a partir de
  `prototipo/_fuente/datos/` (productos, formatos y aviso) y un diseño común
  (encabezado, menú, pie, CTA fijo y galería).
- `herramientas/descargar_imagenes.py` descarga las 210 imágenes del sitio actual y
  las optimiza a 1600 px y 640 px. Quedan en `prototipo/img/sitio/`. (Desde la fase 5
  se suben al repo con leyenda de imagen de prueba; ver `07-publicacion.md`.)

## Pruebas (18/12/2026, Chrome con Playwright)
| Prueba | Resultado |
|---|---|
| Enlaces internos e imágenes en las 31 páginas | 0 rotos |
| Desplazamiento horizontal a 390 px (celular) y 1366 px | Ninguno (se corrigió en las fichas) |
| Un solo H1 por página | Sí |
| Filtros de pisos (p. ej. Madera → 2 modelos; Limpiar → 19) | Funcionan |
| Chips de formato en "Explora por formato" | Funcionan |
| Ficha: miniaturas y galería con zoom | Funcionan |
| Visualizador: textura real, `?modelo=` y enlaces a cotizar y ficha | Funcionan (se corrigió la ruta de la textura) |
| Cotizar: campo obligatorio, cálculo de m² (5 × 4 = 20.00) y número de WhatsApp por sucursal | Funcionan |
| Errores en consola | Ninguno |

## Pendiente
- Probar en un teléfono real y medir velocidad de carga.
- Confirmar con el cliente los puntos nuevos de `docs/pendientes.md` (Mazatlán, Marmo,
  páginas de aterrizaje, /disenos/, autorización de fotos, horarios).
- Testimonios reales para la portada.
- Notas para pasar a Divi: cada sección generada corresponde a un módulo de Divi
  (sección + fila + módulo de texto, imagen o galería); el formulario puede hacerse con
  el módulo de contacto o con un enlace de WhatsApp como en el prototipo.
