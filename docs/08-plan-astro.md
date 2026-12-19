# Fase 6 — Plan de migración a Astro

Rama: `fase-6-astro` · Etiqueta al cerrar: `v0.6-astro`.

## Avance
| Paso | Estado | Fecha |
|---|---|---|
| 1. Proyecto base | ✅ Hecho | 18/12/2026 |
| 2. Diseño común | ✅ Hecho | 18/12/2026 |
| 3. Datos con esquema | ✅ Hecho | 18/12/2026 |
| 4. Imágenes | ✅ Hecho | 18/12/2026 |
| 5. Páginas | ✅ Hecho | 18/12/2026 |
| 6. Interacción | ✅ Hecho | 18/12/2026 |
| 7. Paridad y pruebas | ✅ Hecho | 18/12/2026 |
| 8. Despliegue | ✅ Hecho | 19/12/2026 |
| 9. Cierre | ✅ Hecho | 19/12/2026 |

**Paso 1, qué quedó:** Astro 7.5.2 con TypeScript estricto; Prettier (con soporte de
Astro), EditorConfig y `.nvmrc` (Node 24); scripts `check`, `format` y `verificar`; salida
estática con URLs limpias y precarga de enlaces; `vercel.json` y `robots.txt` sin
indexar; favicon de la marca. Se retiró el prototipo anterior (queda en
`v0.5-publicacion`). `npm run verificar`: sin errores ni advertencias.

**Paso 2, qué quedó:**
- `src/styles/tokens.css` (paleta, tipografía, medidas y puntos de quiebre documentados) y
  `src/styles/base.css` (reinicio, utilidades, botones y movimiento reducido), portados
  del prototipo sin cambios visuales.
- `src/config/sitio.ts`: identidad, contacto, redes, menú y columnas del pie en un solo
  lugar; `src/lib/whatsapp.ts` arma los enlaces de WhatsApp.
- Componentes con sus estilos y su script: `AvisoPrototipo`, `Encabezado` (menú con
  submenú; marca la sección actual sola), `Pie`, `CtaFijo` (se oculta mientras el
  elemento `[data-cta-referencia]` está a la vista), `Icono` + `SpriteIconos` y
  `BotonWhatsApp`.
- `src/layouts/Base.astro` une todo; tipografías Urbanist y Open Sans servidas por el
  propio sitio (solo los pesos que se usan).
- Probado en Chrome a 1366 y 390 px: sin desborde; menú abre, cierra con Esc y devuelve
  el foco; submenú visible con teclado; tipografías cargadas.

**Paso 3, qué quedó:**
- `src/content.config.ts`: colecciones `productos` (un JSON por modelo), `marcas`,
  `catalogos`, `sucursales` y `formatos`, con objetos estrictos (un campo mal escrito
  detiene el build), listas cerradas de apariencias y tipos de acabado, y referencias a
  marcas que también detienen el build si la marca no existe.
- Datos portados del prototipo, con textos normalizados (mayúscula solo al inicio) y las
  variantes del visualizador escritas en cada modelo en lugar de deducirlas del nombre de
  archivo. La medida se guarda como números; el texto "60 × 120 cm" se calcula.
- `src/data/promociones.json` (vacío) validado en `src/lib/promociones.ts`; la franja de
  promoción ya está en el layout y se oculta sola al vencer.
- `src/data/aviso-de-privacidad.md` (texto del sitio actual, sin cambios).
- `src/lib/datos.ts` (consultas ya ordenadas) y `src/lib/formato.ts` (medida, teléfono,
  mapa).
- Probado: marca inexistente, campo mal escrito y promoción con fechas al revés detienen
  el build; una promoción vigente aparece y una vencida no. Las 211 fotos y 34 piezas que
  nombran los datos existen en `v0.5-publicacion`. Las imágenes se validan con `image()`
  en el paso 4, cuando estén en `src/assets/img/`.

**Paso 4, qué quedó:**
- 210 fotos con leyenda en `src/assets/img/` (la versión de 1600 px del prototipo; la
  leyenda es proporcional al ancho y sigue legible al reducirla, así que ya no hacen
  falta las versiones `mini/`). 34 piezas del visualizador en `public/img/visualizador/`.
