/**
 * Visor 3D del visualizador (three.js).
 *
 * - El cuarto completo se recorre en 360°: se arrastra en cualquier dirección (también con un
 *   dedo en el celular), con inercia y una cámara que sigue al dedo con suavidad; flechas del
 *   teclado; zoom con pellizco, doble toque, Ctrl + rueda o la rueda en pantalla completa.
 * - Recorrido automático (la vista gira sola) y, en teléfonos, mirar moviendo el teléfono.
 * - Luz de día: sol que entra por la ventana (con sombras), luz suave de la ventana y del
 *   cielo. De noche: focos del techo y lámparas. El cambio entre ambas es gradual.
 * - El piso refleja el cuarto de verdad (reflejo plano), más nítido entre más brillante es el
 *   acabado; las juntas no brillan y tienen relieve. Al cambiar de piso, el nuevo se extiende
 *   desde el punto al que miras, como si se colocara en ese momento.
 * - Solo dibuja cuando algo se mueve o cambia, y se pausa si la escena no está a la vista.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { CREAR_ESPACIO, vistaVentana, type Espacio, type IdEscena } from './espacios';
import type { TexturaPiso } from './piso';

/** Cómo se ve un acabado: reflejo (0–1), aspereza de la pieza y desenfoque del reflejo. */
export interface Acabado {
  reflejo: number;
  aspereza: number;
  desenfoque: number;
}

export interface OpcionesVisor {
  /** Cada vez que se dibuja (para la brújula). */
  alDibujar?: (vista: { yaw: number; inicial: number }) => void;
  /** La persona tomó el control de la vista (arrastre, teclado, rueda): se detiene el recorrido. */
  alInteractuar?: () => void;
}

const ALTURA_OJOS = 1.6;
const PITCH = { min: -1.15, max: 0.75 };
const FOV = { min: 34, max: 84 };
/** Capa de lo que va pegado al piso (no se ve en su propio reflejo). */
const CAPA_PISO = 1;
/** Qué tan rápido alcanza la cámara su destino (1/s): al arrastrar casi inmediato. */
const SUAVE = { normal: 7, arrastre: 26, entrada: 2.2 };
const VELOCIDAD_RECORRIDO = 0.12; // rad/s: una vuelta en ~52 s
const DURACION_PISO = 1.15; // s
const DURACION_LUZ = 0.9; // s

interface MaterialPiso {
  material: THREE.MeshStandardMaterial;
  fuerza: { value: number };
  desenfoque: { value: number };
  mascara: { value: THREE.Texture | null };
  previo: { value: THREE.Texture | null };
  previoActivo: { value: number };
  radio: { value: number };
  origen: { value: THREE.Vector2 };
}

interface Transicion {
  t: number;
  duracion: number;
  luz?: boolean;
  aplicar: (s: number) => void;
  fin?: () => void;
}

const suavizar = (p: number) => 1 - (1 - p) ** 3;

