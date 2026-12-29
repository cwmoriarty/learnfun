import UIKit
import WebKit

/// Serialized, atomic persistence of family progress JSON into Application Support
/// so iOS disk pressure or WebKit storage eviction never loses a child's history.
enum NativeFamilyStorage {
    private static let ioQueue = DispatchQueue(
        label: "com.cwmoriarty.learnfun.nativeStorage",
        qos: .utility
    )

    private static var backupFileURL: URL? {
        guard let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else {
            return nil
        }
        let dir = base.appendingPathComponent("learnfun", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("family_space.json")
    }

    static func saveBackupJSONAsync(_ json: String) {
        ioQueue.async {
            guard let url = backupFileURL, let data = json.data(using: .utf8) else { return }
            try? data.write(to: url, options: [.atomic])
        }
    }

    static func loadBackupJSON() -> String? {
        ioQueue.sync {
            guard let url = backupFileURL,
                  let data = try? Data(contentsOf: url),
                  let text = String(data: data, encoding: .utf8) else {
                return nil
            }
            return text
        }
    }
}

/// Bridges WebView tactile cues to native iOS/iPadOS haptic generators, mirrors family JSON
/// backups to Application Support, handles native Share/Print exports, and recovers from WebContent jetsam.
@MainActor
final class HapticsBridgeCoordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    weak var webView: WKWebView?

    private let lightImpact = UIImpactFeedbackGenerator(style: .light)
    private let softImpact = UIImpactFeedbackGenerator(style: .soft)
    private let mediumImpact = UIImpactFeedbackGenerator(style: .medium)
    private let notify = UINotificationFeedbackGenerator()

    override init() {
        super.init()
        lightImpact.prepare()
        softImpact.prepare()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // Recover automatically if iOS jetsams the WebContent process while backgrounded
        webView.load(URLRequest(url: LearnFunWebView.startURL))
    }

    nonisolated func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        if message.name == "learnfunStorage",
           let dict = message.body as? [String: Any],
           let action = dict["action"] as? String,
           action == "save",
           let json = dict["json"] as? String {
            NativeFamilyStorage.saveBackupJSONAsync(json)
            return
        }

        if message.name == "learnfunShare",
           let dict = message.body as? [String: Any],
           let filename = dict["filename"] as? String,
           let content = dict["content"] as? String {
            Task { @MainActor in
                self.presentShareSheet(filename: filename, content: content)
            }
            return
        }

        if message.name == "learnfunPrint",
           let dict = message.body as? [String: Any],
           let title = dict["title"] as? String {
            Task { @MainActor in
                self.presentPrintDialog(title: title)
            }
            return
        }

        guard message.name == "learnfunHaptics",
              let dict = message.body as? [String: Any],
              let style = dict["style"] as? String else { return }

        Task { @MainActor in
            switch style {
            case "light":
                self.lightImpact.impactOccurred()
            case "soft":
                self.softImpact.impactOccurred()
            case "medium":
                self.mediumImpact.impactOccurred()
            case "success":
                self.notify.notificationOccurred(.success)
            default:
                break
            }
        }
    }

    private func topViewController() -> UIViewController? {
        guard let scene = UIApplication.shared.connectedScenes
            .compactMap({ $0 as? UIWindowScene })
            .first(where: { $0.activationState == .foregroundActive }),
              let root = scene.windows.first(where: { $0.isKeyWindow })?.rootViewController else {
            return nil
        }
        var current = root
        while let presented = current.presentedViewController {
            current = presented
        }
        return current
    }

    private func presentShareSheet(filename: String, content: String) {
        let safeName = filename.replacingOccurrences(of: "/", with: "-")
        let tempURL = FileManager.default.temporaryDirectory.appendingPathComponent(safeName)
        guard let data = content.data(using: .utf8), (try? data.write(to: tempURL, options: [.atomic])) != nil else {
            return
        }
        guard let vc = topViewController() else { return }
        let activity = UIActivityViewController(activityItems: [tempURL], applicationActivities: nil)
        if let pop = activity.popoverPresentationController {
            pop.sourceView = vc.view
            pop.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.midY, width: 1, height: 1)
            pop.permittedArrowDirections = []
        }
        vc.present(activity, animated: true)
    }

    private func presentPrintDialog(title: String) {
        guard let webView = self.webView else { return }
        let controller = UIPrintInteractionController.shared
        let info = UIPrintInfo.printInfo()
        info.outputType = .general
        info.jobName = title
        controller.printInfo = info
        controller.printFormatter = webView.viewPrintFormatter()
        controller.present(animated: true)
    }
}
