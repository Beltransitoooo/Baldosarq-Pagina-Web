import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas del sitio construido (`dist/`), servido con `astro preview`.
 * Usan el Chrome instalado en la computadora, así que no descargan navegadores.
 * Corren dos veces: como celular (390 px) y como computadora (1366 px).
 *
 * Para probar el sitio publicado: `URL_SITIO=https://… npm run pruebas`
 * (la lista de páginas se sigue tomando de `dist/`, así que conviene construir antes).
 */
const urlPublicada = process.env.URL_SITIO?.replace(/\/$/, '');

export default defineConfig({
  testDir: './pruebas',
  fullyParallel: true,
  // Más pruebas a la vez saturan el servidor de vista previa y hacen fallar las esperas.
  workers: 4,
  reporter: [['list']],
  use: {
    baseURL: urlPublicada ?? 'http://127.0.0.1:4321',
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'celular',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, channel: 'chrome' },
    },
    {
      name: 'computadora',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 }, channel: 'chrome' },
    },
  ],
  // Con URL_SITIO no hace falta levantar la vista previa local.
  webServer: urlPublicada
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 4321',
        url: 'http://127.0.0.1:4321/',
        reuseExistingServer: true,
      },
});