- `Foto.astro`: `<Picture>` con AVIF y WebP en anchos de 400 a 1600 px (sin ampliar) y
  JPG de respaldo; `prioridad` para la foto principal. `<picture>` usa
  `display: contents` para que los estilos del prototipo, escritos para `<img>`, sigan
  igual.
- El esquema comprueba que cada foto y pieza nombrada en los datos exista; si no, el
  build se detiene y dice cuál falta.
- `herramientas/procesar_imagen.swift` (solo estampar la leyenda) con su guía en
  `herramientas/README.md`.
- Medido: el primer build procesa las 210 fotos en unos 2 min 15 s; con caché tarda
  unos 10 s. AVIF pesa cerca de la mitad que WebP. Probado en Chrome: las 210 fotos
  cargan en AVIF, con ancho y alto, sin roturas.

**Paso 5, qué quedó:**
- 31 páginas generadas (más la 404): portada, productos, pisos y azulejos, 19 fichas
  desde una sola plantilla (`pisos-y-azulejos/[slug].astro`), muebles de baño, grifería,
  inspiración, visualizador, servicios, catálogos, sucursales, cotizar y aviso de
  privacidad. Página 404 nueva.
- Componentes de página: `Migas`, `Cabecera`, `FotoGaleria`, `TarjetaProducto`,
  `TarjetaSucursal`, `BloqueAsesoria` y `PaginaCategoria` (muebles y grifería comparten
  plantilla). Reglas de producto en `src/lib/productos.ts`.
- Estilos compartidos entre páginas en `src/styles/secciones.css`; los propios de cada
  página, en su archivo. El visualizador lleva su hoja aparte (`visualizador.css`).
- Las cifras de los textos se calculan con los datos (modelos, catálogos, marcas,
  ciudades), así que no se desactualizan al agregar contenido.
- Lo interactivo queda marcado con atributos `data-*` (galería, filtros, formulario,
  visualizador); el JavaScript se conecta en el paso 6.
- Probado en Chrome a 1366 y 390 px contra el prototipo (`v0.5-publicacion`): misma
  altura y mismo diseño en todas las páginas, sin desborde horizontal ni imágenes rotas;
  2055 enlaces internos y anclas sin ninguna rota. Diferencias esperadas: el listado va
  en orden alfabético, en Cotizar "(opcional)" queda junto a su etiqueta y el
  visualizador muestra "Cargando piezas…" hasta el paso 6.

**Paso 6a, qué quedó:**
- Aparición al hacer scroll (`Aparecer.astro`) y galería con zoom (`Galeria.astro` con
  `src/scripts/galeria.ts`), incluidas en el layout de todas las páginas. Con "reducir
  movimiento" o sin JavaScript el contenido se ve completo desde el inicio.
- Ficha: las miniaturas cambian la foto principal y esta abre la galería en esa foto.
- Listado de pisos: filtros por formato, apariencia y acabado (un modelo puede tener
  varios acabados), contador, aviso sin resultados y "Limpiar". Botones de "Explora por
  formato" con `aria-pressed`.
- Cotizar: cálculo de m² con 10 % extra sugerido, resumen del mensaje en vivo,
  validación del tipo de espacio y envío a WhatsApp de la sucursal elegida. Acepta
  `?modelo=`, `espacio=`, `m2=` y `nota=` desde la ficha o el visualizador.
- Probado en Chrome a 1366 y 390 px: galería (flechas, teclado, deslizar, zoom, Esc y
  regreso del foco), miniaturas, filtros, chips y formulario, sin errores en consola.
