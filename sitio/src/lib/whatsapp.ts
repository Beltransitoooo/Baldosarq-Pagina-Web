import { CONTACTO } from '../config/sitio';

/** Enlace que abre WhatsApp con un mensaje ya escrito. */
export function enlaceWhatsApp(mensaje: string, numero: string = CONTACTO.whatsappCuliacan): string {
  return `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensaje)}`;
}
