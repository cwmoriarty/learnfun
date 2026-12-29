#!/usr/bin/env swift
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
let outPath = args.count > 1 ? args[1] : "Resources/Assets.xcassets/AppIcon.appiconset/AppIcon.png"
let targetSize = args.count > 2 ? (Int(args[2]) ?? 1024) : 1024
let outURL = URL(fileURLWithPath: outPath)
try FileManager.default.createDirectory(at: outURL.deletingLastPathComponent(), withIntermediateDirectories: true)

let size = max(64, targetSize)
let scale = CGFloat(size) / 1024.0
let cs = CGColorSpace(name: CGColorSpace.sRGB)!
guard let ctx = CGContext(
    data: nil,
    width: size,
    height: size,
    bitsPerComponent: 8,
    bytesPerRow: size * 4,
    space: cs,
    bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
) else {
    fatalError("Could not create CGContext")
}

ctx.scaleBy(x: scale, y: scale)

// Warm Montessori linen background (opaque for App Store & iOS Home Screen)
ctx.setFillColor(red: 0.961, green: 0.941, blue: 0.902, alpha: 1.0)
ctx.fill(CGRect(x: 0, y: 0, width: 1024, height: 1024))

func roundedRect(_ rect: CGRect, radius: CGFloat, fill: CGColor) {
    let path = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
    ctx.addPath(path)
    ctx.setFillColor(fill)
    ctx.fillPath()
}

let trayColor = CGColor(red: 0.788, green: 0.647, blue: 0.482, alpha: 1.0)
let trayEdge = CGColor(red: 0.686, green: 0.541, blue: 0.376, alpha: 1.0)
let greenPeg = CGColor(red: 0.176, green: 0.416, blue: 0.310, alpha: 1.0)
let greenCap = CGColor(red: 0.251, green: 0.569, blue: 0.424, alpha: 1.0)
let orangePeg = CGColor(red: 0.800, green: 0.427, blue: 0.200, alpha: 1.0)
let orangeCap = CGColor(red: 0.902, green: 0.561, blue: 0.333, alpha: 1.0)
let bluePeg = CGColor(red: 0.204, green: 0.376, blue: 0.549, alpha: 1.0)
let blueCap = CGColor(red: 0.353, green: 0.529, blue: 0.706, alpha: 1.0)
let ink = CGColor(red: 0.165, green: 0.137, blue: 0.110, alpha: 1.0)

ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -18 * scale), blur: 36 * scale, color: CGColor(red: 0.165, green: 0.137, blue: 0.110, alpha: 0.18))
roundedRect(CGRect(x: 156, y: 186, width: 712, height: 144), radius: 44, fill: trayColor)
ctx.restoreGState()

roundedRect(CGRect(x: 156, y: 186, width: 712, height: 64), radius: 32, fill: trayEdge)

let pegs: [(x: CGFloat, h: CGFloat, body: CGColor, cap: CGColor, beadY: CGFloat)] = [
    (284, 460, greenPeg, greenCap, 510),
    (466, 560, orangePeg, orangeCap, 620),
    (648, 390, bluePeg, blueCap, 445),
]

for p in pegs {
    let rect = CGRect(x: p.x, y: 310, width: 92, height: p.h)
    roundedRect(rect, radius: 46, fill: p.body)
    ctx.setFillColor(p.cap)
    ctx.fillEllipse(in: CGRect(x: p.x - 24, y: p.beadY, width: 140, height: 140))
    ctx.setStrokeColor(ink)
    ctx.setLineWidth(14)
    ctx.strokeEllipse(in: CGRect(x: p.x - 24, y: p.beadY, width: 140, height: 140))
}

guard let image = ctx.makeImage(),
      let dest = CGImageDestinationCreateWithURL(outURL as CFURL, UTType.png.identifier as CFString, 1, nil) else {
    fatalError("Failed to write icon PNG")
}
CGImageDestinationAddImage(dest, image, nil)
guard CGImageDestinationFinalize(dest) else {
    fatalError("Failed to finalize icon PNG")
}
print("Generated \(outPath) (\(size)x\(size))")
