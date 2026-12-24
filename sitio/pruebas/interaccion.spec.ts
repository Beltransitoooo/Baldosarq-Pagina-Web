/**
 * Funciones interactivas: menú, galería, ficha, filtros, cotización y visualizador.
 */
import { expect, test, type Page } from '@playwright/test';
import { vigilarErrores } from './utilidades';

test.describe('menú y acceso fijo', () => {
  test('el menú de celular abre y se cierra con Esc', async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'el botón de menú solo existe en celular');
    await page.goto('/');
    const boton = page.locator('.menu-boton');
    await boton.click();
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(boton).toHaveAttribute('aria-expanded', 'false');
    await expect(boton).toBeFocused();
  });

  test('con el menú abierto la página de atrás no se desplaza', async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'el botón de menú solo existe en celular');
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, 600));
    const inicio = await page.evaluate(() => window.scrollY);
    // Clic por script: el clic de Playwright desplaza la página para «mostrar» el botón.
    await page.evaluate(() => document.querySelector<HTMLButtonElement>('.menu-boton')?.click());
    await expect(page.locator('html')).toHaveClass(/menu-abierto/);
    await page.mouse.move(200, 700);
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBe(inicio);
    // Tocar el fondo oscuro cierra el menú. Con la pantalla de 844 px el menú (que se
    // desplaza por dentro) cubre el fondo, así que el toque se manda por script.
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-menu-fondo]')?.click());
    await expect(page.locator('html')).not.toHaveClass(/menu-abierto/);
    await expect(page.locator('.menu-boton')).toHaveAttribute('aria-expanded', 'false');
  });

  test('el acceso fijo a WhatsApp aparece al bajar', async ({ page }) => {
    await page.goto('/');
    const cta = page.locator('[data-cta-fijo]');
    await expect(cta).toHaveClass(/oculto/);
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect(cta).not.toHaveClass(/oculto/);
  });
});

test.describe('animaciones', () => {
  test('con "reducir movimiento" no se anima y todo se ve', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.classList.contains('anim'))).toBe(false);
  });

  test('cada sección aparece al llegar a ella', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const bloques = page.locator('[data-aparecer], [data-aparecer-grupo]');
    const total = await bloques.count();
    expect(total).toBeGreaterThan(5);
    for (let i = 0; i < total; i++) {
      const bloque = bloques.nth(i);
      await bloque.scrollIntoViewIfNeeded();
      await expect(bloque).toHaveClass(/visible/);
    }
  });
});

test('galería: abre, cambia de foto, acerca y cierra devolviendo el foco', async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto('/inspiracion/');
  const disparador = page.locator('[data-galeria]:visible').first();
  await disparador.click();
  const dialogo = page.locator('[data-galeria-dialogo]');
  await expect(dialogo).toBeVisible();
  const contador = page.locator('[data-galeria-contador]');
  await expect(contador).toHaveText(/^1 de \d+$/);
  await page.keyboard.press('ArrowRight');
  await expect(contador).toHaveText(/^2 de /);
  await page.locator('[data-accion="anterior"]').click();
  await expect(contador).toHaveText(/^1 de /);
  const imagen = page.locator('[data-galeria-imagen]');
  await expect.poll(() => imagen.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await imagen.click();
  await expect(imagen).toHaveClass(/zoom/);
  await imagen.click();
  await expect(imagen).not.toHaveClass(/zoom/);
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(disparador).toBeFocused();
  expect(errores).toEqual([]);
});

test('ficha: las miniaturas cambian la foto y la principal abre la galería en esa foto', async ({ page }) => {
  await page.goto('/pisos-y-azulejos/tivoli/');
  const minis = page.locator('.ficha__mini');
  await minis.nth(2).click();
  await expect(minis.nth(2)).toHaveClass(/activa/);
  const esperada = await minis.nth(2).getAttribute('data-foto');
  expect(await page.locator('[data-abrir-ficha] img').getAttribute('src')).toBe(esperada);
  await page.locator('[data-abrir-ficha]').click();
  await expect(page.locator('[data-galeria-contador]')).toHaveText(/^3 de /);
});

