#!/usr/bin/env python3
"""Genera el prototipo estático de Baldosarq (HTML, CSS y JS sin frameworks).

Uso:  python3 herramientas/construir.py
Lee los datos de prototipo/_fuente/datos/ y escribe las páginas en prototipo/.
El encabezado, el pie y los componentes comunes viven aquí para no repetirlos a mano.
"""
import json
import html
from pathlib import Path
from urllib.parse import quote

RAIZ = Path(__file__).resolve().parent.parent
PROTO = RAIZ / "prototipo"
DATOS = PROTO / "_fuente" / "datos"

PRODUCTOS = json.loads((DATOS / "productos.json").read_text(encoding="utf-8"))
FORMATOS = json.loads((DATOS / "formatos.json").read_text(encoding="utf-8"))
POR_SLUG = {p["slug"]: p for p in PRODUCTOS}

WA_CULIACAN = "526674019987"
WA_MAZATLAN = "526691391661"

SUCURSALES = [
    {"id": "costera", "nombre": "Costera", "ciudad": "Culiacán",
     "direccion": "Calle Zinc (Costerita) S/N, Col. Real de Minas, C.P. 80199, Culiacán, Sin. Entre Urales Norte y Uranio.",
     "mapa": "Calle Zinc, Real de Minas, 80199 Culiacán, Sinaloa",
     "tel": "6674019987", "tel_txt": "667 401 9987", "wa": WA_CULIACAN},
    {"id": "sanalona", "nombre": "Sanalona", "ciudad": "Culiacán",
     "direccion": "Blvd. Francisco I. Madero 3950, San Juan, El Barrio, C.P. 80247, Culiacán, Sin.",
     "mapa": "Blvd. Francisco I. Madero 3950, El Barrio, 80247 Culiacán, Sinaloa",
     "tel": "6673892763", "tel_txt": "667 389 2763", "wa": WA_CULIACAN},
    {"id": "zapata", "nombre": "Zapata", "ciudad": "Culiacán",
     "direccion": "Blvd. Emiliano Zapata 4738, int. 6, Parque Canacintra, Fracc. Palma Dorada, C.P. 80150, Culiacán, Sin.",
     "mapa": "Blvd. Emiliano Zapata 4738, Palma Dorada, 80150 Culiacán, Sinaloa",
     "tel": "6691543866", "tel_txt": "669 154 3866", "wa": WA_CULIACAN},  # Pendiente: confirmar lada 669
    {"id": "mazatlan", "nombre": "Mazatlán", "ciudad": "Mazatlán",
     "direccion": "Av. Óscar Pérez Escobosa 2600, int. 4, Col. Valle del Ejido, C.P. 82134, Mazatlán, Sin.",
     "mapa": "Av. Óscar Pérez Escobosa 2600, Valle del Ejido, 82134 Mazatlán, Sinaloa",
     "tel": "6691391661", "tel_txt": "669 139 1661", "wa": WA_MAZATLAN},  # Dato de las landings del sitio; confirmar vigencia
]

CATALOGOS = [
    {"marca": "Castel", "nombre": "Catálogo Castel 2024", "logo": "2-min.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/10/Catalogo-Castel-2024.pdf", "mb": 24},
    {"marca": "Castel", "nombre": "Catálogo Castel Nacional 2024", "logo": "2-min.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/10/Catalogo-Castel-Nacional-2024.pdf", "mb": 6},
    {"marca": "Vitromex", "nombre": "Catálogo Vitromex 2023", "logo": "17-min.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/06/Catalogo-Vitromex-2023.pdf", "mb": 22},
    {"marca": "Armavico", "nombre": "Catálogo Armavico 2024", "logo": "armavico.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2024/09/CATALOGO-ARMAVICO.pdf", "mb": 8},
    {"marca": "Maximus · Versace", "nombre": "Catálogo Maximus - Versace 2024", "logo": "maximus-versace.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/10/Catalogo-Maximus-Versace-2024.pdf", "mb": 8},
    {"marca": "Kolorines", "nombre": "Catálogo Kolorines", "logo": "11-min.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/04/Catalogo-KOLORINES.pdf", "mb": 11},
    {"marca": "Real", "nombre": "Catálogo Real 2022", "logo": "14.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/05/Catalogo-REAL-2022.pdf", "mb": 11},
    {"marca": "Castel", "nombre": "Muebles, lavabos y sanitarios Castel", "logo": "2-min.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/05/Catalogo-Castel-Muebles-Lavabos-Sanitarios.pdf", "mb": 3},
    {"marca": "Castel", "nombre": "Grifería Castel", "logo": "2-min.jpg", "pdf": "https://baldosarq.com/wp-content/uploads/2023/05/Catalogo-Castel-GRIFERIA.pdf", "mb": 4},
]

LOGO_MARCA = {"Castel": "2-min.jpg", "Arko": "5-min-2-1.jpg"}

e = html.escape


# ---------------------------------------------------------------- utilidades

def wa(texto, numero=WA_CULIACAN):
    return f"https://api.whatsapp.com/send?phone={numero}&amp;text={quote(texto)}"


MEDIDAS = json.loads((PROTO / "img" / "sitio" / "medidas.json").read_text(encoding="utf-8")) \
    if (PROTO / "img" / "sitio" / "medidas.json").exists() else {}


def img(nombre, alt, r, cls="", tam="(min-width: 980px) 33vw, 100vw", grande=False, carga="lazy", extra=""):
    """Imagen con versión chica (hasta 640 px) y grande (hasta 1600 px), con sus anchos reales.

    Las imágenes nunca se amplían; si la original es chica, el srcset lleva una sola versión.
    """
    mini = f"{r}img/sitio/mini/{nombre}"
    full = f"{r}img/sitio/{nombre}"
    w, h = MEDIDAS.get(nombre, (1600, 1600))
    w_mini = round(w * min(1, 640 / max(w, h)))
    src = full if grande else mini
    c = f' class="{cls}"' if cls else ""
    srcset = f"{mini} {w_mini}w" + (f", {full} {w}w" if w > w_mini else "")
    return (f'<img{c} src="{src}" srcset="{srcset}" sizes="{tam}" width="{w}" height="{h}" '
            f'alt="{e(alt)}" loading="{carga}" decoding="async"{extra}>')


def icono(nombre):
    return f'<svg class="icono" aria-hidden="true"><use href="#i-{nombre}"/></svg>'


def boton_wa(texto_boton, mensaje, cls="boton boton--rojo", numero=WA_CULIACAN):
    return f'<a class="{cls}" href="{wa(mensaje, numero)}" target="_blank" rel="noopener">{icono("whatsapp")} {texto_boton}</a>'


def migas(r, pasos):
    items = [f'<li><a href="{r}index.html">Inicio</a></li>']
    for texto, url in pasos:
        items.append(f'<li><a href="{r}{url}">{e(texto)}</a></li>' if url else f'<li aria-current="page">{e(texto)}</li>')
    return f'<nav class="migas" aria-label="Ruta"><ol class="contenedor">{"".join(items)}</ol></nav>'


def cabecera(r, antetitulo, titulo, texto, imagen=None, botones=""):
    fondo = img(imagen, "", r, cls="cabecera__foto", tam="100vw", grande=True, carga="eager") if imagen else ""
    clase = "cabecera cabecera--foto" if imagen else "cabecera"
    return f"""
    <section class="{clase}">
      {fondo}
      <div class="contenedor cabecera__contenido">
        <p class="antetitulo">{antetitulo}</p>
        <h1>{titulo}</h1>
        <p class="cabecera__texto">{texto}</p>
        {f'<div class="cabecera__botones">{botones}</div>' if botones else ''}
      </div>
    </section>"""


def tarjeta_producto(p, r, nivel="h3"):
    amb = p["ambientes"][0] if p["ambientes"] else (p["otras"][0] if p["otras"] and "min" not in p["otras"][0] else p["tarjeta"])
    return f"""
          <li class="tarjeta-prod" data-formato="{e(p['formato'])}" data-apariencia="{e(p['apariencia'])}" data-acabado="{e(p['acabado_corto'])}">
            <a href="{r}pisos/{p['slug']}.html">
              <span class="tarjeta-prod__fotos">
                {img(amb, f"Ambiente con piso {p['nombre']}", r, cls="tarjeta-prod__amb", tam="(min-width: 980px) 25vw, 50vw")}
                {img(p['tarjeta'], f"Pieza {p['nombre']}", r, cls="tarjeta-prod__pieza", tam="(min-width: 980px) 25vw, 50vw")}
              </span>
              <span class="tarjeta-prod__marca">{e(p['marca'])}</span>
              <{nivel} class="tarjeta-prod__nombre">{e(p['nombre'])}</{nivel}>
              <span class="tarjeta-prod__datos">{e(p['formato'])} · {e(p['acabado_corto'])}</span>
            </a>
          </li>"""


# ---------------------------------------------------------------- plantilla

MENU = [
    ("productos", "Productos", "productos.html", [
        ("Pisos y azulejos", "pisos-y-azulejos.html"),
        ("Muebles de baño", "muebles-de-bano.html"),
        ("Grifería", "griferia.html"),
    ]),
    ("inspiracion", "Inspiración", "inspiracion.html", None),
    ("visualizador", "Visualizador", "visualizador.html", None),
    ("servicios", "Servicios", "servicios.html", None),
    ("catalogos", "Catálogos", "catalogos.html", None),
    ("sucursales", "Sucursales", "sucursales.html", None),
]


