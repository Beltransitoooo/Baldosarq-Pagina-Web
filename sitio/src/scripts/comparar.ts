/**
 * Comparador de modelos (página /comparar/). Arma una tabla con los modelos elegidos en los
 * selectores, marca las filas donde no coinciden y guarda la elección en la URL
 * (?modelos=tivoli,amani). Si se llega sin modelos, empieza con los favoritos.
 */
import { leerFavoritos } from './favoritos';

export interface ModeloComparable {
  id: string;
  nombre: string;
  marca: string;
  url: string;
  /** [etiqueta, valor] en el orden en que se muestran. */
  filas: [string, string][];
}

function crear<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...hijos: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = Object.assign(document.createElement(etiqueta), props);
  el.append(...hijos);
  return el;
}

function iniciar() {
  const fuente = document.getElementById('cmp-datos');
  const tabla = document.querySelector<HTMLTableElement>('[data-cmp-tabla]');
  if (!fuente || !tabla) return;

  const modelos = new Map(
    (JSON.parse(fuente.textContent ?? '[]') as ModeloComparable[]).map((m) => [m.id, m]),
  );
  const selectores = [...document.querySelectorAll<HTMLSelectElement>('[data-cmp-select]')];
  const marco = document.querySelector<HTMLElement>('[data-cmp-marco]')!;
  const vacio = document.querySelector<HTMLElement>('[data-cmp-vacio]')!;
  const soloDiferencias = document.querySelector<HTMLInputElement>('[data-cmp-solo-diferencias]')!;
  const pista = document.querySelector<HTMLElement>('[data-cmp-pista]')!;
  const MAXIMO = selectores.length;

  /** El aviso de "desliza" solo aparece si la tabla no cabe completa. */
  const revisarPista = () => {
    pista.hidden = marco.hidden || marco.scrollWidth <= marco.clientWidth + 1;
  };
  new ResizeObserver(revisarPista).observe(marco);

  const elegidos = () =>
    selectores.map((s) => s.value).filter((id, i, todos) => id && modelos.has(id) && todos.indexOf(id) === i);

  /** Un modelo ya elegido en un selector no se puede elegir en otro. */
  const bloquearRepetidos = () => {
    const usados = selectores.map((s) => s.value);
    selectores.forEach((s, i) => {
      for (const op of s.options)
        op.disabled = !!op.value && usados.some((u, j) => j !== i && u === op.value);
    });
  };

  const foto = (id: string) => {
    const plantilla = document.querySelector<HTMLTemplateElement>(`template[data-cmp-foto="${id}"]`);
    return plantilla ? plantilla.content.cloneNode(true) : '';
  };

  const pintar = () => {
    const ids = elegidos();
    const lista = ids.map((id) => modelos.get(id)!);
    bloquearRepetidos();

    // La elección queda en la dirección para compartirla o volver a ella.
    const url = new URL(location.href);
    if (ids.length) url.searchParams.set('modelos', ids.join(','));
    else url.searchParams.delete('modelos');
    history.replaceState(history.state, '', url);

    const hayTabla = lista.length > 0;
    marco.hidden = !hayTabla;
    vacio.hidden = lista.length >= 2;
    soloDiferencias.closest('label')!.hidden = lista.length < 2;
    tabla.replaceChildren();
    if (!hayTabla) {
      revisarPista();
      return;
    }

    // Anchos de columna: etiquetas + un modelo por columna.
    tabla.append(
      crear(
        'colgroup',
        {},
        crear('col', { className: 'cmp-etiquetas' }),
        ...lista.map(() => crear('col', { className: 'cmp-modelo' })),
      ),
    );

    const cabeza = crear(
      'tr',
      {},
      crear('th', {}, crear('span', { className: 'visualmente-oculto' }, 'Modelo')),
    );
    lista.forEach((m) => {
      const quitar = crear('button', { type: 'button', className: 'cmp-quitar' }, 'Quitar');
      quitar.setAttribute('aria-label', `Quitar ${m.nombre} de la comparación`);
      quitar.addEventListener('click', () => {
        const s = selectores.find((x) => x.value === m.id);
        if (s) s.value = '';
        pintar();
        selectores[0]?.focus();
      });
      const th = crear(
        'th',
        { scope: 'col' },
        crear('a', { href: m.url, className: 'cmp-foto', tabIndex: -1 }, foto(m.id)),
        crear('span', { className: 'cmp-marca' }, m.marca),
        crear('a', { href: m.url, className: 'cmp-nombre' }, m.nombre),
        quitar,
      );
      th.querySelector('.cmp-foto')!.setAttribute('aria-hidden', 'true');
      cabeza.append(th);
    });
    tabla.append(crear('thead', {}, cabeza));

    const cuerpo = crear('tbody');
    const etiquetas = lista[0]!.filas.map(([etiqueta]) => etiqueta);
    etiquetas.forEach((etiqueta, i) => {
      const valores = lista.map((m) => m.filas[i]![1]);
      const distinto = lista.length > 1 && new Set(valores).size > 1;
      const fila = crear(
        'tr',
        { className: distinto ? 'cmp-distinto' : 'cmp-igual' },
        crear('th', { scope: 'row' }, etiqueta),
        ...valores.map((v) => crear('td', {}, v)),
      );
      cuerpo.append(fila);
    });

    const acciones = crear('tr', {}, crear('th', { scope: 'row' }, 'Siguiente paso'));
    lista.forEach((m) => {
      acciones.append(
        crear(
          'td',
          {},
          crear(
            'div',
            { className: 'cmp-acciones' },
            crear('a', { className: 'boton boton--rojo', href: `/cotizar/?modelo=${m.id}` }, 'Cotizar'),
            crear(
              'a',
              { className: 'boton boton--claro', href: `/visualizador/?modelo=${m.id}` },
              'Ver en una sala',
            ),
          ),
        ),
      );
    });
    cuerpo.append(acciones);
    tabla.append(cuerpo);
    tabla.classList.toggle('solo-diferencias', soloDiferencias.checked && lista.length > 1);
    revisarPista();
  };

  // Elección inicial: la de la URL; si no hay, los favoritos guardados.
  const deUrl = (new URLSearchParams(location.search).get('modelos') ?? '').split(',');
  const iniciales = (deUrl.some((id) => modelos.has(id)) ? deUrl : leerFavoritos())
    .filter((id) => modelos.has(id))
    .slice(0, MAXIMO);
  iniciales.forEach((id, i) => (selectores[i]!.value = id));

  selectores.forEach((s) => s.addEventListener('change', pintar));
  soloDiferencias.addEventListener('change', pintar);
  pintar();
}

iniciar();
