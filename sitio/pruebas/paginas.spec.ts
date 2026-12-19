/**
 * Revisión general de cada página del sitio, en celular y en computadora.
 */
import { expect, test } from '@playwright/test';
import { recorrerPagina, rutasDelSitio, vigilarErrores } from './utilidades';

for (const ruta of rutasDelSitio()) {
  test(`página ${ruta}`, async ({ page }) => {
    const errores = vigilarErrores(page);
    const respuesta = await page.goto(ruta);
    expect(respuesta?.status(), 'responde').toBe(200);

    await expect(page.locator('h1'), 'un solo título principal').toHaveCount(1);
    await expect(page.locator('.aviso-prototipo'), 'aviso de prototipo').toBeVisible();
    expect(await page.getAttribute('meta[name="robots"]', 'content'), 'sin indexar').toContain('noindex');

    await recorrerPagina(page);
    const rotas = await page.evaluate(() =>
      [...document.images].filter((i) => i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.src),
    );
    expect(rotas, 'imágenes rotas').toEqual([]);

    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(desborde, 'desplazamiento hacia los lados').toBeLessThanOrEqual(0);

    expect(errores, 'errores en la consola').toEqual([]);
  });
}

test('página que no existe: 404 con salidas', async ({ page }) => {
  const respuesta = await page.goto('/esta-pagina-no-existe/');
  expect(respuesta?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Esta página no existe');
  await expect(page.getByRole('link', { name: 'Ir al inicio' })).toBeVisible();
});
