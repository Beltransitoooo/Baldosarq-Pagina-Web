/**
 * Cuestionario "¿Qué piso va contigo?", favoritos y transición entre páginas.
 */
import { expect, test } from '@playwright/test';
import { vigilarErrores } from './utilidades';

test.describe('cuestionario', () => {
  test('recomienda 3 modelos con sus motivos y lleva a cotizar con los datos', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/que-piso-va-contigo/');
    await expect(page.getByRole('heading', { name: '¿Para qué espacio es?' })).toBeVisible();

    const elegir = (pregunta: string, texto: string) =>
      page.locator(`[data-pregunta="${pregunta}"]`).getByRole('button', { name: texto }).click();
    await elegir('espacio', 'Baño');
    await expect(page.getByText('Pregunta 2 de 4')).toBeVisible();
    // "Pregunta anterior" regresa y conserva la respuesta marcada.
    await page.getByRole('button', { name: '← Pregunta anterior' }).click();
    await expect(page.locator('[data-pregunta="espacio"] [aria-pressed="true"]')).toHaveText('Baño');
    await elegir('espacio', 'Baño');
    await elegir('estilo', 'Elegante');
    await elegir('tono', 'Claro');
    await elegir('acabado', 'Mate');

    const recomendados = page.locator('[data-recomendados] .tarjeta-prod:visible');
    await expect(recomendados).toHaveCount(3);
    await expect(page).toHaveURL(/espacio=bano&estilo=marmol&tono=claro&acabado=mate/);
    await expect(recomendados.first().locator('.cuest__motivos li').first()).toBeVisible();
    // Sin motivos repetidos (por ejemplo, "Acabado mate" dos veces).
    for (const tarjeta of await recomendados.all()) {
      const motivos = await tarjeta.locator('.cuest__motivos li').allTextContents();
      expect(new Set(motivos).size).toBe(motivos.length);
    }

    const href = await page.locator('[data-cotizar]').getAttribute('href');
    const params = new URL(href!, 'http://x').searchParams;
    expect(params.get('espacio')).toBe('Baño');
    expect(params.get('modelo')).toBeTruthy();
    expect(params.get('nota')).toContain('Me recomendaron estos pisos');

    // El resultado se conserva al recargar y se puede volver a empezar.
    await page.reload();
    await expect(page.locator('[data-recomendados] .tarjeta-prod:visible')).toHaveCount(3);
    await page.getByRole('button', { name: 'Volver a empezar' }).click();
    await expect(page.getByRole('heading', { name: '¿Para qué espacio es?' })).toBeVisible();
    await expect(page).not.toHaveURL(/espacio=/);
    expect(errores).toEqual([]);
  });

  test('la cocina y el baño prefieren pisos mate o con textura', async ({ page }) => {
    await page.goto(
      '/que-piso-va-contigo/?espacio=bano&estilo=cualquiera&tono=cualquiera&acabado=cualquiera',
    );
    const recomendados = page.locator('[data-recomendados] .tarjeta-prod:visible');
    await expect(recomendados).toHaveCount(3);
    for (const tarjeta of await recomendados.all()) {
      await expect(tarjeta.locator('.cuest__motivos')).toContainText('recomendable donde hay agua');
    }
  });
});

