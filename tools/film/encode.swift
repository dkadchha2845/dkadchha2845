// Joins the rendered frames and the score into one mp4 (H.264 + AAC) with AVFoundation. No ffmpeg needed.
//   swift encode.swift FRAMES_DIR SCORE.wav OUT.mp4 [fps=60] [mbps=28]
// FRAMES_DIR holds f_00000.jpg, f_00001.jpg, ... in order.
import AVFoundation
import CoreImage
import Foundation
import ImageIO

let a = CommandLine.arguments
guard a.count >= 4 else { print("usage: swift encode.swift FRAMES_DIR SCORE.wav OUT.mp4 [fps] [mbps]"); exit(2) }
let framesDir = URL(fileURLWithPath: a[1]), wavURL = URL(fileURLWithPath: a[2]), outURL = URL(fileURLWithPath: a[3])
let fps = Int32(a.count > 4 ? Int(a[4])! : 60), mbps = a.count > 5 ? Int(a[5])! : 28
let W = 1920, H = 1080

let frames = try FileManager.default.contentsOfDirectory(atPath: framesDir.path).filter { $0.hasPrefix("f_") && $0.hasSuffix(".jpg") }.sorted()
guard !frames.isEmpty else { print("no frames"); exit(1) }
try? FileManager.default.removeItem(at: outURL)

let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
let video = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: mbps * 1_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
                                    AVVideoExpectedSourceFrameRateKey: fps, AVVideoMaxKeyFrameIntervalKey: Int(fps), AVVideoAllowFrameReorderingKey: true],
])
video.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: video, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
])
let audio = AVAssetWriterInput(mediaType: .audio, outputSettings: [
  AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 320_000,
])
audio.expectsMediaDataInRealTime = false
writer.add(video); writer.add(audio)
guard writer.startWriting() else { print("writer failed: \(String(describing: writer.error))"); exit(1) }
writer.startSession(atSourceTime: .zero)

// audio: read the WAV as PCM and hand it to the AAC encoder
let asset = AVURLAsset(url: wavURL)
let sem = DispatchSemaphore(value: 0)
var audioTrack: AVAssetTrack?
Task { audioTrack = try? await asset.loadTracks(withMediaType: .audio).first; sem.signal() }
sem.wait()
guard let track = audioTrack else { print("no audio track in \(wavURL.path)"); exit(1) }
let reader = try AVAssetReader(asset: asset)
let pcm = AVAssetReaderTrackOutput(track: track, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2])
reader.add(pcm); reader.startReading()

let ci = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!])
let group = DispatchGroup()
let qv = DispatchQueue(label: "video"), qa = DispatchQueue(label: "audio")
var i = 0
group.enter()
video.requestMediaDataWhenReady(on: qv) {
  while video.isReadyForMoreMediaData {
    if i >= frames.count { video.markAsFinished(); group.leave(); return }
    autoreleasepool {
      let url = framesDir.appendingPathComponent(frames[i])
      guard let src = CGImageSourceCreateWithURL(url as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil),
            let pool = adaptor.pixelBufferPool else { print("bad frame \(frames[i])"); exit(1) }
      var pb: CVPixelBuffer?
      CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pb)
      ci.render(CIImage(cgImage: img), to: pb!, bounds: CGRect(x: 0, y: 0, width: W, height: H), colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
      adaptor.append(pb!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps))
      if i % 300 == 0 { print("frame \(i)/\(frames.count)") }
      i += 1
    }
  }
}
group.enter()
audio.requestMediaDataWhenReady(on: qa) {
  while audio.isReadyForMoreMediaData {
    if let buf = pcm.copyNextSampleBuffer() { audio.append(buf) } else { audio.markAsFinished(); group.leave(); return }
  }
}
group.wait()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status == .completed { print("wrote \(outURL.path): \(frames.count) frames at \(fps) fps") } else { print("failed: \(String(describing: writer.error))"); exit(1) }
