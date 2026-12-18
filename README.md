# Propuesta de rediseño web — Baldosarq

Propuesta para Baldosarq (pisos y recubrimientos, Culiacán, Sin.): diagnóstico del
sitio actual, prototipo navegable de la nueva portada y propuesta por fases.
**No modifica el sitio real** (https://baldosarq.com/).

## Contenido
- `docs/01-diagnostico.md` — hallazgos del sitio actual.
- `docs/02-propuesta.md` — documento que se presenta al cliente.
- `docs/03-fase-1-arreglos.md` — arreglos rápidos con texto exacto y dónde aplicarlos en Divi.
- `docs/04-fase-2-portada.md` — estructura de la nueva portada y pendientes.
- `docs/05-fase-3-interaccion.md` — animaciones, galería con zoom y visualizador de pisos.
- `docs/decisiones.md` — bitácora de decisiones de diseño.
- `docs/pendientes.md` — dudas para el cliente.
- `capturas/antes/` y `capturas/despues/` — capturas con fecha (computadora y celular).
- `prototipo/` — HTML, CSS y JS sin frameworks.

## Cómo abrir el prototipo
Abre `prototipo/index.html` en Chrome (doble clic). Para verlo como celular:
DevTools (Cmd+Opt+I) → icono de dispositivo (Cmd+Shift+M).

## Flujo de trabajo
- Un commit por cambio lógico (`diagnostico: ...`, `prototipo: ...`, `docs: ...`).
- Una rama por fase: `fase-1-arreglos`, `fase-2-portada`, `fase-3-interaccion`,
  `fase-4-cotizacion`. Al cerrar cada una: merge a `main` y etiqueta
  (`v0.1-diagnostico`, `v0.2-portada`, ...), con capturas en `capturas/despues/`.

> Proyecto propio: no se presenta al cliente ni se despliega como sitio hasta terminarlo.
