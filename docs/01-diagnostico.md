# Diagnóstico del sitio actual — Baldosarq

- **URL:** https://baldosarq.com/
- **Fecha de revisión:** 18/12/2026
- **Cómo se revisó:** navegador automatizado (Chromium) a 1366×800 (computadora) y 390×844
  (celular, solo ancho de pantalla). Se recorrieron Inicio, Productos, Pisos y azulejos,
  Muebles de baño, Grifería, Catálogos, Servicios, una ficha de producto, los 19 enlaces de
  producto y los 9 PDF de catálogos.
- **Tecnología (verificado en el HTML):** WordPress + Divi + WooCommerce; slider Depicter en el
  hero; etiqueta de Google Ads y píxel de Meta. No se encontró un ID de Google Analytics 4 en el
  HTML (podría cargarse vía Google Tag Manager; sin confirmar).
- **Secciones:** Inicio, Productos (Pisos y azulejos, Muebles de baño, Grifería),
  Catálogos, Servicios (Ventas, Diseño, Instalación).
- **Sucursales:** 3 en Culiacán (Costera, Sanalona, Zapata).

Leyenda de estado: ✅ confirmado · ⚠️ confirmado con matices · 🆕 hallazgo nuevo de esta revisión.

## Hallazgos

| # | Estado | Hallazgo | Vista | Fase | Captura |
|---|--------|----------|-------|------|---------|
| 1 | ✅ | Promoción vencida. En computadora: botón "CATALOGO PROMOCIONAL BUEN FIN" y banner "¡Renueva en Noviembre!" (Buen Fin 13–17 nov.). En celular el mismo botón dice "CATALOGO PROMOCIONAL SEPTIEMBRE", también en páginas internas. | Ambas | 1 | inicio_computadora, inicio_celular |
| 2 | ✅ | En celular, el título "¡18 MESES SIN INTERESES!" se encima con el párrafo y el hero no muestra imagen (en computadora sí). | Celular | 1 | inicio_celular |
| 3 | ✅ | La portada no muestra fotos de producto ni de ambientes: solo el banner promocional y texto. | Ambas | 2 | inicio_computadora |
| 4 | ✅ | Ortografía en portada: "!18 MESES", "SIN INTERESES!", "!PRECIOS", "DE FABRICA!", "¿Porque elegir", "EL proceso", "CATALOGO". Meta descripción en mayúsculas con "MAS". Mezcla de "tú" y "usted" ("Transforme su espacio…" junto a "tu próximo proyecto"). | Ambas | 1 | inicio_computadora |
| 5 | ✅ | Los nombres de sucursal enlazan a la portada (https://baldosarq.com/). No hay mapa ni "cómo llegar". Los teléfonos de sucursal son texto, no se pueden tocar para llamar. | Ambas | 1 | inicio_computadora |
| 6 | ✅ | No hay formulario en ninguna página. El único contacto es WhatsApp y el botón "Llámanos", ambos al número de Costera. | Ambas | 4 | — |
| 7 | ✅ | Pie con "2024 ©" en todas las páginas, franja naranja vacía y espacios grandes sin contenido. En el encabezado, el botón del catálogo queda debajo de "Llámanos" y fuera de la línea del menú. | Ambas | 1 | inicio_computadora |
| 8 | ⚠️ | Rescatable: "Pisos y azulejos" tiene H1, botón de WhatsApp y 19 productos con foto. Las fichas de producto tienen fotos de ambiente y de pieza en buena calidad: material útil para la nueva portada. | Ambas | Ref. 2 | pisos-y-azulejos_celular |
| 9 | ✅ | El teléfono de Zapata aparece como "669 1543866" (lada de Mazatlán). Confirmado como correcto el 21/12/2026. | Ambas | 1 | inicio_computadora |
| 10 | 🆕 | En computadora la página mide 2591 px de ancho con una ventana de 1366 px: hay desplazamiento horizontal causado por el slider Depicter. Confirmar en Chrome normal. | Computadora | 1 | inicio_computadora (zona gris a la derecha) |
| 11 | 🆕 | La portada no tiene H1; el título de la pestaña está en mayúsculas ("PISOS Y RECUBRIMIENTOS EN SINALOA"). Afecta SEO y accesibilidad. | Ambas | 1 | — |
| 12 | 🆕 | Ícono de carrito en el menú que lleva a la portada; /tienda/ y /carrito/ dan 404 y las fichas no tienen precio ni botón de compra. WooCommerce se usa solo como catálogo. | Ambas | 1 | — |
| 13 | 🆕 | Catálogos desactualizados (Vitromex 2022, Real 2022, varios 2024); "Catálogo Vitromex 2022" abre un PDF de 2023. Los PDF pesan entre 3 y 24 MB, lo que es pesado para abrir en celular. El catálogo promocional vive en Google Drive. | Ambas | 4 | — |
| 14 | 🆕 | En Productos y Servicios aparece un "$" suelto junto a cada categoría ("Pisos y Azulejos $"). | Ambas | 1 | — |
| 15 | 🆕 | En la portada, los títulos del acordeón están redactados como problemas ("No visualizar el resultado final", "Costos y presupuestos") sin decir cómo los resuelve Baldosarq; 4 de 6 están cerrados. | Ambas | 2 | inicio_computadora |
| 16 | 🆕 | El producto Dolomiti enlaza a /productos/dolomitti/ (con redirección y nombre mal escrito); los otros 18 usan /producto/…. Todos los enlaces de producto y PDF responden 200. | Ambas | 1 | — |
| 17 | 🆕 | La página /disenos/ es pública y muestra contenido de plantilla en latín ("Lorem ipsum", "Beauty & Cosmetic Products"). Aparece en el mapa del sitio, así que buscadores la pueden indexar. | Ambas | 1 | — |
| 18 | 🆕 | El mapa del sitio tiene unas 80 páginas de aterrizaje para Culiacán y Mazatlán (una por formato o modelo) que no se enlazan desde el menú. Tienen fotos de ambiente y un formulario de contacto propio. | Ambas | 4 | — |
| 19 | 🆕 | Esas páginas mencionan una sucursal en Mazatlán (Av. Óscar Pérez Escobosa 2600) con su propio WhatsApp, que no aparece en el menú ni en "Sucursales". Ya no existe (confirmado el 21/12/2026). | Ambas | 1 | — |
| 20 | 🆕 | Inconsistencias en los datos de producto: Amani dice acabado "Verificado" (debe ser "Vitrificado"); Marmo Royal Black aparece como 20 × 120 cm en el listado y 60 × 120 cm en su ficha. | Ambas | 1 | — |

## Lo que funciona
- Todas las páginas del menú cargan (200) y los 19 productos y 9 PDF responden.
- Botón flotante de WhatsApp en todas las páginas, con mensaje predefinido.
- Las fichas de producto tienen especificaciones claras (formato, acabado, uso) y varias fotos.

## Límites de esta revisión
- La vista de celular se simuló por ancho de pantalla; falta probar en un teléfono real.
- No se midió velocidad de carga (PageSpeed) ni se revisó Google Business Profile.
