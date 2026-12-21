/**
 * Favoritos: los modelos que la persona marca con el corazón.
 *
 * Se guardan solo en su navegador (localStorage), sin cuentas ni datos personales.
 * Cada cambio avisa con el evento "favoritos:cambio" para que corazones, contador y la
 * página de favoritos se actualicen; el evento "storage" sincroniza otras pestañas.
 */

const CLAVE = 'baldosarq:favoritos';
export const EVENTO = 'favoritos:cambio';

/** Ids de los modelos guardados, en el orden en que se guardaron. */
export function leerFavoritos(): string[] {
  try {
    const valor: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(valor) ? valor.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    // Navegación privada sin almacenamiento o dato dañado: se empieza de cero.
    return [];
  }
}

function guardar(ids: string[]): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento disponible: el cambio vale solo para esta página.
  }
  document.dispatchEvent(new CustomEvent(EVENTO, { detail: ids }));
}

/** Agrega o quita un modelo; devuelve si quedó guardado. */
export function alternarFavorito(id: string): boolean {
  const ids = leerFavoritos();
  const guardado = !ids.includes(id);
  guardar(guardado ? [...ids, id] : ids.filter((x) => x !== id));
  return guardado;
}

export function borrarFavoritos(): void {
  guardar([]);
}

/** Llama a `fn` ahora y cada vez que cambien los favoritos (en esta pestaña o en otra). */
export function alCambiarFavoritos(fn: (ids: string[]) => void): void {
  fn(leerFavoritos());
  document.addEventListener(EVENTO, () => fn(leerFavoritos()));
  window.addEventListener('storage', (e) => {
    if (e.key === CLAVE) fn(leerFavoritos());
  });
}

/** Conecta los botones de corazón [data-favorito="id"] y el contador del encabezado. */
export function iniciarFavoritos(): void {
  document.addEventListener('click', (e) => {
    const boton = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-favorito]') : null;
    if (!boton) return;
    e.preventDefault();
    const guardado = alternarFavorito(boton.dataset.favorito!);
    // Pequeño "latido" al guardar (se omite con "reducir movimiento" desde el CSS).
    if (guardado) {
      boton.classList.remove('late');
      void boton.offsetWidth;
      boton.classList.add('late');
    }
  });

  alCambiarFavoritos((ids) => {
    for (const boton of document.querySelectorAll<HTMLButtonElement>('[data-favorito]')) {
      const guardado = ids.includes(boton.dataset.favorito!);
      boton.setAttribute('aria-pressed', String(guardado));
      const texto = boton.querySelector('[data-favorito-texto]');
      if (texto) texto.textContent = guardado ? 'Guardado en favoritos' : 'Guardar en favoritos';
    }
    for (const enlace of document.querySelectorAll<HTMLElement>('[data-favoritos-enlace]')) {
      const cuenta = enlace.querySelector<HTMLElement>('[data-favoritos-cuenta]')!;
      cuenta.textContent = String(ids.length);
      cuenta.hidden = ids.length === 0;
      enlace.setAttribute('aria-label', ids.length ? `Mis favoritos: ${ids.length}` : 'Mis favoritos');
    }
  });
}
