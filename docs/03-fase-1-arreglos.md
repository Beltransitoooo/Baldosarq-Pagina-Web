# Fase 1 — Arreglos rápidos

Cambios puntuales sobre el sitio actual (WordPress + Divi), sin rediseñar. Cada arreglo indica
el hallazgo que atiende (ver `01-diagnostico.md`), qué cambiar y dónde. La portada con todos los
arreglos aplicados se puede ver en `prototipo/index.html`.

Estado: ⬜ por hacer · 🟨 requiere dato del cliente · ✅ aplicado en el prototipo

## 1. Promoción vencida (hallazgo 1)

| Dónde | Actual | Cambio | Estado |
|-------|--------|--------|--------|
| Encabezado, botón (computadora) | CATALOGO PROMOCIONAL BUEN FIN | Ver catálogo de ofertas | ✅ |
| Encabezado, botón (celular) | CATALOGO PROMOCIONAL SEPTIEMBRE | Ver catálogo de ofertas (un solo botón para ambas vistas) | ✅ |
| Hero, banner Buen Fin "¡Renueva en Noviembre!" | Imagen vencida | Quitar. Mientras no haya promoción vigente, usar un mensaje permanente (ver punto 2) | 🟨 |

**En Divi:** el encabezado tiene dos botones distintos según el dispositivo; dejar uno solo.
Revisar el slider Depicter y retirar la diapositiva del Buen Fin.
**Recomendación:** no poner mes ni temporada en el texto del botón, para que no vuelva a vencer.

## 2. Hero en celular (hallazgos 2 y 10)

| Problema | Cambio | Estado |
|----------|--------|--------|
| El título se encima con el párrafo | Quitar la altura fija del título en la vista de teléfono y dejar que el texto fluya | ✅ |
| No aparece imagen en celular | Mostrar la imagen debajo del texto en celular | ✅ (con marcador) |
| La página se desplaza hacia los lados en computadora (2,591 px de ancho) | Limitar el ancho del slider al contenedor o sustituirlo por una sección fija de Divi | ✅ |

Texto propuesto para el hero, tomado de mensajes que ya usa el sitio:

> **Precios de fábrica en pisos y recubrimientos**
> ¡De la fábrica a tu obra! Porcelanatos de alta calidad, muebles de baño y grifería en Culiacán, con asesoría para elegir lo que mejor va con tu espacio.
> [Cotizar por WhatsApp] [Ver productos]

Si hay promoción vigente (por ejemplo, meses sin intereses), va como una franja arriba del
título con su fecha de vigencia. 🟨

## 3. Ortografía y redacción (hallazgos 4 y 14)

| Dónde | Actual | Corregido |
|-------|--------|-----------|
| Hero | !18 MESES SIN INTERESES! | ¡18 meses sin intereses! (solo si la promoción sigue vigente) |
| Hero | !PRECIOS DE FABRICA! | ¡Precios de fábrica! |
| Hero | DE LA FABRICA A TU OBRA! | ¡De la fábrica a tu obra! |
| Hero | "¡Pisos de porcelanato…!" (entre comillas) | Sin comillas; quitar "de este mes" |
| Encabezado | CATALOGO | Catálogo |
| Sección | ¿Porque elegir Baldosarq pisos y recubrimientos? | ¿Por qué elegir Baldosarq? |
| Acordeón | EL proceso de instalación | El proceso de instalación |
| Acordeón | Conocer la durabilidad | La durabilidad |
| Acordeón | No visualizar el resultado final | Imaginar el resultado final |
| Servicios | Transforme su espacio… Nuestros expertos le ayudarán… | Transforma tu espacio… Nuestros expertos te ayudarán… |
| Productos y Servicios | "Pisos y Azulejos $" (símbolo suelto) | Quitar el "$" |
| Meta descripción | PISOS PORCELANATOS DE LA MAS ALTA CALIDAD AL MEJOR PRECIO DE SINALOA | Pisos de porcelanato, muebles de baño y grifería a precio de fábrica en Culiacán. Asesoría, diseño e instalación en 3 sucursales. |
| Título de la pestaña | PISOS Y RECUBRIMIENTOS EN SINALOA | Pisos y recubrimientos en Culiacán, Sinaloa · Baldosarq |

Criterio: se trata al cliente de "tú" en todo el sitio, porque ya es lo más usado.

## 4. Sucursales (hallazgos 5 y 9)

| Cambio | Estado |
|--------|--------|
| El nombre de cada sucursal abre Google Maps con la dirección (hoy lleva a la portada) | ✅ |
| Botón "Cómo llegar" en cada sucursal | ✅ |
| Teléfonos como enlace para llamar (`tel:`) | ✅ |
| Teléfono de Zapata (669 154 3866): confirmar lada | 🟨 |
| Horarios de cada sucursal | 🟨 (dato no disponible en el sitio) |

En el prototipo, los enlaces a Maps buscan la dirección escrita. Lo ideal es usar el enlace de
la ficha de Google de cada sucursal, si existe. 🟨

## 5. Pie, encabezado y estructura (hallazgos 7, 11, 12 y 16)

| Cambio | Estado |
|--------|--------|
| "2024 ©" → año automático (© 2026 Baldosarq) | ✅ |
| Quitar la franja naranja vacía y los espacios sin contenido | ✅ |
| Alinear los botones del encabezado en una sola línea | ✅ |
| Agregar un H1 a la portada (el título del hero) | ✅ |
| Quitar el ícono de carrito, que lleva a la portada | ✅ |
| Renombrar el producto "Dolomitti" → "Dolomiti" y corregir su enlace | ⬜ (no está en la portada) |
