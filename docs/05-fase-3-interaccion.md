# Fase 3 — Interacción

Prototipo: `prototipo/index.html` · Capturas: `capturas/despues/2026-12-18_fase-3_*`.

## Qué se agregó

### 1. Aparición al hacer scroll
- Encabezados de sección, tarjetas, pasos, testimonios y sucursales aparecen con un desvanecido y un desplazamiento de 16 px.
- Duración de 0.5 s, con una curva que desacelera al final. En los grupos, cada elemento entra 70 ms después del anterior (máximo 6 pasos).
- Se anima **una sola vez**. Si se salta una sección con el menú, se muestra igual.
- Sin JavaScript, o con "reducir movimiento" activado en el sistema, todo se ve desde el inicio y sin animación.

### 2. Galería con zoom (Ambientes y Destacados)
- Al tocar un ambiente o la foto de un producto se abre la galería en pantalla completa (celular) o en ventana (computadora).
- **Cambiar de imagen:** deslizando (celular), con las flechas en pantalla o con ← → del teclado.
- **Zoom:** un toque acerca 2.2× en el punto tocado; al mover el puntero se recorre la imagen; otro toque aleja.
- **Cerrar:** botón ✕, tecla Esc o clic fuera de la imagen. Al cerrar, el foco regresa al elemento que la abrió.
- Usa el elemento nativo `<dialog>`: el foco queda atrapado en la galería y los lectores de pantalla la anuncian.

### 3. Visualizador de pisos (opcional)
- Una escena de sala en la que se cambia el piso entre 4 modelos reales del catálogo (Brina, Amani, Frankfurt Grey, Volcanic Black).
- Respeta el tamaño de pieza de cada modelo (60×60 o 60×120) y su tono aproximado. Muestra el nombre, el formato y el acabado.
- Aclara que es una simulación y lleva al servicio real de render 3D en tienda.
- Hecho con CSS (perspectiva) y sin librerías: es ligero y funciona en cualquier navegador moderno.

## Pruebas realizadas (18/12/2026, Chromium, 1366×800 y 390×844)

| Prueba | Resultado |
|--------|-----------|
| Todos los elementos aparecen al recorrer la página | ✅ |
| Saltar con el menú a Sucursales: las secciones anteriores quedan visibles | ✅ |
| Con "reducir movimiento": sin animación, todo visible y cambio de piso inmediato | ✅ |
| Galería: abrir, flechas en pantalla, teclado, contador, cerrar y regreso del foco | ✅ |
| Galería en celular: deslizar cambia de imagen; tocar acerca y aleja | ✅ (gesto simulado) |
| Zoom contenido dentro del marco en computadora | ✅ (corregido durante la prueba) |
| Visualizador: cambia piso, nombre y datos | ✅ |
| Sin desplazamiento horizontal ni errores en consola | ✅ |

## Pendiente
- Probar en un teléfono real (gestos táctiles y rendimiento).
- Sustituir las texturas por fotos reales. En el visualizador, por la textura de cada pieza (foto cenital de la pieza, que ya existe en las fichas del sitio).

## Notas para pasarlo a Divi
- Las animaciones de Divi ("Animation" en cada módulo) pueden replicar la aparición: desvanecer + deslizar hacia arriba, 500 ms, una sola vez.
- La galería puede hacerse con el módulo Galería de Divi y su lightbox, o con el JS del prototipo en un módulo de código.
- El visualizador requiere el módulo de código con el HTML, CSS y JS del prototipo.
