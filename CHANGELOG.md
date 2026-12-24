# Changelog

## [Sin publicar]
### Corregido
- En el visualizador, si se toca «noche» antes de que sus luces estén preparadas, el cambio espera un momento y arranca la transición en lugar de congelar la imagen.
### Cambiado
- El visualizador ya no se traba al cambiar de día a noche: prepara de antemano las luces de día y de noche de cada cuarto.
- Cambiar de cuarto y de piso en el visualizador es más fluido (sin pausas largas en celular).
- Desplazamiento suave con rueda o trackpad en computadora: la página se desliza y se posa despacio. En celular sigue el desplazamiento del sistema.
- Movimiento unificado en todo el sitio: una misma curva suave en botones, tarjetas, menús y paneles; entradas al hacer scroll más largas y escalonadas; transición entre páginas más pausada.
### Corregido
- Con la galería de fotos abierta, la página de atrás ya no se desplaza.
### Corregido
- La prueba de la transición de fotos ya no falla al azar: mide la transición en la página de salida.
- Textos revisados contra el sitio oficial: se quitan las «tinas» (el sitio oficial no las ofrece) y «cotización con o sin instalación» pasa a «la cotización y, si quieres, la instalación».
### Quitado
- «Pruébalo en tu cuarto» (el piso sobre una foto propia). El visualizador 3D queda como la única herramienta para ver el piso.
### Cambiado
- Visualizador 3D rediseñado como estudio oscuro: escena grande con controles flotantes (día/noche, comparar, recorrido, giroscopio, foto y pantalla completa), brújula de giro y panel con pestañas «Piso», «Ajustes» y «Medidas».
- En celular el giro de 360° sigue al dedo en cualquier dirección sin mover la página; la escena queda fija arriba y los modelos se eligen debajo.
- La cámara se mueve con suavidad e inercia, y al cambiar de piso el nuevo se extiende desde el centro de la vista.
- El paso de día a noche es gradual.
### Añadido
- Recorrido automático por el espacio, que se detiene al tocar la vista.
- Giroscopio en celular: mover el teléfono mueve la vista (iPhone pide permiso).
- Pantalla completa también en iPhone, con el panel como hoja deslizable.
- Foto del espacio con la marca y el nombre del piso: en celular se comparte (WhatsApp, Fotos) y en computadora se descarga.
- Enlace para compartir: la dirección guarda modelo, color, acabado, espacio, colocación, dirección, junta y noche, y quien lo abre ve lo mismo.
- Pruebas automáticas del giro táctil, del enlace compartido, del recorrido, la pantalla completa y la foto.
### Añadido
- «Pruébalo en tu cuarto»: la persona sube una foto de su piso, marca las 4 esquinas y ve cualquier modelo encima, a escala real, con la luz y las sombras de su foto. Pincel para recuperar muebles, ajustes de colocación, dirección y junta, foto de ejemplo, guardar la imagen y cotizar con los m². La foto no sale del teléfono.
- Guías de compra: «Porcelanato o cerámico», «Cómo leer una ficha técnica», «Cuánto piso necesito» (con calculadora de m², desperdicio y cajas) y «Colocación y junta».
- Páginas «Pisos para…» sala, recámara, cocina y baño, con consejos y los 8 modelos que más convienen para cada espacio.
- Submenú en «Inspiración» (ideas, guías y cuestionario).
- Pruebas automáticas de «Pruébalo en tu cuarto», la calculadora y las páginas por espacio.
### Cambiado
- En iPhone, la barra de «Cotizar por WhatsApp» ya no queda cortada abajo y la orilla superior ya no se ve con un difuminado blanco.
- El menú de celular abre y cierra con un fundido corto, y su fondo oscuro ya no tapa el aviso de arriba.
- En cada sucursal, el teléfono y «Cómo llegar» siempre van lado a lado.
- En computadora el sitio aprovecha más el ancho de la pantalla: el contenido llega hasta 1,480 px y los márgenes laterales se adaptan al tamaño de la pantalla.
### Añadido
- Portada: 4 fotos de ambientes que rotan con un fundido lento y un acercamiento sutil, con puntos para elegir y botón de pausa.
- Portada: cifras del catálogo (modelos, marcas y sucursales) que cuentan al aparecer.
- Buscador en el listado de pisos: por nombre, color, apariencia, acabado o medida, sin importar acentos y con palabras en español ("gris", "madera").
- Página "Comparar modelos": hasta 3 pisos lado a lado, con lo que cambia marcado; acceso desde favoritos, fichas, listado y pie.
- Datos estructurados para Google: empresa, sucursales como negocio local, pisos como producto y migas de pan.
- Botones y chips que se hunden un poco al presionarlos.
- Pruebas automáticas de las fotos del hero, las cifras, el buscador, el comparador y los datos estructurados.
- Mapa de sucursales con MapLibre y OpenFreeMap (sin clave de API): a todo lo ancho, con los colores y la tipografía de la marca, marcadores propios que caen con un rebote y una tarjeta por sucursal con dirección, horario, "Cómo llegar" y llamar. Cada sucursal tiene "Ver en el mapa".
- Prueba automática del mapa de sucursales.
- Visualizador 3D: sala, cocina y baño completos que se recorren en 360° (arrastre con inercia, botones, teclado y zoom), con sol por la ventana y sus sombras, luces de noche, rincones sombreados y el reflejo real del cuarto en los pisos brillantes. El piso sigue armándose pieza por pieza a escala real.
- Cuestionario "¿Qué piso va contigo?": 4 preguntas y 3 modelos recomendados con sus motivos, con acceso desde la portada, el listado de pisos y el pie.
- Favoritos: corazón en cada tarjeta y en la ficha, contador en el encabezado y página "Mis favoritos" para cotizarlos juntos o mandarlos por WhatsApp.
- Transición entre páginas: la foto del piso viaja de su tarjeta a la ficha (y de regreso), con un fundido corto en el resto de la página.
- Pruebas automáticas del cuestionario, los favoritos y la transición.
### Cambiado
- Portada: la franja amarilla de beneficios bajo el hero pasa a ser una tira con las 3 sucursales y su enlace "Cómo llegar".
- Visualizador: menú de modelos rediseñado (muestra real de cada pieza, puntos de color, contador al filtrar, lista doble con desplazamiento propio en computadora y carrusel en celular).
- Sucursales: "Cómo llegar" y los mapas abren la ficha real de cada sucursal en Google Maps.
- Sucursales en una fila de tres en tableta y computadora.
### Corregido
- Prueba del menú de celular: toca el fondo oscuro en su parte de abajo (la de arriba la cubre el propio menú).
- Con el menú de celular abierto, la página de atrás ya no se desplaza; un fondo oscuro la cubre y tocarlo cierra el menú.
- Visualizador: los nombres largos ya no se salen de su tarjeta y el botón de WhatsApp ya no tapa el último modelo.
- Visualizador en celular: el resumen ya no se encima con la escena fija; el modelo se ve en una etiqueta sobre la escena.
### Retirado
- Sucursal Mazatlán (ya no existe).
- Los mapas de Google incrustados en cada tarjeta de sucursal (los reemplaza el mapa nuevo; "Cómo llegar" sigue abriendo Google Maps).

