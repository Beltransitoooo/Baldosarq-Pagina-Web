// Reduce una imagen (sin ampliarla) y, si se pide, le estampa la leyenda de
// "imagen de referencia". Procesa por lotes: lee trabajos de la entrada estándar,
// uno por línea, separados por tabuladores:
//     origen <TAB> destino <TAB> lado_maximo <TAB> leyenda(1|0)
// Por cada trabajo imprime: destino <TAB> ancho <TAB> alto
//
// Uso: swift herramientas/procesar_imagen.swift < trabajos.tsv

import CoreGraphics
import CoreText
import Foundation
import ImageIO
import UniformTypeIdentifiers

let LINEA_1 = "IMAGEN DE PRUEBA · PRESENTACIÓN VISUAL TEMPORAL"
let LINEA_2 = "Imagen externa tomada de baldosarq.com · Propiedad de su titular · Uso solo ilustrativo"

func cargar(_ ruta: String) -> CGImage? {
    guard let fuente = CGImageSourceCreateWithURL(URL(fileURLWithPath: ruta) as CFURL, nil) else { return nil }
    let opciones: [CFString: Any] = [kCGImageSourceShouldCacheImmediately: true]
    return CGImageSourceCreateImageAtIndex(fuente, 0, opciones as CFDictionary)
}

func linea(_ texto: String, tamano: CGFloat, negrita: Bool) -> CTLine {
    let nombre = (negrita ? "HelveticaNeue-Bold" : "HelveticaNeue") as CFString
    let fuente = CTFontCreateWithName(nombre, tamano, nil)
    let blanco = CGColor(red: 1, green: 1, blue: 1, alpha: 1)
    let atributos: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): fuente,
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): blanco,
    ]
    return CTLineCreateWithAttributedString(NSAttributedString(string: texto, attributes: atributos))
}

func ancho(_ l: CTLine) -> CGFloat { CGFloat(CTLineGetTypographicBounds(l, nil, nil, nil)) }

func estampar(_ ctx: CGContext, w: CGFloat, h: CGFloat) {
    // Tamaño proporcional a la imagen, ajustado para que el bloque no pase del 64 % del ancho
    // (así sobrevive a los recortes centrados de las tarjetas).
    var t1 = max(9, w * 0.019)
    var l1 = linea(LINEA_1, tamano: t1, negrita: true)
    var l2 = linea(LINEA_2, tamano: t1 * 0.72, negrita: false)
    let limite = w * 0.64
    let mayor = max(ancho(l1), ancho(l2))
    if mayor > limite {
        t1 *= limite / mayor
        l1 = linea(LINEA_1, tamano: t1, negrita: true)
        l2 = linea(LINEA_2, tamano: t1 * 0.72, negrita: false)
    }
    let t2 = t1 * 0.72
    let relleno = t1 * 0.6
    let cajaW = max(ancho(l1), ancho(l2)) + relleno * 2
    let cajaH = t1 * 1.15 + t2 * 1.25 + relleno * 1.4
    let x = (w - cajaW) / 2
    let y = h * 0.035
    let caja = CGRect(x: x, y: y, width: cajaW, height: cajaH)
    ctx.saveGState()
    ctx.addPath(CGPath(roundedRect: caja, cornerWidth: cajaH * 0.22, cornerHeight: cajaH * 0.22, transform: nil))
    ctx.setFillColor(CGColor(red: 0.07, green: 0.07, blue: 0.06, alpha: 0.62))
    ctx.fillPath()
    ctx.restoreGState()
    ctx.textPosition = CGPoint(x: (w - ancho(l1)) / 2, y: y + relleno * 0.7 + t2 * 1.25)
    CTLineDraw(l1, ctx)
    ctx.textPosition = CGPoint(x: (w - ancho(l2)) / 2, y: y + relleno * 0.7)
    CTLineDraw(l2, ctx)
}

func procesar(origen: String, destino: String, lado: Int, leyenda: Bool) -> (Int, Int)? {
    guard let img = cargar(origen) else { return nil }
    let ow = img.width, oh = img.height
    let escala = min(1.0, Double(lado) / Double(max(ow, oh)))  // nunca se amplía
    let w = max(1, Int((Double(ow) * escala).rounded()))
    let h = max(1, Int((Double(oh) * escala).rounded()))
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                              space: CGColorSpace(name: CGColorSpace.sRGB)!,
                              bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    ctx.interpolationQuality = .high
    ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))  // fondo blanco para PNG con transparencia
    ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
    if leyenda { estampar(ctx, w: CGFloat(w), h: CGFloat(h)) }
    guard let salida = ctx.makeImage(),
          let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: destino) as CFURL,
                                                     UTType.jpeg.identifier as CFString, 1, nil) else { return nil }
    CGImageDestinationAddImage(dest, salida, [kCGImageDestinationLossyCompressionQuality: 0.8] as CFDictionary)
    return CGImageDestinationFinalize(dest) ? (w, h) : nil
}

while let renglon = readLine() {
    let c = renglon.components(separatedBy: "\t")
    guard c.count == 4, let lado = Int(c[2]) else { continue }
    if let (w, h) = procesar(origen: c[0], destino: c[1], lado: lado, leyenda: c[3] == "1") {
        print("\(c[1])\t\(w)\t\(h)")
    } else {
        FileHandle.standardError.write("Error: \(c[0])\n".data(using: .utf8)!)
    }
}
