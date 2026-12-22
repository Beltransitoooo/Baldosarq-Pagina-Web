/**
 * Espacios 3D del visualizador: sala, cocina y baño, con muebles en sus cuatro paredes
 * para que se puedan recorrer en 360°. Unidades en metros: el piso está en y = 0, el
 * centro del cuarto en x = z = 0 y la pared del fondo (norte) en z = -fondo / 2.
 *
 * El piso no se arma aquí: lo pone el visor con la textura del modelo elegido.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cuadro, lomos, mat, paisaje, subway } from './texturas';

export type IdEscena = 'sala' | 'cocina' | 'bano';
type Lado = 'n' | 's' | 'e' | 'o';

/** Hueco en una pared: centro a lo largo de la pared (u), desde el piso (v0) y tamaño. */
interface Hueco {
  lado: Lado;
  u: number;
  v0: number;
  ancho: number;
  alto: number;
}

export interface Ventana {
  /** Centro del hueco y dirección hacia adentro del cuarto. */
  centro: THREE.Vector3;
  normal: THREE.Vector3;
  ancho: number;
  alto: number;
}

export interface Espacio {
  id: IdEscena;
  /** Texto del tipo de espacio tal como aparece en el formulario de Cotizar. */
  espacio: string;
  ancho: number;
  fondo: number;
  alto: number;
  grupo: THREE.Group;
  ventana: Ventana;
  /** Punto de vista inicial: posición en planta y hacia dónde mira (yaw en radianes). */
  camara: { x: number; z: number; yaw: number; pitch: number; fov: number };
  /** Enciende o apaga las luces del espacio (modo noche). */
  alternar: (noche: boolean) => void;
}

export const NOMBRE_ESPACIO: Record<IdEscena, string> = {
  sala: 'Sala y comedor',
  cocina: 'Cocina',
  bano: 'Baño',
};

/* ---------- Piezas básicas ---------- */

const ESPESOR_MURO = 0.14;

function sombras<T extends THREE.Object3D>(o: T, proyecta = true): T {
  o.traverse((h) => {
    if ((h as THREE.Mesh).isMesh) {
      h.castShadow = proyecta;
      h.receiveShadow = true;
    }
  });
  return o;
}

/** Caja con esquinas redondeadas; `y` es la base (apoyada en el piso si y = 0). */
function caja(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  radio = 0.01,
): THREE.Mesh {
  const r = Math.min(radio, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const geo = r > 0.002 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y + h / 2, z);
  return sombras(m);
}

function cilindro(
  rArriba: number,
  rAbajo: number,
  h: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  lados = 24,
) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rArriba, rAbajo, h, lados), material);
  m.position.set(x, y + h / 2, z);
  return sombras(m);
}

/** Pieza de revolución a partir de un perfil [radio, altura] (lavabos, macetas, focos). */
function torno(perfil: [number, number][], material: THREE.Material, lados = 40) {
  const m = new THREE.Mesh(
    new THREE.LatheGeometry(
      perfil.map(([r, y]) => new THREE.Vector2(r, y)),
      lados,
    ),
    material,
  );
  return sombras(m);
}

/** Coloca un objeto pegado a una pared, mirando hacia el centro del cuarto. */
function contraPared(o: THREE.Object3D, lado: Lado, u: number, separacion: number, W: number, D: number) {
  switch (lado) {
    case 'n':
      o.position.set(u, o.position.y, -D / 2 + separacion);
      o.rotation.y = 0;
      break;
    case 's':
      o.position.set(u, o.position.y, D / 2 - separacion);
      o.rotation.y = Math.PI;
      break;
    case 'e':
      o.position.set(W / 2 - separacion, o.position.y, u);
      o.rotation.y = -Math.PI / 2;
      break;
    case 'o':
      o.position.set(-W / 2 + separacion, o.position.y, u);
      o.rotation.y = Math.PI / 2;
      break;
  }
  return o;
}

/* ---------- Cuarto: muros con huecos, techo, zoclo y ventana ---------- */

function cuarto(W: number, D: number, H: number, huecos: Hueco[], colorPared: string, grupo: THREE.Group) {
  const pintura = mat.pintura(colorPared);
  // Los muros tapan el sol por las dos caras: evita fugas de luz en las esquinas.
  pintura.shadowSide = THREE.DoubleSide;
  const t = ESPESOR_MURO;
  const largo: Record<Lado, number> = { n: W + 2 * t, s: W + 2 * t, e: D, o: D };

  for (const lado of ['n', 's', 'e', 'o'] as Lado[]) {
    const L = largo[lado];
    const propios = huecos.filter((h) => h.lado === lado).sort((a, b) => a.u - b.u);
    // Tramos del muro en coordenadas locales: u a lo largo (−L/2…L/2), v hacia arriba.
    const tramos: [number, number, number, number][] = [];
    let u = -L / 2;
    for (const h of propios) {
      const a = h.u - h.ancho / 2;
      const b = h.u + h.ancho / 2;
      if (a > u) tramos.push([u, a, 0, H]);
      if (h.v0 > 0) tramos.push([a, b, 0, h.v0]);
      if (h.v0 + h.alto < H) tramos.push([a, b, h.v0 + h.alto, H]);
      u = b;
    }
    if (u < L / 2) tramos.push([u, L / 2, 0, H]);

    const muro = new THREE.Group();
    for (const [u0, u1, v0, v1] of tramos) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, v1 - v0, t), pintura);
      m.position.set((u0 + u1) / 2, (v0 + v1) / 2, -t / 2);
      muro.add(sombras(m));
    }
    contraPared(muro, lado, 0, 0, W, D);
    grupo.add(muro);

    // Zoclo blanco a lo largo del muro.
    const zoclo = caja(
      lado === 'n' || lado === 's' ? W : D,
      0.08,
      0.014,
      mat.laca('#f3f0ea', 0.5),
      0,
      0,
      0,
      0.003,
    );
    contraPared(zoclo, lado, 0, 0.007, W, D);
    grupo.add(zoclo);
  }

  // Techo con un poco de grosor, para que también tape el sol.
  const techo = new THREE.Mesh(new THREE.BoxGeometry(W + 2 * t, t, D + 2 * t), mat.pintura('#f6f4ef'));
  techo.position.y = H + t / 2;
  grupo.add(sombras(techo));
  rincones(W, D, H, grupo);
}

