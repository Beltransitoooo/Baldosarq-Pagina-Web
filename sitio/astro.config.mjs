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

  // El visualizador 3D (three.js, unos 260 KB comprimidos) y el mapa de sucursales (MapLibre,
  // unos 270 KB comprimidos) solo se cargan en su página, y el mapa hasta que está por verse;
  // se sube el límite del aviso de tamaño para que el build no los marque.
  vite: { build: { chunkSizeWarningLimit: 1100 } },

  // Dirección pública del sitio: la usan los datos estructurados (necesitan URL completas).
  // Al lanzar en el dominio final, se cambia aquí y todo lo demás se ajusta solo.
  site: 'https://baldosarq-pagina-web.vercel.app',
});
