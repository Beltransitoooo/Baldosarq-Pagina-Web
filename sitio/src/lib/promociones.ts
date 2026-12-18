/**
 * Promociones con fecha de inicio y fin (src/data/promociones.json).
 *
 * No es una colección de Astro porque lo normal es que la lista esté vacía, y una
 * colección vacía genera advertencias en cada build. Se valida con el mismo zod.
 *
 * El build elige la promoción vigente; como el sitio es estático, la franja también
 * lleva su fecha de fin y el navegador la oculta sola al vencer, aunque no haya un
 * build nuevo. Así no se repite lo del Buen Fin vencido en la portada.
 */
import { z } from 'astro/zod';
import datos from '../data/promociones.json';

const fecha = z.iso.date(); // AAAA-MM-DD

const promocion = z
  .strictObject({
    texto: z.string().min(1),
    enlace: z.string().min(1).optional(),
    textoEnlace: z.string().min(1).optional(),
    /** Primer día visible. */
    inicio: fecha,
    /** Último día visible (incluido). */
    fin: fecha,
  })
  .refine((p) => p.inicio <= p.fin, 'La fecha de inicio debe ser anterior o igual a la de fin')
  .refine((p) => !p.enlace === !p.textoEnlace, 'El enlace y su texto van juntos');

export type Promocion = z.infer<typeof promocion>;

const resultado = z.array(promocion).safeParse(datos);
if (!resultado.success) {
  throw new Error(`src/data/promociones.json no es válido:\n${z.prettifyError(resultado.error)}`);
}
const promociones = resultado.data;

/** Fecha de hoy en Culiacán, como AAAA-MM-DD. */
function hoyEnCuliacan(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mazatlan' }).format(new Date());
}

/** La promoción vigente en la fecha dada, o `undefined` si no hay ninguna. */
export function promocionVigente(hoy: string = hoyEnCuliacan()): Promocion | undefined {
  return promociones.find((p) => p.inicio <= hoy && hoy <= p.fin);
}
