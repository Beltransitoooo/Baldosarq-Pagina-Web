/**
 * Fase 17: «Pruébalo en tu cuarto» (piso sobre una foto), guías de compra con calculadora
 * y páginas «Pisos para…» de cada espacio.
 */
import { expect, test, type Page } from '@playwright/test';
import { vigilarErrores } from './utilidades';

/** Color promedio de una franja del lienzo (para saber si el piso cambió). */
async function colorDelLienzo(page: Page): Promise<number[]> {
  return page.locator('[data-tc-lienzo]').evaluate((canvas: HTMLCanvasElement) => {
    const copia = document.createElement('canvas');
    copia.width = 40;
    copia.height = 40;
    const ctx = copia.getContext('2d')!;
    // Franja de abajo de la foto, donde siempre hay piso nuevo.
    ctx.drawImage(canvas, 0, canvas.height * 0.78, canvas.width, canvas.height * 0.08, 0, 0, 40, 40);
    const d = ctx.getImageData(0, 0, 40, 40).data;
    const suma = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) suma[c]! += d[i + c]!;
    return suma.map((s) => Math.round(s / (d.length / 4)));
  });
}

test.describe('Pruébalo en tu cuarto', () => {
  test('la foto de ejemplo muestra el piso elegido y se puede cotizar', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/pruebalo-en-tu-cuarto/?modelo=volcanic-black');
    await expect(page.locator('[data-tc-modelo="volcanic-black"]')).toHaveAttribute('aria-checked', 'true');

    await page.getByRole('button', { name: 'Usar una foto de ejemplo' }).click();
    await expect(page.locator('[data-tc-trabajo]')).toBeVisible();
    await expect(page.locator('[data-tc-esquina]')).toHaveCount(4);

    // Volcanic Black es oscuro: la franja de piso queda oscura.
    await expect
      .poll(async () => Math.max(...(await colorDelLienzo(page))), { timeout: 15_000 })
      .toBeLessThan(110);

    // Con Thassos (blanco) la misma franja se aclara.
    await page.locator('[data-tc-modelo="thassos"]').click();
    await expect
      .poll(async () => Math.min(...(await colorDelLienzo(page))), { timeout: 15_000 })
      .toBeGreaterThan(150);

    const cotizar = page.locator('[data-tc-cotizar]');
    await expect(cotizar).toHaveAttribute('href', /modelo=thassos/);
    await expect(cotizar).toHaveAttribute('href', /m2=13\.8/);
    await expect(page.locator('[data-tc-ficha]')).toHaveAttribute('href', '/pisos-y-azulejos/thassos/');
    expect(errores).toEqual([]);
  });

  test('las esquinas se mueven con el teclado y el pincel cambia de modo', async ({ page }) => {
    await page.goto('/pruebalo-en-tu-cuarto/');
    await page.getByRole('button', { name: 'Usar una foto de ejemplo' }).click();
    const esquina = page.locator('[data-tc-esquina="0"]');
    const antes = await esquina.evaluate((e: HTMLElement) => e.style.top);
    await esquina.focus();
    await page.keyboard.press('Shift+ArrowDown');
    await expect.poll(() => esquina.evaluate((e: HTMLElement) => e.style.top)).not.toBe(antes);

    await page.getByRole('button', { name: 'Pincel', exact: true }).click();
    await expect(page.locator('[data-tc-pincel-opciones]')).toBeVisible();
    await expect(esquina).toBeHidden();
    await page.getByRole('button', { name: 'Esquinas' }).click();
    await expect(esquina).toBeVisible();
  });

  test('la dirección solo aparece en piezas rectangulares y los colores en modelos con variantes', async ({
    page,
  }) => {
    await page.goto('/pruebalo-en-tu-cuarto/?modelo=thassos');
    await expect(page.locator('[data-tc-ajuste="direccion"]')).toBeHidden();
    await expect(page.locator('[data-tc-variantes]')).toBeHidden();
    await page.locator('[data-tc-modelo="fresno"]').click();
    await expect(page.locator('[data-tc-ajuste="direccion"]')).toBeVisible();
    await expect(page.locator('[data-tc-variantes] .chip')).toHaveText(['Cherry', 'Gris']);
  });
});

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