/** Degradado oscuro (de opaco a transparente) para simular la luz que no llega a los rincones. */
const degradado = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(40,32,24,0.34)');
    g.addColorStop(0.35, 'rgba(40,32,24,0.12)');
    g.addColorStop(1, 'rgba(40,32,24,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 128);
    tex = new THREE.CanvasTexture(c);
    return tex;
  };
})();

/**
 * Sombreado suave en las esquinas entre muros y en la orilla del techo. Son láminas
 * transparentes pegadas a las superficies (no proyectan ni reciben sombra).
 */
function rincones(W: number, D: number, H: number, grupo: THREE.Group) {
  const material = new THREE.MeshBasicMaterial({
    map: degradado(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const ancho = 0.45;
  const lamina = (largo: number) => new THREE.Mesh(new THREE.PlaneGeometry(largo, ancho), material);
  const muros: { lado: Lado; largo: number }[] = [
    { lado: 'n', largo: W },
    { lado: 's', largo: W },
    { lado: 'e', largo: D },
    { lado: 'o', largo: D },
  ];
  for (const { lado, largo } of muros) {
    // Orilla superior del muro (la oscuridad sale del techo hacia abajo).
    const arriba = lamina(largo);
    arriba.position.y = H - ancho / 2;
    grupo.add(contraPared(arriba, lado, 0, 0.002, W, D));
    // Orilla del techo junto a este muro.
    const techo = lamina(largo);
    techo.rotation.x = -Math.PI / 2;
    techo.position.set(0, H - 0.002, ancho / 2);
    const g = new THREE.Group().add(techo);
    grupo.add(contraPared(g, lado, 0, 0, W, D));
    // Esquinas verticales a cada lado del muro.
    for (const s of [-1, 1]) {
      const esquina = lamina(H);
      esquina.rotation.z = (-s * Math.PI) / 2;
      esquina.position.set(s * (largo / 2 - ancho / 2), H / 2, 0);
      const e = new THREE.Group().add(esquina);
      grupo.add(contraPared(e, lado, 0, 0.002, W, D));
    }
  }
}

function ventana(h: Hueco, W: number, D: number, grupo: THREE.Group, cortinas = true) {
  const marco = mat.metal('#2d2b29', 0.5);
  const v = new THREE.Group();
  const prof = 0.07;
  // Marco perimetral y parteluz.
  v.add(caja(h.ancho, 0.05, prof, marco, 0, -h.alto / 2, -0.06, 0.004));
  v.add(caja(h.ancho, 0.05, prof, marco, 0, h.alto / 2 - 0.05, -0.06, 0.004));
  v.add(caja(0.05, h.alto, prof, marco, -h.ancho / 2 + 0.025, -h.alto / 2, -0.06, 0.004));
  v.add(caja(0.05, h.alto, prof, marco, h.ancho / 2 - 0.025, -h.alto / 2, -0.06, 0.004));
  if (h.ancho > 1.1) v.add(caja(0.04, h.alto, prof, marco, 0, -h.alto / 2, -0.06, 0.004));
  // Repisa de piedra bajo la ventana.
  v.add(caja(h.ancho + 0.1, 0.03, 0.2, mat.piedra(), 0, -h.alto / 2 - 0.03, 0.03, 0.005));
  // Vidrio y paisaje exterior (se ve "a lo lejos" y no recibe luz).
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(h.ancho, h.alto), mat.vidrio());
  vidrio.position.z = -0.07;
  v.add(vidrio);
  const vista = new THREE.Mesh(
    new THREE.PlaneGeometry(h.ancho * 4.5, h.alto * 3.2),
    new THREE.MeshBasicMaterial({ map: paisaje(false), color: new THREE.Color(1.7, 1.7, 1.7) }),
  );
  vista.position.set(0, -0.1, -2.6);
  vista.name = 'paisaje';
  v.add(vista);

  if (cortinas) {
    for (const s of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(0.55, h.alto + 0.45, 40, 1);
      const p = geo.attributes.position!;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 38) * 0.035);
      geo.computeVertexNormals();
      const cortina = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: '#f4efe6',
          roughness: 1,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          emissive: '#fff4e6',
          emissiveIntensity: 0.08,
        }),
      );
      cortina.position.set(s * (h.ancho / 2 + 0.2), 0.12, 0.12);
      cortina.castShadow = true;
      v.add(cortina);
    }
    v.add(cilindro(0.012, 0.012, h.ancho + 1.1, marco, 0, h.alto / 2 + 0.32, 0.12).rotateZ(Math.PI / 2));
  }

  v.position.y = h.v0 + h.alto / 2;
  contraPared(v, h.lado, h.u, 0, W, D);
  grupo.add(v);

  const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.rotation.y);
  const centro = new THREE.Vector3(v.position.x, v.position.y, v.position.z);
  return { ventana: { centro, normal, ancho: h.ancho, alto: h.alto }, objeto: v };
}