## [v0.6-astro] — 19/12/2026
### Añadido
- Fase 6, paso 1: proyecto base de Astro en `sitio/` (TypeScript estricto, Prettier, script `verificar`, configuración de Vercel sin indexar).
- Fase 6, paso 2: diseño común (tokens, estilos base, encabezado con menú, pie, aviso de prototipo, acceso fijo a WhatsApp, iconos y tipografías autoalojadas).
- Fase 6, paso 3: datos con esquema (19 modelos, marcas, catálogos, sucursales, formatos, promociones y aviso de privacidad) y franja de promoción que se oculta sola.
- Fase 6, paso 4: 210 fotos de prueba con leyenda y 34 piezas del visualizador; componente `Foto` con AVIF y WebP en varios anchos; el build valida que cada imagen exista.
- Fase 6, paso 5: las 31 páginas del sitio y la 404, con componentes de página reutilizables y cifras calculadas con los datos (probadas contra el prototipo a 1366 y 390 px).
- Fase 6, paso 6a: aparición al hacer scroll, galería con zoom, miniaturas de la ficha, filtros del listado y formulario de cotizar por WhatsApp.
- Fase 6, paso 6b: visualizador en TypeScript por módulos, idéntico al del prototipo.
- Fase 6, paso 7: pruebas automáticas con Playwright (86, en celular y computadora), medición con Lighthouse y capturas "después".
- Fase 6, paso 8: despliegue en Vercel desde `sitio/`; las pruebas pueden correr contra la URL publicada (`URL_SITIO`).
- Fase 6, paso 9: cierre de la fase; producción pasa del prototipo al sitio en Astro.
### Corregido
- Vercel buscaba la carpeta `prototipo`: `vercel.json` fija el build y la carpeta `dist`.
- Visualizador sin bloqueos al dibujar el piso; contraste del antetítulo sobre amarillo; orden de títulos en Sucursales y Catálogos.
### Retirado
- Prototipo estático, generador y configuración de Vercel de la raíz (referencia en `v0.5-publicacion`).

## [v0.5-publicacion] — 18/12/2026
### Añadido
- Fase 5: leyenda "IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL" en cada foto y aviso de prototipo en todas las páginas.
- Fase 5: imágenes incluidas en el repo y configuración para Vercel (`vercel.json`, `.vercelignore`, `robots.txt`, `noindex`).
- Fase 5: visualizador nuevo (piso a escala real pieza por pieza, 3 espacios, color, acabado, colocación, junta, día/noche, comparar, calculadora).
### Corregido
- Portada borrosa: las imágenes ya no se amplían y el hero usa una foto de 1500 px.
- Las etiquetas sobre fotos pasan a la esquina superior para no tapar la leyenda.

## [v0.4-sitio-completo] — 18/12/2026
### Añadido
- Fase 4: sitio completo de 31 páginas con fotos y textos reales (docs/06-sitio-completo.md).
- Fase 4: formulario de cotización por WhatsApp, catálogos dentro del sitio, sucursales con mapa y aviso de privacidad.
- Herramientas: generador de páginas (`construir.py`) y descarga de imágenes (`descargar_imagenes.py`).
### Cambiado
- La portada ahora usa fotos reales, logotipos de marcas y la sucursal Mazatlán; sin testimonios hasta tener reales.

## [v0.3-interaccion] — 18/12/2026
### Añadido
- Fase 3: aparición al hacer scroll, galería con zoom y visualizador de pisos (docs/05-fase-3-interaccion.md).

## [v0.2-portada] — 18/12/2026
### Añadido
- Fase 2: rediseño de la portada (hero con foto, categorías, ambientes, destacados, proceso, testimonios, sucursales, CTA fijo de WhatsApp).
- Fase 2: documento docs/04-fase-2-portada.md y capturas "después".

## [v0.1-diagnostico] — 18/12/2026
### Añadido
- Estructura inicial del proyecto, CLAUDE.md, README y documentos base.
- Diagnóstico validado el 18/12/2026: 16 hallazgos (9 confirmados, 7 nuevos).
- Capturas "antes": portada en computadora y celular, Pisos y azulejos en celular.
- Fase 1: lista de arreglos para Divi (docs/03-fase-1-arreglos.md).
- Fase 1: portada del prototipo con los arreglos aplicados y capturas "después".
