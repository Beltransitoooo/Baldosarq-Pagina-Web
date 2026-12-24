/**
 * Fase 17: guías de compra con calculadora y páginas «Pisos para…» de cada espacio.
 */
import { expect, test } from '@playwright/test';

test.describe('guías', () => {
  test('el índice enlaza las 4 guías y los 4 espacios', async ({ page }) => {
    await page.goto('/guias/');
    await expect(page.locator('a.guia')).toHaveCount(4);
    await expect(page.locator('a.espacio')).toHaveCount(4);
  });

  test('la calculadora suma el desperdicio y redondea las cajas hacia arriba', async ({ page }) => {
    await page.goto('/guias/cuanto-piso-necesito/');
    const calc = page.locator('[data-calculadora]');
    await calc.locator('[data-calc-largo]').fill('5');
    await calc.locator('[data-calc-ancho]').fill('4');
    await calc.locator('[data-calc-desperdicio]').selectOption('0.1');
    await expect(calc.locator('[data-calc-m2]')).toHaveText('20 m²');
    await expect(calc.locator('[data-calc-total]')).toHaveText('22 m²');
    await calc.locator('[data-calc-caja]').fill('1.44');
    await expect(calc.locator('[data-calc-cajas]')).toHaveText('16 cajas');
    await expect(calc.locator('[data-calc-cotizar]')).toHaveAttribute('href', '/cotizar/?m2=22');
  });
});

test.describe('pisos para cada espacio', () => {
  test('el baño recomienda primero modelos mate o con textura', async ({ page }) => {
    await page.goto('/pisos-para/bano/');
    const tarjetas = page.locator('.rejilla-prod .tarjeta-prod');
    await expect(tarjetas).toHaveCount(8);
    // Todos tienen al menos un acabado sin brillo (mate, semimate o estructurado).
    for (const acabado of await tarjetas.evaluateAll((ts) => ts.map((t) => t.getAttribute('data-acabado')))) {
      expect(acabado).not.toMatch(/^(Brillante|Satín)(\|(Brillante|Satín))*$/);
    }
  });
});