def menu_html(r, activo):
    items = []
    for clave, texto, url, sub in MENU:
        actual = ' aria-current="page"' if clave == activo else ""
        if sub:
            subitems = "".join(f'<li><a href="{r}{u}">{t}</a></li>' for t, u in sub)
            items.append(f'''<li class="menu__grupo">
            <a href="{r}{url}"{actual}>{texto}</a>
            <ul class="submenu">{subitems}</ul>
          </li>''')
        else:
            items.append(f'<li><a href="{r}{url}"{actual}>{texto}</a></li>')
    return "\n          ".join(items)


SPRITE = """
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="i-whatsapp" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z"/></symbol>
    <symbol id="i-tel" viewBox="0 0 24 24"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1Z"/></symbol>
    <symbol id="i-mapa" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></symbol>
    <symbol id="i-descarga" viewBox="0 0 24 24"><path fill="currentColor" d="M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3V3ZM4 18h16v2H4z"/></symbol>
    <symbol id="i-flecha" viewBox="0 0 24 24"><path fill="currentColor" d="M13.2 5.3 19.9 12l-6.7 6.7-1.4-1.4 4.3-4.3H4v-2h12.1l-4.3-4.3z"/></symbol>
    <symbol id="i-instagram" viewBox="0 0 24 24"><path fill="currentColor" d="M12 7.3A4.7 4.7 0 1 0 16.7 12 4.7 4.7 0 0 0 12 7.3Zm0 7.7a3 3 0 1 1 3-3 3 3 0 0 1-3 3Zm6-7.9a1.1 1.1 0 1 1-1.1-1.1A1.1 1.1 0 0 1 18 7.1ZM21 7a5.4 5.4 0 0 0-1.5-3.8A5.4 5.4 0 0 0 15.7 1.7C14.2 1.6 9.8 1.6 8.3 1.7A5.4 5.4 0 0 0 4.5 3.2 5.4 5.4 0 0 0 3 7c-.1 1.5-.1 5.9 0 7.4a5.4 5.4 0 0 0 1.5 3.8 5.4 5.4 0 0 0 3.8 1.5c1.5.1 5.9.1 7.4 0a5.4 5.4 0 0 0 3.8-1.5 5.4 5.4 0 0 0 1.5-3.8c.1-1.5.1-5.9 0-7.4Zm-2 9.1a3 3 0 0 1-1.7 1.7c-1.2.5-4 .4-5.3.4s-4.1.1-5.3-.4a3 3 0 0 1-1.7-1.7c-.5-1.2-.4-4-.4-5.3s-.1-4.1.4-5.3a3 3 0 0 1 1.7-1.7C8 3.3 10.7 3.4 12 3.4s4.1-.1 5.3.4a3 3 0 0 1 1.7 1.7c.5 1.2.4 4 .4 5.3s.1 4.1-.4 5.3Z"/></symbol>
    <symbol id="i-facebook" viewBox="0 0 24 24"><path fill="currentColor" d="M14 8V6.2c0-.8.5-1.2 1.2-1.2H17V2h-2.6C11.6 2 11 4 11 5.6V8H9v3h2v11h3V11h2.6L17 8Z"/></symbol>
  </svg>"""


def pagina(nombre_archivo, titulo, descripcion, cuerpo, activo="", r="", cta_fijo=True, scripts=()):
    titulo_completo = f"{titulo} · Baldosarq" if titulo else "Pisos y recubrimientos en Culiacán, Sinaloa · Baldosarq"
    cta = f"""
  <div class="cta-fijo" data-cta-fijo>
    <a class="cta-fijo__whatsapp" href="{wa('Hola, quiero información sobre sus productos')}" target="_blank" rel="noopener">{icono('whatsapp')}<span>Cotizar por WhatsApp</span></a>
    <a class="cta-fijo__llamar" href="tel:+526674019987">{icono('tel')}<span>Llamar</span></a>
  </div>""" if cta_fijo else ""
    doc = f"""<!DOCTYPE html>
<html lang="es-MX">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(titulo_completo)}</title>
  <meta name="description" content="{e(descripcion)}">
  <meta name="theme-color" content="#f5cf3a">
  <meta name="robots" content="noindex, nofollow">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='3' y='3' width='26' height='26' fill='none' stroke='%231c1b19' stroke-width='4'/%3E%3Crect x='15' y='13' width='10' height='12' fill='%23ef6a1f'/%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Urbanist:wght@500;600;700;800&family=Open+Sans:wght@400;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{r}css/estilos.css">
</head>
<body>
  <!-- Generado por herramientas/construir.py: edita la fuente, no este archivo. -->
  <a class="saltar" href="#contenido">Saltar al contenido</a>
  <div class="aviso-prototipo" role="note">
    <p><strong>Prototipo de propuesta de rediseño.</strong> No es el sitio oficial de Baldosarq. Las imágenes son de prueba, externas y propiedad de su titular; se usan solo para presentación visual temporal. <a href="https://baldosarq.com/" target="_blank" rel="noopener">Ir al sitio oficial</a></p>
  </div>

  <div class="promo" hidden data-fin="">
    <p class="contenedor">Promoción vigente — <strong>texto por confirmar con el cliente</strong></p>
  </div>

  <header class="encabezado">
    <div class="contenedor encabezado__fila">
      <a class="marca" href="{r}index.html" aria-label="Baldosarq, inicio">
        <span class="marca__icono" aria-hidden="true"></span>
        <span class="marca__texto">Baldosarq <small>Pisos y recubrimientos</small></span>
      </a>
      <button class="menu-boton" type="button" aria-expanded="false" aria-controls="menu">
        <span class="visualmente-oculto">Abrir menú</span>
        <span class="menu-boton__barras" aria-hidden="true"></span>
      </button>
      <nav id="menu" class="menu" aria-label="Principal">
        <ul>
          {menu_html(r, activo)}
        </ul>
        <div class="menu__acciones">
          <a class="boton boton--rojo" href="{r}cotizar.html">Cotizar</a>
        </div>
      </nav>
    </div>
  </header>

  <main id="contenido">
{cuerpo}
  </main>

  <footer class="pie">
    <div class="contenedor pie__rejilla">
      <div class="pie__marca-bloque">
        <p class="pie__marca">Baldosarq</p>
        <p>Pisos, azulejos, muebles de baño y grifería. Asesoría, diseño en 3D e instalación en Culiacán y Mazatlán.</p>
        <div class="pie__redes">
          <a href="https://www.instagram.com/baldosarq/" target="_blank" rel="noopener" aria-label="Instagram de Baldosarq">{icono('instagram')}</a>
          <a href="https://www.facebook.com/Baldosarq/" target="_blank" rel="noopener" aria-label="Facebook de Baldosarq">{icono('facebook')}</a>
        </div>
      </div>
      <nav aria-label="Productos">
        <p class="pie__titulo">Productos</p>
        <ul>
          <li><a href="{r}pisos-y-azulejos.html">Pisos y azulejos</a></li>
          <li><a href="{r}muebles-de-bano.html">Muebles de baño</a></li>
          <li><a href="{r}griferia.html">Grifería</a></li>
          <li><a href="{r}catalogos.html">Catálogos</a></li>
        </ul>
      </nav>
      <nav aria-label="Baldosarq">
        <p class="pie__titulo">Baldosarq</p>
        <ul>
          <li><a href="{r}servicios.html">Servicios</a></li>
          <li><a href="{r}inspiracion.html">Inspiración</a></li>
          <li><a href="{r}visualizador.html">Visualizador</a></li>
          <li><a href="{r}sucursales.html">Sucursales</a></li>
        </ul>
      </nav>
      <div>
        <p class="pie__titulo">Contacto</p>
        <ul>
          <li><a href="{wa('Hola, quiero información')}" target="_blank" rel="noopener">WhatsApp 667 401 9987</a></li>
          <li><a href="tel:+526674019987">Llamar a Costera</a></li>
          <li><a href="{r}cotizar.html">Solicitar cotización</a></li>
        </ul>
      </div>
      <p class="pie__legal">Prototipo de propuesta de rediseño (<span id="anio">2026</span>). No es el sitio oficial de Baldosarq: <a href="https://baldosarq.com/" target="_blank" rel="noopener">baldosarq.com</a>. Marcas, logotipos, textos e imágenes pertenecen a sus titulares y se usan solo como referencia visual temporal. · <a href="{r}aviso-de-privacidad.html">Aviso de privacidad</a></p>
    </div>
  </footer>
{cta}

  <dialog class="galeria" aria-labelledby="galeria-titulo">
    <div class="galeria__barra">
      <p id="galeria-titulo" class="galeria__titulo"></p>
      <p class="galeria__contador" aria-live="polite"></p>
      <button type="button" class="galeria__boton" data-accion="cerrar" aria-label="Cerrar">✕</button>
    </div>
    <div class="galeria__lienzo">
      <button type="button" class="galeria__boton galeria__nav" data-accion="anterior" aria-label="Anterior">‹</button>
      <div class="galeria__marco"><img class="galeria__imagen" alt=""></div>
      <button type="button" class="galeria__boton galeria__nav" data-accion="siguiente" aria-label="Siguiente">›</button>
    </div>
    <p class="galeria__ayuda">Toca la imagen para acercar. Desliza o usa las flechas para cambiar.</p>
  </dialog>
{SPRITE}
  <script src="{r}js/main.js" defer></script>
{"".join(f'  <script src="{r}{js}" defer></script>\n' for js in scripts)}</body>
</html>
"""
    destino = PROTO / nombre_archivo
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(doc, encoding="utf-8")
    return destino