/** Luces del techo: plafón empotrado (disco) y su luz hacia abajo para la noche. */
function empotrados(puntos: [number, number][], H: number, grupo: THREE.Group, intensidad = 14) {
  const focos: THREE.SpotLight[] = [];
  const discos: THREE.Mesh[] = [];
  const material = mat.luz('#fff1d6', 0.15);
  puntos.forEach(([x, z], i) => {
    const aro = cilindro(0.06, 0.06, 0.01, mat.laca('#f4f2ee', 0.4), x, H - 0.012, z);
    const disco = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), material);
    disco.rotation.x = Math.PI / 2;
    disco.position.set(x, H - 0.013, z);
    discos.push(disco);
    const foco = new THREE.SpotLight('#ffd9a8', intensidad, 0, 0.95, 0.85, 2);
    foco.position.set(x, H - 0.05, z);
    foco.target.position.set(x, 0, z);
    foco.castShadow = i === 0;
    foco.shadow.mapSize.set(1024, 1024);
    foco.shadow.bias = -0.0005;
    foco.shadow.normalBias = 0.04;
    foco.visible = false;
    focos.push(foco);
    grupo.add(aro, disco, foco, foco.target);
  });
  return (noche: boolean) => {
    focos.forEach((f) => (f.visible = noche));
    material.emissiveIntensity = noche ? 3 : 0.15;
  };
}

/** Planta en maceta: hojas largas arqueadas alrededor de un tallo. */
function planta(alto = 1.1, semilla = 1) {
  const g = new THREE.Group();
  g.add(
    torno(
      [
        [0, 0],
        [0.15, 0],
        [0.19, 0.36],
        [0.2, 0.38],
        [0.17, 0.38],
        [0, 0.34],
      ],
      mat.laca('#cfc4b4', 0.75),
    ),
  );
  const hojas = [mat.hoja('#4f7a4a'), mat.hoja('#3f6a3d'), mat.hoja('#5f8a55')];
  let s = semilla;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 16; i++) {
    const largo = alto * (0.45 + r() * 0.4);
    const forma = new THREE.Shape();
    forma.moveTo(0, 0);
    forma.quadraticCurveTo(0.06, largo * 0.4, 0, largo);
    forma.quadraticCurveTo(-0.06, largo * 0.4, 0, 0);
    const geo = new THREE.ShapeGeometry(forma, 8);
    const p = geo.attributes.position!;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k);
      p.setZ(k, (y / largo) ** 2 * largo * 0.35); // se arquea hacia afuera
    }
    geo.computeVertexNormals();
    const hoja = new THREE.Mesh(geo, hojas[i % 3]!);
    hoja.position.y = 0.34;
    hoja.rotation.set(-0.25 - r() * 0.35, (i / 16) * Math.PI * 2 + r() * 0.4, 0, 'YXZ');
    g.add(sombras(hoja));
  }
  return g;
}

/** Cuadro con marco delgado; `y` es el centro. */
function cuadroPared(w: number, h: number, semilla: number) {
  const g = new THREE.Group();
  g.add(caja(w, h, 0.03, mat.laca('#2a2725', 0.6), 0, -h / 2, 0.015, 0.004));
  const lienzo = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.08, h - 0.08),
    new THREE.MeshStandardMaterial({ map: cuadro(semilla), roughness: 0.9 }),
  );
  lienzo.position.z = 0.032;
  g.add(lienzo);
  return g;
}

/** Puerta cerrada de madera con marco y manija; `u` es su centro en la pared. */
function puerta(lado: Lado, u: number, W: number, D: number, grupo: THREE.Group) {
  const g = new THREE.Group();
  g.add(caja(0.9, 2.1, 0.04, mat.madera('#b08a62', '#6d4a2e', 8), 0, 0, 0.02, 0.006));
  g.add(caja(1.0, 0.05, 0.03, mat.laca('#f3f0ea', 0.5), 0, 2.1, 0.015, 0.004));
  g.add(caja(0.05, 2.1, 0.03, mat.laca('#f3f0ea', 0.5), -0.475, 0, 0.015, 0.004));
  g.add(caja(0.05, 2.1, 0.03, mat.laca('#f3f0ea', 0.5), 0.475, 0, 0.015, 0.004));
  g.add(caja(0.12, 0.018, 0.05, mat.metal('#2a2826', 0.35), 0.33, 1.0, 0.06, 0.006));
  grupo.add(contraPared(g, lado, u, 0, W, D));
}

/* ---------- Sala ---------- */

