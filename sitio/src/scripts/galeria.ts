/**
 * Galería con zoom en un <dialog>. Cualquier elemento con `data-galeria="grupo"` la abre;
 * las fotos del mismo grupo se recorren juntas. Cada disparador aporta `data-src` (foto
 * grande) y `data-titulo`.
 *
 * Controles: flechas del teclado o de pantalla, deslizar en celular, tocar la foto para
 * acercar (el punto de zoom sigue al puntero) y Esc o clic fuera para cerrar.
 */

type Disparador = HTMLElement & { dataset: { galeria: string; src: string; titulo?: string } };

const UMBRAL_DESLIZAR = 50;
const UMBRAL_MOVIMIENTO = 10;

const dialogo = document.querySelector<HTMLDialogElement>('[data-galeria-dialogo]');

const disparadoresDe = (grupo: string) => [
  ...document.querySelectorAll<Disparador>(`[data-galeria="${CSS.escape(grupo)}"]`),
];

/** Abre la galería en la foto `indice` del grupo. Sin diálogo disponible no hace nada. */
export let abrirGaleria: (grupo: string, indice: number, origen?: HTMLElement) => void = () => {};

if (dialogo && typeof dialogo.showModal === 'function') {
  const imagen = dialogo.querySelector<HTMLImageElement>('[data-galeria-imagen]')!;
  const titulo = dialogo.querySelector<HTMLElement>('[data-galeria-titulo]')!;
  const contador = dialogo.querySelector<HTMLElement>('[data-galeria-contador]')!;

  let fotos: Disparador[] = [];
  let actual = 0;
  let origenFoco: HTMLElement | null = null;

  const quitarZoom = () => {
    imagen.classList.remove('zoom');
    imagen.style.transformOrigin = '';
  };

  const mostrar = (indice: number) => {
    actual = (indice + fotos.length) % fotos.length;
    const foto = fotos[actual]!;
    quitarZoom();
    imagen.src = foto.dataset.src;
    imagen.alt = foto.dataset.titulo ?? '';
    titulo.textContent = foto.dataset.titulo ?? '';
    contador.textContent = `${actual + 1} de ${fotos.length}`;
    // Precarga la siguiente para que el cambio sea inmediato.
    const siguiente = fotos[(actual + 1) % fotos.length];
    if (siguiente) new Image().src = siguiente.dataset.src;
  };

  abrirGaleria = (grupo, indice, origen) => {
    fotos = disparadoresDe(grupo);
    if (!fotos.length) return;
    origenFoco = origen ?? (document.activeElement as HTMLElement | null);
    mostrar(indice);
    dialogo.showModal();
  };

  document.addEventListener('click', (e) => {
    const disparador = (e.target as Element).closest<Disparador>('[data-galeria]');
    if (!disparador || disparador.hidden) return;
    const grupo = disparador.dataset.galeria;
    abrirGaleria(grupo, disparadoresDe(grupo).indexOf(disparador), disparador);
  });

  dialogo.addEventListener('close', () => {
    quitarZoom();
    origenFoco?.focus({ preventScroll: true });
  });

  dialogo.addEventListener('click', (e) => {
    const objetivo = e.target as HTMLElement;
    const accion = objetivo.closest<HTMLElement>('[data-accion]')?.dataset.accion;
    if (accion === 'cerrar') dialogo.close();
    else if (accion === 'anterior') mostrar(actual - 1);
    else if (accion === 'siguiente') mostrar(actual + 1);
    // Clic en el fondo (fuera de la foto y de los botones): cerrar.
    else if (objetivo === dialogo || objetivo.matches('[data-galeria-fondo]')) dialogo.close();
  });

  dialogo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(actual - 1);
    if (e.key === 'ArrowRight') mostrar(actual + 1);
  });

  const acercarEn = (e: PointerEvent) => {
    const r = imagen.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
    imagen.style.transformOrigin = `${x}% ${y}%`;
  };

  let inicioX: number | null = null;
  let movio = false;
  imagen.addEventListener('pointerdown', (e) => {
    inicioX = e.clientX;
    movio = false;
  });
  imagen.addEventListener('pointermove', (e) => {
    if (imagen.classList.contains('zoom')) acercarEn(e);
    else if (inicioX !== null && Math.abs(e.clientX - inicioX) > UMBRAL_MOVIMIENTO) movio = true;
  });
  imagen.addEventListener('pointerup', (e) => {
    const dx = inicioX === null ? 0 : e.clientX - inicioX;
    inicioX = null;
    const conZoom = imagen.classList.contains('zoom');
    if (!conZoom && Math.abs(dx) > UMBRAL_DESLIZAR) {
      mostrar(actual + (dx < 0 ? 1 : -1));
      return;
    }
    if (movio) return;
    if (conZoom) quitarZoom();
    else {
      acercarEn(e);
      imagen.classList.add('zoom');
    }
  });
}