def foto_galeria(nombre, titulo, grupo, r, cls="", tam="(min-width: 980px) 33vw, 50vw", extra_html=""):
    """Botón con foto que abre la galería con zoom."""
    return (f'<button type="button" class="foto-galeria {cls}" data-galeria="{grupo}" '
            f'data-src="{r}img/sitio/{nombre}" data-titulo="{e(titulo)}" aria-label="Ampliar: {e(titulo)}">'
            f'{img(nombre, titulo, r, tam=tam)}{extra_html}</button>')


def bloque_asesoria(r, titulo="¿Necesitas ayuda para elegir?", texto="Mándanos las medidas de tu espacio y te ayudamos a cotizar."):
    return f"""
    <section class="cta-final">
      <div data-aparecer class="contenedor cta-final__caja">
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <div class="cta-final__botones">
          <a class="boton boton--rojo boton--grande" href="{r}cotizar.html">Solicitar cotización</a>
          {boton_wa('Escríbenos por WhatsApp', 'Hola, quiero asesoría para mi proyecto', cls='boton boton--claro boton--grande')}
        </div>
      </div>
    </section>"""


# ---------------------------------------------------------------- páginas

def p_inicio():
    r = ""
    destacados = [POR_SLUG[s] for s in ["carrara-polaris", "amani", "tivoli", "fresno", "frankfurt-grey", "marmo", "dom-white", "toreo-antracita"]]
    marcas = [("Castel", "2-min.jpg"), ("Vitromex", "17-min.jpg"), ("Arko", "5-min-2-1.jpg"), ("Armavico", "armavico.jpg"),
              ("Maximus · Versace", "maximus-versace.jpg"), ("Real", "14.jpg"), ("Kolorines", "11-min.jpg")]
    ambientes = [
        ("ambiente-amani-white-60x120.jpg", "Sala y comedor", "Amani"),
        ("ambiente-myst-black-60x60-1.jpg", "Cocina", "Myst Black"),
        ("banera-1-min.jpg", "Baño", "Muebles de baño"),
        ("ambiente-fresno-cherry-22.5x60.jpg", "Recámara", "Fresno Cherry"),
        ("ambiente-tanger-roble-22.5x60.jpg", "Exterior y terraza", "Tanger Roble"),
        ("ambiente-brina-white-satin-60x60-1.jpg", "Negocios", "Brina"),
    ]
    amb_html = "".join(
        f'<li class="ambiente{" ambiente--grande" if i == 0 else ""}">'
        + foto_galeria(f, f"{esp} · {mod}", "ambientes-inicio", r, tam="(min-width: 980px) 40vw, 50vw",
                       extra_html=f'<span class="ambiente__nombre">{esp}</span>')
        + "</li>" for i, (f, esp, mod) in enumerate(ambientes))
    cuerpo = f"""
    <section class="hero">
      <div class="hero__foto">
        {img("porcelanato-60x120-marmolizado-carrara-polaris-ambiente.jpg", "Sala y cocina con piso Carrara Polaris de Castel", r, tam="(min-width: 980px) 50vw, 100vw", grande=True, carga="eager", extra=' fetchpriority="high"')}
        <span class="hero__pie">Carrara Polaris · 60 × 120 cm</span>
      </div>
      <div class="contenedor hero__contenido">
        <p class="antetitulo">De la fábrica a tu obra</p>
        <h1>Pisos que transforman tu casa, a precio de fábrica</h1>
        <p class="hero__texto">Porcelanatos, muebles de baño y grifería en Culiacán y Mazatlán. Te asesoramos, diseñamos tu espacio en 3D y lo instalamos.</p>
        <div class="hero__botones">
          <a class="boton boton--rojo boton--grande" href="cotizar.html">Cotizar mi proyecto</a>
          <a class="boton boton--claro boton--grande" href="pisos-y-azulejos.html">Ver pisos</a>
        </div>
      </div>
    </section>

    <section class="confianza" aria-label="Por qué Baldosarq">
      <ul class="contenedor confianza__lista" data-aparecer-grupo>
        <li><strong>4 sucursales</strong><span>Culiacán y Mazatlán</span></li>
        <li><strong>Diseño en 3D</strong><span>antes de instalar</span></li>
        <li><strong>Instalación</strong><span>con profesionales</span></li>
        <li><strong>7 marcas</strong><span>Castel, Vitromex, Arko y más</span></li>
      </ul>
    </section>

    <section class="seccion" aria-labelledby="t-categorias">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado">
          <p class="antetitulo">Productos</p>
          <h2 id="t-categorias">¿Qué estás buscando?</h2>
        </header>
        <ul class="categorias" data-aparecer-grupo>
          <li><a class="categoria" href="pisos-y-azulejos.html">{img("ambiente-dom-white-brillo-60x60-1.jpg", "", r, cls="categoria__foto", tam="(min-width: 980px) 25vw, 30vw")}<span class="categoria__nombre">Pisos y azulejos</span><span class="categoria__detalle">Porcelanato para interior y exterior</span></a></li>
          <li><a class="categoria" href="muebles-de-bano.html">{img("lavabo-2-min.jpg", "", r, cls="categoria__foto", tam="(min-width: 980px) 25vw, 30vw")}<span class="categoria__nombre">Muebles de baño</span><span class="categoria__detalle">Lavabos, sanitarios y tinas</span></a></li>
          <li><a class="categoria" href="griferia.html">{img("monomando-1-min.jpg", "", r, cls="categoria__foto", tam="(min-width: 980px) 25vw, 30vw")}<span class="categoria__nombre">Grifería</span><span class="categoria__detalle">Llaves, regaderas y accesorios</span></a></li>
          <li><a class="categoria" href="catalogos.html">{img("i.jpg", "", r, cls="categoria__foto", tam="(min-width: 980px) 25vw, 30vw")}<span class="categoria__nombre">Catálogos</span><span class="categoria__detalle">9 catálogos de 7 marcas</span></a></li>
        </ul>
      </div>
    </section>

    <section class="seccion seccion--crema" aria-labelledby="t-destacados">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado seccion__encabezado--fila">
          <div>
            <p class="antetitulo">Pisos y azulejos</p>
            <h2 id="t-destacados">Modelos destacados</h2>
          </div>
          <a class="enlace-flecha" href="pisos-y-azulejos.html">Ver los 19 modelos {icono('flecha')}</a>
        </header>
        <ul class="rejilla-prod" data-aparecer-grupo>{''.join(tarjeta_producto(p, r) for p in destacados)}
        </ul>
      </div>
    </section>

    <section class="seccion" aria-labelledby="t-ambientes">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado seccion__encabezado--fila">
          <div>
            <p class="antetitulo">Inspiración</p>
            <h2 id="t-ambientes">Ideas para cada espacio</h2>
          </div>
          <a class="enlace-flecha" href="inspiracion.html">Ver la galería completa {icono('flecha')}</a>
        </header>
        <ul class="ambientes" data-aparecer-grupo>{amb_html}</ul>
      </div>
    </section>

    <section class="seccion seccion--oscura" aria-labelledby="t-servicios">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado">
          <p class="antetitulo">Servicio integral</p>
          <h2 id="t-servicios">Te acompañamos de principio a fin</h2>
        </header>
        <ol class="pasos pasos--foto" data-aparecer-grupo>
          <li>
            {img("ventas-baldosarq.jpg", "Asesor de Baldosarq con muestras de piso", r, cls="pasos__foto", tam="(min-width: 980px) 33vw, 100vw")}
            <span class="pasos__numero" aria-hidden="true">1</span>
            <h3>Asesoría</h3>
            <p>Te ayudamos a elegir según el tamaño, la luz, los colores y el uso de tu espacio.</p>
          </li>
          <li>
            {img("diseno-baldosarq.jpg", "Render 3D de un espacio con piso Baldosarq", r, cls="pasos__foto", tam="(min-width: 980px) 33vw, 100vw")}
            <span class="pasos__numero" aria-hidden="true">2</span>
            <h3>Diseño en 3D</h3>
            <p>Hacemos un render para que veas cómo quedará antes de comprar e instalar.</p>
          </li>
          <li>
            {img("instalaciones-profesionales-baldosarq.jpg", "Instalador colocando piso", r, cls="pasos__foto", tam="(min-width: 980px) 33vw, 100vw")}
            <span class="pasos__numero" aria-hidden="true">3</span>
            <h3>Instalación</h3>
            <p>Instaladores capacitados, trabajo limpio y en los tiempos acordados.</p>
          </li>
        </ol>
        <a class="boton boton--amarillo boton--grande" href="servicios.html">Conocer los servicios</a>
      </div>
    </section>

    <section class="seccion seccion--crema" aria-labelledby="t-visualizador">
      <div class="contenedor promo-viz" data-aparecer>
        <div class="promo-viz__texto">
          <p class="antetitulo">Nuevo</p>
          <h2 id="t-visualizador">Prueba los pisos en una sala</h2>
          <p>Elige entre los 19 modelos del catálogo y mira cómo cambia el espacio. Cuando te decidas, te hacemos el render 3D con tus medidas.</p>
          <a class="boton boton--rojo boton--grande" href="visualizador.html">Abrir el visualizador</a>
        </div>
        <a class="promo-viz__foto" href="visualizador.html" tabindex="-1" aria-hidden="true">
          {img("ambiente-tivoli-mt-60x120.jpg", "", r, tam="(min-width: 980px) 50vw, 100vw")}
        </a>
      </div>
    </section>

    <section class="marcas" aria-labelledby="t-marcas">
      <div class="contenedor">
        <h2 id="t-marcas" class="marcas__titulo">Marcas que distribuimos</h2>
        <ul class="marcas__lista" data-aparecer-grupo>
          {''.join(f'<li>{img(f, m, r, tam="160px")}</li>' for m, f in marcas)}
        </ul>
        <p class="marcas__nota">Logotipos propiedad de cada marca; se muestran solo como referencia visual temporal.</p>
      </div>
    </section>

    <section class="seccion" aria-labelledby="t-sucursales">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado seccion__encabezado--fila">
          <div>
            <p class="antetitulo">Visítanos</p>
            <h2 id="t-sucursales">Sucursales</h2>
          </div>
          <a class="enlace-flecha" href="sucursales.html">Ver mapas {icono('flecha')}</a>
        </header>
        <ul class="sucursales" data-aparecer-grupo>{''.join(tarjeta_sucursal(s, mapa=False) for s in SUCURSALES)}</ul>
      </div>
    </section>
{bloque_asesoria(r, "¿Tienes un proyecto en mente?")}"""
    pagina("index.html", "", "Pisos de porcelanato, muebles de baño y grifería a precio de fábrica en Culiacán y Mazatlán. Asesoría, diseño 3D e instalación.", cuerpo, activo="inicio")