function sofa(largo = 2.2) {
  const g = new THREE.Group();
  const tela = mat.tela('#9a9388');
  const telaClara = mat.tela('#aaa398');
  const fondo = 0.92;
  // Base, respaldo y brazos.
  g.add(caja(largo, 0.24, fondo, tela, 0, 0.1, 0, 0.05));
  g.add(caja(largo, 0.5, 0.22, tela, 0, 0.3, -fondo / 2 + 0.11, 0.07));
  for (const s of [-1, 1]) g.add(caja(0.2, 0.36, fondo, tela, s * (largo / 2 - 0.1), 0.24, 0, 0.07));
  // Cojines de asiento y respaldo.
  const n = 2;
  const ancho = (largo - 0.4) / n;
  for (let i = 0; i < n; i++) {
    const x = -largo / 2 + 0.2 + ancho * (i + 0.5);
    g.add(caja(ancho - 0.02, 0.16, fondo - 0.26, telaClara, x, 0.34, 0.08, 0.06));
    const respaldo = caja(ancho - 0.04, 0.44, 0.18, telaClara, x, 0.5, -fondo / 2 + 0.3, 0.08);
    respaldo.rotation.x = -0.12;
    g.add(respaldo);
  }
  // Cojines decorativos.
  const cojin1 = caja(
    0.42,
    0.42,
    0.13,
    mat.tela('#d29a3c'),
    -largo / 2 + 0.45,
    0.48,
    -fondo / 2 + 0.42,
    0.06,
  );
  cojin1.rotation.set(-0.25, 0.15, -0.12);
  const cojin2 = caja(0.4, 0.4, 0.13, mat.tela('#ece5d8'), largo / 2 - 0.45, 0.48, -fondo / 2 + 0.42, 0.06);
  cojin2.rotation.set(-0.25, -0.2, 0.1);
  g.add(cojin1, cojin2);
  // Patas de madera.
  const pata = mat.madera('#6b4a33', '#3e2a1c', 2);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      g.add(cilindro(0.022, 0.016, 0.1, pata, sx * (largo / 2 - 0.08), 0, sz * (fondo / 2 - 0.08)));
  return g;
}

function sillon() {
  const g = new THREE.Group();
  const tela = mat.tela('#c9b79a');
  g.add(caja(0.82, 0.22, 0.82, tela, 0, 0.14, 0, 0.05));
  g.add(caja(0.82, 0.48, 0.18, tela, 0, 0.32, -0.32, 0.07));
  for (const s of [-1, 1]) g.add(caja(0.14, 0.3, 0.82, tela, s * 0.34, 0.28, 0, 0.06));
  g.add(caja(0.54, 0.13, 0.6, mat.tela('#d3c3a8'), 0, 0.36, 0.06, 0.05));
  const pata = mat.madera('#6b4a33', '#3e2a1c', 2);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) g.add(cilindro(0.02, 0.014, 0.14, pata, sx * 0.34, 0, sz * 0.34));
  return g;
}

function mesaCentro() {
  const g = new THREE.Group();
  g.add(caja(1.15, 0.05, 0.62, mat.madera('#9b6f4a', '#5a3a22', 5), 0, 0.36, 0, 0.02));
  const negro = mat.metal('#232221', 0.45);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) g.add(cilindro(0.015, 0.015, 0.36, negro, sx * 0.5, 0, sz * 0.25));
  // Libros y florero.
  g.add(caja(0.28, 0.03, 0.2, mat.laca('#2f3a3f', 0.7), -0.25, 0.41, 0.04, 0.004));
  g.add(caja(0.25, 0.025, 0.18, mat.laca('#c9b79c', 0.8), -0.24, 0.44, 0.05, 0.004));
  const florero = torno(
    [
      [0, 0],
      [0.06, 0],
      [0.075, 0.08],
      [0.04, 0.2],
      [0.045, 0.22],
      [0, 0.2],
    ],
    mat.ceramica(),
  );
  florero.position.set(0.3, 0.41, -0.05);
  g.add(florero);
  return g;
}

function lamparaPie() {
  const g = new THREE.Group();
  const negro = mat.metal('#1f1e1d', 0.4);
  g.add(cilindro(0.16, 0.17, 0.025, negro));
  g.add(cilindro(0.012, 0.012, 1.45, negro, 0, 0.02));
  const pantalla = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.21, 0.3, 40, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#efe6d6',
      roughness: 1,
      side: THREE.DoubleSide,
      emissive: '#ffd59a',
      emissiveIntensity: 0,
    }),
  );
  pantalla.position.y = 1.5;
  pantalla.castShadow = true;
  g.add(pantalla);
  const luz = new THREE.PointLight('#ffc98a', 3.5, 0, 2);
  luz.position.y = 1.45;
  luz.visible = false;
  g.add(luz);
  const encender = (noche: boolean) => {
    luz.visible = noche;
    (pantalla.material as THREE.MeshStandardMaterial).emissiveIntensity = noche ? 1.4 : 0;
  };
  return { g, encender };
}