test('listado de pisos: filtros, aviso sin resultados y limpiar', async ({ page }) => {
  await page.goto('/pisos-y-azulejos/');
  const tarjetas = page.locator('[data-filtrable] > .tarjeta-prod:visible');
  const total = await tarjetas.count();
  const contador = page.locator('[data-contador]');

  await page.selectOption('select[name="apariencia"]', 'Madera');
  await expect(contador).toHaveText(String(await tarjetas.count()));
  expect(await tarjetas.count()).toBeLessThan(total);

  // Un modelo con dos acabados aparece al filtrar por cualquiera de ellos.
  await page.selectOption('select[name="apariencia"]', '');
  await page.selectOption('select[name="acabado"]', 'Satín');
  await expect(tarjetas.filter({ hasText: 'Brina' })).toHaveCount(1);
  await page.selectOption('select[name="acabado"]', 'Brillante');
  await expect(tarjetas.filter({ hasText: 'Brina' })).toHaveCount(1);

  await page.selectOption('select[name="formato"]', { index: 1 });
  await page.selectOption('select[name="apariencia"]', 'Madera');
  await expect(page.locator('[data-sin-resultados]')).toBeVisible();
  await page.locator('[data-limpiar]').click();
  await expect(tarjetas).toHaveCount(total);
  await expect(page.locator('[data-sin-resultados]')).toBeHidden();
});

test('explora por formato: los botones muestran solo ese formato', async ({ page }) => {
  await page.goto('/pisos-y-azulejos/');
  const chip = page.locator('[data-filtro-formato]').nth(1);
  const formato = await chip.getAttribute('data-filtro-formato');
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  const visibles = page.locator('.formatos-rejilla > li:visible');
  expect(await visibles.count()).toBeGreaterThan(0);
  for (const f of await visibles.evaluateAll((lis) => lis.map((l) => (l as HTMLElement).dataset.formato)))
    expect(f).toBe(formato);
});

/** Sustituye window.open para leer el enlace de WhatsApp sin abrirlo. */
async function capturarVentanas(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { abiertas: string[] }).abiertas = [];
    window.open = (url?: string | URL) => {
      (window as unknown as { abiertas: string[] }).abiertas.push(String(url));
      return null;
    };
  });
  return () => page.evaluate(() => (window as unknown as { abiertas: string[] }).abiertas);
}

test('cotizar: calcula m², valida el espacio y arma el mensaje de WhatsApp', async ({ page }) => {
  await page.goto('/cotizar/?modelo=tivoli&m2=12.5');
  const abiertas = await capturarVentanas(page);
  await expect(page.locator('select[name="modelo"]')).toHaveValue('tivoli');
  await expect(page.locator('input[name="m2"]')).toHaveValue('12.50');

  await page.fill('input[name="largo"]', '4');
  await page.fill('input[name="ancho"]', '3.5');
  await expect(page.locator('input[name="m2"]')).toHaveValue('14.00');
  await expect(page.locator('[data-merma]')).toContainText('15.4 m²');

  await page.locator('[data-cotizar] [type="submit"]').click();
  await expect(page.locator('select[name="espacio"]')).toHaveAttribute('aria-invalid', 'true');
  expect(await abiertas()).toEqual([]);

  await page.selectOption('select[name="espacio"]', 'Cocina');
  await page.locator('[data-cotizar] [type="submit"]').click();
  const [url] = await abiertas();
  const enlace = new URL(url!);
  expect(enlace.searchParams.get('phone')).toMatch(/^52\d{10}$/);
  const texto = enlace.searchParams.get('text')!;
  expect(texto).toContain('Modelo: Castel Tivoli (60 × 120 cm)');
  expect(texto).toContain('Espacio: Cocina');
  expect(texto).toContain('Superficie: 14.00 m²');
  expect(texto).toBe(await page.locator('[data-resumen]').textContent());
});

