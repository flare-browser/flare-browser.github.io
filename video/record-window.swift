// Records one app's windows, and nothing else on the screen, to a movie file.
//   record-window <pid> <seconds> <out.mov>
// The filter includes only that app's windows (so other apps never appear, even when they overlap), and the frame is
// cropped to the app's main window. Overlays the app draws in their own windows, such as Peek and the command bar,
// are recorded too. Prints "recording" once frames are being written. Needs Screen Recording permission.
import Foundation
import AppKit
import ScreenCaptureKit

_ = NSApplication.shared  // connects to the window server, which ScreenCaptureKit needs
let args = CommandLine.arguments
guard args.count == 4, let pid = Int32(args[1]), let seconds = Double(args[2]) else {
    FileHandle.standardError.write("usage: record-window <pid> <seconds> <out.mov>\n".data(using: .utf8)!)
    exit(2)
}
let out = URL(fileURLWithPath: args[3])
nonisolated(unsafe) var signalSource: DispatchSourceSignal?
try? FileManager.default.removeItem(at: out)

final class Delegate: NSObject, SCRecordingOutputDelegate {
    func recordingOutputDidStartRecording(_ recordingOutput: SCRecordingOutput) { print("recording"); fflush(stdout) }
    func recordingOutput(_ recordingOutput: SCRecordingOutput, didFailWithError error: Error) {
        FileHandle.standardError.write("recording failed: \(error)\n".data(using: .utf8)!)
        exit(1)
    }
}

Task {
    do {
        let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
        let own = content.windows.filter { $0.owningApplication?.processID == pid }
        guard let window = own
            .filter({ $0.windowLayer == 0 })
            .max(by: { $0.frame.width * $0.frame.height < $1.frame.width * $1.frame.height }),
              let display = content.displays.first(where: { $0.frame.intersects(window.frame) }) ?? content.displays.first else {
            FileHandle.standardError.write("no window for pid \(pid)\n".data(using: .utf8)!)
            exit(1)
        }
        // Every window of the app, including ones it opens later on top (Peek), but no other app's.
        guard let app = window.owningApplication else { exit(1) }
        let filter = SCContentFilter(display: display, including: [app], exceptingWindows: [])
        let config = SCStreamConfiguration()
        config.sourceRect = CGRect(x: window.frame.minX - display.frame.minX, y: window.frame.minY - display.frame.minY,
                                   width: window.frame.width, height: window.frame.height)
        config.width = Int(window.frame.width * 2)
        config.height = Int(window.frame.height * 2)
        config.minimumFrameInterval = CMTime(value: 1, timescale: 30)
        config.showsCursor = false
        config.capturesAudio = false
        let stream = SCStream(filter: filter, configuration: config, delegate: nil)
        let recordingConfig = SCRecordingOutputConfiguration()
        recordingConfig.outputURL = out
        recordingConfig.outputFileType = .mov
        recordingConfig.videoCodecType = .hevc
        let delegate = Delegate()
        let recording = SCRecordingOutput(configuration: recordingConfig, delegate: delegate)
        try stream.addRecordingOutput(recording)
        try await stream.startCapture()
        // Stops after <seconds>, or earlier on SIGINT; either way the movie file is finished properly.
        let stop: @Sendable () -> Void = {
            Task {
                try? await stream.stopCapture()
                try? await Task.sleep(nanoseconds: 700_000_000)
                withExtendedLifetime(delegate) {}
                exit(0)
            }
        }
        signal(SIGINT, SIG_IGN)
        let interrupt = DispatchSource.makeSignalSource(signal: SIGINT, queue: .main)
        interrupt.setEventHandler(handler: stop)
        interrupt.resume()
        signalSource = interrupt
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: stop)
    } catch {
        FileHandle.standardError.write("\(error)\n".data(using: .utf8)!)
        exit(1)
    }
}
RunLoop.main.run()
