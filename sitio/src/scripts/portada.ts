/**
 * Portada: fotos del hero que rotan con un fundido lento y cifras que cuentan al aparecer.
 *
 * - Las fotos cambian cada 7 s y se detienen solas cuando el hero no se ve, cuando la pestaña
 *   está oculta o cuando el cursor o el foco están sobre ellas. El botón de pausa las detiene
 *   del todo (criterio 2.2.2 de WCAG para contenido que se mueve solo).
 * - Con "reducir movimiento" no rotan solas ni cuentan: se ve la primera foto y las cifras
 *   finales, y los puntos siguen sirviendo para cambiar de foto.
 * - Sin JavaScript se ve la primera foto y las cifras ya vienen escritas en el HTML.
 */
const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const INTERVALO = 7000;
const FUNDIDO = 1400; // igual que la transición de .hero__diapo en index.astro

function iniciarHero(hero: HTMLElement) {
  const diapos = [...hero.querySelectorAll<HTMLElement>('[data-hero-diapo]')];
  const puntos = [...hero.querySelectorAll<HTMLButtonElement>('[data-hero-punto]')];
  const pausa = hero.querySelector<HTMLButtonElement>('[data-hero-pausa]')!;
  if (diapos.length < 2) return;

  let actual = 0;
  let reloj: number | undefined;
  let pausadaPorUsuario = reducir;
  let visible = true;
  let encima = false;

  const mostrar = (siguiente: number) => {
    if (siguiente === actual) return;
    const anterior = diapos[actual]!;
    anterior.classList.remove('activa');
    anterior.classList.add('saliendo');
    anterior.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => anterior.classList.remove('saliendo'), FUNDIDO);

    actual = siguiente;
    const nueva = diapos[actual]!;
    nueva.classList.add('activa');
    nueva.removeAttribute('aria-hidden');
    puntos.forEach((p, i) => {
      p.classList.toggle('activo', i === actual);
      if (i === actual) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });
  };

  const detener = () => {
    window.clearInterval(reloj);
    reloj = undefined;
    hero.classList.remove('corriendo');
  };
  const actualizar = () => {
    const debeCorrer = !pausadaPorUsuario && visible && !encima && !document.hidden;
    if (debeCorrer && reloj === undefined) {
      reloj = window.setInterval(() => mostrar((actual + 1) % diapos.length), INTERVALO);
      hero.classList.add('corriendo');
    } else if (!debeCorrer && reloj !== undefined) detener();
  };
  const reiniciar = () => {
    detener();
    actualizar();
  };

  puntos.forEach((p, i) =>
    p.addEventListener('click', () => {
      mostrar(i);
      reiniciar(); // el punto elegido tiene su tiempo completo
    }),
  );

  const pintarPausa = () => {
    pausa.classList.toggle('pausado', pausadaPorUsuario);
    pausa.setAttribute('aria-label', pausadaPorUsuario ? 'Reanudar las fotos' : 'Pausar las fotos');
  };
  pausa.hidden = false;
  pintarPausa();
  pausa.addEventListener('click', () => {
    pausadaPorUsuario = !pausadaPorUsuario;
    pintarPausa();
    reiniciar();
  });

  hero.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      encima = true;
      actualizar();
    }
  });
  hero.addEventListener('pointerleave', () => {
    encima = false;
    actualizar();
  });
  hero.addEventListener('focusin', () => {
    encima = true;
    actualizar();
  });
  hero.addEventListener('focusout', () => {
    encima = false;
    actualizar();
  });
  document.addEventListener('visibilitychange', actualizar);
  new IntersectionObserver((entradas) => {
    visible = entradas.some((e) => e.isIntersecting);
    actualizar();
  }).observe(hero);
}

/** Cuenta de 0 a la cifra final cuando la cifra entra en pantalla. */
function iniciarContadores(cifras: HTMLElement[]) {
  if (reducir || !('IntersectionObserver' in window)) {
    cifras.forEach((el) => el.classList.add('cifra-lista'));
    return;
  }
  const DURACION = 1100;
  const contar = (el: HTMLElement) => {
    const final = Number(el.dataset.contar);
    const inicio = performance.now();
    const paso = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / DURACION);
      const avance = 1 - (1 - t) ** 3; // rápido al inicio, suave al final
      el.textContent = String(Math.round(final * avance));
      if (t < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const vigia = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        vigia.unobserve(e.target);
        contar(e.target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  cifras.forEach((el) => {
    // El ancho se fija con la cifra final para que el texto de al lado no se mueva al contar.
    el.style.minWidth = `${el.getBoundingClientRect().width}px`;
    el.textContent = '0';
    el.classList.add('cifra-lista'); // el CSS la ocultaba hasta aquí para que no parpadee
    vigia.observe(el);
  });
}

const hero = document.querySelector<HTMLElement>('[data-hero]');
if (hero) iniciarHero(hero);
iniciarContadores([...document.querySelectorAll<HTMLElement>('[data-contar]')]);