function muebleTv() {
  const g = new THREE.Group();
  const madera = mat.madera('#b38b64', '#70492b', 4);
  g.add(caja(1.9, 0.42, 0.42, madera, 0, 0.12, 0, 0.012));
  for (let i = 0; i < 4; i++) g.add(caja(0.46, 0.36, 0.01, madera, -0.705 + i * 0.47, 0.15, 0.212, 0.004));
  const negro = mat.metal('#232221', 0.45);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) g.add(cilindro(0.012, 0.012, 0.12, negro, sx * 0.88, 0, sz * 0.17));
  // Pantalla colgada en la pared.
  g.add(caja(1.45, 0.83, 0.035, mat.laca('#141414', 0.3), 0, 0.95, -0.19, 0.008));
  const vidrio = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.8),
    new THREE.MeshPhysicalMaterial({
      color: '#0b0c0d',
      roughness: 0.3,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.2,
    }),
  );
  vidrio.position.set(0, 0.95 + 0.415, -0.17);
  g.add(vidrio);
  // Detalles sobre el mueble.
  const jarron = torno(
    [
      [0, 0],
      [0.08, 0],
      [0.1, 0.12],
      [0.05, 0.3],
      [0, 0.3],
    ],
    mat.barro(),
  );
  jarron.position.set(0.7, 0.54, 0);
  g.add(jarron);
  g.add(caja(0.3, 0.05, 0.22, mat.laca('#c0533f', 0.7), -0.65, 0.54, 0, 0.005));
  return g;
}

function librero() {
  const g = new THREE.Group();
  const madera = mat.madera('#c7a27b', '#87613f', 6);
  const W = 1.3;
  const H = 2.0;
  g.add(caja(W, 0.03, 0.36, madera, 0, H - 0.03));
  for (const s of [-1, 1]) g.add(caja(0.03, H, 0.36, madera, s * (W / 2 - 0.015), 0));
  const tex = lomos();
  for (let i = 0; i < 5; i++) {
    const y = 0.06 + i * 0.4;
    g.add(caja(W - 0.06, 0.025, 0.34, madera, 0, y, 0));
    if (i < 4) {
      const ancho = i % 2 ? 0.75 : 0.95;
      const libros = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.26, 0.24), [
        mat.laca('#8a7f72', 0.8),
        mat.laca('#8a7f72', 0.8),
        mat.laca('#5d554c', 0.9),
        mat.laca('#5d554c', 0.9),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }),
        mat.laca('#8a7f72', 0.8),
      ]);
      libros.position.set(i % 2 ? 0.2 : -0.1, y + 0.025 + 0.13, 0.02);
      g.add(sombras(libros));
      const adorno = torno(
        [
          [0, 0],
          [0.05, 0],
          [0.06, 0.08],
          [0.03, 0.15],
          [0, 0.15],
        ],
        i % 2 ? mat.barro() : mat.ceramica(),
      );
      adorno.position.set(i % 2 ? -0.4 : 0.48, y + 0.025, 0);
      g.add(adorno);
    }
  }
  return g;
}

function mesaLateral() {
  const g = new THREE.Group();
  g.add(cilindro(0.24, 0.24, 0.03, mat.madera('#9b6f4a', '#5a3a22', 5), 0, 0.52));
  g.add(cilindro(0.02, 0.02, 0.52, mat.metal('#232221', 0.45)));
  g.add(cilindro(0.16, 0.17, 0.015, mat.metal('#232221', 0.45)));
  const taza = planta(0.35, 7);
  taza.scale.setScalar(0.5);
  taza.position.y = 0.55;
  g.add(taza);
  return g;
}

function crearSala(): Espacio {
  const W = 6.0;
  const D = 5.2;
  const H = 2.7;
  const grupo = new THREE.Group();
  const hueco: Hueco = { lado: 'e', u: -0.3, v0: 0.45, ancho: 2.1, alto: 1.9 };
  cuarto(W, D, H, [hueco], '#ece5da', grupo);
  const { ventana: v } = ventana(hueco, W, D, grupo);

  grupo.add(contraPared(sofa(2.3), 'n', -0.3, 0.5, W, D));
  const arte = cuadroPared(1.3, 0.85, 3);
  arte.position.y = 1.95;
  grupo.add(contraPared(arte, 'n', -0.3, 0, W, D));
  const lampara = lamparaPie();
  grupo.add(contraPared(lampara.g, 'n', 1.3, 0.35, W, D));
  grupo.add(contraPared(mesaLateral(), 'n', -1.9, 0.35, W, D));
  const centro = mesaCentro();
  centro.position.set(-0.3, 0, -0.75);
  grupo.add(centro);
  grupo.add(contraPared(muebleTv(), 's', -0.2, 0.22, W, D));
  grupo.add(contraPared(librero(), 'o', -0.6, 0.18, W, D));
  puerta('o', 1.5, W, D, grupo);
  const sillonA = sillon();
  sillonA.position.set(-1.75, 0, 0.55);
  sillonA.rotation.y = Math.PI / 2 + 0.45;
  grupo.add(sillonA);
  const p1 = planta(1.25, 3);
  p1.position.set(W / 2 - 0.4, 0, 1.45);
  grupo.add(p1);
  const p2 = planta(0.9, 5);
  p2.position.set(-W / 2 + 0.35, 0, -D / 2 + 0.35);
  grupo.add(p2);

  const luces = empotrados(
    [
      [-1.3, -1.1],
      [1.1, -1.1],
      [-1.3, 1.1],
      [1.1, 1.1],
    ],
    H,
    grupo,
  );
  return {
    id: 'sala',
    espacio: NOMBRE_ESPACIO.sala,
    ancho: W,
    fondo: D,
    alto: H,
    grupo,
    ventana: v,
    camara: { x: -0.9, z: 1.3, yaw: -0.68, pitch: -0.17, fov: 60 },
    alternar: (noche) => {
      luces(noche);
      lampara.encender(noche);
    },
  };
}

