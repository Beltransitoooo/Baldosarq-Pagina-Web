# Herramientas

## `procesar_imagen.swift`: leyenda de imagen de prueba

Mientras no haya fotos autorizadas del cliente, las fotos del sitio son las de baldosarq.com
con la leyenda estampada:

> IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL
> Imagen externa tomada de baldosarq.com · Propiedad de su titular · Uso solo ilustrativo

El script reduce la imagen sin ampliarla (lado máximo indicado) y estampa la leyenda.
Funciona solo en macOS (usa CoreGraphics). Lee trabajos de la entrada estándar, uno por
línea, separados por tabuladores: `origen`, `destino`, `lado_maximo`, `leyenda` (1 o 0).

```sh
# Desde sitio/
printf '%s\t%s\t1600\t1\n' ../_local/originales/foto.jpg src/assets/img/foto.jpg \
  | swift herramientas/procesar_imagen.swift
```

Los tamaños y formatos para la web (AVIF, WebP y JPG en varios anchos) los genera Astro
al hacer el build; aquí solo se prepara la foto fuente a 1600 px como máximo.

## Dónde va cada imagen

| Imagen                                                         | Carpeta                    | Leyenda                                                                        |
| -------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------ |
| Fotos del sitio (productos, ambientes, servicios, encabezados) | `src/assets/img/`          | Sí                                                                             |
| Logotipos de marcas                                            | `src/assets/img/`          | No: van chicos y sobre blanco; la franja de marcas lleva una nota de propiedad |
| Caras de pieza del visualizador                                | `public/img/visualizador/` | No: son la textura del piso en el canvas; el visualizador muestra el aviso     |

Los datos nombran las imágenes solo por archivo (`"tivoli.jpg"`) y el build se detiene si
alguna no existe.

## Cuando lleguen las fotos autorizadas

Se reemplazan los archivos con el mismo nombre (o se cambia el nombre en el JSON) y sin
leyenda (`leyenda = 0`). Las descargas originales, sin leyenda, están fuera de git en
`_local/originales/` (en la raíz del repo).