def tarjeta_sucursal(s, mapa=True):
    url_mapa = f"https://www.google.com/maps/search/?api=1&amp;query={quote(s['mapa'])}"
    iframe = (f'<iframe class="sucursal__mapa" title="Mapa de la sucursal {s["nombre"]}" loading="lazy" '
              f'referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q={quote(s["mapa"])}&amp;z=15&amp;output=embed"></iframe>') if mapa else ""
    return f"""
          <li class="sucursal" id="{s['id']}">
            {iframe}
            <div class="sucursal__cuerpo">
              <p class="sucursal__ciudad">{s['ciudad']}</p>
              <h3>{s['nombre']}</h3>
              <p class="sucursal__dir">{s['direccion']}</p>
              <div class="sucursal__acciones">
                <a class="boton boton--claro" href="tel:+52{s['tel']}">{icono('tel')} {s['tel_txt']}</a>
                <a class="boton boton--contorno-oscuro" href="{url_mapa}" target="_blank" rel="noopener">{icono('mapa')} Cómo llegar</a>
              </div>
            </div>
          </li>"""


def p_productos():
    r = ""
    cats = [
        ("pisos-y-azulejos.html", "Pisos y azulejos", "19 modelos de Castel y Arko en formatos de 22.5 × 60 a 60 × 120 cm, con apariencia de mármol, piedra, cemento y madera.", "ambiente-northstone-black-60x120-1.jpg"),
        ("muebles-de-bano.html", "Muebles de baño", "Lavabos, sanitarios y tinas para espacios nuevos o remodelaciones, con diseño previo de tu baño.", "banera-2-min.jpg"),
        ("griferia.html", "Grifería", "Llaves, mezcladoras, regaderas y accesorios, incluida grifería de bajo consumo.", "mezcladoras-2-min.jpg"),
    ]
    tarjetas = "".join(f"""
          <li class="cat-grande">
            <a href="{u}">
              {img(f, "", r, cls="cat-grande__foto", tam="(min-width: 980px) 33vw, 100vw")}
              <span class="cat-grande__cuerpo">
                <span class="cat-grande__nombre">{t}</span>
                <span class="cat-grande__texto">{d}</span>
                <span class="enlace-flecha">Ver {t.lower()} {icono('flecha')}</span>
              </span>
            </a>
          </li>""" for u, t, d, f in cats)
    cuerpo = migas(r, [("Productos", None)]) + cabecera(r, "Productos", "Todo para tu piso, baño y cocina",
        "Pisos, azulejos, muebles de baño y grifería de marcas reconocidas, con asesoría para elegir lo que mejor va con tu espacio.",
        "pisos-y-azulejos-6-min.jpg") + f"""
    <section class="seccion">
      <div class="contenedor">
        <ul class="cats-grandes" data-aparecer-grupo>{tarjetas}
        </ul>
      </div>
    </section>

    <section class="seccion seccion--crema">
      <div class="contenedor dos-columnas" data-aparecer>
        <div>
          <p class="antetitulo">Diseño en 3D</p>
          <h2 class="titulo-seccion">Crea tu espacio ideal con nosotros</h2>
          <p class="texto-largo">En Baldosarq queremos que tomes una decisión informada y que estés 100% satisfecho con tu compra. Por eso ofrecemos un servicio de diseño en 3D para que veas cómo quedará tu espacio con nuestros productos instalados, antes de invertir.</p>
          <p class="texto-largo">Nuestro equipo de expertos estará a tu disposición para resolver cualquier duda durante el proceso.</p>
          <a class="boton boton--rojo boton--grande" href="servicios.html#diseno">Conocer el servicio de diseño</a>
        </div>
        <div class="dos-fotos">
          {foto_galeria("pisos-y-azulejos-3-min.jpg", "Proyecto con piso Baldosarq", "productos", r, tam="(min-width: 980px) 25vw, 50vw")}
          {foto_galeria("disenos-baldosarq.jpg", "Diseño de espacios en Baldosarq", "productos", r, tam="(min-width: 980px) 25vw, 50vw")}
        </div>
      </div>
    </section>
{bloque_asesoria(r)}"""
    pagina("productos.html", "Productos", "Pisos, azulejos, muebles de baño y grifería en Culiacán y Mazatlán.", cuerpo, activo="productos")


def p_pisos():
    r = ""
    def opciones(clave, orden=None):
        vals = sorted({p[clave] for p in PRODUCTOS}, key=orden)
        return "".join(f'<option value="{e(v)}">{e(v)}</option>' for v in vals)
    area = lambda f: float(f.split("×")[0]) * float(f.split("×")[1].replace("cm", ""))
    formatos = "".join(
        f'<li data-formato="{f["formato"]}">'
        + foto_galeria(m['img'], f"{m['nombre']} · {f['formato']}", "formatos", r, tam="(min-width: 980px) 20vw, 45vw",
                       extra_html=f'<span class="formato__nombre">{e(m["nombre"])} <small>{f["formato"].replace(" cm", "")}</small></span>')
        + '</li>' for f in FORMATOS for m in f['modelos'])
    chips = '<li><button type="button" class="chip activo" data-filtro-formato="">Todos</button></li>' + "".join(
        f'<li><button type="button" class="chip" data-filtro-formato="{f["formato"]}">{f["formato"].replace(" cm", "")}</button></li>' for f in FORMATOS)
    cuerpo = migas(r, [("Productos", "productos.html"), ("Pisos y azulejos", None)]) + cabecera(r, "Pisos y azulejos",
        "Pisos y azulejos para cada estilo",
        "Porcelanatos de alta calidad, diseños actuales y materiales duraderos para interior y exterior.",
        "ambiente-marmo-royal-black-60x120-1.jpg",
        boton_wa("Preguntar por WhatsApp", "Hola, quiero información sobre pisos y azulejos")) + f"""
    <section class="seccion" aria-labelledby="t-catalogo">
      <div class="contenedor">
        <header class="seccion__encabezado seccion__encabezado--fila">
          <div>
            <p class="antetitulo">Catálogo</p>
            <h2 id="t-catalogo">Modelos en exhibición</h2>
          </div>
          <p class="contador" aria-live="polite"><strong data-contador>{len(PRODUCTOS)}</strong> modelos</p>
        </header>

        <form class="filtros" aria-label="Filtrar modelos">
          <label>Formato
            <select name="formato"><option value="">Todos</option>{opciones('formato', area)}</select>
          </label>
          <label>Apariencia
            <select name="apariencia"><option value="">Todas</option>{opciones('apariencia')}</select>
          </label>
          <label>Acabado
            <select name="acabado"><option value="">Todos</option>{opciones('acabado_corto')}</select>
          </label>
          <button type="reset" class="boton boton--contorno-oscuro">Limpiar</button>
        </form>

        <ul class="rejilla-prod" data-filtrable>{''.join(tarjeta_producto(p, r) for p in PRODUCTOS)}
        </ul>
        <p class="sin-resultados" hidden>No hay modelos con esa combinación. <button type="button" class="enlace-boton" data-limpiar>Ver todos</button></p>
      </div>
    </section>

    <section class="seccion seccion--crema" aria-labelledby="t-formatos">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado">
          <p class="antetitulo">Más opciones</p>
          <h2 id="t-formatos">Explora por formato</h2>
          <p>Además de los modelos en exhibición, manejamos {sum(len(f['modelos']) for f in FORMATOS)} líneas más en formatos desde 10 × 20 hasta 120 × 240 cm. Pregunta por disponibilidad en tu sucursal.</p>
        </header>
        <ul class="chips" aria-label="Filtrar por formato">{chips}</ul>
        <ul class="formatos-rejilla">{formatos}
        </ul>
      </div>
    </section>
{bloque_asesoria(r, "¿No encuentras lo que buscas?", "Tenemos más modelos en tienda y en catálogo. Dinos qué necesitas y te ayudamos a encontrarlo.")}"""
    pagina("pisos-y-azulejos.html", "Pisos y azulejos", "19 modelos de porcelanato Castel y Arko, y más líneas por formato. Mármol, piedra, cemento y madera.", cuerpo, activo="productos")


