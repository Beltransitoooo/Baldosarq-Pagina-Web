/**
 * Fase 14: fotos del hero que rotan, cifras que cuentan, buscador del catálogo,
 * comparador de modelos y datos estructurados para Google.
 */
import { expect, test } from '@playwright/test';
import { rutasDelSitio, vigilarErrores } from './utilidades';

test.describe('portada', () => {
  test('las fotos del hero cambian con los puntos y se pueden pausar', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/');
    const activa = page.locator('.hero__diapo.activa figcaption');
    await expect(activa).toHaveText(/Carrara Polaris/);

    await page.getByRole('button', { name: /Ver foto 2 de 4/ }).click();
    await expect(activa).toHaveText(/Amani/);
    await expect(page.getByRole('button', { name: /Ver foto 2 de 4/ })).toHaveAttribute(
      'aria-current',
      'true',
    );

    const pausa = page.locator('[data-hero-pausa]');
    await expect(pausa).toHaveAttribute('aria-label', 'Pausar las fotos');
    await pausa.click();
    await expect(pausa).toHaveAttribute('aria-label', 'Reanudar las fotos');
    expect(errores).toEqual([]);
  });

  test('las cifras terminan en los valores reales del catálogo', async ({ page }) => {
    await page.goto('/');
    const cifras = page.locator('[data-contar]');
    await cifras.last().scrollIntoViewIfNeeded();
    for (const cifra of await cifras.all()) {
      await expect(cifra).toHaveText((await cifra.getAttribute('data-contar'))!);
    }
  });
});

test.describe('buscador del catálogo', () => {
  test('busca por color en español, por medida y avisa si no hay resultados', async ({ page }) => {
    await page.goto('/pisos-y-azulejos/');
    const buscar = page.getByRole('searchbox', { name: 'Buscar' });
    const contador = page.locator('[data-contador]');

    await buscar.fill('madera');
    await expect(contador).toHaveText('2');
    for (const t of await page.locator('[data-filtrable] > .tarjeta-prod:visible').all()) {
      await expect(t).toHaveAttribute('data-apariencia', 'Madera');
    }

    await buscar.fill('gris');
    expect(Number(await contador.innerText())).toBeGreaterThan(0);
    await expect(page.locator('.tarjeta-prod[data-id="frankfurt-grey"]')).toBeVisible();

    await buscar.fill('60x120');
    for (const t of await page.locator('[data-filtrable] > .tarjeta-prod:visible').all()) {
      await expect(t).toHaveAttribute('data-formato', '60 × 120 cm');
    }

    await buscar.fill('zzz');
    await expect(contador).toHaveText('0');
    await expect(page.locator('[data-sin-resultados]')).toContainText('«zzz»');
    await expect(page).toHaveURL(/\?q=zzz/);
  });

  test('al llegar con ?q= ya viene filtrado', async ({ page }) => {
    await page.goto('/pisos-y-azulejos/?q=tivoli');
    await expect(page.getByRole('searchbox', { name: 'Buscar' })).toHaveValue('tivoli');
    await expect(page.locator('[data-contador]')).toHaveText('1');
  });
});

test.describe('comparador', () => {
  test('compara los modelos de la URL, marca lo que cambia y permite quitar', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/comparar/?modelos=tivoli,amani,fresno');
    const tabla = page.locator('[data-cmp-tabla]');
    await expect(tabla.locator('thead th[scope="col"]')).toHaveCount(3);
    await expect(tabla.locator('thead')).toContainText('Tivoli');

    // Formato: Tivoli y Amani son 60 × 120 y Fresno 22.5 × 60 → la fila se marca.
    const formato = tabla.locator('tbody tr', { has: page.locator('th', { hasText: 'Formato' }) });
    await expect(formato).toHaveClass(/cmp-distinto/);
    // Uso: los tres son "Piso y muro" → no se marca, y se oculta con "solo lo que cambia".
    const uso = tabla.locator('tbody tr', { has: page.locator('th', { hasText: 'Uso' }) });
    await expect(uso).toHaveClass(/cmp-igual/);
    await page.getByLabel('Mostrar solo lo que cambia').check();
    await expect(uso).toBeHidden();
    await expect(formato).toBeVisible();

    await page.getByRole('button', { name: 'Quitar Fresno Cherry / Gris de la comparación' }).click();
    await expect(tabla.locator('thead th[scope="col"]')).toHaveCount(2);
    await expect(page).toHaveURL(/modelos=tivoli%2Camani|modelos=tivoli,amani/);

    // Un modelo elegido no se puede elegir otra vez en otro selector.
    await expect(page.locator('[data-cmp-select="2"] option[value="tivoli"]')).toBeDisabled();
    expect(errores).toEqual([]);
  });

  test('desde favoritos se llega con los modelos guardados', async ({ page }) => {
    await page.goto('/favoritos/');
    await page.evaluate(() => localStorage.setItem('baldosarq:favoritos', JSON.stringify(['myst', 'brina'])));
    await page.reload();
    const comparar = page.locator('[data-fav-comparar]');
    await expect(comparar).toBeVisible();
    await comparar.click();
    await expect(page).toHaveURL(/\/comparar\/\?modelos=myst,brina/);
    await expect(page.locator('[data-cmp-tabla] thead th[scope="col"]')).toHaveCount(2);
  });
});

test.describe('datos estructurados', () => {
  test.skip(({ isMobile }) => isMobile, 'Revisa el HTML generado; basta con una pasada.');

  test('cada página tiene JSON-LD válido y los tipos que le corresponden', async ({ request }) => {
    const tiposDe = async (ruta: string) => {
      const html = await (await request.get(ruta)).text();
      const bloques = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      return bloques.flatMap((b) => {
        const datos = JSON.parse(b[1]!) as { '@context': string; '@graph': { '@type': string }[] };
        expect(datos['@context']).toBe('https://schema.org');
        return datos['@graph'].map((n) => n['@type']);
      });
    };

    for (const ruta of rutasDelSitio()) await tiposDe(ruta); // que todos se puedan leer

    const portada = await tiposDe('/');
    expect(portada).toContain('Organization');
    expect(portada.filter((t) => t === 'HomeAndConstructionBusiness')).toHaveLength(3);
    expect(await tiposDe('/pisos-y-azulejos/tivoli/')).toEqual(
      expect.arrayContaining(['Product', 'BreadcrumbList']),
    );
    expect(await tiposDe('/sucursales/')).toContain('HomeAndConstructionBusiness');
  });
});
