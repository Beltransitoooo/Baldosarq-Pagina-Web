# Propuesta de sitio nuevo — Baldosarq

Propuesta de desarrollador para Baldosarq (pisos y recubrimientos, Culiacán, Sin.):
diagnóstico del sitio actual y un **sitio nuevo hecho desde cero en Astro**, independiente
del WordPress actual. **No modifica el sitio real** (https://baldosarq.com/).

## Contenido
- `sitio/` — el sitio nuevo (Astro, salida estática). Cómo correrlo: [`sitio/README.md`](sitio/README.md).
- `docs/01-diagnostico.md` — hallazgos del sitio actual.
- `docs/02-propuesta.md` — documento que se presenta al cliente.
- `docs/03` a `docs/07` — historia del prototipo estático (fases 1 a 5).
- `docs/08-plan-astro.md` — plan del sitio en Astro y avance por pasos.
- `docs/decisiones.md` — bitácora de decisiones.
- `docs/pendientes.md` — dudas para el cliente.
- `capturas/antes/` y `capturas/despues/` — capturas con fecha (computadora y celular).

El prototipo estático anterior (fases 1 a 5) se retiró del árbol al empezar la fase 6;
está completo en la etiqueta `v0.5-publicacion` y sirve como referencia del diseño.

## Inicio rápido
```sh
cd sitio
npm install
npm run dev        # http://localhost:4321/
npm run verificar  # formato + revisión + build, antes de cada commit
```

## Flujo de trabajo
- Un commit por cambio lógico, con mensajes como `sitio: …`, `docs: …`, `limpieza: …`.
- Una rama por fase (`fase-6-astro`). Al cerrarla: merge a `main` y etiqueta (`v0.6-astro`),
  con capturas en `capturas/despues/`.
- Los push los hace el responsable del repo.

## Imágenes
Mientras no haya fotos autorizadas del cliente, se usan las del sitio actual como
referencia visual temporal, cada una con la leyenda "IMAGEN DE PRUEBA · PRESENTACIÓN
VISUAL TEMPORAL": son externas y propiedad de su titular. Se reemplazan por las
autorizadas del cliente en cuanto existan.

## Publicación
Vercel publica `main` desde la carpeta `sitio/` (preset Astro); cada rama tiene su vista
previa. El sitio no se indexa en buscadores hasta el lanzamiento. Detalles en
[`sitio/README.md`](sitio/README.md).

> Prototipo de propuesta: no es el sitio oficial de Baldosarq (https://baldosarq.com/).