def p_producto(p):
    r = "../"
    fotos = p["ambientes"] + [o for o in p["otras"] if "min" not in o] + p["piezas"] + ([p["textura_img"]] if p["textura_img"] else [])
    principal = fotos[0]
    miniaturas = "".join(f"""
            <li><button type="button" class="ficha__mini{' activa' if i == 0 else ''}" data-foto="{r}img/sitio/{f}" aria-label="Ver foto {i + 1} de {len(fotos)}">{img(f, '', r, tam='96px')}</button></li>""" for i, f in enumerate(fotos))
    galeria_oculta = "".join(f'<button type="button" hidden data-galeria="ficha" data-src="{r}img/sitio/{f}" data-titulo="{e(p["nombre"])} · foto {i + 1}"></button>' for i, f in enumerate(fotos))
    specs = [("Marca", p["marca"]), ("Formato", p["formato"]), ("Rectificado", p["rectificado"]), ("Acabado", p["acabado"]),
             ("Color", p["color"]), ("Apariencia", p["apariencia"]), ("Textura", p["textura"]), ("Uso", p["uso"])]
    tabla = "".join(f"<tr><th scope='row'>{k}</th><td>{e(v)}</td></tr>" for k, v in specs if v)
    relacionados = [x for x in PRODUCTOS if x["slug"] != p["slug"] and x["apariencia"] == p["apariencia"]][:4]
    if len(relacionados) < 4:
        relacionados += [x for x in PRODUCTOS if x["slug"] != p["slug"] and x not in relacionados and x["formato"] == p["formato"]][:4 - len(relacionados)]
    descargas = ""
    if p["catalogo_pdf"] or p["textura3d_zip"]:
        descargas = '<ul class="ficha__descargas">'
        if p["catalogo_pdf"]:
            descargas += f'<li><a href="{p["catalogo_pdf"]}" target="_blank" rel="noopener">{icono("descarga")} Catálogo de la marca (PDF)</a></li>'
        if p["textura3d_zip"]:
            descargas += f'<li><a href="{p["textura3d_zip"]}" target="_blank" rel="noopener">{icono("descarga")} Textura 3D para render (ZIP)</a><span>Para arquitectos y diseñadores</span></li>'
        descargas += "</ul>"
    logo = LOGO_MARCA.get(p["marca"])
    cuerpo = migas(r, [("Productos", "productos.html"), ("Pisos y azulejos", "pisos-y-azulejos.html"), (p["nombre"], None)]) + f"""
    <section class="seccion ficha">
      <div class="contenedor ficha__rejilla">
        <div class="ficha__galeria">
          <button type="button" class="ficha__principal" data-abrir-ficha aria-label="Ampliar foto">
            {img(principal, f"{p['nombre']} instalado", r, tam="(min-width: 980px) 55vw, 100vw", grande=True, carga="eager", extra=' data-foto-principal')}
            <span class="ficha__zoom" aria-hidden="true">+</span>
          </button>
          <ul class="ficha__minis">{miniaturas}
          </ul>
          {galeria_oculta}
        </div>
        <div class="ficha__info">
          {img(logo, p['marca'], r, cls='ficha__logo', tam='120px') if logo else f'<p class="ficha__marca">{p["marca"]}</p>'}
          <h1>{e(p['nombre'])}</h1>
          <ul class="ficha__chips">
            <li>{e(p['formato'])}</li><li>{e(p['acabado_corto'])}</li><li>{e(p['apariencia'])}</li>
          </ul>
          <div class="ficha__acciones">
            <a class="boton boton--rojo boton--grande" href="{r}cotizar.html?modelo={p['slug']}">Cotizar este modelo</a>
            {boton_wa('Preguntar por WhatsApp', f"Hola, me interesa el piso {p['marca']} {p['nombre']} ({p['formato']}). ¿Tienen disponibilidad?", cls='boton boton--claro boton--grande')}
          </div>
          <a class="enlace-flecha" href="{r}visualizador.html?modelo={p['slug']}">Verlo en el visualizador {icono('flecha')}</a>
          <h2 class="ficha__subtitulo">Especificaciones</h2>
          <table class="ficha__tabla"><tbody>{tabla}</tbody></table>
          {descargas}
        </div>
      </div>
    </section>

    <section class="seccion seccion--crema" aria-labelledby="t-relacionados">
      <div class="contenedor">
        <header class="seccion__encabezado"><h2 id="t-relacionados">También te puede gustar</h2></header>
        <ul class="rejilla-prod">{''.join(tarjeta_producto(x, r) for x in relacionados)}
        </ul>
      </div>
    </section>
{bloque_asesoria(r, f"¿Te gustó {p['nombre']}?", "Dinos cuántos metros necesitas y te preparamos la cotización con o sin instalación.")}"""
    pagina(f"pisos/{p['slug']}.html", f"{p['nombre']} · {p['marca']} {p['formato']}",
           f"Piso {p['marca']} {p['nombre']}, {p['formato']}, acabado {p['acabado'].lower()}, apariencia {p['apariencia'].lower()}. Cotiza en Baldosarq.",
           cuerpo, activo="productos", r=r)


def p_categoria(nombre_archivo, titulo_pag, desc, migas_txt, ante, h1, intro, hero, catalogo, bloques, galeria, cruzado):
    r = ""
    filas = ""
    for i, (h2, texto, foto) in enumerate(bloques):
        filas += f"""
    <section class="seccion{' seccion--crema' if i % 2 else ''}">
      <div class="contenedor dos-columnas{' dos-columnas--invertida' if i % 2 else ''}" data-aparecer>
        <div>
          <h2 class="titulo-seccion">{h2}</h2>
          {''.join(f'<p class="texto-largo">{t}</p>' for t in texto)}
        </div>
        {foto_galeria(foto, h2, nombre_archivo, r, cls="foto-galeria--alta", tam="(min-width: 980px) 50vw, 100vw")}
      </div>
    </section>"""
    gal = "".join(f"<li>{foto_galeria(f, t, nombre_archivo, r, tam='(min-width: 980px) 25vw, 50vw')}</li>" for f, t in galeria)
    cuerpo = migas(r, [("Productos", "productos.html"), (migas_txt, None)]) + cabecera(r, ante, h1, intro, hero,
        f'<a class="boton boton--amarillo" href="{catalogo}" target="_blank" rel="noopener">{icono("descarga")} Ver catálogo (PDF)</a>'
        + boton_wa("Preguntar por WhatsApp", f"Hola, quiero información sobre {migas_txt.lower()}", cls="boton boton--claro")) + filas + f"""
    <section class="seccion">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado"><p class="antetitulo">Galería</p><h2>Ideas para tu baño</h2></header>
        <ul class="galeria-rejilla" data-aparecer-grupo>{gal}</ul>
      </div>
    </section>

    <section class="seccion seccion--crema">
      <div class="contenedor cruzado" data-aparecer>
        {img(cruzado[3], "", r, cls="cruzado__foto", tam="(min-width: 980px) 40vw, 100vw")}
        <div>
          <p class="antetitulo">Complementa tu baño</p>
          <h2 class="titulo-seccion">{cruzado[0]}</h2>
          <p class="texto-largo">{cruzado[1]}</p>
          <a class="boton boton--rojo" href="{cruzado[2]}">Ver {cruzado[0].lower()}</a>
        </div>
      </div>
    </section>
{bloque_asesoria(r)}"""
    pagina(nombre_archivo, titulo_pag, desc, cuerpo, activo="productos")


