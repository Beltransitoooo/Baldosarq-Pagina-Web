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
- `docs/decisiones.md` — bitácora de decisiones de diseño.
- `docs/pendientes.md` — dudas para el cliente.
- `capturas/antes/` y `capturas/despues/` — capturas con fecha (computadora y celular).
- `prototipo/` — HTML, CSS y JS sin frameworks (las páginas se generan; ver abajo).
- `herramientas/` — generador de páginas y descarga de imágenes.

## Cómo abrir el prototipo
1. **Imágenes (solo la primera vez).** Las fotos son material del cliente y no están en el
   repositorio. Descárgalas y optimízalas (macOS, usa `curl` y `sips`):
   `python3 -I herramientas/descargar_imagenes.py`
2. **Servidor local.** Desde la raíz del repo:
   `python3 -m http.server 8765 --directory prototipo` y abre http://127.0.0.1:8765/.
   (Con doble clic sobre `index.html` también abre, pero los mapas y el visualizador
   funcionan mejor con servidor.)
3. **Vista de celular.** DevTools (Cmd+Opt+I) → icono de dispositivo (Cmd+Shift+M).

## Cómo editar
No edites los `.html` de `prototipo/` a mano: se generan. Cambia los datos en
`prototipo/_fuente/datos/` o las plantillas en `herramientas/construir.py` y ejecuta
`python3 -I herramientas/construir.py`. El CSS y el JS (`prototipo/css`, `prototipo/js`)
sí se editan directamente.

## Flujo de trabajo
- Un commit por cambio lógico (`diagnostico: ...`, `prototipo: ...`, `docs: ...`).
- Una rama por fase: `fase-1-arreglos`, `fase-2-portada`, `fase-3-interaccion`,
  `fase-4-sitio-completo`. Al cerrar cada una: merge a `main` y etiqueta
  (`v0.1-diagnostico`, `v0.2-portada`, ...), con capturas en `capturas/despues/`.

> Proyecto propio: no se presenta al cliente ni se despliega como sitio hasta terminarlo.
