# Fase 2 — Rediseño de portada

Prototipo: `prototipo/index.html` · Capturas: `capturas/despues/2026-12-18_fase-2_*`.
La versión de la fase 1 se conserva en la etiqueta `v0.1-diagnostico`.

## Estructura de la nueva portada (de arriba a abajo)

| # | Sección | Para qué sirve | Contenido |
|---|---------|----------------|-----------|
| 1 | Franja de promoción (opcional) | Anunciar una promoción solo mientras esté vigente | Se muestra únicamente si tiene fecha de fin y no ha vencido |
| 2 | Encabezado fijo | Navegar y cotizar desde cualquier punto | Productos, Ambientes, Servicios, Sucursales · Catálogos · Cotizar |
| 3 | Hero con foto | Decir qué vende y llevar a cotizar | Título, texto corto, "Cotizar por WhatsApp" y "Ver productos" |
| 4 | Barra de confianza | Razones para elegir, en una línea | 3 sucursales · Diseño en 3D · Instalación · Precios de fábrica |
| 5 | Categorías | Llevar a cada línea de producto | Pisos y azulejos · Muebles de baño · Grifería · Catálogos |
| 6 | Ambientes | Inspirar por tipo de espacio | Sala y comedor · Cocina · Baño · Exterior · Negocios |
| 7 | Destacados | Mostrar producto real | 4 pisos del catálogo actual (Brina, Amani, Frankfurt Grey, Volcanic Black) |
| 8 | Servicio integral | Explicar el proceso | Asesoría → Diseño en 3D → Instalación |
| 9 | Testimonios | Prueba social | Estructura lista; contenido pendiente del cliente |
| 10 | Sucursales | Visitar o llamar | Dirección, llamar, cómo llegar |
| 11 | Cierre | Última invitación a cotizar | "¿Tienes un proyecto en mente?" + WhatsApp |
| 12 | Pie | Navegación y datos legales | Enlaces y año automático |

**CTA de WhatsApp fijo:** en celular es una barra inferior con "Cotizar por WhatsApp" y "Llamar";
en computadora, un botón flotante. Aparece cuando los botones del hero salen de la pantalla, para
no repetirlos.

## Qué cambia respecto al sitio actual

- La portada deja de ser casi puro texto: el hero, las categorías, los ambientes y los productos son visuales (hallazgo 3).
- El problema→solución del acordeón se convierte en un proceso de 3 pasos que dice qué hace Baldosarq (hallazgo 15).
- Cotizar por WhatsApp está siempre a un toque (hasta ahora solo había un botón flotante).
- Paleta de la marca con más aire: fondo blanco y crema; el amarillo y el naranja se usan como acento, no de fondo en todo.

## Pendiente para cerrar la fase

- Fotos reales (hero, categorías, ambientes y productos). Hoy son texturas CSS marcadas como marcador.
- Testimonios reales con autorización.
- Confirmar el texto del hero y si hay promoción vigente.

## Notas para pasarlo a Divi

- Cada sección es una sección de Divi con filas de 1, 2, 3 o 4 columnas; no hace falta código especial.
- Barra fija y franja de promoción: módulo de código con el JS de `prototipo/js/main.js`, o un plugin equivalente.