def p_muebles():
    p_categoria(
        "muebles-de-bano.html", "Muebles de baño", "Lavabos, sanitarios y tinas en Culiacán y Mazatlán, con asesoría y diseño de tu baño.",
        "Muebles de baño", "Muebles de baño", "Muebles de baño que sorprenden",
        "Renueva el estilo de tu baño con modelos modernos y funcionales de lavabos, sanitarios y tinas.",
        "banera-2-min.jpg", "https://baldosarq.com/wp-content/uploads/2023/05/Catalogo-Castel-Muebles-Lavabos-Sanitarios.pdf",
        [
            ("Soluciones para espacios pequeños", ["Crea una sensación de amplitud en tu baño y dale un cambio de imagen al espacio más personal de tu hogar."], "lavabo-2-min.jpg"),
            ("Despídete de los problemas de funcionalidad", ["Convierte tu baño en un espacio cómodo y funcional con lo último en diseño. ¡Disfruta un baño a tu medida cada día!"], "sanitario-4-min.jpg"),
            ("Descubre cómo lucirá tu baño antes de instalarlo", [
                "Ofrecemos asesoría integral en diseño: mira cómo se verán tus muebles de baño antes de la instalación y prueba combinaciones con nuestros recubrimientos.",
                "Atendemos espacios nuevos y remodelaciones, y también apoyamos a profesionales de la construcción en sus proyectos."], "sanitario-2-min.jpg"),
        ],
        [("banera-1-min.jpg", "Tina independiente"), ("lavabo-2-min.jpg", "Lavabo sobre cubierta"), ("sanitario-4-min.jpg", "Sanitario de una pieza"), ("sanitario-2-min.jpg", "Sanitario suspendido")],
        ("Grifería", "Agrega estilo a tu baño con llaves, mezcladoras y regaderas de diseño actual, incluida grifería de bajo consumo.", "griferia.html", "monomando-1-min.jpg"))


def p_griferia():
    p_categoria(
        "griferia.html", "Grifería", "Llaves, mezcladoras, regaderas y accesorios residenciales y comerciales, incluida grifería de bajo consumo.",
        "Grifería", "Grifería", "Grifería residencial y comercial",
        "La grifería no es solo funcionalidad: es el toque final que tu espacio necesita.",
        "mezcladoras-3-min.jpg", "https://baldosarq.com/wp-content/uploads/2023/05/Catalogo-Castel-GRIFERIA.pdf",
        [
            ("Nuevas tendencias en grifería", ["Una amplia selección de grifería moderna que une estilo y funcionalidad: llaves, grifos, regaderas y accesorios de última generación."], "monomando-1-min.jpg"),
            ("Ahorra agua sin sacrificar el diseño", [
                "Manejamos llaves, regaderas y accesorios de bajo consumo con aireadores, que reducen el gasto de agua sin perder calidad en el flujo.",
                "Nuestros asesores te ayudan a elegir la opción que mejor combine funcionalidad y diseño para tu casa o negocio."], "mezcladoras-2-min.jpg"),
            ("Soluciones para tu proyecto", ["Si eres profesional de la construcción, te apoyamos en espacios nuevos o en la remodelación de proyectos existentes."], "regaderas-3-min.jpg"),
        ],
        [("mezcladoras-1-min.jpg", "Mezcladora para cocina"), ("monomando-1-min.jpg", "Monomando para lavabo"), ("mezcladoras-2-min.jpg", "Mezcladora para lavabo"), ("regaderas-3-min.jpg", "Regadera")],
        ("Muebles de baño", "Renueva tu baño con muebles modernos y elegantes que combinan funcionalidad y estilo.", "muebles-de-bano.html", "banera-1-min.jpg"))


def p_inspiracion():
    r = ""
    del_catalogo = []
    for p in PRODUCTOS:
        for f in p["ambientes"] + [o for o in p["otras"] if "min" not in o]:
            del_catalogo.append((f, p))
    items = "".join(f"""
          <li>
            {foto_galeria(f, f"{p['nombre']} · {p['formato']}", "inspiracion", r, tam="(min-width: 980px) 33vw, 50vw")}
            <a class="inspiracion__enlace" href="pisos/{p['slug']}.html">{e(p['nombre'])} <span>{e(p['formato'])}</span></a>
          </li>""" for f, p in del_catalogo)
    otros = "".join(f"""
          <li>
            {foto_galeria(m['img'], f"{m['nombre']} · {f['formato']}", "inspiracion-mas", r, tam="(min-width: 980px) 25vw, 50vw")}
            <p class="inspiracion__enlace">{e(m['nombre'])} <span>{f['formato']}</span></p>
          </li>""" for f in FORMATOS for m in f["modelos"])
    cuerpo = migas(r, [("Inspiración", None)]) + cabecera(r, "Inspiración", "Ideas para cada espacio",
        f"{len(del_catalogo) + sum(len(f['modelos']) for f in FORMATOS)} ambientes reales con nuestros pisos: salas, cocinas, recámaras, terrazas y negocios. Toca una foto para verla en grande.",
        "ambiente-dolomitti-grey-60x60-min.jpg") + f"""
    <section class="seccion">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado"><p class="antetitulo">Modelos en exhibición</p><h2>Del catálogo</h2></header>
        <ul class="inspiracion" data-aparecer-grupo>{items}
        </ul>
      </div>
    </section>
    <section class="seccion seccion--crema">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado"><p class="antetitulo">Más líneas</p><h2>Más modelos por formato</h2><p>Pregunta por disponibilidad en tu sucursal.</p></header>
        <ul class="inspiracion inspiracion--chica" data-aparecer-grupo>{otros}
        </ul>
      </div>
    </section>
{bloque_asesoria(r, "¿Te inspiró algún espacio?", "Te ayudamos a lograrlo: diseño en 3D, material e instalación.")}"""
    pagina("inspiracion.html", "Inspiración", "Galería de ambientes con pisos Baldosarq: salas, cocinas, recámaras, terrazas y negocios.", cuerpo, activo="inspiracion")


def datos_visualizador():
    """Modelos para el visualizador: medida real, acabados y variantes de color con sus caras."""
    import re as _re
    ruido = {"pza", "min", "mt", "1", "2", "3", "4", "scaled", "dolomitti"}
    modelos = []
    for p in PRODUCTOS:
        medida = sorted(float(n) for n in _re.findall(r"\d+(?:\.\d+)?", p["formato"]))[:2]
        palabras = set(p["slug"].split("-"))
        grupos = {}
        for pieza in p["piezas"] or [p["textura_img"]]:
            fichas = [t for t in pieza[:-4].split("-")
                      if t not in ruido and t not in palabras and not _re.fullmatch(r"[\d.]+x[\d.]+|\d+|tx|pza", t)]
            nombre = " ".join(fichas).title() or "Único"
            grupos.setdefault(nombre, []).append(f"img/visualizador/{pieza}")
        # Nombre sin la lista de colores o acabados ("Dolomiti Black / Grey / Ivory" → "Dolomiti").
        base = p["nombre"]
        if " / " in base:
            base = base.split(" / ")[0]
            quitar = next((v for v in grupos if base.lower().endswith(" " + v.lower())), None)
            base = base[: -len(quitar) - 1] if quitar else base.rsplit(" ", 1)[0]
        modelos.append({
            "slug": p["slug"], "marca": p["marca"], "nombre": p["nombre"], "base": base, "formato": p["formato"],
            "medida": medida, "acabados": [a.strip() for a in p["acabado_corto"].split("/")],
            "apariencia": p["apariencia"], "variantes": [{"nombre": n, "caras": c} for n, c in grupos.items()],
        })
    return modelos