test.describe('favoritos', () => {
  test('se guardan con el corazón, se cuentan y se cotizan juntos', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/pisos-y-azulejos/');
    const enlace = page.locator('[data-favoritos-enlace]');
    await expect(enlace.locator('[data-favoritos-cuenta]')).toBeHidden();

    await page.getByRole('button', { name: 'Guardar Tivoli en favoritos' }).click();
    await page.getByRole('button', { name: /^Guardar Fresno/ }).click();
    await expect(page.getByRole('button', { name: 'Guardar Tivoli en favoritos' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(enlace.locator('[data-favoritos-cuenta]')).toHaveText('2');
    await expect(enlace).toHaveAttribute('aria-label', 'Mis favoritos: 2');

    // La ficha muestra el modelo como guardado.
    await page.goto('/pisos-y-azulejos/tivoli/');
    await expect(page.locator('.ficha__extra [data-favorito]')).toHaveText('Guardado en favoritos');

    await page.goto('/favoritos/');
    const tarjetas = page.locator('[data-fav-lista] .tarjeta-prod:visible');
    await expect(tarjetas).toHaveCount(2);
    await expect(page.getByText('2 modelos guardados')).toBeVisible();
    const cotizar = new URL((await page.locator('[data-fav-cotizar]').getAttribute('href'))!, 'http://x');
    expect(cotizar.searchParams.get('modelo')).toBe('tivoli');
    expect(cotizar.searchParams.get('nota')).toContain('Castel Tivoli (60 × 120 cm)');
    const whatsapp = new URL((await page.locator('[data-fav-whatsapp]').getAttribute('href'))!);
    expect(whatsapp.searchParams.get('text')).toContain('• Castel Tivoli (60 × 120 cm)');

    // Quitar uno desde la página y luego borrar la lista.
    await tarjetas
      .first()
      .getByRole('button', { name: /en favoritos/ })
      .click();
    await expect(page.locator('[data-fav-lista] .tarjeta-prod:visible')).toHaveCount(1);
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: 'Borrar la lista' }).click();
    await expect(page.getByRole('heading', { name: 'Aún no guardas ningún piso' })).toBeVisible();
    await expect(enlace.locator('[data-favoritos-cuenta]')).toBeHidden();
    expect(errores).toEqual([]);
  });
});

test.describe('transición entre páginas', () => {
  test('la ficha marca su foto principal y los listados no marcan tarjetas', async ({ page }) => {
    await page.goto('/pisos-y-azulejos/tivoli/');
    const nombre = await page
      .locator('.ficha__principal')
      .evaluate((e) => getComputedStyle(e).getPropertyValue('view-transition-name'));
    expect(nombre).toBe('piso-tivoli');
    // En los listados ninguna tarjeta lleva nombre fijo (solo la que se abre, al salir).
    await page.goto('/pisos-y-azulejos/');
    const conNombre = await page.evaluate(
      () =>
        [...document.querySelectorAll('.tarjeta-prod .fotos')].filter(
          (e) => getComputedStyle(e).getPropertyValue('view-transition-name') !== 'none',
        ).length,
    );
    expect(conNombre).toBe(0);
  });

  test('al abrir una ficha, solo la foto de ese piso viaja', async ({ page }) => {
    // `astro preview` envía "Cache-Control: no-cache" y con eso Chrome omite la transición
    // entre documentos; se prueba contra el sitio publicado (URL_SITIO).
    test.skip(!process.env.URL_SITIO, 'Solo contra el sitio publicado');
    // Se mide en la página de salida (pageswap). En la de llegada, `pagereveal` puede
    // dispararse antes de que la prueba alcance a escucharlo y la medición fallaba al azar.
    // La escucha se registra en `load`, después del script del sitio, para leer la marca
    // que el sitio pone en la tarjeta en ese mismo evento.
    await page.addInitScript(() => {
      window.addEventListener('load', () => {
        window.addEventListener('pageswap', (e) => {
          const vt = (e as Event & { viewTransition: unknown }).viewTransition;
          const nombres = [...document.querySelectorAll('*')]
            .map((el) => getComputedStyle(el).getPropertyValue('view-transition-name'))
            .filter((n) => n && n !== 'none');
          sessionStorage.setItem('salida', JSON.stringify({ transicion: !!vt, nombres }));
        });
      });
    });
    await page.goto('/pisos-y-azulejos/');
    await page.locator('.tarjeta-prod[data-id="tivoli"] a').click();
    await page.waitForURL('**/tivoli/');
    const salida = await page.evaluate(() => JSON.parse(sessionStorage.getItem('salida') ?? 'null'));
    // Hubo transición y, en el listado, solo la tarjeta de Tivoli llevaba nombre
    // (además de `root`, la página completa, que hace el fundido).
    expect(salida.transicion).toBe(true);
    expect(salida.nombres.sort()).toEqual(['piso-tivoli', 'root']);
    // En la ficha, solo la foto principal lo lleva: es la que recibe a la tarjeta.
    const llegada = await page.evaluate(() =>
      [...document.querySelectorAll('*')]
        .map((el) => getComputedStyle(el).getPropertyValue('view-transition-name'))
        .filter((n) => n && n !== 'none'),
    );
    expect(llegada.sort()).toEqual(['piso-tivoli', 'root']);
  });
});