/* ---------- Cocina ---------- */

function crearCocina(): Espacio {
  const W = 4.8;
  const D = 4.2;
  const H = 2.7;
  const grupo = new THREE.Group();
  const hueco: Hueco = { lado: 'e', u: -0.5, v0: 0.95, ancho: 1.6, alto: 1.35 };
  cuarto(W, D, H, [hueco], '#efeae1', grupo);
  const { ventana: v } = ventana(hueco, W, D, grupo, false);

  const frente = mat.laca('#5d6b63', 0.55); // verde salvia mate
  const cuerpo = mat.laca('#4f5c55', 0.6);
  const piedra = mat.piedra();
  const acero = mat.acero();
  const norte = new THREE.Group();
  // Gabinetes bajos con zoclo, puertas y jaladeras.
  const x0 = -1.45;
  const x1 = W / 2;
  const largo = x1 - x0;
  norte.add(caja(largo, 0.1, 0.55, cuerpo, (x0 + x1) / 2, 0, 0.27, 0.004));
  const modulos = Math.round(largo / 0.6);
  for (let i = 0; i < modulos; i++) {
    const x = x0 + (i + 0.5) * (largo / modulos);
    norte.add(caja(largo / modulos - 0.006, 0.76, 0.6, frente, x, 0.1, 0.3, 0.006));
    norte.add(caja(0.22, 0.012, 0.025, acero, x, 0.78, 0.61, 0.004));
  }
  norte.add(caja(largo + 0.02, 0.04, 0.64, piedra, (x0 + x1) / 2, 0.86, 0.32, 0.006));
  // Salpicadero de azulejo y gabinetes altos.
  const salpicadero = new THREE.Mesh(
    new THREE.PlaneGeometry(largo, 0.6),
    new THREE.MeshStandardMaterial({ map: subway(), roughness: 0.25 }),
  );
  salpicadero.position.set((x0 + x1) / 2, 0.9 + 0.3, 0.002);
  salpicadero.receiveShadow = true;
  norte.add(salpicadero);
  const altos: [number, number][] = [
    [x0, 0.35],
    [1.45, x1],
  ];
  for (const [a, b] of altos) {
    const n = Math.max(1, Math.round((b - a) / 0.6));
    for (let i = 0; i < n; i++) {
      const x = a + (i + 0.5) * ((b - a) / n);
      norte.add(caja((b - a) / n - 0.006, 0.72, 0.35, frente, x, 1.52, 0.175, 0.006));
      norte.add(caja(0.012, 0.18, 0.02, acero, x + ((b - a) / n) * 0.35, 1.56, 0.36, 0.004));
    }
  }
  // Repisa abierta de madera entre los altos.
  norte.add(caja(0.9, 0.04, 0.26, mat.madera('#b38b64', '#70492b', 4), 0.9, 1.75, 0.13, 0.006));
  const vasijas = torno(
    [
      [0, 0],
      [0.06, 0],
      [0.07, 0.1],
      [0.05, 0.16],
      [0, 0.16],
    ],
    mat.ceramica(),
  );
  vasijas.position.set(0.7, 1.79, 0.13);
  norte.add(vasijas);
  // Parrilla y campana sobre el tramo central.
  norte.add(caja(0.75, 0.008, 0.5, mat.laca('#0e0e0e', 0.12), 0.9, 0.9, 0.3, 0.003));
  const campana = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.45, 0.35, 4, 1), acero);
  campana.rotation.y = Math.PI / 4;
  campana.scale.set(1.2, 1, 0.65);
  campana.position.set(0.9, 1.78, 0.25);
  norte.add(sombras(campana));
  norte.add(caja(0.26, 0.55, 0.2, acero, 0.9, 1.95, 0.12, 0.004));
  // Tarja y grifo.
  norte.add(caja(0.6, 0.01, 0.4, mat.acero(), -0.55, 0.895, 0.32, 0.004));
  const tubo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 12, 32, Math.PI), acero);
  tubo.position.set(-0.55, 1.12, 0.12);
  tubo.rotation.y = Math.PI / 2;
  norte.add(sombras(tubo));
  norte.add(cilindro(0.014, 0.014, 0.24, acero, -0.55, 0.9, 0.12));
  // Refrigerador en la esquina.
  norte.add(caja(0.86, 1.9, 0.7, acero, -W / 2 + 0.46, 0, 0.36, 0.01));
  norte.add(caja(0.02, 0.6, 0.03, mat.metal('#9a9da0', 0.3), -W / 2 + 0.86, 0.95, 0.73, 0.006));
  grupo.add(contraPared(norte, 'n', 0, 0, W, D));

  // Isla con cubierta volada y bancos.
  const isla = new THREE.Group();
  isla.add(caja(2.0, 0.88, 0.8, frente, 0, 0, 0, 0.01));
  isla.add(caja(2.2, 0.04, 1.05, piedra, 0, 0.88, 0.12, 0.006));
  const madera = mat.madera('#a77b56', '#5e3c24', 3);
  const negro = mat.metal('#222', 0.45);
  for (const x of [-0.65, 0, 0.65]) {
    const banco = new THREE.Group();
    banco.add(cilindro(0.2, 0.19, 0.05, madera, 0, 0.66));
    for (let k = 0; k < 4; k++) {
      const pata = cilindro(
        0.012,
        0.012,
        0.67,
        negro,
        Math.cos((k * Math.PI) / 2 + 0.78) * 0.14,
        0,
        Math.sin((k * Math.PI) / 2 + 0.78) * 0.14,
      );
      banco.add(pata);
    }
    banco.add(
      new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.008, 8, 24), negro)
        .rotateX(Math.PI / 2)
        .translateZ(-0.25),
    );
    banco.position.set(x, 0, 0.82);
    isla.add(banco);
  }
  isla.position.set(0.25, 0, -0.05);
  grupo.add(isla);

  // Lámparas colgantes sobre la isla.
  const colgantes: THREE.PointLight[] = [];
  const focos: THREE.MeshStandardMaterial[] = [];
  for (const x of [-0.45, 0.25, 0.95]) {
    grupo.add(cilindro(0.003, 0.003, 0.8, negro, x, H - 0.8, -0.05));
    const domo = torno(
      [
        [0.01, 0.2],
        [0.05, 0.19],
        [0.15, 0.06],
        [0.17, 0],
        [0.165, 0],
        [0.145, 0.055],
        [0.045, 0.18],
      ],
      mat.metal('#1d1c1b', 0.5),
    );
    domo.position.set(x, H - 1.0, -0.05);
    grupo.add(domo);
    const foco = mat.luz('#fff0d0', 0.2);
    focos.push(foco);
    const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), foco);
    bulbo.position.set(x, H - 0.97, -0.05);
    grupo.add(bulbo);
    const luz = new THREE.PointLight('#ffcf94', 3, 0, 2);
    luz.position.set(x, H - 1.03, -0.05);
    luz.visible = false;
    colgantes.push(luz);
    grupo.add(luz);
  }

  // Pared sur: alacena alta, cuadro y planta; puerta al poniente.
  const sur = new THREE.Group();
  sur.add(caja(1.2, 2.2, 0.45, frente, 0.6, 0, 0.225, 0.008));
  sur.add(caja(0.012, 0.3, 0.02, acero, 0.6, 1.0, 0.46, 0.004));
  const arte = cuadroPared(0.7, 0.9, 8);
  arte.position.set(-0.7, 1.75, 0);
  sur.add(arte);
  grupo.add(contraPared(sur, 's', 0.6, 0, W, D));
  const p = planta(1.1, 9);
  p.position.set(-0.6, 0, D / 2 - 0.4);
  grupo.add(p);
  puerta('o', 0.9, W, D, grupo);

  const luces = empotrados(
    [
      [-1.2, -1.2],
      [1.4, -1.2],
      [-1.2, 1.3],
      [1.4, 1.3],
    ],
    H,
    grupo,
    10,
  );
  return {
    id: 'cocina',
    espacio: NOMBRE_ESPACIO.cocina,
    ancho: W,
    fondo: D,
    alto: H,
    grupo,
    ventana: v,
    camara: { x: -0.9, z: 1.55, yaw: -0.3, pitch: -0.22, fov: 62 },
    alternar: (noche) => {
      luces(noche);
      colgantes.forEach((l) => (l.visible = noche));
      focos.forEach((f) => (f.emissiveIntensity = noche ? 4 : 0.2));
    },
  };
}

