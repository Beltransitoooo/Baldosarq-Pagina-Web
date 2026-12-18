# Fase 5 — Publicación y visualizador nuevo

Rama: `fase-5-publicacion`.

## 1. Imágenes de prueba con leyenda
- Todas las fotos del sitio actual llevan estampada, abajo al centro, la leyenda:
  **"IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL"** y, debajo, *"Imagen externa tomada
  de baldosarq.com · Propiedad de su titular · Uso solo ilustrativo"*.
- La leyenda se ajusta al ancho de la foto (máximo 64 %) para que no se pierda en los
  recortes de las tarjetas. Las etiquetas del sitio (nombre del ambiente, del modelo)
  pasaron a la esquina superior para no taparla.
- Excepciones, con su aviso visible en la página:
  - Logotipos de marca: nota bajo la franja de marcas.
  - Piezas del visualizador (`img/visualizador/`): aviso dentro de la escena.
- Además, cada página tiene arriba una franja: *"Prototipo de propuesta de rediseño. No es
  el sitio oficial de Baldosarq…"* con enlace al sitio oficial, y el pie lo repite.
- Proceso: `herramientas/descargar_imagenes.py` + `herramientas/procesar_imagen.swift`
  (CoreGraphics de macOS). Las imágenes **ya no se amplían**: si la original mide 500 px,
  se queda en 500 px, y el `srcset` declara el ancho real.

## 2. Portada nítida
La foto del hero era la de la ficha de Carrara Polaris, de 500 × 500 px, ampliada a
1600 px. Se cambió por la versión de la misma foto que está en las páginas de aterrizaje
(1500 × 1286 px).

## 3. Visualizador nuevo
| Función | Detalle |
|---|---|
| Piso a escala real | Se arma pieza por pieza con la foto de cada pieza y su medida real (60 × 60, 60 × 120, 22.5 × 60…), con juntas y una ligera variación de tono entre piezas. |
| Perspectiva correcta | Cámara frente a la pared, a 1.50 m de altura; el piso y los muebles usan la misma proyección. |
| Espacios | Sala, cocina y baño, con muebles ilustrados y sus sombras. |
| Color | Para los modelos con variantes (Dolomiti, Amani, Fresno, Marmo, Myst, Northstone). |
| Acabado | Brillante, satín o mate: cambia el reflejo de la pared y los muebles en el piso. |
| Colocación y dirección | Recta, trabada a 1/2 o a 1/3; a lo ancho o a lo largo (piezas rectangulares). |
| Junta | Gris, clara u oscura. |
| Día / noche | De noche se oscurece la escena y se encienden las lámparas. |
| Comparar | Fija un piso (A) y compáralo con otro (B) arrastrando el divisor. |
| Pantalla completa | Para presentarlo en una pantalla grande. |
| Calculadora | Piezas necesarias con 10 % extra; las piezas por caja se confirman en sucursal. |
| Cotizar | Abre el formulario con modelo, espacio, m² y las opciones elegidas ya escritas. |
| Celular | La escena se queda fija arriba mientras eliges el modelo y los ajustes. |

## 4. Despliegue en Vercel
- `vercel.json`: sin instalación ni build; publica `prototipo/`; encabezados `noindex` y
  caché de imágenes.
- `.vercelignore`: excluye `docs/`, `capturas/`, `herramientas/` y los datos fuente.
- `robots.txt` y `<meta name="robots" content="noindex, nofollow">` en todas las páginas.
- El despliegue lo hace el usuario (ver `README.md`).

## Pruebas (18/12/2026, Chrome con Playwright)
| Prueba | Resultado |
|---|---|
| 2,437 referencias locales (enlaces, imágenes, piezas) | 0 rotas |
| 16 páginas en 390 px y 1366 px: desborde, imágenes rotas, errores JS | Sin problemas |
| Visualizador: sala, cocina, baño, variante, acabado brillante, trabada, junta, noche | Funcionan |
| Comparar A/B y etiquetas | Funciona |
| Calculadora: 5 × 4 m con 22.5 × 60 cm → 163 piezas | Correcto (20 m² × 1.1 ÷ 0.135 m²) |
| Enlace a cotizar con modelo, espacio, m² y nota | Funciona; el formulario los precarga |
| Portada: carga la versión de 1500 px | Sí |

## Pendiente
- Probar en un teléfono real el visualizador (rendimiento del lienzo y gestos).
- Reemplazar las imágenes de prueba por las autorizadas del cliente.