test.describe('visualizador', () => {
  // El navegador de pruebas dibuja el 3D por software (sin tarjeta gráfica): es más lento que un equipo real.
  test.slow();
  const listo = (page: Page) =>
    page.waitForFunction(
      () =>
        (document.querySelector('[data-vz-cargando]') as HTMLElement).hidden &&
        !document.querySelector('[data-vz-escena]')!.classList.contains('vz-cambiando'),
    );

  test('arma el espacio 3D, gira 360° y responde a cada control', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/visualizador/?modelo=amani');
    await listo(page);
    await expect(page.locator('[data-vz-nombre]')).toHaveText('Castel Amani Grey');
    expect(await page.locator('.vz-lienzo').evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(0);
    // Girar la vista: con los botones y con el teclado (no debe haber errores).
    await page.locator('[data-vz-girar="1"]').click();
    await page.locator('.vz-lienzo').focus();
    await page.keyboard.press('ArrowRight');
    await page.locator('[data-vz-reiniciar]').click();

    await page.getByRole('tab', { name: 'Ajustes' }).click();
    await page.locator('[data-vz-variantes] label').nth(1).click();
    await expect(page.locator('[data-vz-nombre]')).toHaveText('Castel Amani White');
    await page.locator('label:has(input[name="vz-espacio"][value="cocina"])').click();
    await page.locator('label:has(input[name="vz-colocacion"][value="1/2"])').click();
    await page.locator('label:has(input[name="vz-direccion"][value="largo"])').click();
    await page.locator('label:has(input[name="vz-junta"][value="oscura"])').click();
    await listo(page);
    await expect(page.locator('[data-vz-datos]')).toHaveText(
      '60 × 120 cm · Brillante · colocación trabada a 1/2 · a lo largo · junta oscura',
    );

    await page.locator('[data-vz-luz]').click();
    await expect(page.locator('[data-vz-escena]')).toHaveClass(/es-noche/);

    await page.locator('[data-vz-comparar]').click();
    await expect(page.locator('[data-vz-divisor]')).toBeVisible();
    await expect(page.locator('[data-etiqueta-a]')).toHaveText('A · Castel Amani White');

    await page.getByRole('tab', { name: 'Medidas' }).click();
    await page.fill('[data-vz-calc] input[name="largo"]', '5');
    await page.fill('[data-vz-calc] input[name="ancho"]', '4');
    await expect(page.locator('[data-vz-resultado]')).toContainText('31 piezas');

    await page.getByRole('tab', { name: /Piso/ }).click();
    await page.locator('[data-filtro-viz="Madera"]').click();
    await expect(page.locator('.vz-modelo:visible')).toHaveCount(2);
    await expect(page.locator('[data-vz-cuenta]')).toHaveText('2 modelos');
    expect(errores).toEqual([]);
  });

  test('de la ficha al visualizador y a Cotizar con los datos precargados', async ({ page }) => {
    await page.goto('/pisos-y-azulejos/tanger-roble/');
    await page.locator('a[href="/visualizador/?modelo=tanger-roble"]').click();
    await listo(page);
    await expect(page.locator('input[name="piso"]:checked')).toHaveValue('tanger-roble');
    await page.locator('label:has(input[name="vz-espacio"][value="bano"])').click();
    await page.getByRole('tab', { name: 'Medidas' }).click();
    await page.fill('[data-vz-calc] input[name="largo"]', '2.5');
    await page.fill('[data-vz-calc] input[name="ancho"]', '2');
    await page.locator('[data-vz-cotizar]').click();
    await page.waitForURL('**/cotizar/**');
    await expect(page.locator('select[name="modelo"]')).toHaveValue('tanger-roble');
    await expect(page.locator('select[name="espacio"]')).toHaveValue('Baño');
    await expect(page.locator('input[name="m2"]')).toHaveValue('5.00');
    await expect(page.locator('textarea[name="comentarios"]')).toHaveValue(
      /^Desde el visualizador: Castel Tanger Roble/,
    );
  });
});

