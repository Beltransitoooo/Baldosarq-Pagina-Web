/**
 * Visor 3D del visualizador (three.js).
 *
 * - El cuarto completo se recorre en 360°: se arrastra para girar la vista, con inercia;
 *   también con las flechas del teclado y zoom con pellizco o Ctrl + rueda.
 * - Luz de día: sol que entra por la ventana (con sombras), luz suave de la ventana y del
 *   cielo. De noche: focos del techo y lámparas.
 * - El piso refleja el cuarto de verdad (reflejo plano), más nítido entre más brillante
 *   es el acabado; las juntas no brillan y tienen relieve.
 * - Se dibuja solo cuando algo cambia, para no gastar batería.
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

const ALTURA_OJOS = 1.6;
const PITCH = { min: -1.1, max: 0.6 };
const FOV = { min: 38, max: 80 };
/** Capa de lo que va pegado al piso (no se ve en su propio reflejo). */
const CAPA_PISO = 1;

interface MaterialPiso {
  material: THREE.MeshStandardMaterial;
  fuerza: { value: number };
  desenfoque: { value: number };
  mascara: { value: THREE.Texture | null };
}

export function crearVisor(contenedor: HTMLElement, alCambiar: () => void = () => {}) {
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // En celulares y tabletas se dibuja a menor resolución interna y con sombras más ligeras.
  const tactil = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tactil ? 1.5 : 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping; // respeta el color real de las piezas
  renderer.toneMappingExposure = 1;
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
  const sol = new THREE.DirectionalLight('#ffe6c4', 3.2);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(tactil ? 1024 : 2048);
  sol.shadow.bias = -0.0003;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 3;
  const luzVentana = new THREE.RectAreaLight('#eef4ff', 7, 1, 1);
  escena.add(cielo, sol, sol.target, luzVentana);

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
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform mat4 uMatrizReflejo;\nvarying vec4 vReflejo;',
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvReflejo = uMatrizReflejo * modelMatrix * vec4( transformed, 1.0 );',
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D uReflejo;\nuniform sampler2D uMascara;\nuniform float uFuerza;\nuniform float uDesenfoque;\nvarying vec4 vReflejo;',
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
    const lados: [number, number, number, number, number][] = [
      [0, -e.fondo / 2, e.ancho, 0, 0],
      [0, e.fondo / 2, e.ancho, Math.PI, 0],
      [e.ancho / 2, 0, e.fondo, -Math.PI / 2, 0],
      [-e.ancho / 2, 0, e.fondo, Math.PI / 2, 0],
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
  let noche = false;
  let comparando = false;
  let divisor = 0.5;
  const vista = { yaw: 0, pitch: 0, fov: 62 };
  const vel = { yaw: 0, pitch: 0 };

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

  function aplicarLuz() {
    sol.visible = !noche;
    sol.intensity = 13;
    luzVentana.intensity = noche ? 0.25 : 9;
    luzVentana.color.set(noche ? '#3b4a78' : '#eef4ff');
    cielo.intensity = noche ? 0.05 : 0.22;
    escena.environmentIntensity = noche ? 0.06 : 0.32;
    renderer.toneMappingExposure = noche ? 1.05 : 1;
    if (espacio) {
      espacio.alternar(noche);
      vistaVentana(espacio.grupo, noche);
    }
    renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- Dibujo ---------- */
  let pedido = false;
  function pedir() {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(dibujar);
  }

  function actualizarCamara() {
    vista.pitch = THREE.MathUtils.clamp(vista.pitch, PITCH.min, PITCH.max);
    vista.fov = THREE.MathUtils.clamp(vista.fov, FOV.min, FOV.max);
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
    pedido = false;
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
    alCambiar();
  }

  function redimensionar() {
    const w = contenedor.clientWidth;
    const h = contenedor.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    const pr = renderer.getPixelRatio();
    reflejo.setSize(Math.round(w * pr * 0.5), Math.round(h * pr * 0.5));
    pedir();
  }
  new ResizeObserver(redimensionar).observe(contenedor);

  /* ---------- Vista 360°: arrastre, inercia, teclado y zoom ---------- */
  const punteros = new Map<number, { x: number; y: number }>();
  let distanciaPellizco = 0;
  let ultimo = 0;
  let girando = false;
  let primerGiro = true;

  const radPorPx = () => THREE.MathUtils.degToRad(vista.fov) / contenedor.clientHeight;

  function inercia() {
    if (punteros.size || (Math.abs(vel.yaw) < 1e-4 && Math.abs(vel.pitch) < 1e-4)) {
      girando = false;
      return;
    }
    vista.yaw += vel.yaw;
    vista.pitch += vel.pitch;
    vel.yaw *= 0.92;
    vel.pitch *= 0.92;
    pedir();
    requestAnimationFrame(inercia);
  }

  lienzo.addEventListener('pointerdown', (e) => {
    lienzo.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    vel.yaw = vel.pitch = 0;
    ultimo = performance.now();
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
      vista.fov *= distanciaPellizco / d;
      distanciaPellizco = d;
      pedir();
      return;
    }
    const k = radPorPx();
    const dyaw = (e.clientX - antes.x) * k;
    // En táctil el movimiento vertical lo usa la página (desplazamiento), salvo en pantalla completa.
    const dpitch = e.pointerType === 'touch' && !document.fullscreenElement ? 0 : (e.clientY - antes.y) * k;
    vista.yaw += dyaw;
    vista.pitch += dpitch;
    const ahora = performance.now();
    const dt = Math.max(1, ahora - ultimo);
    ultimo = ahora;
    vel.yaw = (dyaw / dt) * 16;
    vel.pitch = (dpitch / dt) * 16;
    if (primerGiro && Math.abs(dyaw) > 0) {
      primerGiro = false;
      contenedor.classList.add('vz-girado');
    }
    pedir();
  });
  const soltar = (e: PointerEvent) => {
    punteros.delete(e.pointerId);
    if (punteros.size) return;
    contenedor.classList.remove('vz-arrastrando');
    if (!reducir && performance.now() - ultimo < 80 && !girando) {
      girando = true;
      requestAnimationFrame(inercia);
    }
  };
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);
  lienzo.addEventListener(
    'wheel',
    (e) => {
      // Solo con Ctrl (pellizco en el trackpad) o en pantalla completa: si no, la rueda desplaza la página.
      if (!e.ctrlKey && !document.fullscreenElement) return;
      e.preventDefault();
      vista.fov *= Math.exp(e.deltaY * 0.0015);
      pedir();
    },
    { passive: false },
  );

  /** Gira la vista con una animación corta (o de golpe si se pidió menos movimiento). */
  function girarA(yaw: number, pitch = vista.pitch, fov = vista.fov) {
    if (reducir) {
      Object.assign(vista, { yaw, pitch, fov });
      pedir();
      return;
    }
    const inicio = { ...vista };
    const t0 = performance.now();
    const paso = (t: number) => {
      const p = Math.min(1, (t - t0) / 650);
      const s = 1 - (1 - p) ** 3;
      vista.yaw = inicio.yaw + (yaw - inicio.yaw) * s;
      vista.pitch = inicio.pitch + (pitch - inicio.pitch) * s;
      vista.fov = inicio.fov + (fov - inicio.fov) * s;
      pedir();
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  lienzo.addEventListener('keydown', (e) => {
    const giros: Record<string, () => void> = {
      ArrowLeft: () => girarA(vista.yaw + 0.35),
      ArrowRight: () => girarA(vista.yaw - 0.35),
      ArrowUp: () => girarA(vista.yaw, vista.pitch + 0.15),
      ArrowDown: () => girarA(vista.yaw, vista.pitch - 0.15),
      '+': () => girarA(vista.yaw, vista.pitch, vista.fov * 0.85),
      '-': () => girarA(vista.yaw, vista.pitch, vista.fov / 0.85),
      Home: () => reiniciar(),
    };
    const accion = giros[e.key];
    if (!accion) return;
    e.preventDefault();
    accion();
  });

  function reiniciar() {
    if (!espacio) return;
    const c = espacio.camara;
    // Gira por el camino más corto.
    const vueltas = Math.round((vista.yaw - c.yaw) / (Math.PI * 2));
    girarA(c.yaw + vueltas * Math.PI * 2, c.pitch, c.fov);
  }

  /* ---------- API ---------- */
  return {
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
      Object.assign(vista, { yaw: c.yaw, pitch: c.pitch, fov: c.fov });
      vel.yaw = vel.pitch = 0;
      acomodarLuz(espacio);
      aplicarLuz();
      // Un pequeño giro al entrar avisa que la vista se puede mover.
      if (!reducir && primerGiro) {
        vista.yaw = c.yaw + 0.25;
        girarA(c.yaw);
      }
      pedir();
      return { ancho: espacio.ancho * 100, fondo: espacio.fondo * 100 };
    },
    /** Pone la textura del piso (lado actual) y su acabado. */
    ponerPiso(t: TexturaPiso, acabado: Acabado) {
      const anterior = pisoActual.material.map;
      const anteriorMascara = pisoActual.mascara.value;
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const color = new THREE.CanvasTexture(t.color);
      color.colorSpace = THREE.SRGBColorSpace;
      color.anisotropy = maxAniso;
      const mascara = new THREE.CanvasTexture(t.mascara);
      mascara.anisotropy = maxAniso;
      const m = pisoActual.material;
      m.map = color;
      m.bumpMap = mascara;
      pisoActual.mascara.value = mascara;
      m.needsUpdate = true;
      this.ponerAcabado(acabado);
      // Libera las texturas viejas si ya no las usa el lado fijo de la comparación.
      if (anterior && anterior !== pisoFijo.material.map) anterior.dispose();
      if (anteriorMascara && anteriorMascara !== pisoFijo.mascara.value) anteriorMascara.dispose();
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
    ponerNoche(valor: boolean) {
      noche = valor;
      aplicarLuz();
      pedir();
    },
    reiniciar,
    girar: (angulo: number) => girarA(vista.yaw + angulo),
    /** Lado máximo de la textura del piso según el equipo. */
    ladoTextura() {
      const max = renderer.capabilities.maxTextureSize;
      return Math.min(max, tactil ? 2048 : 4096);
    },
  };

  function liberarMaterialPiso(p: MaterialPiso) {
    const enUso = new Set([pisoActual.material.map, pisoActual.mascara.value]);
    if (p.material.map && !enUso.has(p.material.map)) p.material.map.dispose();
    if (p.mascara.value && !enUso.has(p.mascara.value)) p.mascara.value.dispose();
    p.material.dispose();
  }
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
