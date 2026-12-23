/**
 * Dibujo de «Pruébalo en tu cuarto» con WebGL 2: la foto de fondo y, encima, el piso
 * nuevo en perspectiva dentro de las 4 esquinas que marcó la persona.
 *
 * - Perspectiva: una homografía lleva cada punto de la foto a su lugar en el piso real
 *   (0–1 a lo ancho y de la pared del fondo hacia el frente).
 * - Luz: el piso nuevo toma las sombras y la luz de la foto original (su luminosidad
 *   relativa a la media del piso marcado), con la intensidad que se elija.
 * - Máscara: lo pintado con el pincel muestra la foto original (muebles, personas,
 *   la leyenda de una imagen de prueba).
 *
 * Todo ocurre en el navegador: la foto nunca se sube a ningún servidor.
 */

/** Punto en coordenadas de la foto: 0–1 a lo ancho y a lo alto. */
export type Punto = [number, number];
/** Esquinas en orden: fondo izquierda, fondo derecha, frente derecha, frente izquierda. */
export type Esquinas = [Punto, Punto, Punto, Punto];

type Matriz3 = [number, number, number, number, number, number, number, number, number];

/** Homografía del cuadro unitario (0,0)(1,0)(1,1)(0,1) a las 4 esquinas (por filas). */
function cuadroAEsquinas([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]: Esquinas): Matriz3 {
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}

function invertir(m: Matriz3): Matriz3 {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    A / det,
    -(b * i - c * h) / det,
    (b * f - c * e) / det,
    B / det,
    (a * i - c * g) / det,
    -(a * f - c * d) / det,
    C / det,
    -(a * h - b * g) / det,
    (a * e - b * d) / det,
  ];
}

/** Las 4 esquinas forman un cuadrilátero convexo (si no, la perspectiva no tiene sentido). */
export function esConvexo(e: Esquinas): boolean {
  let signo = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = e[i]!;
    const [bx, by] = e[(i + 1) % 4]!;
    const [cx, cy] = e[(i + 2) % 4]!;
    const cruz = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (Math.abs(cruz) < 1e-9) return false;
    const s = Math.sign(cruz);
    if (signo && s !== signo) return false;
    signo = s;
  }
  return true;
}

/**
 * Hasta dónde llega el piso hacia el frente: el mayor «fondo» (1 = esquinas 3 y 4) que se
 * ve entre la orilla del frente marcada y la orilla de abajo de la foto, dentro del ancho
 * de la zona. Así el piso sigue hasta abajo aunque el frente marcado quede más arriba.
 */
export function alcanceAlFrente(e: Esquinas): number {
  const m = invertir(cuadroAEsquinas(e));
  const yFrente = Math.min(e[2][1], e[3][1]);
  let maximo = 1;
  for (let y = Math.max(0, yFrente); y <= 1.0001; y += 0.02) {
    for (let x = 0; x <= 1.0001; x += 0.02) {
      const z = m[6] * x + m[7] * y + m[8];
      if (z <= 0) continue;
      const u = (m[0] * x + m[1] * y + m[2]) / z;
      const v = (m[3] * x + m[4] * y + m[5]) / z;
      if (u >= 0 && u <= 1 && v > maximo) maximo = v;
    }
  }
  return Math.min(maximo, 6);
}

const VERTICES = `#version 300 es
in vec2 a_pos;
out vec2 v_foto;
void main() {
  // Coordenadas de la foto: (0,0) arriba a la izquierda, como las esquinas marcadas.
  v_foto = vec2(a_pos.x + 1.0, 1.0 - a_pos.y) * 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENTOS = `#version 300 es
precision highp float;
in vec2 v_foto;
out vec4 color;
uniform sampler2D u_foto;
uniform sampler2D u_piso;
uniform sampler2D u_mascara;
uniform mat3 u_fotoAPiso;
uniform float u_luz;
uniform float u_luzMedia;
uniform float u_mostrarPiso;
uniform float u_verMascara;
// Cuánto sigue el piso hacia el frente después de las esquinas 3 y 4 (en fondos de la zona).
uniform float u_extra;

