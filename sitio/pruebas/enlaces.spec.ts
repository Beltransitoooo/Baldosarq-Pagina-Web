/**
 * Todos los enlaces internos de todas las páginas llevan a una página o archivo que existe,
 * y las anclas (#seccion) apuntan a un elemento de la página destino.
 */
import { expect, test } from '@playwright/test';
import { rutasDelSitio } from './utilidades';

test('enlaces internos y anclas', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'computadora', 'los enlaces son los mismos en ambos tamaños');
  test.setTimeout(120_000);

  const destinos = new Map<string, string>(); // destino → página donde aparece
  for (const ruta of rutasDelSitio()) {
    await page.goto(ruta);
    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
        .map((a) => a.href)
        .filter((h) => h.startsWith(location.origin)),
    );
    for (const h of hrefs) if (!destinos.has(h)) destinos.set(h, ruta);
  }

  const rotos: string[] = [];
  for (const [destino, origen] of destinos) {
    const url = new URL(destino);
    const respuesta = await request.get(url.pathname + url.search);
    if (!respuesta.ok()) {
      rotos.push(`${url.pathname} (en ${origen}): ${respuesta.status()}`);
      continue;
    }
    if (url.hash && url.hash.length > 1) {
      const id = decodeURIComponent(url.hash.slice(1));
      if (!(await respuesta.text()).includes(`id="${id}"`))
        rotos.push(`${url.pathname}${url.hash} (en ${origen}): ancla`);
    }
  }
  expect(rotos).toEqual([]);
  expect(destinos.size).toBeGreaterThan(50);
});
