/**
 * Texturas y materiales de los espacios 3D. Todo se dibuja en <canvas> al momento
 * (madera, tela, pintura, piedra, cielo, cuadros): no se descarga ninguna imagen extra.
 */
import * as THREE from 'three';

function lienzo(ancho: number, alto = ancho) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return [c, c.getContext('2d')!] as const;
}

/** Generador pseudoaleatorio estable, para que las texturas salgan siempre iguales. */
function azar(semilla: number) {
  let t = semilla >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function textura(c: HTMLCanvasElement, { srgb = true, repetir = [1, 1] as [number, number] } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  t.anisotropy = 8;
  return t;
}

const cache = new Map<string, THREE.Texture>();
function memo(clave: string, crear: () => THREE.Texture) {
  let t = cache.get(clave);
  if (!t) {
    t = crear();
    cache.set(clave, t);
  }
  return t;
}

/** Ruido fino en gris (para relieve de pintura, tela y piedra). */
export function ruido(semilla = 1, tam = 256, grano = 1) {
  return memo(`ruido${semilla}-${grano}`, () => {
    const [c, ctx] = lienzo(tam);
    const img = ctx.createImageData(tam, tam);
    const r = azar(semilla);
    for (let i = 0; i < tam * tam; i++) {
      const v = 128 + (r() - 0.5) * 90 * grano;
      img.data.set([v, v, v, 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
    return textura(c, { srgb: false, repetir: [14, 14] });
  });
}

/** Tejido de tela: trama cruzada suave. */
export function tela() {
  return memo('tela', () => {
    const [c, ctx] = lienzo(128);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    const r = azar(7);
    for (let i = 0; i < 128; i += 2) {
      ctx.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.1})`;
      ctx.fillRect(0, i, 128, 1);
      ctx.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.1})`;
      ctx.fillRect(i, 0, 1, 128);
    }
    return textura(c, { srgb: false, repetir: [6, 6] });
  });
}

/** Veta de madera: franjas onduladas con nudos suaves. */
export function madera(base: string, veta: string, semilla = 3) {
  return memo(`madera${base}${veta}${semilla}`, () => {
    const [c, ctx] = lienzo(512);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    const r = azar(semilla);
    for (let i = 0; i < 140; i++) {
      const y0 = r() * 512;
      const amp = 0.5 + r() * 2.5;
      const frec = 0.003 + r() * 0.008;
      const fase = r() * 10;
      ctx.strokeStyle = veta;
      ctx.globalAlpha = 0.03 + r() * 0.09;
      ctx.lineWidth = 0.5 + r() * 2;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 8) {
        const y = y0 + Math.sin(x * frec + fase) * amp + Math.sin(x * frec * 3.1) * amp * 0.3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return textura(c);
  });
}

/** Piedra clara con vetas suaves (cubiertas y muros de baño). */
export function marmol(base = '#efece6', veta = '#b9b2a6', semilla = 11) {
  return memo(`marmol${base}${semilla}`, () => {
    const [c, ctx] = lienzo(1024);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1024, 1024);
    const r = azar(semilla);
    ctx.filter = 'blur(1.2px)';
    for (let i = 0; i < 18; i++) {
      let x = r() * 1024;
      let y = r() * 1024;
      let a = r() * Math.PI * 2;
      ctx.strokeStyle = veta;
      ctx.globalAlpha = 0.12 + r() * 0.3;
      ctx.lineWidth = 0.5 + r() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let p = 0; p < 60; p++) {
        a += (r() - 0.5) * 0.7;
        x += Math.cos(a) * 14;
        y += Math.sin(a) * 14;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    return textura(c);
  });
}

/** Azulejo de pared tipo "subway" (salpicadero de la cocina). */
export function subway() {
  return memo('subway', () => {
    const [c, ctx] = lienzo(512);
    ctx.fillStyle = '#d9d4cb';
    ctx.fillRect(0, 0, 512, 512);
    const r = azar(5);
    for (let fila = 0; fila < 8; fila++) {
      for (let col = -1; col < 4; col++) {
        const x = col * 128 + (fila % 2) * 64;
        const t = 246 - r() * 10;
        ctx.fillStyle = `rgb(${t},${t - 2},${t - 6})`;
        ctx.fillRect(x + 2, fila * 64 + 2, 124, 60);
      }
    }
    return textura(c, { repetir: [3, 1.2] });
  });
}

/** Vista desde la ventana: cielo, cerros y árboles lejanos (de día o de noche). */
export function paisaje(noche: boolean) {
  return memo(`paisaje${noche}`, () => {
    const [c, ctx] = lienzo(1024, 512);
    const cielo = ctx.createLinearGradient(0, 0, 0, 512);
    if (noche) {
      cielo.addColorStop(0, '#0b1226');
      cielo.addColorStop(0.7, '#1d2a4a');
      cielo.addColorStop(1, '#2a3354');
    } else {
      cielo.addColorStop(0, '#7fb3e0');
      cielo.addColorStop(0.55, '#cfe3f2');
      cielo.addColorStop(1, '#f3efe4');
    }
    ctx.fillStyle = cielo;
    ctx.fillRect(0, 0, 1024, 512);
    const r = azar(21);
    if (!noche) {
      ctx.filter = 'blur(10px)';
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(r() * 1024, 60 + r() * 140, 80 + r() * 120, 14 + r() * 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.filter = 'none';
    }
    // Cerros lejanos y árboles cercanos.
    const capas = noche ? ['#202a40', '#161d2e', '#0f1420'] : ['#9fb4b6', '#7c9a7f', '#55734f'];
    capas.forEach((color, n) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 512);
      for (let x = 0; x <= 1024; x += 16) {
        const y = 300 + n * 55 - Math.sin(x * (0.004 + n * 0.003) + n) * (30 - n * 6) - r() * (n * 10);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(1024, 512);
      ctx.fill();
    });
    // Desenfoque de distancia: la vista se ve como en una foto, no como un dibujo.
    ctx.filter = 'blur(4px)';
    ctx.drawImage(c, 0, 0);
    ctx.filter = 'none';
    if (noche) {
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(255,214,150,${0.5 + r() * 0.5})`;
        ctx.fillRect(r() * 1024, 380 + r() * 120, 2, 2);
      }
    }
    return textura(c, { repetir: [1, 1] });
  });
}

/** Cuadro abstracto con la paleta de la marca, suavizada. */
export function cuadro(semilla: number) {
  return memo(`cuadro${semilla}`, () => {
    const [c, ctx] = lienzo(512, 384);
    const r = azar(semilla);
    ctx.fillStyle = '#efe7da';
    ctx.fillRect(0, 0, 512, 384);
    const colores = ['#d9a441', '#c0533f', '#2f2c28', '#c9b79c', '#e7c98a'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = colores[Math.floor(r() * colores.length)]!;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      if (r() < 0.5) ctx.arc(80 + r() * 352, 60 + r() * 264, 30 + r() * 90, 0, Math.PI * (1 + r()));
      else ctx.rect(r() * 400, r() * 300, 60 + r() * 200, 20 + r() * 120);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return textura(c);
  });
}

/** Lomos de libros para los libreros. */
export function lomos() {
  return memo('lomos', () => {
    const [c, ctx] = lienzo(512, 128);
    const r = azar(9);
    const colores = ['#7d5a44', '#c9b79c', '#2f3a3f', '#a6493a', '#d9a441', '#efe7da', '#3d4a3b', '#8a8178'];
    let x = 0;
    while (x < 512) {
      const w = 8 + r() * 18;
      const h = 80 + r() * 48;
      ctx.fillStyle = colores[Math.floor(r() * colores.length)]!;
      ctx.fillRect(x, 128 - h, w - 1, h);
      x += w;
    }
    const t = textura(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

/* ---------- Materiales ---------- */

export const mat = {
  pintura: (color: string) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.94, bumpMap: ruido(1), bumpScale: 0.15 }),
  tela: (color: string) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.95,
      sheen: 0.6,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.4),
      bumpMap: tela(),
      bumpScale: 1.2,
    }),
  madera: (base = '#a77b56', veta = '#5e3c24', semilla = 3) =>
    new THREE.MeshStandardMaterial({ map: madera(base, veta, semilla), roughness: 0.62 }),
  laca: (color: string, aspereza = 0.45) => new THREE.MeshStandardMaterial({ color, roughness: aspereza }),
  metal: (color = '#2b2b2b', aspereza = 0.4) =>
    new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: aspereza }),
  acero: () => new THREE.MeshStandardMaterial({ color: '#c9ccce', metalness: 1, roughness: 0.28 }),
  ceramica: () =>
    new THREE.MeshPhysicalMaterial({
      color: '#f7f6f2',
      roughness: 0.18,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
    }),
  piedra: () =>
    new THREE.MeshPhysicalMaterial({
      map: marmol(),
      roughness: 0.22,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
    }),
  vidrio: () =>
    new THREE.MeshPhysicalMaterial({
      color: '#e8f1f0',
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.14,
      envMapIntensity: 1.4,
      depthWrite: false,
    }),
  espejo: () => new THREE.MeshStandardMaterial({ color: '#dfe5e6', metalness: 1, roughness: 0.03 }),
  hoja: (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide }),
  barro: () =>
    new THREE.MeshStandardMaterial({ color: '#b77e5d', roughness: 0.9, bumpMap: ruido(4), bumpScale: 1 }),
  /** Superficie que emite luz (focos, pantallas de lámpara encendidas). */
  luz: (color = '#fff3dc', intensidad = 2) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensidad, roughness: 1 }),
};