/* ---------- Baño ---------- */

function crearBano(): Espacio {
  const W = 3.0;
  const D = 2.7;
  const H = 2.5;
  const grupo = new THREE.Group();
  const hueco: Hueco = { lado: 'e', u: 0.55, v0: 1.45, ancho: 0.9, alto: 0.7 };
  cuarto(W, D, H, [hueco], '#eee9e1', grupo);
  const { ventana: v } = ventana(hueco, W, D, grupo, false);
  const acero = mat.metal('#1f1f1f', 0.35);
  const ceramica = mat.ceramica();

  // Tocador flotante, lavabo de sobreponer, grifo de pared y espejo.
  const norte = new THREE.Group();
  const madera = mat.madera('#a3784f', '#5e3c24', 12);
  norte.add(caja(1.2, 0.4, 0.5, madera, -0.55, 0.45, 0.25, 0.01));
  norte.add(caja(1.22, 0.035, 0.52, mat.piedra(), -0.55, 0.85, 0.26, 0.005));
  const lavabo = torno(
    [
      [0, 0.01],
      [0.12, 0.0],
      [0.19, 0.04],
      [0.21, 0.12],
      [0.2, 0.125],
      [0.18, 0.05],
      [0.1, 0.02],
      [0, 0.022],
    ],
    ceramica,
    48,
  );
  lavabo.scale.set(1.15, 1, 0.85);
  lavabo.position.set(-0.55, 0.885, 0.28);
  norte.add(lavabo);
  norte.add(cilindro(0.012, 0.012, 0.2, acero, -0.55, 1.12, 0.1).rotateX(Math.PI / 2));
  const espejo = new THREE.Mesh(new THREE.CircleGeometry(0.4, 64), mat.espejo());
  espejo.position.set(-0.55, 1.6, 0.025);
  norte.add(espejo);
  norte.add(
    new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.012, 10, 64), acero)
      .translateX(-0.55)
      .translateY(1.6)
      .translateZ(0.025),
  );
  const apliques: THREE.PointLight[] = [];
  const pantallas: THREE.MeshStandardMaterial[] = [];
  for (const s of [-1, 1]) {
    const pantalla = mat.luz('#fff2dc', 0.15);
    pantallas.push(pantalla);
    norte.add(cilindro(0.04, 0.04, 0.22, pantalla, -0.55 + s * 0.6, 1.5, 0.08));
    norte.add(cilindro(0.015, 0.015, 0.08, acero, -0.55 + s * 0.6, 1.6, 0.03).rotateX(Math.PI / 2));
    const luz = new THREE.PointLight('#ffd7a0', 1.6, 0, 2);
    luz.position.set(-0.55 + s * 0.6, 1.6, 0.16);
    luz.visible = false;
    apliques.push(luz);
    norte.add(luz);
  }
  // Muro de regadera recubierto de piedra y mampara de vidrio.
  const recubrimiento = new THREE.MeshPhysicalMaterial({
    map: mat.piedra().map,
    roughness: 0.25,
    clearcoat: 0.5,
  });
  norte.add(caja(1.05, 2.2, 0.015, recubrimiento, W / 2 - 0.525, 0, 0.008, 0.002));
  norte.add(cilindro(0.11, 0.11, 0.01, acero, W / 2 - 0.5, 2.1, 0.32));
  norte.add(cilindro(0.01, 0.01, 0.3, acero, W / 2 - 0.5, 2.1, 0.16).rotateX(Math.PI / 2));
  norte.add(caja(0.012, 0.012, 0.012, acero, W / 2 - 0.5, 1.1, 0.02));
  grupo.add(contraPared(norte, 'n', 0, 0, W, D));
  const lateral = caja(1.1, 2.2, 0.015, recubrimiento, 0, 0, 0, 0.002);
  grupo.add(contraPared(lateral, 'e', -D / 2 + 0.55, 0.008, W, D));
  const mampara = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.0), mat.vidrio());
  mampara.rotation.y = Math.PI / 2;
  mampara.position.set(W / 2 - 1.05, 1.0, -D / 2 + 0.55);
  grupo.add(mampara);
  grupo.add(caja(0.025, 0.025, 1.1, acero, W / 2 - 1.05, 1.99, -D / 2 + 0.55, 0.004));

  // Inodoro.
  const wc = new THREE.Group();
  const taza = torno(
    [
      [0, 0],
      [0.12, 0],
      [0.13, 0.15],
      [0.19, 0.36],
      [0.2, 0.4],
      [0.15, 0.4],
      [0, 0.38],
    ],
    ceramica,
  );
  taza.scale.set(1, 1, 1.3);
  taza.position.z = 0.12;
  wc.add(taza);
  wc.add(caja(0.42, 0.04, 0.5, ceramica, 0, 0.4, 0.12, 0.02));
  wc.add(caja(0.42, 0.36, 0.16, ceramica, 0, 0.42, -0.16, 0.03));
  grupo.add(contraPared(wc, 'o', 0.35, 0.25, W, D));

  // Toallero con toalla, puerta y planta.
  const toallero = new THREE.Group();
  toallero.add(cilindro(0.008, 0.008, 0.6, acero, 0, 1.2, 0.06).rotateZ(Math.PI / 2));
  toallero.add(caja(0.5, 0.55, 0.04, mat.tela('#e9e1d3'), 0, 0.68, 0.07, 0.02));
  grupo.add(contraPared(toallero, 's', -0.6, 0, W, D));
  puerta('s', 0.65, W, D, grupo);
  const p = planta(0.8, 4);
  p.position.set(-W / 2 + 0.3, 0, D / 2 - 0.3);
  grupo.add(p);

  const luces = empotrados(
    [
      [-0.5, 0],
      [W / 2 - 0.5, -D / 2 + 0.55],
    ],
    H,
    grupo,
    9,
  );
  return {
    id: 'bano',
    espacio: NOMBRE_ESPACIO.bano,
    ancho: W,
    fondo: D,
    alto: H,
    grupo,
    ventana: v,
    camara: { x: 0.35, z: 1.05, yaw: 0.25, pitch: -0.3, fov: 72 },
    alternar: (noche) => {
      luces(noche);
      apliques.forEach((l) => (l.visible = noche));
      pantallas.forEach((m) => (m.emissiveIntensity = noche ? 3 : 0.15));
    },
  };
}

export const CREAR_ESPACIO: Record<IdEscena, () => Espacio> = {
  sala: crearSala,
  cocina: crearCocina,
  bano: crearBano,
};

/** Cambia la vista de la ventana entre día y noche. */
export function vistaVentana(grupo: THREE.Group, noche: boolean) {
  const vista = grupo.getObjectByName('paisaje') as THREE.Mesh | undefined;
  if (!vista) return;
  const m = vista.material as THREE.MeshBasicMaterial;
  m.map = paisaje(noche);
  m.color.setScalar(noche ? 0.9 : 1.7);
}
