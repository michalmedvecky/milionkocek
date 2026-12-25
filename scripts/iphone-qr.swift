import Foundation
import CoreImage
import CoreGraphics
import Vision

// Use local macOS frameworks so the private URL never leaves the Mac.
let target = CommandLine.arguments[1]
let file = URL(fileURLWithPath: CommandLine.arguments[2])
let context = CIContext(options: [.useSoftwareRenderer: true])
let qr = CIFilter(name: "CIQRCodeGenerator", parameters: [
  "inputMessage": Data(target.utf8), "inputCorrectionLevel": "Q"
])!.outputImage!
let padded = qr.extent.insetBy(dx: -4, dy: -4)
let white = CIImage(color: CIColor.white).cropped(to: padded)
let code = qr.composited(over: white).transformed(by: CGAffineTransform(scaleX: 12, y: 12))
let png = context.pngRepresentation(of: code, format: .RGBA8, colorSpace: CGColorSpaceCreateDeviceRGB())!
let detector = VNDetectBarcodesRequest()
detector.symbologies = [.qr]
try VNImageRequestHandler(data: png).perform([detector])
guard detector.results?.first?.payloadStringValue == target else {
  throw NSError(domain: "QR code", code: 1)
}
try png.write(to: file, options: .atomic)
