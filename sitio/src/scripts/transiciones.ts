/**
 * Transición entre páginas: la foto del piso que se abre "viaja" de su tarjeta a la foto
 * principal de la ficha, y de regreso con "atrás".
 *
 * La ficha marca su foto principal con piso-<id> (ver nombreTransicion en lib/productos.ts).
 * En listados no se marcan todas las tarjetas, porque todas se moverían a la vez: este
 * script marca solo la tarjeta del modelo de destino (al salir) o de origen (al volver).
 * El resto de la página hace un fundido corto (ver ::view-transition en base.css).
 */

const FICHA = /^\/pisos-y-azulejos\/([\w-]+)\/$/;

/** Id del modelo si la URL es una ficha. */
function modeloDe(url: string | undefined): string | null {
  if (!url) return null;
  return FICHA.exec(new URL(url).pathname)?.[1] ?? null;
}

/** Foto de la tarjeta de ese modelo en esta página (fuera de la foto principal de una ficha). */
function fotoDeTarjeta(id: string): HTMLElement | null {
  const tarjeta = document.querySelector<HTMLElement>(
    `.tarjeta-prod[data-id="${CSS.escape(id)}"]:not([hidden])`,
  );
  return tarjeta?.querySelector<HTMLElement>('.fotos') ?? null;
}

function marcar(foto: HTMLElement, id: string): void {
  foto.style.setProperty('view-transition-name', `piso-${id}`);
  foto.style.setProperty('view-transition-class', 'piso');
}

function desmarcar(): void {
  document.querySelectorAll<HTMLElement>('.tarjeta-prod .fotos[style]').forEach((f) => {
    f.style.removeProperty('view-transition-name');
    f.style.removeProperty('view-transition-class');
  });
}

interface EventoTransicion extends Event {
  viewTransition: { finished: Promise<void> } | null;
  activation?: { entry?: { url?: string }; from?: { url?: string } | null } | null;
}

// Al salir hacia una ficha: se marca la tarjeta de ese modelo.
window.addEventListener('pageswap', (e) => {
  const evento = e as EventoTransicion;
  const id = modeloDe(evento.activation?.entry?.url);
  if (!evento.viewTransition || !id || modeloDe(location.href) === id) return;
  const foto = fotoDeTarjeta(id);
  if (foto) marcar(foto, id);
});

// Al llegar desde una ficha (por ejemplo, con "atrás"): se marca la tarjeta de origen.
window.addEventListener('pagereveal', (e) => {
  const evento = e as EventoTransicion;
  const nav = (window as unknown as { navigation?: { activation?: EventoTransicion['activation'] } })
    .navigation;
  const id = modeloDe(nav?.activation?.from?.url ?? undefined);
  if (!evento.viewTransition || !id || modeloDe(location.href) === id) return;
  const foto = fotoDeTarjeta(id);
  if (!foto) return;
  marcar(foto, id);
  void evento.viewTransition.finished.finally(desmarcar);
});

// Si la página vuelve desde la caché del navegador, no debe quedar ninguna tarjeta marcada.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) desmarcar();
});
