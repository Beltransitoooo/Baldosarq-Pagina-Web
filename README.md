# Propuesta de rediseño web — Baldosarq

Propuesta para Baldosarq (pisos y recubrimientos, Culiacán, Sin.): diagnóstico del
sitio actual, prototipo navegable del sitio completo y propuesta por fases.
**No modifica el sitio real** (https://baldosarq.com/).

## Contenido
- `docs/01-diagnostico.md` — hallazgos del sitio actual.
- `docs/02-propuesta.md` — documento que se presenta al cliente.
- `docs/03-fase-1-arreglos.md` — arreglos rápidos con texto exacto y dónde aplicarlos en Divi.
- `docs/04-fase-2-portada.md` — estructura de la nueva portada y pendientes.
- `docs/05-fase-3-interaccion.md` — animaciones, galería con zoom y visualizador de pisos.
- `docs/06-sitio-completo.md` — mapa del sitio completo, cotización y cómo se construye.
- `docs/07-publicacion.md` — imágenes con leyenda, visualizador nuevo y despliegue en Vercel.
- `docs/08-plan-astro.md` — plan de migración a Astro (sitio nuevo desde cero).
- `docs/decisiones.md` — bitácora de decisiones de diseño.
- `docs/pendientes.md` — dudas para el cliente.
- `capturas/antes/` y `capturas/despues/` — capturas con fecha (computadora y celular).
- `prototipo/` — HTML, CSS y JS sin frameworks (las páginas se generan; ver abajo).
- `herramientas/` — generador de páginas, descarga y procesado de imágenes.
- `vercel.json` y `.vercelignore` — configuración del despliegue (solo se publica `prototipo/`).

## Cómo abrir el prototipo
1. **Servidor local.** Desde la raíz del repo:
   `python3 -m http.server 8765 --directory prototipo` y abre http://127.0.0.1:8765/.
   (Con doble clic sobre `index.html` también abre, pero los mapas y el visualizador
   funcionan mejor con servidor.)
2. **Vista de celular.** DevTools (Cmd+Opt+I) → icono de dispositivo (Cmd+Shift+M).

## Cómo editar
No edites los `.html` de `prototipo/` a mano: se generan. Cambia los datos en
`prototipo/_fuente/datos/` o las plantillas en `herramientas/construir.py` y ejecuta
`python3 -I herramientas/construir.py`. El CSS y el JS (`prototipo/css`, `prototipo/js`)
sí se editan directamente.

## Imágenes
Las fotos son del sitio actual de Baldosarq y se usan solo como referencia visual temporal:
son externas y propiedad de su titular. Cada foto lleva estampada la leyenda
"IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL" y en todas las páginas hay un aviso de
que el sitio es un prototipo. Ya están en el repo, listas para publicar.

Para regenerarlas (macOS, usa `curl` y `swift`):
`python3 -I herramientas/descargar_imagenes.py`. Descarga las originales que falten
(no se suben al repo), las reduce sin ampliarlas, les pone la leyenda y escribe
`prototipo/img/sitio/medidas.json`. Después ejecuta `construir.py`.

## Despliegue en Vercel
El repo ya está listo; el despliegue lo hace quien administra la cuenta de Vercel.
- Importa el repositorio en Vercel. `vercel.json` indica que no hay instalación ni build
  y que se publica la carpeta `prototipo/`.
- Si Vercel no toma esa configuración, en *Project Settings* elige el preset **Other** y
  pon `prototipo` como *Root Directory*, sin comando de build.
- El sitio sale con `noindex` (etiqueta `robots`, encabezado `X-Robots-Tag` y `robots.txt`)
  para que no compita en buscadores con el sitio oficial.
- El formulario de cotización abre WhatsApp con los números reales de las sucursales:
  cualquier persona que lo pruebe en el sitio publicado les escribirá de verdad.

## Flujo de trabajo
- Un commit por cambio lógico (`diagnostico: ...`, `prototipo: ...`, `docs: ...`).
- Una rama por fase: `fase-1-arreglos`, `fase-2-portada`, `fase-3-interaccion`,
  `fase-4-sitio-completo`, `fase-5-publicacion`, `fase-6-astro`. Al cerrar cada una: merge a `main` y etiqueta
  (`v0.1-diagnostico`, `v0.2-portada`, ...), con capturas en `capturas/despues/`.

> Prototipo de propuesta: no es el sitio oficial de Baldosarq (https://baldosarq.com/).