def p_visualizador():
    r = ""
    opciones = "".join(f"""
              <label class="selector__opcion" data-apariencia="{e(p['apariencia'])}">
                <input type="radio" name="piso" value="{p['slug']}"{' checked' if i == 0 else ''}>
                {img(p['tarjeta'], '', r, cls='selector__muestra', tam='48px')}
                <span>{e(p['nombre'])}<small>{e(p['formato'])}</small></span>
              </label>""" for i, p in enumerate(PRODUCTOS))
    aps = sorted({p["apariencia"] for p in PRODUCTOS})
    filtro = "".join(f'<li><button type="button" class="chip" data-filtro-viz="{e(a)}">{e(a)}</button></li>' for a in aps)

    def grupo(nombre, titulo, opciones_grupo, attrs=""):
        botones = "".join(
            f'<label class="segmento__opcion"><input type="radio" name="{nombre}" value="{v}"{" checked" if k == 0 else ""}>'
            f'<span>{t}</span></label>' for k, (v, t) in enumerate(opciones_grupo))
        return (f'<fieldset class="vz-ajuste" data-vz-grupo="{nombre}"{attrs}><legend>{titulo}</legend>'
                f'<div class="segmento">{botones}</div></fieldset>')

    datos = json.dumps(datos_visualizador(), ensure_ascii=False)
    cuerpo = migas(r, [("Visualizador", None)]) + f"""
    <section class="seccion seccion--crema vz-pagina">
      <div class="contenedor">
        <header class="seccion__encabezado">
          <p class="antetitulo">Pruébalo</p>
          <h1 class="titulo-pagina">Visualiza tu piso</h1>
          <p>Elige el espacio, el modelo y cómo se coloca. El piso se arma pieza por pieza, a escala real, con las fotos de cada modelo. En tienda te hacemos el render 3D con tus medidas.</p>
        </header>

        <div class="vz">
          <div class="vz__principal">
            <div class="vz__barra">
              <fieldset class="vz-ajuste vz-ajuste--barra" data-vz-grupo="vz-espacio">
                <legend class="visualmente-oculto">Espacio</legend>
                <div class="segmento">
                  <label class="segmento__opcion"><input type="radio" name="vz-espacio" value="sala" checked><span>Sala</span></label>
                  <label class="segmento__opcion"><input type="radio" name="vz-espacio" value="cocina"><span>Cocina</span></label>
                  <label class="segmento__opcion"><input type="radio" name="vz-espacio" value="bano"><span>Baño</span></label>
                </div>
              </fieldset>
              <div class="vz__herramientas">
                <button type="button" class="vz-boton" data-vz-luz aria-pressed="false">Noche</button>
                <button type="button" class="vz-boton" data-vz-comparar aria-pressed="false">Comparar</button>
                <button type="button" class="vz-boton vz-boton--icono" data-vz-pantalla aria-label="Pantalla completa">⤢</button>
              </div>
            </div>

            <div class="vz-escena" data-vz-escena>
              <p class="vz-escena__cargando" data-vz-cargando>Cargando piezas…</p>
              <noscript><p class="vz-escena__cargando">El visualizador necesita JavaScript.</p></noscript>
            </div>
            <p class="vz__ayuda" data-vz-ayuda hidden>Comparando: el lado izquierdo es el piso que fijaste; elige otro modelo u opción para el lado derecho y arrastra el divisor.</p>

            <div class="vz__resumen">
              <div>
                <p class="vz__modelo" data-vz-nombre aria-live="polite"></p>
                <p class="vz__datos" data-vz-datos></p>
              </div>
              <div class="vz__acciones">
                <a class="boton boton--rojo" data-vz-cotizar href="cotizar.html">Cotizar con estas opciones</a>
                <a class="boton boton--claro" data-vz-ficha href="pisos-y-azulejos.html">Ver ficha</a>
              </div>
            </div>

            <div class="vz__ajustes">
              <fieldset class="vz-ajuste" data-vz-grupo="vz-variante" hidden><legend>Color</legend><div class="segmento" data-vz-variantes></div></fieldset>
              <fieldset class="vz-ajuste" data-vz-grupo="vz-acabado" hidden><legend>Acabado</legend><div class="segmento" data-vz-acabados></div></fieldset>
              {grupo("vz-colocacion", "Colocación", [("recta", "Recta"), ("1/2", "Trabada 1/2"), ("1/3", "Trabada 1/3")])}
              {grupo("vz-direccion", "Dirección", [("ancho", "A lo ancho"), ("largo", "A lo largo")], ' data-solo-rectangular')}
              {grupo("vz-junta", "Junta", [("gris", "Gris"), ("clara", "Clara"), ("oscura", "Oscura")])}
            </div>

            <form class="vz-calc" data-vz-calc>
              <h2 class="vz-calc__titulo">¿Cuántas piezas necesitas?</h2>
              <div class="vz-calc__campos">
                <label class="campo"><span>Largo (m)</span><input type="number" name="largo" min="0" step="0.01" inputmode="decimal" placeholder="5"></label>
                <label class="campo"><span>Ancho (m)</span><input type="number" name="ancho" min="0" step="0.01" inputmode="decimal" placeholder="4"></label>
              </div>
              <p class="vz-calc__resultado" data-vz-resultado aria-live="polite">Escribe las medidas de tu espacio.</p>
            </form>
          </div>

          <aside class="vz__catalogo" aria-label="Modelos de piso">
            <ul class="chips chips--filtro"><li><button type="button" class="chip activo" data-filtro-viz="">Todos</button></li>{filtro}</ul>
            <fieldset class="selector selector--lista">
              <legend class="visualmente-oculto">Modelo de piso</legend>{opciones}
            </fieldset>
          </aside>
        </div>
      </div>
    </section>
    <script type="application/json" id="vz-datos">{datos}</script>
{bloque_asesoria(r, "¿Ya elegiste tu piso?", "Te hacemos el render 3D de tu espacio real y la cotización con instalación.")}"""
    pagina("visualizador.html", "Visualizador de pisos", "Prueba los 19 modelos de piso de Baldosarq en una sala, cocina o baño, a escala real.",
           cuerpo, activo="visualizador", scripts=["js/visualizador.js"])


def p_servicios():
    r = ""
    cuerpo = migas(r, [("Servicios", None)]) + cabecera(r, "Servicios", "Venta, diseño e instalación en un solo lugar",
        "Te acompañamos desde la elección del material hasta que tu espacio queda listo.", "instalaciones-baldosarq.jpg",
        '<a class="boton boton--rojo" href="cotizar.html">Solicitar cotización</a>') + f"""
    <nav class="subnav" aria-label="Servicios">
      <ul class="contenedor"><li><a href="#ventas">Ventas</a></li><li><a href="#diseno">Diseño</a></li><li><a href="#instalacion">Instalación</a></li></ul>
    </nav>

    <section class="seccion" id="ventas">
      <div class="contenedor dos-columnas" data-aparecer>
        <div>
          <p class="antetitulo">01 · Ventas</p>
          <h2 class="titulo-seccion">¡Estamos listos para trabajar en tu proyecto!</h2>
          <p class="texto-largo">Nuestros asesores te ayudan a elegir el producto adecuado considerando el tamaño del lugar, la iluminación, los colores y el tránsito del espacio.</p>
          <p class="texto-largo">También tomamos en cuenta el tipo de espacio: sala, comedor, cocina, baño, oficina o local comercial.</p>
          <p class="nota-destacada">¡Pregunta por nuestras ofertas!</p>
          <a class="boton boton--claro" href="tel:+526674019987">{icono('tel')} Llámanos</a>
        </div>
        {foto_galeria("ventas-baldosarq.jpg", "Asesoría en sucursal", "servicios", r, cls="foto-galeria--alta", tam="(min-width: 980px) 50vw, 100vw")}
      </div>
    </section>

    <section class="seccion seccion--crema" id="diseno">
      <div class="contenedor dos-columnas dos-columnas--invertida" data-aparecer>
        <div>
          <p class="antetitulo">02 · Diseño</p>
          <h2 class="titulo-seccion">Diseñamos espacios personalizados y únicos</h2>
          <p class="texto-largo">Creamos un render en 3D para mostrarte cómo se verá tu espacio con nuestros productos instalados. Así tienes una idea clara del resultado, puedes hacer cambios y elegir con seguridad.</p>
          <ul class="etiquetas"><li>Negocios</li><li>Residencial</li><li>Baños</li></ul>
          {boton_wa('Pedir mi diseño', 'Hola, me interesa el servicio de diseño en 3D', cls='boton boton--rojo')}
        </div>
        <div class="dos-fotos">
          {foto_galeria("diseno-baldosarq.jpg", "Render 3D de una sala", "servicios", r, tam="(min-width: 980px) 25vw, 50vw")}
          {foto_galeria("diseno-profesional-baldosarq.jpg", "Render 3D de un espacio", "servicios", r, tam="(min-width: 980px) 25vw, 50vw")}
        </div>
      </div>
    </section>

    <section class="seccion" id="instalacion">
      <div class="contenedor dos-columnas" data-aparecer>
        <div>
          <p class="antetitulo">03 · Instalación</p>
          <h2 class="titulo-seccion">Instalación profesional</h2>
          <p class="texto-largo">Realizamos un trabajo limpio y de calidad, con acabados finos y detallados. Nuestros instaladores están capacitados para colocar cada producto según las especificaciones del fabricante.</p>
          <p class="texto-largo">Cumplimos los tiempos acordados para que disfrutes tu espacio lo antes posible, y seguimos disponibles para cualquier duda.</p>
          <a class="boton boton--rojo" href="cotizar.html">Cotizar con instalación</a>
        </div>
        {foto_galeria("instalaciones-profesionales-baldosarq.jpg", "Instalación de piso", "servicios", r, cls="foto-galeria--alta", tam="(min-width: 980px) 50vw, 100vw")}
      </div>
    </section>

    <section class="seccion seccion--oscura">
      <div class="contenedor">
        <header data-aparecer class="seccion__encabezado"><p class="antetitulo">Cómo trabajamos</p><h2>De la idea a tu espacio terminado</h2></header>
        <ol class="pasos pasos--cuatro" data-aparecer-grupo>
          <li><span class="pasos__numero">1</span><h3>Nos cuentas tu proyecto</h3><p>En sucursal, por teléfono o por WhatsApp, con medidas o fotos del espacio.</p></li>
          <li><span class="pasos__numero">2</span><h3>Elegimos juntos</h3><p>Te mostramos opciones según estilo, uso y presupuesto.</p></li>
          <li><span class="pasos__numero">3</span><h3>Diseño en 3D</h3><p>Ves cómo quedará y ajustamos antes de comprar.</p></li>
          <li><span class="pasos__numero">4</span><h3>Instalación</h3><p>Colocamos el material con acabados limpios y a tiempo.</p></li>
        </ol>
      </div>
    </section>
{bloque_asesoria(r)}"""
    pagina("servicios.html", "Servicios", "Venta, diseño en 3D e instalación profesional de pisos y recubrimientos en Culiacán y Mazatlán.", cuerpo, activo="servicios")