- El visualizador manda en `espacio=` el mismo texto de las opciones de Cotizar ("Sala y
  comedor", "Cocina", "Baño"); un valor que no exista se ignora.

**Paso 6b, qué quedó:**
- Visualizador en TypeScript, en `src/scripts/visualizador/`: `escenas.ts` (sala, cocina
  y baño en SVG), `piso.ts` (piso pieza por pieza en canvas, a escala real), `index.ts`
  (estado, proyección, controles) y `tipos.ts` (datos que entrega la página, tipados
  también en `visualizador.astro`).
- Todo lo del prototipo: modelo, color, acabado con reflejo, colocación, dirección,
  junta, día y noche, comparar con divisor, pantalla completa, calculadora de piezas,
  filtro por apariencia y `?modelo=` desde la ficha.
- Probado contra el prototipo a 1366 y 390 px con la misma secuencia de cambios: escena
  idéntica píxel por píxel, mismos textos y mismo enlace a Cotizar. Recorrido ficha →
  visualizador → Cotizar con modelo, espacio, m² y nota precargados. Sin errores.

**Paso 7, qué quedó:**
- Pruebas automáticas con Playwright en `sitio/pruebas/` (`npm run pruebas`), con el Chrome
  instalado y en dos tamaños: 86 pruebas en verde, estables en corridas repetidas.
  - Cada una de las 31 páginas y la 404: responde, un solo `h1`, aviso de prototipo,
    `noindex`, sin imágenes rotas, sin desplazamiento hacia los lados y sin errores de
    consola.
  - Todos los enlaces internos y anclas del sitio.
  - Menú, acceso fijo a WhatsApp, animaciones, galería, ficha, filtros, cotización y
    visualizador (incluido el recorrido ficha → visualizador → Cotizar).
- Lighthouse (celular, 13 plantillas; computadora, 5 páginas), medido en esta computadora
  con el sitio construido:
  - Rendimiento 99–100, accesibilidad 100 y buenas prácticas 100 en todas.
  - LCP de 1.2 a 1.7 s en celular y 0.4 a 0.5 s en computadora; CLS de 0 a 0.015.
  - SEO 63–66 solo por el bloqueo a buscadores (`noindex`), que es intencional hasta el
    lanzamiento; es la única auditoría de SEO que falla.
- Corregido en la revisión:
  - Visualizador: rendimiento en celular de 81 a 99. El piso se dibuja por tramos cortos
    y las fotos de pieza se decodifican fuera del hilo principal (bloqueo de 750 ms a
    0 ms). Si llega otro cambio a medio dibujo, el dibujo viejo se detiene.
  - Contraste: el texto rojo sobre amarillo suave (4.41:1) pasa a rojo oscuro en la
    cabecera sin foto y en la 404.
  - Orden de títulos: las tarjetas de Sucursales y de Catálogos usan `h2` cuando van
    directo bajo el `h1`.
- Paridad con el prototipo: misma altura en todas las páginas y visualizador idéntico
  píxel por píxel después de estos cambios.
- Capturas "después" en `capturas/despues/2026-12-18_fase-6_*` (inicio, listado, ficha,
  visualizador, cotizar y sucursales, en computadora y celular).
- Pendiente del usuario: probar en un celular real (gestos, rendimiento y WhatsApp).

**Paso 8, qué quedó:**
- Proyecto de Vercel con preset Astro y *Root Directory* `sitio`. `sitio/vercel.json` fija el
  comando de build y la carpeta `dist`, para no depender de lo que diga el panel (el
  proyecto traía la carpeta `prototipo` de la fase 5 y el primer build falló por eso).
- Vista previa de la rama `fase-6-astro` publicada. El primer build tardó unos 15 minutos
  por las 1,605 versiones de fotos.
- Revisado en la vista previa: `X-Robots-Tag: noindex, nofollow`, `robots.txt` con
  `Disallow: /`, página 404 y caché permanente en `/_astro/`.
- Las 86 pruebas automáticas pasan contra la URL publicada (`URL_SITIO=<url> npm run pruebas`).
- Producción sigue mostrando el prototipo de `main` hasta el cierre (paso 9).
- Pendiente del usuario: volver a activar la protección de vistas previas si se desea, y
  probar en un celular real.

**Paso 9, qué quedó:**
- `fase-6-astro` junta en `main` con la etiqueta `v0.6-astro`. Al subir `main`, la URL de
  producción de Vercel pasa del prototipo al sitio en Astro.
- Las URLs del prototipo (`/pisos/tivoli.html`, `/visualizador.html`…) dejan de existir en
  producción y responden con la 404 propia; el sitio nuevo usa URLs limpias.
- Capturas "después" de la fase en `capturas/despues/2026-12-18_fase-6_*` (paso 7).
- Criterios de la fase cumplidos: 31 páginas y 404, `astro check` y build sin errores, 86
  pruebas en verde (en local y contra la URL publicada) y un modelo nuevo solo requiere su
  archivo de datos y sus fotos.

## Decisión (18/12/2026)
- La propuesta es un **sitio nuevo, hecho desde cero**, independiente del WordPress + Divi
  actual. No se toca ni se reutiliza el código del cliente.
- El contenido lo **actualiza el desarrollador**: no hace falta CMS. Productos, sucursales,
  catálogos y promociones viven en archivos de datos dentro del repo. Un cambio se publica
  con un push.
- Framework: **Astro**, con salida estática y despliegue en Vercel. React no se usa por
  ahora; se puede agregar en componentes puntuales si algún día hace falta (por ejemplo,
  una tienda en línea).

**Por qué Astro:**
- El generador actual (`construir.py` con plantillas y datos JSON) equivale a los
  componentes y las colecciones de contenido de Astro: la migración es casi directa.
- Genera HTML estático con muy poco JavaScript: carga rápido y posiciona bien, algo
  importante porque el cliente paga anuncios que llevan tráfico al sitio.
- El CSS y el JS actuales (visualizador, galería, filtros, cotización) se reutilizan.
- Optimiza imágenes en el build (AVIF/WebP y `srcset` automáticos).

## Supuestos (por confirmar con el cliente cuando se presente)
- No hay venta en línea; la cotización sigue llegando por WhatsApp.
- Dominio y fecha de lanzamiento por definir. Mientras tanto el sitio sigue con aviso de
  prototipo y sin indexar.
- Las imágenes de prueba con leyenda se usan hasta tener las autorizadas.

## Estructura del proyecto
El proyecto vive en `sitio/`, dentro de este mismo repo, para conservar la historia y
los documentos. El prototipo anterior se retiró del árbol y se consulta en la etiqueta
`v0.5-publicacion` (`git show v0.5-publicacion:prototipo/css/estilos.css`).

```
sitio/
├── astro.config.mjs
├── package.json
├── public/
│   ├── robots.txt
│   ├── favicon.svg
│   └── img/visualizador/        ← piezas que el visualizador carga en el canvas
└── src/
    ├── content.config.ts        ← esquemas: el build falla si falta un dato o una imagen
    ├── data/
    │   ├── productos/<slug>.json  ← un archivo por modelo (agregar modelo = agregar archivo)
    │   ├── formatos.json
    │   ├── sucursales.json
    │   ├── catalogos.json
    │   ├── marcas.json
    │   ├── promociones.json      ← promociones con inicio y fin (se ocultan solas)
    │   └── aviso-de-privacidad.md
    ├── assets/img/              ← fotos con leyenda; Astro genera los tamaños
    ├── layouts/Base.astro       ← head, aviso de prototipo, encabezado, pie, CTA fijo, galería
    ├── components/              ← ver tabla de equivalencias
    ├── pages/                   ← una ruta por página
    ├── scripts/                 ← menú, aparición, galería, filtros, cotizar, visualizador
    └── styles/                  ← tokens.css, base.css y estilos por componente
```

## Equivalencias: del prototipo a Astro
| Prototipo (`construir.py`) | Astro |
|---|---|
| `pagina()` | `layouts/Base.astro` |
| `menu_html()`, encabezado y pie | `Encabezado.astro`, `Pie.astro`, `AvisoPrototipo.astro`, `CtaFijo.astro` |
| `img()` + `medidas.json` | `Foto.astro` sobre `<Picture>` de `astro:assets` |
| `foto_galeria()` + `<dialog>` | `FotoGaleria.astro` + `Galeria.astro` |
| `tarjeta_producto()` | `TarjetaProducto.astro` |
| `tarjeta_sucursal()` | `TarjetaSucursal.astro` |
| `migas()`, `cabecera()`, `bloque_asesoria()`, `boton_wa()`, `icono()` | `Migas`, `Cabecera`, `BloqueAsesoria`, `BotonWhatsApp`, `Icono` |
| `p_producto()` (19 archivos) | `pages/pisos-y-azulejos/[slug].astro` con `getStaticPaths()` |
| `datos_visualizador()` + JSON incrustado | Se calcula de la colección de productos en el build |
| `p_*()` restantes | Una página `.astro` cada una, más `404.astro` |
| `SUCURSALES`, `CATALOGOS`, `WA_*`, `LOGO_MARCA` | `data/*.json` con esquema |
| `main.js` | Módulos en `scripts/`, cargados solo en las páginas que los usan |
| `visualizador.js` | `scripts/visualizador.ts` (misma lógica, con tipos) |

## URLs
- URLs limpias: `/pisos-y-azulejos/tivoli/` en lugar de `/pisos/tivoli.html`.
- Si el sitio nuevo sustituye a baldosarq.com, al lanzar se agregan **redirecciones** de
  las URLs actuales de WordPress (`/producto/tivoli/`, `/catalogos/`, etc.) a las nuevas,
  para no perder posicionamiento ni romper anuncios activos.

## Pasos
Cada paso es un commit (o varios) en `fase-6-astro`.

1. **Proyecto base.** Crear `sitio/` con la plantilla mínima de Astro y TypeScript estricto.
   Ya está instalado Node v24.22.1. Se usa la versión estable de Astro vigente al instalar.
2. **Diseño común.** Tokens de color y tipografía, layout base, encabezado con menú
   desplegable, pie, aviso de prototipo, CTA fijo y sprite de iconos. Las fuentes se
   alojan en el sitio en lugar de cargarse de Google Fonts: es más rápido y no manda datos
   a terceros.
3. **Datos con esquema.** Pasar `productos.json` a un archivo por modelo y crear
   `sucursales`, `catalogos`, `marcas`, `formatos` y `promo`. El build valida campos e
   imágenes.
4. **Imágenes.** Mover las fotos con leyenda a `src/assets/img/` y crear `Foto.astro`.
   `procesar_imagen.swift` se queda solo para estampar la leyenda; los tamaños y formatos
   los genera Astro. Las piezas del visualizador van en `public/`.
5. **Páginas**, en este orden: inicio → pisos (listado + 19 fichas) → muebles de baño y
   grifería → inspiración → visualizador → servicios → catálogos → sucursales → cotizar →
   aviso de privacidad → 404.
6. **Interacción.** Portar menú, aparición al hacer scroll, galería, filtros, formulario
   de cotización y visualizador. Siguen respetando "reducir movimiento".
7. **Paridad y pruebas.** Comparar cada página contra el prototipo, con capturas
   "después" en `capturas/despues/`. Pruebas con Playwright: enlaces, desborde a 390 y
   1366 px, errores de consola, filtros, galería, visualizador y cotización. Objetivo de
   Lighthouse: 90 o más en rendimiento, accesibilidad y SEO (es un objetivo; se mide al
   terminar).
8. **Despliegue.** En Vercel: preset **Astro** y *Root Directory* `sitio`. Cada rama tiene
   su vista previa. Se mantiene `noindex` hasta el lanzamiento.
9. **Cierre.** Actualizar docs, capturas y etiquetar `v0.6-astro`. (El prototipo y
   `construir.py` ya se retiraron en el paso 1; quedan en la etiqueta `v0.5-publicacion`.)

## Criterios para dar por terminada la fase
- Las mismas 31 páginas y funciones que el prototipo, más la página 404.
- `astro check` y el build sin errores.
- Pruebas de Playwright en verde en celular y computadora.
- Agregar un modelo de piso solo requiere su archivo de datos y sus imágenes.

## Cómo vas a actualizar el contenido
| Cambio | Qué se edita |
|---|---|
| Agregar o quitar un modelo | `src/data/productos/<slug>.json` + sus fotos |
| Promoción | `src/data/promociones.json` (texto, enlace, inicio y fin) |
| Sucursal, teléfono o WhatsApp | `src/data/sucursales.json` |
| Catálogo nuevo | `src/data/catalogos.json` |
| Textos de una página | La página en `src/pages/` |

Después: `npm run verificar`, commit y `git push` a `main` → Vercel publica. Un build con
fotos nuevas tarda más, porque genera sus versiones; sin fotos nuevas usa la caché.

## Decisiones abiertas
- **Medición:** el cliente paga Google Ads y Meta. El sitio nuevo necesitaría sus
  etiquetas de conversión (por ejemplo, el clic en "Cotizar por WhatsApp"). Para eso hacen
  falta los accesos del cliente y, con datos personales de por medio, revisar el aviso de
  privacidad y el consentimiento de cookies.
- **Respaldo del formulario:** además de WhatsApp, ¿enviar una copia por correo? Requiere
  un servicio de formularios o una función en Vercel.
- **Dominio** y fecha de cambio desde WordPress.
