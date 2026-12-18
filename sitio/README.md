# Sitio Baldosarq (Astro)

Sitio nuevo para Baldosarq, hecho desde cero con [Astro](https://astro.build) y salida
estática. El plan completo está en [`../docs/08-plan-astro.md`](../docs/08-plan-astro.md).

## Requisitos

- Node.js 24 (ver `.nvmrc`; el mínimo que pide Astro está en `package.json` → `engines`).

## Comandos

Desde esta carpeta (`sitio/`):

| Comando             | Qué hace                                                   |
| ------------------- | ---------------------------------------------------------- |
| `npm install`       | Instala dependencias.                                      |
| `npm run dev`       | Servidor de desarrollo en http://localhost:4321/.          |
| `npm run build`     | Genera el sitio estático en `dist/`.                       |
| `npm run preview`   | Sirve `dist/` para revisarlo como quedará publicado.       |
| `npm run check`     | Revisa tipos y errores de Astro.                           |
| `npm run format`    | Da formato a todo el código con Prettier.                  |
| `npm run verificar` | Formato + revisión + build: correrlo antes de cada commit. |

## Despliegue

En Vercel: proyecto con _Root Directory_ `sitio` y preset **Astro**. `vercel.json` agrega
los encabezados `noindex` y la caché de los archivos generados.

## Mientras sea prototipo

El sitio no se indexa (`robots.txt`, `X-Robots-Tag` y `<meta name="robots">`) y debe
mostrar en todas las páginas que no es el sitio oficial de Baldosarq.
