"""Descarga y prepara las imágenes del sitio actual para el prototipo.

Son imágenes externas, propiedad de su titular, usadas solo como referencia visual
temporal para la presentación. Por eso cada foto lleva estampada la leyenda
"IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL" (ver procesar_imagen.swift).

Salidas:
  prototipo/img/sitio/<nombre>.jpg        hasta 1600 px, con leyenda (logotipos sin leyenda)
  prototipo/img/sitio/mini/<nombre>.jpg   hasta 640 px, con leyenda
  prototipo/img/visualizador/<nombre>.jpg piezas sin leyenda, solo como textura del visualizador
  prototipo/img/sitio/medidas.json        ancho y alto reales (para srcset)
  prototipo/img/sitio/original/           descargas sin tocar (no se suben al repo)

Las imágenes nunca se amplían: si la original es chica, se queda de su tamaño.

Uso (macOS; requiere curl y swift):
    python3 -I herramientas/descargar_imagenes.py            # descarga lo que falte y procesa todo
    python3 -I herramientas/descargar_imagenes.py --nombres  # solo lista los nombres finales
"""
import json
import pathlib
import re
import subprocess
import sys
import urllib.parse

RAIZ = pathlib.Path(__file__).resolve().parent.parent
LISTA = RAIZ / "herramientas" / "imagenes.txt"
SWIFT = RAIZ / "herramientas" / "procesar_imagen.swift"
SITIO = RAIZ / "prototipo" / "img" / "sitio"
ORIGINAL = SITIO / "original"
MINI = SITIO / "mini"
VISUALIZADOR = RAIZ / "prototipo" / "img" / "visualizador"

# Logotipos de marcas: se muestran chicos y sobre blanco; llevan aviso en la página, no estampado.
LOGOS = {"2-min.jpg", "17-min.jpg", "5-min-2-1.jpg", "armavico.jpg", "maximus-versace.jpg", "14.jpg", "11-min.jpg"}


def nombre_local(url: str) -> str:
    """Nombre final: minúsculas, sin "@", sin sufijo -e16… de WordPress y con extensión .jpg."""
    base = urllib.parse.unquote(url.rsplit("/", 1)[-1]).lower().replace("@", "")
    base = re.sub(r"\.(jpe?g|png|webp)$", "", base)
    base = re.sub(r"-e1\d{8,}$", "", base)
    return base + ".jpg"


def es_pieza(nombre: str) -> bool:
    return nombre.startswith("pza-") or nombre == "tx-thassos-60x60-1-pza.jpg"


def main() -> None:
    urls = [u.strip() for u in LISTA.read_text(encoding="utf-8").splitlines() if u.strip()]
    if "--nombres" in sys.argv:
        print("\n".join(sorted({nombre_local(u) for u in urls})))
        return
    for carpeta in (ORIGINAL, MINI, VISUALIZADOR):
        carpeta.mkdir(parents=True, exist_ok=True)

    trabajos = []
    for url in urls:
        crudo = ORIGINAL / urllib.parse.unquote(url.rsplit("/", 1)[-1])
        if not crudo.exists():
            subprocess.run(["curl", "-sSfL", "-o", str(crudo), url], check=True)
        nombre = nombre_local(url)
        leyenda = "0" if nombre in LOGOS else "1"
        trabajos.append(f"{crudo}\t{SITIO / nombre}\t1600\t{leyenda}")
        trabajos.append(f"{crudo}\t{MINI / nombre}\t640\t{leyenda}")
        if es_pieza(nombre):
            trabajos.append(f"{crudo}\t{VISUALIZADOR / nombre}\t800\t0")

    salida = subprocess.run(["swift", str(SWIFT)], input="\n".join(trabajos) + "\n",
                            capture_output=True, text=True, check=True)
    if salida.stderr.strip():
        print(salida.stderr, file=sys.stderr)
    medidas = {}
    for renglon in salida.stdout.splitlines():
        destino, w, h = renglon.split("\t")
        ruta = pathlib.Path(destino)
        if ruta.parent == SITIO:
            medidas[ruta.name] = [int(w), int(h)]
    (SITIO / "medidas.json").write_text(json.dumps(medidas, indent=0, sort_keys=True), encoding="utf-8")
    print(f"Listo: {len(urls)} imágenes procesadas ({len(trabajos)} archivos).")


if __name__ == "__main__":
    main()