def p_catalogos():
    r = ""
    tarjetas = "".join(f"""
          <li class="catalogo">
            {img(c['logo'], c['marca'], r, cls='catalogo__logo', tam='240px')}
            <h3>{c['nombre']}</h3>
            <p class="catalogo__peso">PDF · {c['mb']} MB{' · pesado para datos móviles' if c['mb'] >= 15 else ''}</p>
            <div class="catalogo__acciones">
              <a class="boton boton--contorno-oscuro" href="{c['pdf']}" target="_blank" rel="noopener">{icono('descarga')} Abrir PDF</a>
              {boton_wa('Por WhatsApp', f"Hola, ¿me pueden enviar el {c['nombre']}?", cls='boton boton--claro')}
            </div>
          </li>""" for c in CATALOGOS)
    cuerpo = migas(r, [("Catálogos", None)]) + cabecera(r, "Catálogos", "Catálogos de nuestras marcas",
        "Descubre las últimas tendencias en pisos, azulejos, muebles y equipo para baño. Si necesitas ayuda, escríbenos y te asesoramos.", "i.jpg") + f"""
    <section class="seccion">
      <div class="contenedor">
        <div class="aviso-info" data-aparecer>
          <p><strong>¿Datos móviles?</strong> Algunos catálogos pesan más de 20 MB. Para elegir más rápido, revisa los <a href="pisos-y-azulejos.html">19 modelos en línea</a> o pídenos el catálogo por WhatsApp.</p>
        </div>
        <ul class="catalogos" data-aparecer-grupo>{tarjetas}
        </ul>
      </div>
    </section>
{bloque_asesoria(r)}"""
    pagina("catalogos.html", "Catálogos", "Catálogos de Castel, Vitromex, Armavico, Maximus Versace, Kolorines y Real.", cuerpo, activo="catalogos")


def p_sucursales():
    r = ""
    cuerpo = migas(r, [("Sucursales", None)]) + cabecera(r, "Visítanos", "Sucursales en Culiacán y Mazatlán",
        "Ven a ver los pisos en exhibición y recibe asesoría personalizada.", None) + f"""
    <section class="seccion">
      <div class="contenedor">
        <ul class="sucursales sucursales--mapas" data-aparecer-grupo>{''.join(tarjeta_sucursal(s) for s in SUCURSALES)}
        </ul>
        <div class="redes-bloque" data-aparecer>
          <p>Síguenos para ver proyectos y novedades</p>
          <a class="boton boton--contorno-oscuro" href="https://www.instagram.com/baldosarq/" target="_blank" rel="noopener">{icono('instagram')} Instagram</a>
          <a class="boton boton--contorno-oscuro" href="https://www.facebook.com/Baldosarq/" target="_blank" rel="noopener">{icono('facebook')} Facebook</a>
        </div>
      </div>
    </section>
{bloque_asesoria(r)}"""
    pagina("sucursales.html", "Sucursales", "Sucursales Baldosarq en Culiacán (Costera, Sanalona, Zapata) y Mazatlán: direcciones, teléfonos y mapas.", cuerpo, activo="sucursales")


def p_cotizar():
    r = ""
    modelos = "".join(f'<option value="{p["slug"]}" data-texto="{e(p["marca"])} {e(p["nombre"])} ({e(p["formato"])})">{e(p["nombre"])} · {e(p["formato"])}</option>' for p in PRODUCTOS)
    sucs = "".join(f'<option value="{s["id"]}" data-wa="{s["wa"]}">{s["nombre"] if s["nombre"] == s["ciudad"] else s["nombre"] + " · " + s["ciudad"]}</option>' for s in SUCURSALES)
    cuerpo = migas(r, [("Cotizar", None)]) + f"""
    <section class="seccion seccion--crema">
      <div class="contenedor cotizar">
        <div class="cotizar__intro">
          <p class="antetitulo">Cotización</p>
          <h1 class="titulo-pagina">Cotiza tu proyecto</h1>
          <p>Llena los datos que sepas y te respondemos por WhatsApp. Si no tienes las medidas exactas, no pasa nada: te ayudamos a calcularlas.</p>
          <ul class="cotizar__ventajas">
            <li>Respuesta por WhatsApp</li>
            <li>Con o sin instalación</li>
            <li>Diseño en 3D si lo necesitas</li>
          </ul>
          {img("ventas-baldosarq.jpg", "Asesoría en sucursal Baldosarq", r, cls="cotizar__foto", tam="(min-width: 980px) 35vw, 100vw")}
        </div>

        <form class="formulario" id="form-cotizar" novalidate>
          <fieldset>
            <legend>1. ¿Qué necesitas?</legend>
            <div class="opciones-botones" role="group" aria-label="Producto">
              <label><input type="checkbox" name="producto" value="Pisos y azulejos" checked><span>Pisos y azulejos</span></label>
              <label><input type="checkbox" name="producto" value="Muebles de baño"><span>Muebles de baño</span></label>
              <label><input type="checkbox" name="producto" value="Grifería"><span>Grifería</span></label>
            </div>
            <label class="campo">Modelo de piso <span class="opcional">(opcional)</span>
              <select name="modelo"><option value="">Aún no sé / quiero asesoría</option>{modelos}</select>
            </label>
          </fieldset>

          <fieldset>
            <legend>2. Tu espacio</legend>
            <div class="campos-2">
              <label class="campo">Tipo de espacio
                <select name="espacio" required>
                  <option value="">Elige una opción</option>
                  <option>Sala y comedor</option><option>Cocina</option><option>Baño</option><option>Recámara</option>
                  <option>Exterior o terraza</option><option>Toda la casa</option><option>Negocio u oficina</option>
                </select>
                <span class="campo__error" hidden>Elige el tipo de espacio.</span>
              </label>
              <label class="campo">Proyecto
                <select name="proyecto"><option>Remodelación</option><option>Construcción nueva</option></select>
              </label>
            </div>
            <div class="calculadora">
              <p class="calculadora__titulo">Metros cuadrados</p>
              <div class="campos-3">
                <label class="campo">Largo (m)<input type="number" name="largo" min="0" step="0.01" inputmode="decimal"></label>
                <label class="campo">Ancho (m)<input type="number" name="ancho" min="0" step="0.01" inputmode="decimal"></label>
                <label class="campo">Total (m²)<input type="number" name="m2" min="0" step="0.01" inputmode="decimal" aria-describedby="ayuda-m2"></label>
              </div>
              <p class="campo__ayuda" id="ayuda-m2">Escribe largo y ancho para calcularlo, o el total directo. <span data-merma></span></p>
            </div>
            <fieldset class="sub">
              <legend>¿Necesitas instalación?</legend>
              <div class="opciones-botones">
                <label><input type="radio" name="instalacion" value="Sí" checked><span>Sí</span></label>
                <label><input type="radio" name="instalacion" value="No"><span>No, solo material</span></label>
                <label><input type="radio" name="instalacion" value="No sé"><span>No sé</span></label>
              </div>
            </fieldset>
          </fieldset>

          <fieldset>
            <legend>3. ¿Dónde te atendemos?</legend>
            <div class="campos-2">
              <label class="campo">Sucursal
                <select name="sucursal">{sucs}</select>
              </label>
              <label class="campo">Tu nombre <span class="opcional">(opcional)</span>
                <input type="text" name="nombre" autocomplete="given-name" maxlength="60">
              </label>
            </div>
            <label class="campo">Comentarios <span class="opcional">(opcional)</span>
              <textarea name="comentarios" rows="3" maxlength="500" placeholder="Por ejemplo: quiero quitar el piso actual, tengo fotos del espacio…"></textarea>
            </label>
          </fieldset>

          <div class="formulario__resumen" aria-live="polite">
            <p class="formulario__resumen-titulo">Tu mensaje</p>
            <pre data-resumen></pre>
          </div>
          <button type="submit" class="boton boton--rojo boton--grande boton--ancho">{icono('whatsapp')} Enviar por WhatsApp</button>
          <p class="formulario__privacidad">Al enviar se abre WhatsApp con tu mensaje; este sitio no guarda tus datos. Consulta el <a href="aviso-de-privacidad.html">aviso de privacidad</a>.</p>
        </form>
      </div>
    </section>"""
    pagina("cotizar.html", "Cotiza tu proyecto", "Cotiza pisos, muebles de baño y grifería en Baldosarq. Respuesta por WhatsApp.", cuerpo, activo="", cta_fijo=False)


def p_aviso():
    r = ""
    fuente = (DATOS / "aviso.html").read_text(encoding="utf-8")
    cuerpo = migas(r, [("Aviso de privacidad", None)]) + f"""
    <section class="seccion">
      <div class="contenedor prosa">
        <h1 class="titulo-pagina">Aviso de privacidad</h1>
        <p class="nota-fuente">Texto tomado del sitio actual de Baldosarq; su contenido legal es responsabilidad del cliente.</p>
        {fuente}
      </div>
    </section>"""
    pagina("aviso-de-privacidad.html", "Aviso de privacidad", "Aviso de privacidad de Grupo Baldosarq.", cuerpo)


def construir():
    p_inicio(); p_productos(); p_pisos(); p_muebles(); p_griferia()
    for p in PRODUCTOS:
        p_producto(p)
    p_inspiracion(); p_visualizador(); p_servicios(); p_catalogos(); p_sucursales(); p_cotizar(); p_aviso()
    total = len(list(PROTO.glob("*.html"))) + len(list((PROTO / "pisos").glob("*.html")))
    print(f"Listo: {total} páginas en {PROTO}")


if __name__ == "__main__":
    construir()
