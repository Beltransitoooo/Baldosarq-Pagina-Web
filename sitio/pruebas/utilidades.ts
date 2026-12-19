import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Page } from '@playwright/test';

const DIST = join(import.meta.dirname, '..', 'dist');

/** Rutas de todas las páginas generadas en `dist/` (por ejemplo `/`, `/pisos-y-azulejos/tivoli/`). */
export function rutasDelSitio(): string[] {
  const rutas: string[] = [];
  const recorrer = (carpeta: string) => {
    for (const nombre of readdirSync(carpeta)) {
      const ruta = join(carpeta, nombre);
      if (statSync(ruta).isDirectory()) recorrer(ruta);
      else if (nombre === 'index.html') {
        const rel = relative(DIST, carpeta).split(sep).join('/');
        rutas.push(rel ? `/${rel}/` : '/');
      }
    }
  };
  recorrer(DIST);
  return rutas.sort();
}

/** Junta los errores de consola y de JavaScript de la página. */
export function vigilarErrores(page: Page): string[] {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });
  return errores;
}

/**
 * Baja por toda la página para que aparezcan las secciones y espera a que carguen todas
 * las imágenes (las diferidas se piden de una vez para no depender del ritmo del scroll).
 */
export async function recorrerPagina(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (const img of document.querySelectorAll('img[loading="lazy"]')) img.setAttribute('loading', 'eager');
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 30_000 });
}
