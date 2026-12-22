// @ts-check
import { defineConfig } from 'astro/config';

// Configuración del sitio de Baldosarq.
// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // Salida estática: cada página se genera como HTML en el build.
  output: 'static',
  // Los estilos con alcance se marcan con una clase: así llegan también a la <img> de
  // Foto.astro cuando una página le pasa `class` (con atributos no llegan).
  scopedStyleStrategy: 'class',

  // URLs limpias con diagonal final: /pisos-y-azulejos/tivoli/
  trailingSlash: 'always',
  build: { format: 'directory' },

  // Precarga las páginas enlazadas al pasar el cursor, para que la navegación se sienta inmediata.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },

  // El visualizador 3D incluye three.js (unos 260 KB comprimidos) y solo se carga en su página;
  // se sube el límite del aviso de tamaño para que el build no lo marque.
  vite: { build: { chunkSizeWarningLimit: 900 } },

  // `site` se define cuando exista el dominio final (lo usan el sitemap y las URL canónicas).
});
