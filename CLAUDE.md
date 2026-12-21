# Proyecto: Propuesta de rediseño web — Baldosarq

## Objetivo
Preparar una propuesta para Baldosarq (pisos y recubrimientos, Culiacán, Sin.)
con: diagnóstico del sitio actual, sitio nuevo hecho desde cero en Astro
y documento de propuesta por fases. NO se modifica el sitio real.

## Sitio actual (revisado el 18/12/2026)
- URL: https://baldosarq.com/
- Tecnología: WordPress + tema Divi + WooCommerce. Tiene Google Ads y píxel de Meta
  (pagan publicidad que llega a esta página).
- Secciones: Inicio, Productos (Pisos y azulejos, Muebles de baño, Grifería),
  Catálogos (PDF en Google Drive), Servicios (Ventas, Diseño, Instalación).
- 3 sucursales en Culiacán (Costera, Sanalona, Zapata).

## Hallazgos principales
1. Promoción vencida en la portada (Buen Fin, nov.); en celular dice "septiembre".
2. En celular el título del hero se encima con el párrafo y no aparece la imagen.
3. La portada no tiene fotos de producto; es casi puro texto.
4. Ortografía: "!18 MESES", "¿Porque", "EL proceso", "CATALOGO", "FABRICA".
5. Las sucursales enlazan a la portada; no hay mapa ni "cómo llegar".
6. No hay formulario de cotización.
7. Pie con "2024", espacios vacíos y botones del encabezado desalineados.
8. Lo rescatable: la página "Pisos y azulejos" tiene hero con foto y botón de WhatsApp.
9. El teléfono de la sucursal Zapata tiene lada 669 (Mazatlán) y es correcto (confirmado el 21/12/2026).
10. Validado y ampliado el 18/12/2026 (16 hallazgos): ver docs/01-diagnostico.md.

## Fases de la propuesta
1. Arreglos rápidos (promo, celular, ortografía, mapas, año).
2. Rediseño de portada (hero con foto, categorías, ambientes, testimonios, CTA WhatsApp fijo).
3. Interacción (animaciones al hacer scroll, galerías con zoom, visualizador de pisos opcional).
4. Sitio completo y captación (todas las páginas con material real; formulario de cotización: m², tipo de espacio, sucursal; catálogos dentro del sitio).
5. Publicación (imágenes de prueba con leyenda, visualizador a escala real, Vercel).
6. Migración a Astro: sitio nuevo desde cero en `sitio/` (plan en docs/08-plan-astro.md).

## Enfoque de la propuesta (desde el 18/12/2026)
- Es un sitio nuevo, independiente del WordPress + Divi actual: no se toca su código.
- El contenido lo actualiza el desarrollador (sin CMS): datos en archivos del repo.

## Reglas del sitio
- `sitio/`: Astro con salida estática; JavaScript solo donde hay interacción; sin React
  salvo que una función lo justifique. Conservar el diseño del prototipo (etiqueta
  `v0.5-publicacion`). Correr `npm run verificar` antes de cada commit.
- Primero celular (mobile-first); probar en Chrome de computadora y de celular.
- Paleta basada en su marca (amarillo, naranja, rojo, negro), con más aire y menos saturación.
- Respetar prefers-reduced-motion; animaciones suaves y cortas.
- Fotos: se usan las del sitio actual como referencia visual temporal, cada una con la leyenda
  "IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL" (son externas y propiedad de su titular).
  Se reemplazan por las autorizadas del cliente en cuanto existan.
- Textos en español de México, con ortografía revisada.
- El repositorio en GitHub es público. El sitio se despliega en Vercel (el despliegue lo
  hace el usuario) con aviso de "prototipo, no es el sitio oficial" en todas las páginas y
  sin indexar en buscadores.
- Commits sin línea "Co-Authored-By"; los push los hace el usuario.

## Trazabilidad
- Un commit por cambio lógico; una rama por fase; etiqueta al cerrar cada fase.
- Toda decisión de diseño se registra en docs/decisiones.md (fecha DD/MM/AAAA, decisión, motivo).
- Las dudas para el cliente van en docs/pendientes.md.
- Capturas "antes" y "después" con fecha en capturas/.
