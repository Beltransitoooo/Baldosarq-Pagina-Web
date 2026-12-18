"""Descarga y optimiza las imágenes del sitio actual para el prototipo.

Las imágenes son material del cliente: se guardan solo en local
(prototipo/img/sitio/, ignorada por git) y no se suben al repositorio público.

Uso (macOS, requiere curl y sips):
    python3 -I herramientas/descargar_imagenes.py          # descarga y optimiza
    python3 -I herramientas/descargar_imagenes.py --nombres  # solo lista los nombres finales
"""
import pathlib
import re
import subprocess
import sys
import urllib.parse

RAIZ = pathlib.Path(__file__).resolve().parent.parent
LISTA = RAIZ / "herramientas" / "imagenes.txt"
DESTINO = RAIZ / "prototipo" / "img" / "sitio"
ORIGINAL = DESTINO / "original"
MINI = DESTINO / "mini"


def nombre_local(url: str) -> str:
    """Nombre final: minúsculas, sin "@", sin sufijo -e16… de WordPress y con extensión .jpg."""
    base = urllib.parse.unquote(url.rsplit("/", 1)[-1]).lower().replace("@", "")
    base = re.sub(r"\.(jpe?g|png|webp)$", "", base)
    base = re.sub(r"-e1\d{8,}$", "", base)
    return base + ".jpg"


def main() -> None:
    urls = [u.strip() for u in LISTA.read_text(encoding="utf-8").splitlines() if u.strip()]
    if "--nombres" in sys.argv:
        print("\n".join(sorted({nombre_local(u) for u in urls})))
        return
    for carpeta in (ORIGINAL, MINI):
        carpeta.mkdir(parents=True, exist_ok=True)
    for url in urls:
        nombre = nombre_local(url)
        crudo = ORIGINAL / nombre
        if not crudo.exists():
            subprocess.run(["curl", "-sSfL", "-o", str(crudo), url], check=True)
        for ancho, salida in ((1600, DESTINO / nombre), (640, MINI / nombre)):
            if not salida.exists():
                subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "78",
                                "-Z", str(ancho), str(crudo), "--out", str(salida)],
                               check=True, stdout=subprocess.DEVNULL)
    print(f"Listo: {len(urls)} imágenes en {DESTINO}")


if __name__ == "__main__":
    main()