export function crearVisor(contenedor: HTMLElement, opciones: OpcionesVisor = {}) {
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // En celulares y tabletas se dibuja a menor resolución interna y con sombras más ligeras.
  const tactil = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let proporcion = Math.min(window.devicePixelRatio || 1, tactil ? 1.5 : 1.75);
  renderer.setPixelRatio(proporcion);
  renderer.toneMapping = THREE.NeutralToneMapping; // respeta el color real de las piezas
  renderer.toneMappingExposure = 1;
  // Revisar errores de shaders obliga a esperar a que la tarjeta gráfica termine de compilar
  // (getProgramInfoLog) y anula la compilación en paralelo: congelaba la pantalla al cambiar de
  // cuarto o al llegar la noche. Solo se revisan mientras se desarrolla.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const lienzo = renderer.domElement;
  lienzo.className = 'vz-lienzo';
  lienzo.tabIndex = 0;
  lienzo.setAttribute('role', 'img');
  lienzo.setAttribute(
    'aria-label',
    'Vista 360° del espacio con el piso elegido. Arrastra o usa las flechas del teclado para mirar alrededor.',
  );
  contenedor.prepend(lienzo);
  RectAreaLightUniformsLib.init();

  const escena = new THREE.Scene();
  escena.background = new THREE.Color('#1a1a1a');
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camara = new THREE.PerspectiveCamera(62, 1, 0.05, 40);
  camara.layers.enable(CAPA_PISO);
  camara.rotation.order = 'YXZ';

  /* ---------- Luz ---------- */
  const cielo = new THREE.HemisphereLight('#fffaf2', '#b9aa98', 0.55);
  const sol = new THREE.DirectionalLight('#ffe6c4', 13);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(tactil ? 1024 : 2048);
  sol.shadow.bias = -0.0003;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 3;
  const luzVentana = new THREE.RectAreaLight('#eef4ff', 9, 1, 1);
  escena.add(cielo, sol, sol.target, luzVentana);
  const COLOR_VENTANA = { dia: new THREE.Color('#eef4ff'), noche: new THREE.Color('#3b4a78') };

  /* ---------- Reflejo del piso ---------- */
  const reflejo = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const matrizReflejo = new THREE.Matrix4();
  const camaraReflejo = new THREE.PerspectiveCamera();
  const compartidos = { uReflejo: { value: reflejo.texture }, uMatrizReflejo: { value: matrizReflejo } };

  function crearMaterialPiso(): MaterialPiso {
    const propio = {
      fuerza: { value: 0 },
      desenfoque: { value: 0 },
      mascara: { value: null as THREE.Texture | null },
      previo: { value: null as THREE.Texture | null },
      previoActivo: { value: 0 },
      radio: { value: 0 },
      origen: { value: new THREE.Vector2() },
    };
    const material = new THREE.MeshStandardMaterial({
      roughness: 0.5,
      bumpScale: 1.4,
      envMapIntensity: 0.35,
    });
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, compartidos, {
        uFuerza: propio.fuerza,
        uDesenfoque: propio.desenfoque,
        uMascara: propio.mascara,
        uPrevio: propio.previo,
        uPrevioActivo: propio.previoActivo,
        uRadio: propio.radio,
        uOrigen: propio.origen,
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform mat4 uMatrizReflejo;\nvarying vec4 vReflejo;\nvarying vec2 vMundo;',
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vReflejo = uMatrizReflejo * modelMatrix * vec4( transformed, 1.0 );
          vMundo = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uReflejo;
          uniform sampler2D uMascara;
          uniform sampler2D uPrevio;
          uniform float uFuerza;
          uniform float uDesenfoque;
          uniform float uPrevioActivo;
          uniform float uRadio;
          uniform vec2 uOrigen;
          varying vec4 vReflejo;
          varying vec2 vMundo;`,
        )
        .replace(
          '#include <map_fragment>',
          // Transición entre pisos: el nuevo crece en círculo desde el punto al que se mira,
          // con una orilla de luz cálida.
          `float orillaPiso = 0.0;
          #ifdef USE_MAP
            vec4 sampledDiffuseColor = texture2D( map, vMapUv );
            if ( uPrevioActivo > 0.5 ) {
              float dPiso = distance( vMundo, uOrigen );
              float fuera = smoothstep( uRadio - 0.45, uRadio, dPiso );
              sampledDiffuseColor = mix( sampledDiffuseColor, texture2D( uPrevio, vMapUv ), fuera );
              orillaPiso = 1.0 - smoothstep( 0.0, 0.32, abs( dPiso - uRadio + 0.22 ) );
            }
            diffuseColor *= sampledDiffuseColor;
          #endif`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          // Las juntas son ásperas aunque la pieza sea brillante.
          '#include <roughnessmap_fragment>\n#ifdef USE_MAP\nfloat enPieza = texture2D( uMascara, vMapUv ).r;\n#else\nfloat enPieza = 1.0;\n#endif\n\nroughnessFactor = mix( 0.92, roughnessFactor, enPieza );',
        )
        .replace(
          '#include <opaque_fragment>',
          `{
            vec2 uvR = vReflejo.xy / vReflejo.w + normal.xz * 0.004;
            vec3 r = texture2D( uReflejo, uvR, uDesenfoque ).rgb;
            float ndv = saturate( dot( normal, normalize( vViewPosition ) ) );
            float fresnel = 0.22 + 0.78 * pow( 1.0 - ndv, 3.0 );
            float k = uFuerza * fresnel * enPieza;
            outgoingLight = outgoingLight * ( 1.0 - k * 0.55 ) + r * k;
            outgoingLight += vec3( 1.0, 0.82, 0.55 ) * orillaPiso * 0.28;
          }
          #include <opaque_fragment>`,
        );
    };
    material.customProgramCacheKey = () => 'piso-reflejante';
    return { material, ...propio };
  }

  let pisoActual = crearMaterialPiso();
  let pisoFijo = crearMaterialPiso();
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pisoActual.material);
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  piso.layers.set(CAPA_PISO);
  escena.add(piso);

  /** Sombra de contacto (suave y oscura) bajo los muebles y en la orilla de los muros. */
  const sombraContacto = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const orilla = (() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.38)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 64);
    return new THREE.CanvasTexture(c);
  })();

  function sombrasDeContacto(e: Espacio) {
    const capa = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({
      map: sombraContacto,
      transparent: true,
      depthWrite: false,
    });
    const cajaTmp = new THREE.Box3();
    e.grupo.updateMatrixWorld(true);
    // Muebles apoyados en el piso: una mancha suave bajo su huella.
    for (const hijo of e.grupo.children) {
      cajaTmp.setFromObject(hijo);
      const alto = cajaTmp.max.y - cajaTmp.min.y;
      if (cajaTmp.min.y > 0.2 || alto > 2.4 || alto < 0.05) continue;
      const w = cajaTmp.max.x - cajaTmp.min.x;
      const d = cajaTmp.max.z - cajaTmp.min.z;
      if (w > e.ancho * 0.9 || d > e.fondo * 0.9) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.25, d * 1.25), material);
      m.rotation.x = -Math.PI / 2;
      m.position.set((cajaTmp.min.x + cajaTmp.max.x) / 2, 0.002, (cajaTmp.min.z + cajaTmp.max.z) / 2);
      capa.add(m);
    }
    // Rincón oscuro donde el piso se junta con cada muro.
    const borde = new THREE.MeshBasicMaterial({ map: orilla, transparent: true, depthWrite: false });
    const lados: [number, number, number, number][] = [
      [0, -e.fondo / 2, e.ancho, 0],
      [0, e.fondo / 2, e.ancho, Math.PI],
      [e.ancho / 2, 0, e.fondo, -Math.PI / 2],
      [-e.ancho / 2, 0, e.fondo, Math.PI / 2],
    ];
    for (const [x, z, largo, giro] of lados) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(largo, 0.35), borde);
      m.rotation.set(-Math.PI / 2, 0, giro);
      m.position.set(x, 0.003, z);
      m.translateY(-0.175);
      capa.add(m);
    }
    capa.traverse((o) => o.layers.set(CAPA_PISO));
    return capa;
  }

  /* ---------- Estado ---------- */
  let espacio: Espacio | null = null;
  let contacto: THREE.Group | null = null;
  let comparando = false;
  let divisor = 0.5;
  /** Lo que se ve ahora (vista) y a dónde va (meta); la vista alcanza a la meta con suavidad. */
  const vista = { yaw: 0, pitch: 0, fov: 62 };
  const meta = { yaw: 0, pitch: 0, fov: 62 };
  /** Velocidad de la inercia, en rad/s. */
  const vel = { yaw: 0, pitch: 0 };
  let suave = SUAVE.normal;
  let recorrido = false;
  let inmersivo = false;
  let visible = true;
  let primeraVez = true;
  /** 0 = día, 1 = noche (con valores intermedios durante el cambio). */
  let noche = 0;
  let lucesDeNoche: boolean | null = null;
  /**
   * Programas (shaders) del cuarto. Encender o apagar luces cambia los programas de todos los
   * materiales; compilarlos en el momento congela la pantalla (segundos en un celular).
   * Al armar el cuarto se compilan los de día y los de noche en segundo plano, con la
   * compilación en paralelo del navegador, y no se dibuja hasta tener los del estado actual.
   */
  let esperandoProgramas = false;
  let programasListos: Promise<void> = Promise.resolve();
  let turnoEspacio = 0;
  /** Programas listos por estado de luz: lámparas apagadas (día) o encendidas (noche). */
  const estadosListos = new Map<boolean, Promise<void>>();
  let turnoNoche = 0;
  /** Deja respirar al navegador entre un paso y otro (un cuadro, o un rato libre). */
  const ceder = (libre = false) =>
    new Promise<void>((ok) => {
      if (libre && 'requestIdleCallback' in window) requestIdleCallback(() => ok(), { timeout: 600 });
      else setTimeout(ok, 0);
    });

  /**
   * Compila un pase: la vista en pantalla o el reflejo del piso. El reflejo se dibuja en una
   * textura intermedia y three.js usa para eso programas distintos (sin mapeo de tonos).
   */
  function compilarPase(pase: 'vista' | 'reflejo') {
    if (pase === 'vista') return renderer.compileAsync(escena, camara);
    const destino = renderer.getRenderTarget();
    renderer.setRenderTarget(reflejo);
    const listo = renderer.compileAsync(escena, camaraReflejo);
    renderer.setRenderTarget(destino);
    return listo;
  }

  /**
   * Prepara los programas del cuarto por pasos cortos para no congelar la pantalla: primero los
   * del estado de luz actual (vista y reflejo) y, ya mostrado el cuarto, los del otro estado
   * cuando el navegador está desocupado.
   */
  async function precompilar(e: Espacio) {
    const mio = ++turnoEspacio;
    const vigente = () => mio === turnoEspacio && espacio === e;
    esperandoProgramas = true;
    let avisar = () => {};
    programasListos = new Promise<void>((ok) => (avisar = ok));
    // Estado de luz actual (lámparas encendidas o no) y el otro, que se prepara después.
    const actual = lucesDeNoche ?? noche >= 0.5;
    const otro = !actual;
    let otroListo = () => {};
    estadosListos.clear();
    estadosListos.set(actual, programasListos);
    estadosListos.set(otro, new Promise<void>((ok) => (otroListo = ok)));
    const soltar = () => {
      if (mio === turnoEspacio) {
        esperandoProgramas = false;
        pedir();
      }
      avisar();
    };
    try {
      const vista = compilarPase('vista');
      await ceder();
      if (!vigente()) return soltar();
      await Promise.all([vista, compilarPase('reflejo')]);
    } catch {
      // Si algo falla aquí, se compila al dibujar, como antes.
    }
    soltar();
    if (!vigente()) return otroListo();
    // El otro estado de luz (noche si es de día, y al revés), para que el cambio no se trabe.
    const pases: Promise<unknown>[] = [];
    for (const pase of ['vista', 'reflejo'] as const) {
      await ceder(true);
      if (!vigente()) return otroListo();
      const ahora = lucesDeNoche ?? noche >= 0.5;
      e.alternar(otro);
      pases.push(compilarPase(pase));
      e.alternar(ahora);
    }
    await Promise.allSettled(pases);
    otroListo();
  }
  const transiciones = new Set<Transicion>();

  /** Cambia entre día y noche de forma gradual. */
  function cambiarLuz(valor: boolean) {
    const desde = noche;
    const hasta = valor ? 1 : 0;
    for (const tr of transiciones) if (tr.luz) transiciones.delete(tr);
    if (reducir) {
      noche = hasta;
      aplicarLuz(noche);
      pedir();
      return;
    }
    transiciones.add({
      luz: true,
      t: 0,
      duracion: DURACION_LUZ,
      aplicar: (s) => {
        noche = desde + (hasta - desde) * s;
        aplicarLuz(noche);
      },
    });
    pedir();
  }

  function liberar(o: THREE.Object3D) {
    o.traverse((h) => {
      const m = h as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((x) => x.dispose());
    });
  }

  function acomodarLuz(e: Espacio) {
    const v = e.ventana;
    // Luz suave del hueco de la ventana, hacia adentro.
    luzVentana.width = v.ancho;
    luzVentana.height = v.alto;
    luzVentana.position.copy(v.centro).addScaledVector(v.normal, 0.05);
    luzVentana.lookAt(v.centro.clone().add(v.normal));
    // El sol entra por la ventana, de lado y desde arriba, y dibuja su mancha en el piso.
    const lateral = new THREE.Vector3(0, 1, 0).cross(v.normal).normalize();
    sol.position
      .copy(v.centro)
      .addScaledVector(v.normal, -7)
      .addScaledVector(lateral, 2.4)
      .add(new THREE.Vector3(0, 4.6, 0));
    sol.target.position.copy(v.centro).addScaledVector(v.normal, 1.8).setY(0);
    const lado = Math.max(e.ancho, e.fondo);
    Object.assign(sol.shadow.camera, {
      left: -lado,
      right: lado,
      top: lado,
      bottom: -lado,
      near: 1,
      far: 20,
    });
    sol.shadow.camera.updateProjectionMatrix();
  }

  /** Mezcla la luz entre día (0) y noche (1). Las lámparas se encienden a la mitad del cambio. */
  function aplicarLuz(f: number) {
    const mezcla = THREE.MathUtils.lerp;
    // El sol nunca se oculta, solo baja a cero: ocultarlo cambia el número de luces y obliga
    // a recompilar todos los materiales (se congelaba la pantalla al llegar la noche).
    sol.intensity = 13 * (1 - f) ** 1.5;
    luzVentana.intensity = mezcla(9, 0.25, f);
    luzVentana.color.lerpColors(COLOR_VENTANA.dia, COLOR_VENTANA.noche, f);
    cielo.intensity = mezcla(0.22, 0.05, f);
    escena.environmentIntensity = mezcla(0.32, 0.06, f);
    renderer.toneMappingExposure = mezcla(1, 1.05, f);
    const encendidas = f >= 0.5;
    if (espacio && encendidas !== lucesDeNoche) {
      lucesDeNoche = encendidas;
      espacio.alternar(encendidas);
      vistaVentana(espacio.grupo, encendidas);
      renderer.shadowMap.needsUpdate = true;
    }
  }

  /* ---------- Bucle de dibujo ---------- */
  let corriendo = false;
  let sucio = true;
  let anterior = 0;
  const tiempos: number[] = [];

  /** Pide un dibujo; el bucle sigue solo mientras algo se mueva. */
  function pedir() {
    sucio = true;
    if (corriendo || !visible) return;
    corriendo = true;
    anterior = performance.now();
    requestAnimationFrame(paso);
  }

  function paso(ahora: number) {
    const dt = Math.min(0.05, Math.max(0, (ahora - anterior) / 1000));
    anterior = ahora;
    if (!visible) {
      corriendo = false;
      return;
    }
    let activo = false;

    if (recorrido) {
      meta.yaw -= VELOCIDAD_RECORRIDO * dt;
      activo = true;
    }
    if (!punteros.size && (Math.abs(vel.yaw) > 1e-3 || Math.abs(vel.pitch) > 1e-3)) {
      meta.yaw += vel.yaw * dt;
      meta.pitch += vel.pitch * dt;
      const freno = Math.exp(-dt * 4.2);
      vel.yaw *= freno;
      vel.pitch *= freno;
      activo = true;
    }
    meta.pitch = THREE.MathUtils.clamp(meta.pitch, PITCH.min, PITCH.max);
    meta.fov = THREE.MathUtils.clamp(meta.fov, FOV.min, FOV.max);

    const k = 1 - Math.exp(-dt * suave);
    let lejos = false;
    for (const clave of ['yaw', 'pitch', 'fov'] as const) {
      const d = meta[clave] - vista[clave];
      if (Math.abs(d) > (clave === 'fov' ? 0.01 : 1e-4)) {
        vista[clave] += d * k;
        lejos = true;
      } else {
        vista[clave] = meta[clave];
      }
    }
    if (lejos) activo = true;
    else if (!punteros.size && !giroscopio.activo) suave = SUAVE.normal;

    for (const tr of transiciones) {
      tr.t = Math.min(1, tr.t + dt / tr.duracion);
      tr.aplicar(suavizar(tr.t));
      if (tr.t >= 1) {
        transiciones.delete(tr);
        tr.fin?.();
      }
      activo = true;
    }

    if ((activo || sucio) && !esperandoProgramas) {
      const inicio = performance.now();
      dibujar();
      sucio = false;
      medirRendimiento(performance.now() - inicio, activo);
    }
    if (activo && !esperandoProgramas) requestAnimationFrame(paso);
    else corriendo = false;
  }

  /**
   * En teléfonos lentos baja la resolución interna para que el giro vaya fluido. Se mide el
   * tiempo de dibujo de los primeros cuadros en movimiento.
   */
  function medirRendimiento(ms: number, enMovimiento: boolean) {
    if (!enMovimiento || proporcion <= 1 || tiempos.length >= 45) return;
    tiempos.push(ms);
    if (tiempos.length < 45) return;
    const mediana = [...tiempos].sort((a, b) => a - b)[22]!;
    if (mediana > 22) {
      proporcion = 1;
      renderer.setPixelRatio(1);
      redimensionar();
    }
  }

  function actualizarCamara() {
    camara.rotation.set(vista.pitch, vista.yaw, 0);
    camara.fov = vista.fov;
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
  }

  const tmp = {
    pos: new THREE.Vector3(),
    obj: new THREE.Vector3(),
    rot: new THREE.Matrix4(),
    normal: new THREE.Vector3(0, 1, 0),
  };
  /** Cámara espejo bajo el piso (como un Reflector de three.js, con el plano y = 0). */
  function prepararReflejo() {
    const { pos, obj, rot, normal } = tmp;
    pos.setFromMatrixPosition(camara.matrixWorld);
    rot.extractRotation(camara.matrixWorld);
    obj.set(0, 0, -1).applyMatrix4(rot).add(pos);
    camaraReflejo.position.copy(pos).setY(-pos.y);
    camaraReflejo.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal);
    camaraReflejo.lookAt(obj.setY(-obj.y));
    camaraReflejo.projectionMatrix.copy(camara.projectionMatrix);
    camaraReflejo.projectionMatrixInverse.copy(camara.projectionMatrixInverse);
    camaraReflejo.updateMatrixWorld();
    camaraReflejo.matrixWorldInverse.copy(camaraReflejo.matrixWorld).invert();
    matrizReflejo
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(camaraReflejo.projectionMatrix)
      .multiply(camaraReflejo.matrixWorldInverse);
  }

  function dibujar() {
    if (!espacio) return;
    actualizarCamara();
    prepararReflejo();
    // 1) Reflejo: todo menos el piso, visto desde abajo.
    const conReflejo = pisoActual.fuerza.value > 0 || (comparando && pisoFijo.fuerza.value > 0);
    if (conReflejo) {
      renderer.setRenderTarget(reflejo);
      renderer.render(escena, camaraReflejo);
      renderer.setRenderTarget(null);
    }
    // 2) La vista; al comparar, el lado izquierdo con el piso fijo.
    const { width, height } = lienzo;
    if (comparando) {
      piso.material = pisoActual.material;
      renderer.render(escena, camara);
      piso.material = pisoFijo.material;
      renderer.setScissorTest(true);
      const pr = renderer.getPixelRatio();
      renderer.setScissor(0, 0, (width / pr) * divisor, height / pr);
      renderer.render(escena, camara);
      renderer.setScissorTest(false);
      piso.material = pisoActual.material;
    } else {
      renderer.render(escena, camara);
    }
    opciones.alDibujar?.({ yaw: vista.yaw, inicial: espacio.camara.yaw });
  }

  /** En pantallas verticales (celular) se abre un poco el ángulo para que quepa más cuarto. */
  const ajusteFov = () => (camara.aspect < 1 ? 12 : camara.aspect < 1.3 ? 5 : 0);

  function redimensionar() {
    const w = contenedor.clientWidth;
    const h = contenedor.clientHeight;
    if (!w || !h) return;
    const ajusteAntes = ajusteFov();
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    const cambio = ajusteFov() - ajusteAntes;
    if (cambio) {
      meta.fov += cambio;
      vista.fov += cambio;
    }
    const pr = renderer.getPixelRatio();
    reflejo.setSize(Math.round(w * pr * 0.5), Math.round(h * pr * 0.5));
    pedir();
  }
  new ResizeObserver(redimensionar).observe(contenedor);

  // Pausa cuando la escena no está a la vista o la pestaña está oculta.
  let enPantalla = true;
  const revisarVisible = () => {
    visible = enPantalla && !document.hidden;
    if (visible) pedir();
  };
  new IntersectionObserver(([e]) => {
    enPantalla = !!e?.isIntersecting;
    revisarVisible();
  }).observe(contenedor);
  document.addEventListener('visibilitychange', revisarVisible);

  /* ---------- Vista 360°: arrastre, inercia, teclado y zoom ---------- */
  const punteros = new Map<number, { x: number; y: number }>();
  let distanciaPellizco = 0;
  let ultimo = 0;
  let primerGiro = true;

  const radPorPx = () => THREE.MathUtils.degToRad(vista.fov) / contenedor.clientHeight;

  function tomarControl() {
    if (recorrido) {
      recorrido = false;
      opciones.alInteractuar?.();
    }
  }

  lienzo.addEventListener('pointerdown', (e) => {
    lienzo.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    vel.yaw = vel.pitch = 0;
    suave = SUAVE.arrastre;
    ultimo = performance.now();
    tomarControl();
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      distanciaPellizco = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    }
    contenedor.classList.add('vz-arrastrando');
  });
  lienzo.addEventListener('pointermove', (e) => {
    const antes = punteros.get(e.pointerId);
    if (!antes) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (distanciaPellizco > 0 && d > 0) meta.fov *= distanciaPellizco / d;
      distanciaPellizco = d;
      pedir();
      return;
    }
    const k = radPorPx();
    const dyaw = (e.clientX - antes.x) * k;
    const dpitch = (e.clientY - antes.y) * k;
    if (giroscopio.activo) giroscopio.base += dyaw;
    else {
      meta.yaw += dyaw;
      meta.pitch += dpitch;
    }
    const ahora = performance.now();
    const dts = Math.max(0.008, (ahora - ultimo) / 1000);
    ultimo = ahora;
    // Velocidad suavizada del arrastre, para que la inercia no dependa de un solo evento.
    vel.yaw = vel.yaw * 0.4 + (dyaw / dts) * 0.6;
    vel.pitch = giroscopio.activo ? 0 : vel.pitch * 0.4 + (dpitch / dts) * 0.6;
    if (primerGiro && Math.abs(dyaw) + Math.abs(dpitch) > 0.002) {
      primerGiro = false;
      contenedor.classList.add('vz-girado');
    }
    pedir();
  });
  const soltar = (e: PointerEvent) => {
    if (!punteros.delete(e.pointerId)) return;
    if (punteros.size === 1) distanciaPellizco = 0;
    if (punteros.size) return;
    contenedor.classList.remove('vz-arrastrando');
    // Si el dedo se detuvo antes de soltar, no hay inercia.
    if (reducir || giroscopio.activo || performance.now() - ultimo > 90) vel.yaw = vel.pitch = 0;
    vel.yaw = THREE.MathUtils.clamp(vel.yaw, -6, 6);
    vel.pitch = THREE.MathUtils.clamp(vel.pitch, -3, 3);
    pedir();
  };
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);
  lienzo.addEventListener('lostpointercapture', soltar);
  lienzo.addEventListener(
    'wheel',
    (e) => {
      // Con Ctrl (pellizco en el trackpad) o en pantalla completa; si no, la rueda desplaza la página.
      if (!e.ctrlKey && !inmersivo) return;
      e.preventDefault();
      tomarControl();
      meta.fov *= Math.exp(e.deltaY * 0.0015);
      pedir();
    },
    { passive: false },
  );
  // Doble toque o doble clic: acerca la vista; otro doble toque la regresa.
  lienzo.addEventListener('dblclick', () => {
    tomarControl();
    const base = (espacio?.camara.fov ?? 62) + ajusteFov();
    meta.fov = meta.fov < base - 8 ? base : base - 20;
    suave = SUAVE.normal;
    pedir();
  });

  /** Gira la vista (con suavidad, o de golpe si se pidió menos movimiento). */
  function girarA(yaw: number, pitch = meta.pitch, fov = meta.fov) {
    Object.assign(meta, { yaw, pitch, fov });
    if (reducir) Object.assign(vista, meta);
    suave = SUAVE.normal;
    pedir();
  }

  lienzo.addEventListener('keydown', (e) => {
    const giros: Record<string, () => void> = {
      ArrowLeft: () => girarA(meta.yaw + 0.35),
      ArrowRight: () => girarA(meta.yaw - 0.35),
      ArrowUp: () => girarA(meta.yaw, meta.pitch + 0.15),
      ArrowDown: () => girarA(meta.yaw, meta.pitch - 0.15),
      '+': () => girarA(meta.yaw, meta.pitch, meta.fov * 0.85),
      '-': () => girarA(meta.yaw, meta.pitch, meta.fov / 0.85),
      Home: () => reiniciar(),
    };
    const accion = giros[e.key];
    if (!accion) return;
    e.preventDefault();
    tomarControl();
    accion();
  });

  function reiniciar() {
    if (!espacio) return;
    const c = espacio.camara;
    // Gira por el camino más corto.
    const vueltas = Math.round((meta.yaw - c.yaw) / (Math.PI * 2));
    girarA(c.yaw + vueltas * Math.PI * 2, c.pitch, c.fov + ajusteFov());
  }

  /* ---------- Mirar moviendo el teléfono ---------- */
  const giroscopio = {
    activo: false,
    base: 0,
    inicio: true,
    euler: new THREE.Euler(),
    q: new THREE.Quaternion(),
    q1: new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), // mira por la parte de atrás
    qz: new THREE.Quaternion(),
    z: new THREE.Vector3(0, 0, 1),
    salida: new THREE.Euler(0, 0, 0, 'YXZ'),
  };
  function alOrientar(e: DeviceOrientationEvent) {
    if (!giroscopio.activo || e.alpha === null || e.beta === null || e.gamma === null) return;
    const g = giroscopio;
    const rad = THREE.MathUtils.degToRad;
    const pantalla = rad(screen.orientation?.angle ?? 0);
    g.euler.set(rad(e.beta), rad(e.alpha), -rad(e.gamma), 'YXZ');
    g.q.setFromEuler(g.euler).multiply(g.q1).multiply(g.qz.setFromAxisAngle(g.z, -pantalla));
    g.salida.setFromQuaternion(g.q, 'YXZ');
    if (g.inicio) {
      // Al activarlo, la vista no salta: se conserva hacia dónde se estaba mirando.
      g.base = meta.yaw - g.salida.y;
      g.inicio = false;
    }
    meta.yaw = g.base + g.salida.y;
    meta.pitch = g.salida.x;
    suave = 14;
    pedir();
  }

  /* ---------- Cambio de piso ---------- */

  /** Punto del piso al que mira la cámara (o frente a ella si mira hacia arriba). */
  function puntoDeMira(): THREE.Vector2 {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camara.quaternion);
    const pos = camara.position;
    if (!espacio) return new THREE.Vector2(pos.x, pos.z);
    const t = dir.y < -0.08 ? Math.min(-pos.y / dir.y, 6) : 1.2;
    const x = THREE.MathUtils.clamp(pos.x + dir.x * t, -espacio.ancho / 2, espacio.ancho / 2);
    const z = THREE.MathUtils.clamp(pos.z + dir.z * t, -espacio.fondo / 2, espacio.fondo / 2);
    return new THREE.Vector2(x, z);
  }

  let transicionPiso: Transicion | null = null;
  let turnoPiso = 0;

  /**
   * Textura a partir del lienzo del piso. Se pasa antes a ImageBitmap (fuera del cuadro de
   * dibujo) y se sube a la tarjeta gráfica en ese momento: subir el lienzo directo copiaba
   * 4096 × 4096 px en pleno dibujo y trababa medio segundo.
   */
  async function aTextura(lienzo: HTMLCanvasElement, srgb: boolean) {
    let fuente: HTMLCanvasElement | ImageBitmap = lienzo;
    try {
      fuente = await createImageBitmap(lienzo, { imageOrientation: 'flipY' });
    } catch {
      fuente = lienzo;
    }
    const textura = new THREE.Texture(fuente as unknown as HTMLImageElement);
    // ImageBitmap ignora el volteo de WebGL: ya viene volteada.
    textura.flipY = !(fuente instanceof ImageBitmap);
    if (srgb) textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textura.needsUpdate = true;
    if (fuente instanceof ImageBitmap) {
      const bitmap = fuente;
      textura.addEventListener('dispose', () => bitmap.close());
    }
    return textura;
  }

  /** Libera una textura si ya no la usa ningún material del piso. */
  function soltarTextura(t: THREE.Texture | null | undefined) {
    if (!t) return;
    const enUso = [
      pisoActual.material.map,
      pisoActual.mascara.value,
      pisoActual.previo.value,
      pisoFijo.material.map,
      pisoFijo.mascara.value,
    ];
    if (!enUso.includes(t)) t.dispose();
  }

  function liberarMaterialPiso(p: MaterialPiso) {
    const enUso = new Set([pisoActual.material.map, pisoActual.mascara.value, pisoActual.previo.value]);
    if (p.material.map && !enUso.has(p.material.map)) p.material.map.dispose();
    if (p.mascara.value && !enUso.has(p.mascara.value)) p.mascara.value.dispose();
    p.material.dispose();
  }

  /* ---------- API ---------- */
  const api = {
    lienzo,
    /** Construye el espacio y coloca la cámara en su punto de vista inicial. */
    ponerEspacio(id: IdEscena) {
      if (espacio) {
        escena.remove(espacio.grupo);
        liberar(espacio.grupo);
      }
      if (contacto) {
        escena.remove(contacto);
        liberar(contacto);
      }
      espacio = CREAR_ESPACIO[id]();
      escena.add(espacio.grupo);
      contacto = sombrasDeContacto(espacio);
      escena.add(contacto);
      piso.scale.set(espacio.ancho, espacio.fondo, 1);
      const c = espacio.camara;
      camara.position.set(c.x, ALTURA_OJOS, c.z);
      Object.assign(meta, { yaw: c.yaw, pitch: c.pitch, fov: c.fov + ajusteFov() });
      vel.yaw = vel.pitch = 0;
      if (reducir) Object.assign(vista, meta);
      else if (primeraVez) {
        // Entrada: la cámara llega desde un poco más arriba y más abierta, despacio.
        Object.assign(vista, { yaw: c.yaw + 0.55, pitch: c.pitch + 0.22, fov: meta.fov + 14 });
        suave = SUAVE.entrada;
      } else {
        // Al cambiar de cuarto, un giro corto de llegada.
        Object.assign(vista, { yaw: c.yaw + 0.25, pitch: c.pitch, fov: meta.fov + 4 });
        suave = 4;
      }
      primeraVez = false;
      if (giroscopio.activo) giroscopio.inicio = true;
      acomodarLuz(espacio);
      lucesDeNoche = null;
      aplicarLuz(noche);
      renderer.shadowMap.needsUpdate = true;
      void precompilar(espacio);
      pedir();
      return { ancho: espacio.ancho * 100, fondo: espacio.fondo * 100 };
    },
    /** Pone la textura del piso (lado actual) y su acabado. */
    async ponerPiso(t: TexturaPiso, acabado: Acabado, { revelar = true } = {}) {
      const mio = ++turnoPiso;
      const [color, mascara] = await Promise.all([aTextura(t.color, true), aTextura(t.mascara, false)]);
      if (mio !== turnoPiso) {
        color.dispose();
        mascara.dispose();
        return;
      }
      renderer.initTexture(color);
      renderer.initTexture(mascara);
      // Si había otra transición a medias, se termina de golpe antes de empezar la nueva.
      if (transicionPiso) {
        transiciones.delete(transicionPiso);
        transicionPiso.fin?.();
      }
      const anterior = pisoActual.material.map;
      const anteriorMascara = pisoActual.mascara.value;
      const m = pisoActual.material;
      m.map = color;
      m.bumpMap = mascara;
      pisoActual.mascara.value = mascara;
      m.needsUpdate = true;
      api.ponerAcabado(acabado);
      soltarTextura(anteriorMascara);

      if (!revelar || reducir || !anterior || !espacio) {
        soltarTextura(anterior);
        pedir();
        return;
      }
      // El piso nuevo se extiende desde el punto al que se mira.
      const origen = puntoDeMira();
      const e = espacio;
      const esquinas: [number, number][] = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      const alcance =
        Math.max(
          ...esquinas.map(([sx, sz]) =>
            origen.distanceTo(new THREE.Vector2((sx * e.ancho) / 2, (sz * e.fondo) / 2)),
          ),
        ) + 0.6;
      pisoActual.previo.value = anterior;
      pisoActual.previoActivo.value = 1;
      pisoActual.origen.value.copy(origen);
      pisoActual.radio.value = 0;
      const tr: Transicion = {
        t: 0,
        duracion: DURACION_PISO,
        aplicar: (s) => (pisoActual.radio.value = s * alcance),
        fin: () => {
          pisoActual.previoActivo.value = 0;
          pisoActual.previo.value = null;
          soltarTextura(anterior);
          transicionPiso = null;
        },
      };
      transicionPiso = tr;
      transiciones.add(tr);
      pedir();
    },
    ponerAcabado(a: Acabado) {
      pisoActual.material.roughness = a.aspereza;
      pisoActual.fuerza.value = a.reflejo;
      pisoActual.desenfoque.value = a.desenfoque;
      pedir();
    },
    /** Activa o quita la comparación: el lado izquierdo se queda con el piso de este momento. */
    comparar(activo: boolean) {
      comparando = activo;
      if (activo) {
        if (transicionPiso) {
          transiciones.delete(transicionPiso);
          transicionPiso.fin?.();
        }
        const viejo = pisoFijo;
        pisoFijo = crearMaterialPiso();
        const f = pisoFijo.material;
        const a = pisoActual.material;
        f.map = a.map;
        f.bumpMap = a.bumpMap;
        f.roughness = a.roughness;
        pisoFijo.mascara.value = pisoActual.mascara.value;
        pisoFijo.fuerza.value = pisoActual.fuerza.value;
        pisoFijo.desenfoque.value = pisoActual.desenfoque.value;
        liberarMaterialPiso(viejo);
      }
      pedir();
    },
    ponerDivisor(fraccion: number) {
      divisor = fraccion;
      pedir();
    },
    /** Cambia entre día y noche de forma gradual. */
    ponerNoche(valor: boolean) {
      const pedido = ++turnoNoche;
      // Si la noche (o el día) todavía se está preparando, el cambio espera a que esté lista
      // en lugar de congelar la imagen; a lo más 3 s, por si algo falla.
      const listo = estadosListos.get(valor) ?? Promise.resolve();
      const limite = new Promise<void>((ok) => setTimeout(ok, 3000));
      void Promise.race([listo, limite]).then(() => {
        if (pedido === turnoNoche) cambiarLuz(valor);
      });
    },
    /** Recorrido automático: la vista gira sola despacio. Devuelve si quedó activo. */
    ponerRecorrido(activo: boolean) {
      recorrido = activo && !reducir;
      if (recorrido) {
        vel.yaw = vel.pitch = 0;
        const c = espacio?.camara;
        if (c) girarA(meta.yaw, c.pitch, c.fov + ajusteFov());
      }
      pedir();
      return recorrido;
    },
    /** Mirar moviendo el teléfono. Devuelve si quedó activo (el navegador puede pedir permiso). */
    async ponerGiroscopio(activo: boolean): Promise<boolean> {
      if (!activo) {
        giroscopio.activo = false;
        window.removeEventListener('deviceorientation', alOrientar);
        suave = SUAVE.normal;
        return false;
      }
      const conPermiso = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof conPermiso.requestPermission === 'function') {
        try {
          if ((await conPermiso.requestPermission()) !== 'granted') return false;
        } catch {
          return false;
        }
      }
      recorrido = false;
      giroscopio.activo = true;
      giroscopio.inicio = true;
      window.addEventListener('deviceorientation', alOrientar);
      return true;
    },
    /** En pantalla completa la rueda del ratón también acerca y aleja. */
    ponerInmersivo(valor: boolean) {
      inmersivo = valor;
    },
    reiniciar,
    girar(angulo: number) {
      tomarControl();
      girarA(meta.yaw + angulo);
    },
    /** Dibuja ahora y devuelve una copia de la imagen (para guardarla o compartirla). */
    capturar(): HTMLCanvasElement {
      dibujar();
      const copia = document.createElement('canvas');
      copia.width = lienzo.width;
      copia.height = lienzo.height;
      copia.getContext('2d')!.drawImage(lienzo, 0, 0);
      return copia;
    },
    /** Lado máximo de la textura del piso según el equipo. */
    /** Se cumple cuando los programas del cuarto actual están listos y ya se puede dibujar. */
    listo() {
      return programasListos;
    },
    ladoTextura() {
      const max = renderer.capabilities.maxTextureSize;
      return Math.min(max, tactil ? 2048 : 4096);
    },
  };
  return api;
}

export type Visor = ReturnType<typeof crearVisor>;

/** ¿El navegador puede dibujar en 3D? */
export function hayWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

/** ¿El equipo tiene sensor de orientación (teléfono o tableta)? */
export function haySensorOrientacion() {
  return 'DeviceOrientationEvent' in window && window.matchMedia('(pointer: coarse)').matches;
}
