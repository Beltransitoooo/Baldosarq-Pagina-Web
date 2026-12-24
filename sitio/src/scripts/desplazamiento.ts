/**
 * Desplazamiento suave con rueda o trackpad en computadora (Lenis): la página se desliza y se
 * posa con suavidad en lugar de avanzar a saltos.
 *
 * - En pantallas táctiles se deja el desplazamiento nativo del sistema, que ya es suave.
 * - Con «reducir movimiento» no se activa.
 * - Las zonas con desplazamiento propio (panel del visualizador, menú, tablas) se mueven de
 *   forma nativa (`allowNestedScroll`), y dentro de la galería de fotos no interviene.
 * - Se pausa mientras el sitio bloquea la página: menú de celular abierto o visualizador a
 *   pantalla completa.
 */
import Lenis from 'lenis';

const CLASES_BLOQUEO = ['menu-abierto', 'vz-bloqueo'];

export function iniciarDesplazamiento() {
  const puntero = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!puntero || reducir) return;

  const raiz = document.documentElement;
  const encabezado = parseFloat(getComputedStyle(raiz).getPropertyValue('--alto-encabezado')) || 68;

  const lenis = new Lenis({
    autoRaf: true,
    // Cada cuadro recorre una parte de lo que falta: arranca con la rueda y se posa despacio.
    lerp: 0.1,
    wheelMultiplier: 1,
    smoothWheel: true,
    syncTouch: false,
    allowNestedScroll: true,
    anchors: { offset: -(encabezado + 16) },
    prevent: (nodo) => !!nodo.closest('dialog'),
  });

  let detenido = false;
  const revisar = () => {
    const bloqueada = CLASES_BLOQUEO.some((c) => raiz.classList.contains(c));
    if (bloqueada === detenido) return;
    detenido = bloqueada;
    if (bloqueada) lenis.stop();
    else lenis.start();
  };
  new MutationObserver(revisar).observe(raiz, { attributes: true, attributeFilter: ['class'] });
  revisar();
}
