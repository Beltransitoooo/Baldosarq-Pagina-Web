# Bitácora de decisiones

| Fecha | Decisión | Motivo |
|-------|----------|--------|
| 18/12/2026 | Prototipo en HTML, CSS y JS sin frameworks. | Fácil de abrir y de pasar después a Divi. |
| 18/12/2026 | Diseño mobile-first. | El hallazgo 2 muestra que la vista en celular es la más dañada. |
| 18/12/2026 | Paleta basada en la marca (amarillo, naranja, rojo, negro), con más aire y menos saturación. | Respetar la identidad actual y mejorar la legibilidad. |
| 18/12/2026 | El repositorio en GitHub es público. | Decisión del equipo; el sitio es un proyecto propio que no se presenta ni se despliega hasta terminarlo. |
| 18/12/2026 | Usar las fotos de ambiente de las fichas de producto como referencia visual para la portada. | Son las de mejor calidad del sitio actual (hallazgo 8); su uso final requiere autorización del cliente. |
| 18/12/2026 | La fase 1 conserva la estructura y los colores actuales; solo corrige. | Que el cliente vea qué se arregla sin mezclarlo con el rediseño (fase 2). |
| 18/12/2026 | Botón "Ver catálogo de ofertas" sin mes ni temporada. | Evitar que la promoción vuelva a quedar vencida (hallazgo 1). |
| 18/12/2026 | Hero con mensaje permanente ("Precios de fábrica…") en lugar de una promoción. | No hay una promoción vigente confirmada; el mensaje sale de textos que el sitio ya usa. |
| 18/12/2026 | Tratar al cliente de "tú" en todo el sitio. | Es la forma más usada en el sitio actual; se corrigen los textos en "usted". |
| 18/12/2026 | Naranja #ff6500 y rojo #e02b20 tomados del CSS del sitio; amarillo #f2d600 aproximado. | El amarillo no aparece en el CSS; falta el código oficial (ver pendientes). |
| 18/12/2026 | Acordeón con `<details>` nativo y enlaces a Maps por búsqueda de dirección. | Funciona sin JS y es fácil de pasar a Divi; las fichas de Google de cada sucursal no se han confirmado. |
| 18/12/2026 | Portada con hero de foto, categorías, ambientes, destacados, proceso, testimonios, sucursales y cierre. | Alcance de la fase 2; cada sección responde a un hallazgo o a llevar a cotizar. |
| 18/12/2026 | Paleta suavizada: amarillo #f5cf3a, naranja #ef6a1f, rojo #cf3b2b, tinta #1c1b19, fondos blanco y crema. | Más aire y menos saturación, sin perder la identidad. El rojo con texto blanco cumple el contraste AA. |
| 18/12/2026 | CTA fijo: barra inferior en celular y botón flotante en computadora, visible solo cuando el hero sale de pantalla. | Cotizar siempre a la mano sin duplicar botones en la primera pantalla. |
| 18/12/2026 | Franja de promoción que se oculta sola al pasar su fecha de fin. | Evita que se repita el hallazgo 1 (promoción vencida). |
| 18/12/2026 | Texturas CSS como marcadores de foto; testimonios como espacios marcados "pendiente". | No usar fotos sin autorización ni inventar testimonios. |
| 18/12/2026 | Destacados con 4 productos reales del catálogo actual. | Datos verificados en el sitio (formato y acabado). |
| 18/12/2026 | Aparición al hacer scroll: 0.5 s, 16 px, escalonado de 70 ms, una sola vez. | Movimiento corto y discreto que guía la lectura sin distraer ni retrasar. |
| 18/12/2026 | Sin animaciones con "reducir movimiento" ni sin JS. | Accesibilidad: el contenido nunca depende de la animación para verse. |
| 18/12/2026 | Galería con `<dialog>` nativo, zoom por toque y deslizar para cambiar. | Accesible de fábrica (foco, Esc) y familiar en celular; sin librerías. |
| 18/12/2026 | Visualizador de pisos con CSS y 4 modelos reales, marcado como simulación. | Responde a "no visualizar el resultado final" y lleva al render 3D en tienda. |
| 18/12/2026 | El prototipo pasa de portada a sitio completo: 31 páginas (portada, productos, 3 categorías, 19 fichas, inspiración, visualizador, servicios, catálogos, sucursales, cotizar y aviso de privacidad). | Una propuesta con todas las secciones del sitio actual muestra el alcance real del rediseño. |
| 18/12/2026 | Las páginas se generan con `herramientas/construir.py` a partir de datos JSON y un diseño común. | 19 fichas y 31 páginas con el mismo encabezado y pie: editar a mano sería lento y propenso a errores. El resultado sigue siendo HTML estático, fácil de pasar a Divi. |
| 18/12/2026 | Se usan las fotos y textos reales del sitio actual, pero las imágenes quedan solo en local (`prototipo/img/sitio/`, fuera de git). | Dan peso a la propuesta; el repositorio es público y las fotos son material del cliente sin autorización para redistribuir. Se recuperan con `herramientas/descargar_imagenes.py`. |
| 18/12/2026 | Imágenes optimizadas a 1600 px (calidad 78) con versión de 640 px para celular (`srcset`). | Las originales pesan hasta varios MB; en celular se descarga la versión chica. |
| 18/12/2026 | Se muestra la sucursal Mazatlán, tomada de las páginas de aterrizaje. | Aparece en el sitio con dirección y WhatsApp; su vigencia queda por confirmar (pendientes). |
| 18/12/2026 | Se corrigen errores de datos en el prototipo: "Vitrificado" en Amani y "Dolomiti" en el enlace. Marmo usa el formato de su ficha (60 × 120 cm). | La ficha es la fuente más detallada; la discrepancia queda en pendientes. |
| 18/12/2026 | Se quitan los testimonios de la portada hasta tener reseñas reales autorizadas. | No inventar testimonios; un espacio "pendiente" resta credibilidad en una presentación. |
| 18/12/2026 | Formulario de cotización que arma un mensaje de WhatsApp a la sucursal elegida; no guarda datos. | Sin servidor ni base de datos que administrar, y el cliente ya atiende por WhatsApp. |
| 18/12/2026 | Visualizador con las 19 texturas reales y escala según el tamaño de pieza. | La simulación se parece más al piso real y conecta con la ficha y la cotización de cada modelo. |
| 18/12/2026 | Catálogos dentro del sitio como tarjetas con marca, año y peso del PDF; los PDF siguen enlazados al sitio actual. | Que el usuario sepa qué descarga y cuánto pesa antes de abrirlo en celular (hallazgo 13). |
| 18/12/2026 | Las imágenes del sitio actual se suben al repo y se publican, cada una con la leyenda "IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL" y la nota de que es externa y propiedad de su titular. | Decisión del equipo para desplegar el prototipo en Vercel. La leyenda deja claro que no son nuestras y que su uso es temporal e ilustrativo. Sustituye la decisión de mantenerlas solo en local. |
| 18/12/2026 | Los logotipos de marca no llevan leyenda estampada; se aclara su propiedad con una nota bajo la franja de marcas. | Son chicos y sobre fondo blanco: la leyenda sería ilegible y taparía el logotipo. |
| 18/12/2026 | Las piezas que usa el visualizador (`img/visualizador/`) van sin leyenda; la escena muestra el aviso. | Se repiten como mosaico: una leyenda en cada pieza llenaría el piso de texto. |
| 18/12/2026 | Las imágenes ya no se amplían; el `srcset` usa los anchos reales. La foto de la portada se cambia por la versión de 1500 px de Carrara Polaris. | La portada se veía borrosa porque la original medía 500 × 500 px y se había ampliado a 1600 px. |
| 18/12/2026 | Aviso de "prototipo, no es el sitio oficial" en todas las páginas, pie sin "© Grupo Baldosarq. Todos los derechos reservados" y sitio sin indexar (`noindex`, `X-Robots-Tag`, `robots.txt`). | Al publicarse, nadie debe confundir el prototipo con el sitio oficial ni encontrarlo en buscadores en su lugar. |
| 18/12/2026 | Despliegue en Vercel como sitio estático: solo `prototipo/`, sin build. El usuario hace el despliegue. | Es HTML, CSS y JS sin dependencias; no hace falta compilar. |
| 18/12/2026 | Visualizador nuevo: piso armado pieza por pieza a escala real con las fotos de pieza, en perspectiva correcta, con 3 espacios, variantes de color, acabado con reflejo, colocación, dirección, junta, día/noche, comparación A/B, pantalla completa y calculadora de piezas. | El anterior repetía una textura sin escala; el nuevo permite decidir con más información y lleva a cotizar con las opciones elegidas. |
| 18/12/2026 | La calculadora del visualizador da piezas (con 10 % extra), no cajas. | No tenemos el dato de piezas por caja de cada modelo; se indica confirmarlo en sucursal. |
| 18/12/2026 | La propuesta pasa a ser un sitio nuevo desde cero, independiente del WordPress + Divi actual. | Decisión del usuario: presentarlo como propuesta de desarrollador sin tocar el código del cliente. Deja sin efecto la regla de "fácil de pasar a Divi". |
| 18/12/2026 | El contenido lo actualiza el desarrollador; sin CMS. | Decisión del usuario. Evita el costo y la complejidad de un CMS; los datos viven en archivos del repo. |
| 18/12/2026 | Framework: Astro con salida estática, en `sitio/` dentro del mismo repo. React solo si una función lo requiere. | Reutiliza el diseño, los datos y el JS del prototipo; carga rápido y es bueno para SEO; Next.js solo tendría sentido con tienda en línea. Plan en docs/08-plan-astro.md. |
| 18/12/2026 | Se retira del repo el prototipo estático (`prototipo/`, `herramientas/`, `vercel.json` de la raíz) y el sitio empieza desde cero en `sitio/`. | Pedido del usuario. El prototipo queda completo en la etiqueta `v0.5-publicacion` y su diseño se porta al sitio nuevo. Las descargas originales se guardan en `_local/` (fuera de git). |
| 18/12/2026 | Astro 7.5.2, TypeScript estricto, Prettier y un script `verificar` (formato + `astro check` + build). | Código limpio y consistente; cada commit se puede validar con un solo comando. |
| 18/12/2026 | URLs con diagonal final (`/pisos-y-azulejos/tivoli/`) y precarga de enlaces al pasar el cursor. | URLs limpias y estables; navegación más rápida sin JavaScript propio. |
| 18/12/2026 | Se deniega el script de instalación de `fsevents` (npm 11 los bloquea por defecto). | Es un vigilante de archivos opcional de macOS que ya trae su binario; no hace falta ejecutar scripts de terceros. |
| 18/12/2026 | Los commits no llevan línea de coautoría y los push los hace el usuario. | Pedido del usuario: no aparecer con colaboradores externos en el repo. |
| 18/12/2026 | Estilos globales solo para tokens y base; cada componente lleva sus estilos y su script en su archivo `.astro`. | Cada pieza se entiende y se cambia en un solo lugar, sin un CSS monolítico. |
| 18/12/2026 | Menú, contactos y redes en `src/config/sitio.ts`; la sección activa del menú se calcula con la URL. | Una sola fuente de datos; nada se marca a mano en cada página. |
| 18/12/2026 | Tipografías autoalojadas con Fontsource (subconjunto latino): Urbanist 600/700/800 y Open Sans 400/600/700. | Carga más rápida, sin pedir nada a Google Fonts; el subconjunto latino incluye acentos, ñ, ¿ y ¡. Se quitó Urbanist 500 (no se usaba) y se agregó Open Sans 700 para las negritas. |
| 18/12/2026 | El acceso fijo a WhatsApp se oculta mientras está a la vista el elemento marcado con `data-cta-referencia`. | Misma regla del prototipo (no repetir botones en pantalla), ahora explícita en lugar de depender de clases de otras secciones. |
