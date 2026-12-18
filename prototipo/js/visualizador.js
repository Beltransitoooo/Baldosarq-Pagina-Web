/*
 * Visualizador de pisos.
 *
 * Arma el piso pieza por pieza en un <canvas>, a escala real, con las fotos de cada
 * pieza, y lo pone en perspectiva con CSS 3D. La cámara mira de frente a la pared del
 * fondo: la pared coincide con el plano de la pantalla y el piso es un plano a 90°.
 * Los muebles se colocan con la misma proyección, así que quedan bien apoyados en el piso.
 *
 * Unidades del "mundo": centímetros. x = 0 es el centro de la pared, z = distancia a la
 * pared hacia la cámara, h = altura sobre el piso.
 */
(() => {
  const raiz = document.querySelector('[data-vz-escena]');
  const fuente = document.getElementById('vz-datos');
  if (!raiz || !fuente) return;

  const MODELOS = JSON.parse(fuente.textContent);
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Cámara ---------- */
  const CAMARA = {
    anchoPared: 560, // cm de pared visibles a lo ancho
    ojo: 150, // altura de los ojos (cm)
    distancia: 520, // de la cámara a la pared (cm)
    base: 0.62, // dónde termina la pared, como fracción del alto de la escena
  };

  const JUNTAS = { gris: '#8f8981', clara: '#e9e4dc', oscura: '#34312d' };
  const BRILLO = { brillante: 0.42, pulido: 0.42, satín: 0.2, semimate: 0.1 };

  /* ---------- Escenas: pared y muebles (SVG en cm) ---------- */
  const s = (vb, cuerpo) => `<svg viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">${cuerpo}</svg>`;

  const ARTE = {
    sofa: s('0 0 240 85', `
      <rect x="20" y="76" width="7" height="9" fill="#4a3a2c"/><rect x="213" y="76" width="7" height="9" fill="#4a3a2c"/>
      <rect x="14" y="6" width="212" height="46" rx="11" fill="#9b958b"/>
      <rect x="0" y="34" width="240" height="44" rx="8" fill="#8a847a"/>
      <rect x="0" y="28" width="28" height="50" rx="11" fill="#837d73"/><rect x="212" y="28" width="28" height="50" rx="11" fill="#837d73"/>
      <rect x="30" y="13" width="88" height="34" rx="10" fill="#a8a297"/><rect x="122" y="13" width="88" height="34" rx="10" fill="#a8a297"/>
      <rect x="28" y="44" width="91" height="22" rx="7" fill="#a39d93"/><rect x="121" y="44" width="91" height="22" rx="7" fill="#a39d93"/>
      <rect x="40" y="22" width="34" height="28" rx="7" fill="#d9a441" transform="rotate(-8 57 36)"/>
      <rect x="168" y="22" width="32" height="27" rx="7" fill="#ece6dc" transform="rotate(7 184 35)"/>
      <rect x="0" y="68" width="240" height="10" rx="4" fill="#000" opacity=".1"/>`),
    lampara: s('0 0 46 165', `
      <path d="M9 4 H37 L44 42 H2 Z" fill="#efe5d3"/><path d="M9 4 H37 L44 42 H2 Z" fill="url(#vz-sombra-v)" opacity=".25"/>
      <rect x="22" y="42" width="2.4" height="118" fill="#2c2824"/>
      <ellipse cx="23" cy="161" rx="15" ry="3.5" fill="#2c2824"/>`),
    planta: s('0 0 70 130', `
      <path d="M35 92 C20 60 6 52 4 30 C18 40 28 58 35 92 Z" fill="#5d7d54"/>
      <path d="M35 92 C40 55 58 40 66 18 C66 45 50 62 35 92 Z" fill="#4c6a45"/>
      <path d="M35 92 C30 50 34 25 40 4 C46 30 42 60 35 92 Z" fill="#6f9163"/>
      <path d="M35 92 C24 70 14 70 2 62 C16 60 28 70 35 92 Z" fill="#4c6a45"/>
      <path d="M17 92 H53 L49 130 H21 Z" fill="#c8b6a0"/><rect x="15" y="90" width="40" height="6" rx="2" fill="#b9a68f"/>`),
    mesaCentro: s('0 0 120 52', `
      <rect x="66" y="0" width="12" height="12" rx="2" fill="#e7e1d6"/><rect x="69" y="-1" width="6" height="4" fill="#e7e1d6"/>
      <rect x="30" y="7" width="26" height="4" fill="#b54a3a"/><rect x="32" y="4" width="22" height="3" fill="#2f4a5a"/>
      <rect x="0" y="11" width="120" height="6" rx="2" fill="#a9825a"/>
      <rect x="8" y="17" width="4" height="35" fill="#3a2f26"/><rect x="108" y="17" width="4" height="35" fill="#3a2f26"/>
      <rect x="10" y="36" width="100" height="3" fill="#a9825a" opacity=".85"/>`),
    muebleBajo: s('0 0 400 120', `
      <rect x="290" y="4" width="4" height="24" rx="2" fill="#8a8f93"/><rect x="290" y="4" width="18" height="4" rx="2" fill="#8a8f93"/>
      <ellipse cx="120" cy="22" rx="16" ry="7" fill="#d9a441"/><circle cx="112" cy="18" r="6" fill="#c0473a"/><circle cx="124" cy="16" r="6" fill="#e0b04f"/>
      <rect x="0" y="28" width="400" height="5" fill="#3a3835"/>
      <rect x="0" y="33" width="400" height="79" fill="#f2efe9"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${3 + i * 49.6}" y="37" width="46" height="72" rx="2" fill="#f7f5f0" stroke="#dcd6cc" stroke-width=".8"/><rect x="${20 + i * 49.6}" y="42" width="12" height="2" rx="1" fill="#6d6a65"/>`).join('')}
      <rect x="0" y="112" width="400" height="8" fill="#2d2b28"/>`),
    isla: s('0 0 170 92', `
      <rect x="0" y="0" width="170" height="6" rx="1" fill="#b08a62"/>
      <rect x="4" y="6" width="162" height="80" fill="#7d8c80"/>
      <rect x="10" y="12" width="73" height="68" rx="2" fill="#869588"/><rect x="87" y="12" width="73" height="68" rx="2" fill="#869588"/>
      <rect x="4" y="86" width="162" height="6" fill="#2d2b28"/>`),
    banco: s('0 0 40 76', `
      <ellipse cx="20" cy="5" rx="19" ry="5" fill="#a9825a"/>
      <path d="M6 8 L2 76 M34 8 L38 76 M12 9 L10 76 M28 9 L30 76" stroke="#2c2824" stroke-width="2"/>
      <rect x="5" y="50" width="30" height="2" fill="#2c2824"/>`),
    colgante: s('0 0 40 120', `
      <rect x="19.3" y="0" width="1.4" height="96" fill="#2c2824"/>
      <path d="M4 120 Q4 96 20 96 Q36 96 36 120 Z" fill="#2c2824"/>`),
    lavabo: s('0 0 110 115', `
      <rect x="66" y="0" width="3" height="18" fill="#8a8f93"/><rect x="56" y="0" width="13" height="3" rx="1.5" fill="#8a8f93"/>
      <path d="M30 16 H80 Q80 30 55 30 Q30 30 30 16 Z" fill="#fbfaf8" stroke="#d9d4cc" stroke-width=".8"/>
      <rect x="0" y="30" width="110" height="5" fill="#e8e2d8"/>
      <rect x="2" y="35" width="106" height="60" fill="#9c7a57"/>
      <rect x="6" y="40" width="48" height="50" rx="1.5" fill="#a8865f"/><rect x="56" y="40" width="48" height="50" rx="1.5" fill="#a8865f"/>
      <rect x="24" y="62" width="10" height="2" fill="#3a2f26"/><rect x="76" y="62" width="10" height="2" fill="#3a2f26"/>
      <rect x="10" y="95" width="3" height="20" fill="#2c2824"/><rect x="97" y="95" width="3" height="20" fill="#2c2824"/>`),
    tina: s('0 0 170 64', `
      <path d="M2 8 Q2 64 34 64 H136 Q168 64 168 8 Z" fill="#fbfaf8"/>
      <path d="M2 8 Q2 64 34 64 H136 Q168 64 168 8 Z" fill="url(#vz-sombra-v)" opacity=".18"/>
      <rect x="0" y="3" width="170" height="7" rx="3.5" fill="#f4f1ec" stroke="#ddd7ce" stroke-width=".8"/>
      <rect x="120" y="-4" width="34" height="12" rx="4" fill="#e9dfcf"/>`),
    banquito: s('0 0 42 48', `
      <rect x="6" y="0" width="30" height="7" rx="2" fill="#f1ede6"/><rect x="6" y="5" width="30" height="5" rx="2" fill="#d7cbb9"/>
      <rect x="0" y="10" width="42" height="5" rx="1.5" fill="#a9825a"/>
      <rect x="4" y="15" width="3.5" height="33" fill="#8e6c4b"/><rect x="34.5" y="15" width="3.5" height="33" fill="#8e6c4b"/>
      <rect x="6" y="34" width="30" height="3" fill="#8e6c4b"/>`),
  };

  // Elementos pegados a la pared (z = 0). x, h = centro horizontal y base (cm); w, alto = tamaño (cm).
  const PARED = {
    cuadro: (x, h, w, alto) => ({ x, h, w, alto, arte: s(`0 0 ${w} ${alto}`, `
      <rect width="${w}" height="${alto}" fill="#f6f3ee" stroke="#2c2824" stroke-width="2.4"/>
      <rect x="8" y="8" width="${w - 16}" height="${alto - 16}" fill="#e9dfcf"/>
      <circle cx="${w * 0.36}" cy="${alto * 0.45}" r="${alto * 0.2}" fill="#d9a441"/>
      <path d="M8 ${alto - 8} Q${w * 0.4} ${alto * 0.45} ${w - 8} ${alto * 0.62} V${alto - 8} Z" fill="#c0473a" opacity=".85"/>`) }),
    ventana: (x, h, w, alto) => ({ x, h, w, alto, arte: s(`0 0 ${w} ${alto}`, `
      <rect width="${w}" height="${alto}" fill="#f8f6f2"/>
      <rect x="5" y="5" width="${w - 10}" height="${alto - 10}" style="fill:var(--vz-vidrio)"/>
      <rect x="5" y="5" width="${w - 10}" height="${(alto - 10) * 0.45}" style="fill:var(--vz-cielo)" opacity=".55"/>
      <rect x="${w / 2 - 2}" y="5" width="4" height="${alto - 10}" fill="#f8f6f2"/>
      <rect x="5" y="${alto * 0.55}" width="${w - 10}" height="3" fill="#f8f6f2"/>`) }),
    espejo: (x, h, d) => ({ x, h, w: d, alto: d, arte: s(`0 0 ${d} ${d}`, `
      <circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 1}" fill="#2c2824"/>
      <circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 3.5}" style="fill:var(--vz-espejo)"/>
      <path d="M${d * 0.28} ${d * 0.3} L${d * 0.45} ${d * 0.18}" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`) }),
    aplique: (x, h) => ({ x, h, w: 10, alto: 26, arte: s('0 0 10 26', `<rect x="3.5" y="0" width="3" height="26" rx="1.5" fill="#2c2824"/><rect x="1" y="4" width="8" height="16" rx="4" fill="#f4ead6"/>`) }),
    alacenas: (x, h, w, alto) => ({ x, h, w, alto, arte: s(`0 0 ${w} ${alto}`, `
      <rect width="${w}" height="${alto}" fill="#f2efe9"/>
      ${Array.from({ length: Math.round(w / 52) }, (_, i) => { const cw = w / Math.round(w / 52); return `<rect x="${i * cw + 2}" y="3" width="${cw - 4}" height="${alto - 6}" rx="2" fill="#f7f5f0" stroke="#dcd6cc" stroke-width=".8"/><rect x="${i * cw + cw / 2 - 6}" y="${alto - 12}" width="12" height="2" rx="1" fill="#6d6a65"/>`; }).join('')}`) }),
    campana: (x, h, w, alto) => ({ x, h, w, alto, arte: s(`0 0 ${w} ${alto}`, `
      <rect x="${w * 0.3}" y="0" width="${w * 0.4}" height="${alto * 0.6}" fill="#c9ccce"/>
      <path d="M0 ${alto} L${w * 0.2} ${alto * 0.55} H${w * 0.8} L${w} ${alto} Z" fill="#b5b9bc"/>`) }),
    salpicadero: (x, h, w, alto) => ({ x, h, w, alto, arte: s(`0 0 ${w} ${alto}`, `
      <rect width="${w}" height="${alto}" fill="#f5f2ed"/>
      ${Array.from({ length: Math.floor(alto / 7.5) }, (_, i) => `<rect x="0" y="${i * 7.5}" width="${w}" height=".6" fill="#ddd6cb"/>`).join('')}`) }),
    toalla: (x, h) => ({ x, h, w: 40, alto: 64, arte: s('0 0 40 64', `<rect x="0" y="0" width="40" height="3" rx="1.5" fill="#8a8f93"/><rect x="6" y="3" width="28" height="58" rx="3" fill="#d8c7ae"/><rect x="6" y="48" width="28" height="4" fill="#c4b193"/>`) }),
  };

  const ESCENAS = {
    sala: {
      espacio: 'Sala y comedor',
      pared: ['#efe8dd', '#e3dacb'],
      enPared: [PARED.cuadro(-72, 118, 108, 70), PARED.ventana(178, 62, 130, 140)],
      objetos: [
        { arte: 'sofa', x: -72, z: 14, w: 240, h: 85 },
        { arte: 'lampara', x: 80, z: 26, w: 46, h: 165, luz: { h: 142, r: 120 } },
        { arte: 'planta', x: 232, z: 36, w: 70, h: 130 },
        { arte: 'mesaCentro', x: -60, z: 150, w: 120, h: 52 },
      ],
    },
    cocina: {
      espacio: 'Cocina',
      pared: ['#ece6dc', '#ddd4c6'],
      enPared: [
        PARED.salpicadero(-55, 92, 400, 58), PARED.alacenas(-150, 150, 210, 66), PARED.campana(-15, 160, 60, 60),
        PARED.ventana(92, 108, 100, 92),
      ],
      objetos: [
        { arte: 'muebleBajo', x: -55, z: 60, w: 400, h: 120 },
        { arte: 'isla', x: 60, z: 175, w: 170, h: 92 },
        { arte: 'banco', x: 20, z: 222, w: 40, h: 76 },
        { arte: 'banco', x: 100, z: 222, w: 40, h: 76 },
        { arte: 'colgante', x: 25, z: 175, w: 40, h: 120, elev: 165, sinSombra: true, luz: { h: 168, r: 90 } },
        { arte: 'colgante', x: 95, z: 175, w: 40, h: 120, elev: 165, sinSombra: true, luz: { h: 168, r: 90 } },
      ],
    },
    bano: {
      espacio: 'Baño',
      pared: ['#ebe7e1', '#dcd6cd'],
      enPared: [
        PARED.espejo(-150, 112, 74), PARED.aplique(-200, 140), PARED.aplique(-100, 140),
        PARED.ventana(115, 150, 120, 56), PARED.toalla(20, 100),
      ],
      objetos: [
        { arte: 'lavabo', x: -150, z: 48, w: 110, h: 115 },
        { arte: 'banquito', x: -40, z: 70, w: 42, h: 48 },
        { arte: 'planta', x: 250, z: 40, w: 56, h: 104 },
        { arte: 'tina', x: 105, z: 120, w: 170, h: 64 },
      ],
      lucesPared: [{ x: -200, h: 152, r: 70 }, { x: -100, h: 152, r: 70 }],
    },
  };

  /* ---------- Estado ---------- */
  const estado = {
    modelo: MODELOS[0], variante: 0, acabado: 0,
    espacio: 'sala', colocacion: 'recta', direccion: 'ancho', junta: 'gris',
    noche: false, comparando: false, divisor: 50,
  };

  /* ---------- Capas de la escena ---------- */
  raiz.insertAdjacentHTML('beforeend', `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <linearGradient id="vz-sombra-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>
    </defs></svg>
    <div class="vz-capa vz-pared" data-capa="pared"></div>
    <div class="vz-capa vz-piso" data-capa="piso"><canvas class="vz-piso__lienzo" data-lienzo="actual"></canvas></div>
    <div class="vz-capa vz-piso vz-piso--a" data-capa="piso-a" hidden><canvas class="vz-piso__lienzo" data-lienzo="fijo"></canvas></div>
    <div class="vz-capa vz-sombreado" data-capa="sombreado"></div>
    <div class="vz-capa vz-reflejos" data-capa="reflejos"></div>
    <div class="vz-capa vz-objetos" data-capa="objetos"></div>
    <div class="vz-capa vz-noche" data-capa="noche"></div>
    <div class="vz-divisor" data-vz-divisor hidden>
      <span class="vz-divisor__etiqueta vz-divisor__etiqueta--a" data-etiqueta-a></span>
      <span class="vz-divisor__etiqueta vz-divisor__etiqueta--b" data-etiqueta-b></span>
      <input class="vz-divisor__rango" type="range" min="5" max="95" value="50" aria-label="Divisor de la comparación">
      <span class="vz-divisor__linea" aria-hidden="true"><span class="vz-divisor__manija">⟷</span></span>
    </div>
    <p class="vz-escena__aviso">Simulación ilustrativa · piezas tomadas de baldosarq.com (imágenes externas, propiedad de su titular)</p>`);

  const capa = (n) => raiz.querySelector(`[data-capa="${n}"]`);
  const lienzo = raiz.querySelector('[data-lienzo="actual"]');
  const lienzoFijo = raiz.querySelector('[data-lienzo="fijo"]');
  const cargando = raiz.querySelector('[data-vz-cargando]');
  let geo = null; // geometría de la escena para el tamaño actual

  /* ---------- Proyección ---------- */
  function medir() {
    const W = raiz.clientWidth;
    const H = raiz.clientHeight;
    const esc = W / CAMARA.anchoPared; // px por cm sobre la pared
    const yb = H * CAMARA.base;
    const y0 = yb - CAMARA.ojo * esc; // punto de fuga (altura de los ojos)
    const P = CAMARA.distancia * esc;
    // Profundidad visible hasta el borde inferior (con margen) y ancho de piso necesario.
    const k = (H - y0) / (yb - y0);
    const fondo = Math.min(CAMARA.distancia * 0.92, CAMARA.distancia * (1 - 1 / k) + 40);
    return { W, H, esc, yb, y0, P, fondo, ancho: CAMARA.anchoPared * 1.1 };
  }

  function proyectar(x, z, h) {
    const k = CAMARA.distancia / (CAMARA.distancia - z);
    return { X: geo.W / 2 + x * geo.esc * k, Y: geo.y0 + (geo.yb - h * geo.esc - geo.y0) * k, k };
  }

  /* ---------- Piso en canvas ---------- */
  const cacheImg = new Map();
  function cargarImg(src) {
    if (!cacheImg.has(src)) {
      cacheImg.set(src, new Promise((ok, mal) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = mal;
        im.src = src;
      }));
    }
    return cacheImg.get(src);
  }

  function aleatorio(semilla) { // PRNG estable: el mismo modelo siempre se acomoda igual
    let t = semilla >>> 0;
    return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  }
  const hash = (txt) => [...txt].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261);

  async function pintarPiso(destino) {
    const m = estado.modelo;
    const caras = await Promise.all(m.variantes[estado.variante].caras.map(cargarImg));
    const [corto, largo] = m.medida;
    const rectangular = largo / corto > 1.15;
    const aLoAncho = !rectangular || estado.direccion === 'ancho';
    const pw = aLoAncho ? largo : corto; // a lo ancho de la escena (eje x)
    const pd = aLoAncho ? corto : largo; // hacia la cámara (eje z)

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = geo.ancho * geo.esc;
    const cssH = geo.fondo * geo.esc;
    const R = Math.min(2.6 * dpr * geo.esc, 3600 / geo.ancho); // px de canvas por cm
    destino.width = Math.round(geo.ancho * R);
    destino.height = Math.round(geo.fondo * R);
    Object.assign(destino.style, { width: `${cssW}px`, height: `${cssH}px`, left: `${geo.W / 2 - cssW / 2}px`, top: `${geo.yb}px` });

    const ctx = destino.getContext('2d');
    ctx.fillStyle = JUNTAS[estado.junta];
    ctx.fillRect(0, 0, destino.width, destino.height);
    const junta = Math.max(1, 0.3 * R);
    const azar = aleatorio(hash(m.slug + estado.variante));
    const desfase = { recta: 0, '1/2': 1 / 2, '1/3': 1 / 3 }[estado.colocacion];
    const centro = geo.ancho / 2;

    for (let fila = 0, z = 0; z < geo.fondo; fila += 1, z += pd) {
      const corrimiento = ((fila * desfase) % 1) * pw;
      // La primera pieza de cada fila arranca centrada en la pared (como se traza en obra).
      for (let x = centro - pw / 2 + corrimiento - Math.ceil(centro / pw + 1) * pw; x < geo.ancho; x += pw) {
        const cara = caras[Math.floor(azar() * caras.length)];
        const giro = azar() < 0.5 ? 0 : Math.PI;
        const px = x * R + junta / 2, pz = z * R + junta / 2;
        const w = pw * R - junta, d = pd * R - junta;
        // Las fotos de pieza vienen acostadas o paradas; se giran 90° si no coinciden con la dirección.
        const girada = rectangular && aLoAncho !== (cara.naturalWidth >= cara.naturalHeight);
        const [dw, dh] = girada ? [d, w] : [w, d];
        ctx.save();
        ctx.translate(px + w / 2, pz + d / 2);
        ctx.rotate(giro + (girada ? Math.PI / 2 : 0));
        ctx.drawImage(cara, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        const tono = (azar() - 0.5) * 0.06; // ligera variación entre piezas
        ctx.fillStyle = tono > 0 ? `rgba(255,255,255,${tono})` : `rgba(0,0,0,${-tono})`;
        ctx.fillRect(px, pz, w, d);
      }
    }
  }

  /* ---------- Escena: pared, muebles, reflejos y luces ---------- */
  function caja(el, X, Ybase, w, h) {
    Object.assign(el.style, { left: `${X - w / 2}px`, top: `${Ybase - h}px`, width: `${w}px`, height: `${h}px` });
  }

  function brillo() {
    const a = (estado.modelo.acabados[estado.acabado] || '').toLowerCase();
    const clave = Object.keys(BRILLO).find((b) => a.startsWith(b));
    return clave ? BRILLO[clave] : 0;
  }

  function armarEscena() {
    const esc = ESCENAS[estado.espacio];
    const pared = capa('pared');
    const objetos = capa('objetos');
    const reflejos = capa('reflejos');
    const noche = capa('noche');
    pared.innerHTML = objetos.innerHTML = reflejos.innerHTML = noche.innerHTML = '';
    pared.style.height = `${geo.yb}px`;
    pared.style.background = `linear-gradient(180deg, ${esc.pared[0]}, ${esc.pared[1]})`;

    // Zoclo
    const zoclo = document.createElement('div');
    zoclo.className = 'vz-zoclo';
    Object.assign(zoclo.style, { top: `${geo.yb - 8 * geo.esc}px`, height: `${8 * geo.esc}px` });
    pared.append(zoclo);

    for (const o of esc.enPared) {
      const el = document.createElement('div');
      el.className = 'vz-elemento';
      el.innerHTML = o.arte;
      caja(el, geo.W / 2 + o.x * geo.esc, geo.yb - o.h * geo.esc, o.w * geo.esc, o.alto * geo.esc);
      pared.append(el);
    }
    // Reflejo de la pared en pisos brillantes: espejo de la capa respecto a la línea del zoclo.
    const reflejoPared = pared.cloneNode(true);
    reflejoPared.className = 'vz-reflejo-pared';
    Object.assign(reflejoPared.style, { top: `${geo.yb}px`, height: `${geo.yb}px` });
    reflejos.append(reflejoPared);

    const luces = [...(esc.lucesPared || []).map((l) => ({ ...proyectar(l.x, 0, l.h), r: l.r }))];
    [...esc.objetos].sort((a, b) => a.z - b.z).forEach((o) => {
      const base = proyectar(o.x, o.z, o.elev || 0);
      const w = o.w * geo.esc * base.k;
      const h = o.h * geo.esc * base.k;
      if (!o.sinSombra) {
        const sombra = document.createElement('div');
        sombra.className = 'vz-sombra';
        caja(sombra, base.X, base.Y + 6 * geo.esc * base.k, w * 1.08, 14 * geo.esc * base.k);
        objetos.append(sombra);
      }
      const el = document.createElement('div');
      el.className = 'vz-elemento';
      el.innerHTML = ARTE[o.arte];
      caja(el, base.X, base.Y, w, h);
      objetos.append(el);
      if (!o.elev) {
        const ref = el.cloneNode(true);
        ref.className = 'vz-elemento vz-reflejo';
        Object.assign(ref.style, { top: `${base.Y}px` });
        reflejos.append(ref);
      }
      if (o.luz) luces.push({ ...proyectar(o.x, o.z, o.luz.h), r: o.luz.r * base.k });
    });

    for (const l of luces) {
      const brilloLuz = document.createElement('span');
      brilloLuz.className = 'vz-luz';
      const d = l.r * 2 * geo.esc;
      caja(brilloLuz, l.X, l.Y + d / 2, d, d);
      noche.append(brilloLuz);
    }
    const sombreado = capa('sombreado');
    sombreado.style.top = `${geo.yb}px`;
  }

  /* ---------- Textos, enlaces y controles dinámicos ---------- */
  const nombreEl = $('[data-vz-nombre]');
  const datosEl = $('[data-vz-datos]');
  const cotizarEl = $('[data-vz-cotizar]');
  const fichaEl = $('[data-vz-ficha]');
  const textoColocacion = { recta: 'recta', '1/2': 'trabada a 1/2', '1/3': 'trabada a 1/3' };

  function describir() {
    const m = estado.modelo;
    const v = m.variantes[estado.variante].nombre;
    const partes = [
      m.formato, m.acabados[estado.acabado], `colocación ${textoColocacion[estado.colocacion]}`,
      m.medida[1] / m.medida[0] > 1.15 ? (estado.direccion === 'ancho' ? 'a lo ancho' : 'a lo largo') : null,
      `junta ${estado.junta}`,
    ].filter(Boolean);
    return { titulo: `${m.marca} ${m.base}${m.variantes.length > 1 ? ` ${v}` : ''}`, detalle: partes.join(' · ') };
  }

  function actualizarTextos() {
    const { titulo, detalle } = describir();
    nombreEl.textContent = titulo;
    datosEl.textContent = detalle;
    fichaEl.href = `pisos/${estado.modelo.slug}.html`;
    const m2 = calcular();
    const q = new URLSearchParams({ modelo: estado.modelo.slug, espacio: ESCENAS[estado.espacio].espacio });
    if (m2) q.set('m2', m2.toFixed(2));
    q.set('nota', `Desde el visualizador: ${titulo} · ${detalle}`);
    cotizarEl.href = `cotizar.html?${q}`;
    raiz.querySelector('[data-etiqueta-b]').textContent = `B · ${titulo}`;
  }

  function botonesDinamicos(contenedor, nombre, valores, actual) {
    contenedor.innerHTML = valores.map((v, i) => `<label class="segmento__opcion"><input type="radio" name="${nombre}" value="${i}"${i === actual ? ' checked' : ''}><span>${v}</span></label>`).join('');
    contenedor.closest('fieldset').hidden = valores.length < 2;
  }

  function prepararModelo() {
    const m = estado.modelo;
    botonesDinamicos($('[data-vz-variantes]'), 'vz-variante', m.variantes.map((v) => v.nombre), estado.variante);
    botonesDinamicos($('[data-vz-acabados]'), 'vz-acabado', m.acabados, estado.acabado);
    $('[data-solo-rectangular]').hidden = m.medida[1] / m.medida[0] <= 1.15;
  }

  /* ---------- Render ---------- */
  let turno = 0;
  async function render({ escena = false } = {}) {
    const mio = ++turno;
    geo = medir();
    if (escena) armarEscena();
    raiz.style.setProperty('--vz-perspectiva', `${geo.P}px`);
    raiz.style.setProperty('--vz-fuga', `${geo.y0}px`);
    raiz.style.setProperty('--vz-base', `${geo.yb}px`);
    raiz.style.setProperty('--vz-brillo', brillo());
    raiz.classList.toggle('es-noche', estado.noche);
    actualizarTextos();
    if (!reducir) lienzo.classList.add('cambiando');
    const temporal = document.createElement('canvas');
    try {
      await pintarPiso(temporal);
    } catch {
      cargando.textContent = 'No se pudieron cargar las piezas de este modelo.';
      cargando.hidden = false;
      return;
    }
    if (mio !== turno) return; // llegó otra petición mientras cargaban las imágenes
    lienzo.width = temporal.width;
    lienzo.height = temporal.height;
    lienzo.style.cssText = temporal.style.cssText;
    lienzo.getContext('2d').drawImage(temporal, 0, 0);
    lienzo.classList.remove('cambiando');
    cargando.hidden = true;
    if (estado.comparando) Object.assign(lienzoFijo.style, { width: lienzo.style.width, height: lienzo.style.height, left: lienzo.style.left, top: lienzo.style.top });
  }

  /* ---------- Comparar ---------- */
  const divisor = raiz.querySelector('[data-vz-divisor]');
  const rango = divisor.querySelector('input');
  const botonComparar = $('[data-vz-comparar]');
  const ayuda = $('[data-vz-ayuda]');
  function ponerDivisor(v) {
    estado.divisor = v;
    raiz.style.setProperty('--vz-divisor', `${v}%`);
    rango.value = v;
  }
  botonComparar.addEventListener('click', () => {
    estado.comparando = !estado.comparando;
    botonComparar.setAttribute('aria-pressed', estado.comparando);
    botonComparar.textContent = estado.comparando ? 'Dejar de comparar' : 'Comparar';
    capa('piso-a').hidden = divisor.hidden = !estado.comparando;
    ayuda.hidden = !estado.comparando;
    if (estado.comparando) {
      lienzoFijo.width = lienzo.width;
      lienzoFijo.height = lienzo.height;
      lienzoFijo.style.cssText = lienzo.style.cssText;
      lienzoFijo.getContext('2d').drawImage(lienzo, 0, 0);
      raiz.querySelector('[data-etiqueta-a]').textContent = `A · ${describir().titulo}`;
      ponerDivisor(50);
    }
  });
  rango.addEventListener('input', () => ponerDivisor(Number(rango.value)));
  divisor.addEventListener('pointerdown', (ev) => {
    const mover = (e) => {
      const caja = raiz.getBoundingClientRect();
      ponerDivisor(Math.min(95, Math.max(5, ((e.clientX - caja.left) / caja.width) * 100)));
    };
    mover(ev);
    divisor.setPointerCapture(ev.pointerId);
    divisor.addEventListener('pointermove', mover);
    divisor.addEventListener('pointerup', () => divisor.removeEventListener('pointermove', mover), { once: true });
  });

  /* ---------- Calculadora ---------- */
  const calc = $('[data-vz-calc]');
  const resultado = $('[data-vz-resultado]');
  function calcular() {
    const largo = parseFloat(calc.elements.largo.value);
    const ancho = parseFloat(calc.elements.ancho.value);
    const [a, b] = estado.modelo.medida;
    if (!(largo > 0 && ancho > 0)) {
      resultado.textContent = 'Escribe las medidas de tu espacio.';
      return 0;
    }
    const m2 = largo * ancho;
    const piezas = Math.ceil((m2 * 1.1) / ((a * b) / 10000));
    resultado.innerHTML = `<strong>${m2.toFixed(2)} m²</strong> · aprox. <strong>${piezas.toLocaleString('es-MX')} piezas</strong> de ${estado.modelo.formato}, con 10 % extra para cortes. <span>Las piezas por caja dependen del modelo: confírmalo en sucursal.</span>`;
    return m2;
  }
  calc.addEventListener('input', actualizarTextos);
  calc.addEventListener('submit', (e) => e.preventDefault());

  /* ---------- Eventos de los controles ---------- */
  const opciones = $$('input[name="piso"]');
  function elegirModelo(slug) {
    estado.modelo = MODELOS.find((m) => m.slug === slug) || MODELOS[0];
    estado.variante = 0;
    estado.acabado = 0;
    prepararModelo();
    render({ escena: true });
  }
  opciones.forEach((op) => op.addEventListener('change', () => elegirModelo(op.value)));

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    const mapa = { 'vz-espacio': 'espacio', 'vz-colocacion': 'colocacion', 'vz-direccion': 'direccion', 'vz-junta': 'junta' };
    if (mapa[t.name]) { estado[mapa[t.name]] = t.value; render({ escena: t.name === 'vz-espacio' }); }
    if (t.name === 'vz-variante') { estado.variante = Number(t.value); render(); }
    if (t.name === 'vz-acabado') { estado.acabado = Number(t.value); render(); }
  });

  const botonLuz = $('[data-vz-luz]');
  botonLuz.addEventListener('click', () => {
    estado.noche = !estado.noche;
    botonLuz.setAttribute('aria-pressed', estado.noche);
    botonLuz.textContent = estado.noche ? 'Día' : 'Noche';
    raiz.classList.toggle('es-noche', estado.noche);
  });

  $('[data-vz-pantalla]').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else raiz.requestFullscreen?.();
  });

  $$('[data-filtro-viz]').forEach((chip) => chip.addEventListener('click', () => {
    $$('[data-filtro-viz]').forEach((c) => c.classList.toggle('activo', c === chip));
    $$('.vz__catalogo .selector__opcion').forEach((l) => { l.hidden = !!chip.dataset.filtroViz && l.dataset.apariencia !== chip.dataset.filtroViz; });
  }));

  let espera;
  new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => render({ escena: true }), 120); }).observe(raiz);

  /* ---------- Inicio ---------- */
  const pedido = new URLSearchParams(location.search).get('modelo');
  const inicial = opciones.find((op) => op.value === pedido) || opciones[0];
  inicial.checked = true;
  if (pedido) inicial.closest('label').scrollIntoView({ block: 'nearest' });
  estado.modelo = MODELOS.find((m) => m.slug === inicial.value);
  prepararModelo();
  render({ escena: true });
})();