float luminancia(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
  vec4 foto = texture(u_foto, v_foto);
  vec3 q = u_fotoAPiso * vec3(v_foto, 1.0);
  vec2 uv = q.xy / q.z;
  // Borde suave de un píxel alrededor del área marcada.
  vec2 borde = fwidth(uv) * 0.75;
  vec2 dentro2 = smoothstep(-borde, borde, uv) * smoothstep(-borde, borde, vec2(1.0, 1.0 + u_extra) - uv);
  float dentro = dentro2.x * dentro2.y * step(0.0, q.z);
  float mascara = texture(u_mascara, v_foto).r;
  float cubre = dentro * (1.0 - mascara) * u_mostrarPiso;

  vec3 piso = texture(u_piso, clamp(vec2(uv.x, uv.y / (1.0 + u_extra)), 0.0, 1.0)).rgb;
  // Sombras y luz de la foto: luminosidad del punto respecto a la media del piso marcado.
  float relativa = clamp(luminancia(foto.rgb) / max(u_luzMedia, 0.02), 0.25, 1.8);
  piso *= mix(1.0, relativa, u_luz);

  vec3 resultado = mix(foto.rgb, piso, cubre);
  // Mientras se usa el pincel, lo recuperado se marca con un tinte naranja suave.
  resultado = mix(resultado, vec3(0.95, 0.45, 0.13), mascara * dentro * u_verMascara * 0.35);
  color = vec4(resultado, 1.0);
}`;

function compilar(gl: WebGL2RenderingContext, tipo: number, fuente: string) {
  const s = gl.createShader(tipo)!;
  gl.shaderSource(s, fuente);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  return s;
}

export interface Lienzo {
  /** Cambia la foto de fondo (y reinicia la máscara). */
  ponerFoto(foto: ImageBitmap | HTMLImageElement | HTMLCanvasElement): void;
  /** Piso pintado; `extra`: cuántos fondos de la zona sigue hacia el frente. */
  ponerPiso(piso: HTMLCanvasElement, extra: number): void;
  /** Lado máximo de textura que conviene usar en este equipo. */
  maximoTextura: number;
  /** La máscara cambió (se pintó con el pincel). */
  actualizarMascara(mascara: HTMLCanvasElement): void;
  ponerEsquinas(e: Esquinas): void;
  ajustes(a: { luz?: number; mostrarPiso?: boolean; verMascara?: boolean }): void;
  /** Tamaño de dibujo en píxeles reales de pantalla. */
  medir(ancho: number, alto: number): void;
  dibujar(): void;
  /** Imagen del resultado a tamaño completo de la foto (JPEG). */
  exportar(): Promise<Blob | null>;
}

export function hayWebGL2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export function crearLienzo(canvas: HTMLCanvasElement): Lienzo {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: true })!;
  const programa = gl.createProgram()!;
  gl.attachShader(programa, compilar(gl, gl.VERTEX_SHADER, VERTICES));
  gl.attachShader(programa, compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTOS));
  gl.linkProgram(programa);
  gl.useProgram(programa);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(programa, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (n: string) => gl.getUniformLocation(programa, n);
  const anisotropia = gl.getExtension('EXT_texture_filter_anisotropic');

  function crearTextura(unidad: number, nombre: string, mipmaps: boolean) {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mipmaps && anisotropia) {
      const max = gl.getParameter(anisotropia.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number;
      gl.texParameterf(gl.TEXTURE_2D, anisotropia.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max));
    }
    gl.uniform1i(u(nombre), unidad);
    return t;
  }
  const texFoto = crearTextura(0, 'u_foto', false);
  const texPiso = crearTextura(1, 'u_piso', true);
  const texMascara = crearTextura(2, 'u_mascara', false);

  function subir(unidad: number, t: WebGLTexture, fuente: TexImageSource, mipmaps = false) {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  }

  let foto: ImageBitmap | HTMLImageElement | HTMLCanvasElement | null = null;
  let esquinas: Esquinas | null = null;
  let mascaraActual: HTMLCanvasElement | null = null;
  // Copia pequeña de la foto para medir la luz media del piso marcado.
  const muestra = document.createElement('canvas');
  const ctxMuestra = muestra.getContext('2d', { willReadFrequently: true })!;
  let pixeles: Uint8ClampedArray | null = null;
  let mascaraPix: Uint8ClampedArray | null = null;
  const LADO_MUESTRA = 160;

  // Si no hay piso todavía, una textura de un píxel evita advertencias del navegador.
  const vacio = document.createElement('canvas');
  vacio.width = vacio.height = 1;
  subir(1, texPiso, vacio, true);
  subir(2, texMascara, vacio);

  gl.uniform1f(u('u_luz'), 0.65);
  gl.uniform1f(u('u_mostrarPiso'), 1);
  gl.uniform1f(u('u_verMascara'), 0);
  gl.uniform1f(u('u_luzMedia'), 0.5);
  gl.uniform1f(u('u_extra'), 0);

  function medirLuzMedia() {
    if (!pixeles || !esquinas) return;
    const m = invertir(cuadroAEsquinas(esquinas));
    let suma = 0;
    let n = 0;
    const W = muestra.width;
    const H = muestra.height;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const px = (x + 0.5) / W;
        const py = (y + 0.5) / H;
        const z = m[6] * px + m[7] * py + m[8];
        const uu = (m[0] * px + m[1] * py + m[2]) / z;
        const vv = (m[3] * px + m[4] * py + m[5]) / z;
        if (z <= 0 || uu < 0 || uu > 1 || vv < 0 || vv > 1) continue;
        const i = (y * W + x) * 4;
        if (mascaraPix && mascaraPix[i]! > 127) continue;
        suma += (0.2126 * pixeles[i]! + 0.7152 * pixeles[i + 1]! + 0.0722 * pixeles[i + 2]!) / 255;
        n += 1;
      }
    }
    gl.uniform1f(u('u_luzMedia'), n ? suma / n : 0.5);
  }

  function leerMascaraPequena() {
    if (!mascaraActual || !muestra.width) return;
    ctxMuestra.clearRect(0, 0, muestra.width, muestra.height);
    ctxMuestra.drawImage(mascaraActual, 0, 0, muestra.width, muestra.height);
    mascaraPix = ctxMuestra.getImageData(0, 0, muestra.width, muestra.height).data;
  }

  const lienzo: Lienzo = {
    ponerFoto(f) {
      foto = f;
      subir(0, texFoto, f);
      const escala = LADO_MUESTRA / Math.max(f.width, f.height);
      muestra.width = Math.max(1, Math.round(f.width * escala));
      muestra.height = Math.max(1, Math.round(f.height * escala));
      ctxMuestra.drawImage(f, 0, 0, muestra.width, muestra.height);
      pixeles = ctxMuestra.getImageData(0, 0, muestra.width, muestra.height).data;
      mascaraPix = null;
      medirLuzMedia();
    },
    ponerPiso(piso, extra) {
      subir(1, texPiso, piso, true);
      gl.uniform1f(u('u_extra'), extra);
    },
    maximoTextura: Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number),
    actualizarMascara(mascara) {
      mascaraActual = mascara;
      subir(2, texMascara, mascara);
      leerMascaraPequena();
      medirLuzMedia();
    },
    ponerEsquinas(e) {
      esquinas = e;
      gl.uniformMatrix3fv(u('u_fotoAPiso'), true, invertir(cuadroAEsquinas(e)));
      medirLuzMedia();
    },
    ajustes({ luz, mostrarPiso, verMascara }) {
      if (luz !== undefined) gl.uniform1f(u('u_luz'), luz);
      if (mostrarPiso !== undefined) gl.uniform1f(u('u_mostrarPiso'), mostrarPiso ? 1 : 0);
      if (verMascara !== undefined) gl.uniform1f(u('u_verMascara'), verMascara ? 1 : 0);
    },
    medir(ancho, alto) {
      if (canvas.width !== ancho || canvas.height !== alto) {
        canvas.width = ancho;
        canvas.height = alto;
      }
    },
    dibujar() {
      if (!foto || !esquinas) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    async exportar() {
      if (!foto) return null;
      const anchoAntes = canvas.width;
      const altoAntes = canvas.height;
      const maximo = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
      const escala = Math.min(1, maximo / Math.max(foto.width, foto.height));
      lienzo.ajustes({ verMascara: false });
      lienzo.medir(Math.round(foto.width * escala), Math.round(foto.height * escala));
      lienzo.dibujar();
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
      lienzo.medir(anchoAntes, altoAntes);
      lienzo.dibujar();
      return blob;
    },
  };
  return lienzo;
}