test.describe('visualizador: experiencia', () => {
  // Cada prueba arma una escena 3D completa; con varios navegadores a la vez tarda más.
  test.beforeEach(() => test.slow());

  const listo = (page: Page) =>
    page.waitForFunction(
      () =>
        document.querySelector('[data-vz-escena]')!.classList.contains('vz-listo') &&
        !document.querySelector('[data-vz-escena]')!.classList.contains('vz-cambiando'),
    );

  test('en celular el dedo gira la vista en cualquier dirección sin mover la página', async ({
    page,
    context,
  }, info) => {
    test.skip(info.project.name !== 'celular', 'arrastre táctil');
    await page.goto('/visualizador/?modelo=amani');
    await listo(page);
    await page.locator('.vz-lienzo').scrollIntoViewIfNeeded();
    const caja = (await page.locator('.vz-lienzo').boundingBox())!;
    const antes = await page.evaluate(() => window.scrollY);
    const cdp = await context.newCDPSession(page);
    const x = caja.x + caja.width / 2;
    const y = caja.y + caja.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i++)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + i * 8, y: y + i * 6 }],
      });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('[data-vz-escena]')).toHaveClass(/vz-girado/);
    expect(await page.evaluate(() => window.scrollY)).toBe(antes);
  });

  test('la dirección guarda la combinación y un enlace compartido la abre igual', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto(
      '/visualizador/?modelo=fresno&color=gris&espacio=cocina&colocacion=1/2&junta=oscura&noche=1',
    );
    await listo(page);
    await expect(page.locator('[data-vz-nombre]')).toHaveText('Castel Fresno Gris');
    await expect(page.locator('input[name="vz-espacio"][value="cocina"]')).toBeChecked();
    await expect(page.locator('[data-vz-luz]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-vz-datos]')).toContainText('trabada a 1/2');
    await expect(page.locator('[data-vz-datos]')).toContainText('junta oscura');
    // Al cambiar algo, la dirección se actualiza.
    await page.locator('label:has(input[name="vz-espacio"][value="bano"])').click();
    await expect(page).toHaveURL(/espacio=bano/);
    expect(errores).toEqual([]);
  });

  test('recorrido, pantalla completa y foto', async ({ page }, info) => {
    const errores = vigilarErrores(page);
    await page.goto('/visualizador/?modelo=tivoli');
    await listo(page);
    const recorrido = page.locator('[data-vz-recorrido]');
    await recorrido.click();
    await expect(recorrido).toHaveAttribute('aria-pressed', 'true');
    // Tomar el control de la vista detiene el recorrido.
    await page.locator('.vz-lienzo').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(recorrido).toHaveAttribute('aria-pressed', 'false');

    await page.locator('[data-vz-pantalla]').click();
    await expect(page.locator('[data-vz]')).toHaveClass(/vz-inmersivo/);
    await page.locator('[data-vz-pantalla]').click();
    await expect(page.locator('[data-vz]')).not.toHaveClass(/vz-inmersivo/);

    if (info.project.name === 'computadora') {
      const descarga = page.waitForEvent('download');
      await page.locator('[data-vz-foto]').click();
      expect((await descarga).suggestedFilename()).toBe('baldosarq-tivoli-sala.jpg');
    }
    expect(errores).toEqual([]);
  });
});

test.describe('mapa de sucursales', () => {
  test('carga con los 3 marcadores, abre su tarjeta y "Ver en el mapa" lleva a la sucursal', async ({
    page,
  }) => {
    test.slow(); // MapLibre dibuja con WebGL por software en las pruebas
    const errores = vigilarErrores(page);
    await page.goto('/sucursales/');
    const mapa = page.locator('[data-mapa]');
    await mapa.scrollIntoViewIfNeeded();
    await expect(mapa).toHaveClass(/mapa-listo/, { timeout: 30_000 });

    // A todo lo ancho, con los créditos de OpenStreetMap a la vista.
    const caja = await page.locator('.mapa-sucursales').boundingBox();
    expect(caja?.width).toBe(page.viewportSize()?.width);
    await expect(page.locator('.maplibregl-ctrl-attrib')).toContainText('OpenStreetMap');

    const pines = page.locator('.mapa-pin');
    await expect(pines).toHaveCount(3);

    await page.getByRole('button', { name: /Sucursal Sanalona/ }).click();
    const tarjeta = page.locator('.mapa-tarjeta');
    await expect(tarjeta).toContainText('Sucursal Sanalona');
    await expect(tarjeta).toContainText('Horario');
    await expect(tarjeta.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href',
      /maps\.google\.com/,
    );
    await expect(tarjeta.getByRole('link', { name: 'Preguntar horario' })).toHaveAttribute(
      'href',
      /whatsapp/,
    );

    await page.locator('[data-ver-en-mapa="zapata"]').click();
    await expect(page.locator('.mapa-tarjeta__nombre')).toHaveText('Sucursal Zapata', { timeout: 15_000 });

    expect(errores).toEqual([]);
  });
});
