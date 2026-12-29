import SwiftUI
import WebKit

/// Serves bundled Vite ES module assets over a permanent custom origin (`learnfun://app/`)
/// so WebKit allows `<script type="module">` without `file://` CORS failures and maintains
/// stable `localStorage` / `IndexedDB` partitioning across app updates.
final class LearnFunSchemeHandler: NSObject, WKURLSchemeHandler {
    private let rootURL: URL
    private let rootPrefix: String

    init(rootURL: URL) {
        let std = rootURL.standardizedFileURL
        self.rootURL = std
        self.rootPrefix = std.path.hasSuffix("/") ? std.path : std.path + "/"
        super.init()
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let requestURL = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }

        let rawPath = requestURL.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))

        // Live native Application Support backup endpoint for reload recovery
        if rawPath == "__native_backup__.json" {
            if let json = NativeFamilyStorage.loadBackupJSON(),
               let data = json.data(using: .utf8) {
                Self.sendResponse(
                    task: urlSchemeTask,
                    url: requestURL,
                    statusCode: 200,
                    mimeType: "application/json; charset=utf-8",
                    data: data
                )
            } else {
                Self.sendResponse(
                    task: urlSchemeTask,
                    url: requestURL,
                    statusCode: 404,
                    mimeType: "application/json; charset=utf-8",
                    data: Data("{}".utf8)
                )
            }
            return
        }

        let relativePath = rawPath.isEmpty ? "index.html" : rawPath
        var candidate = rootURL.appendingPathComponent(relativePath).standardizedFileURL
        if candidate.hasDirectoryPath || (try? candidate.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true {
            candidate = candidate.appendingPathComponent("index.html").standardizedFileURL
        }

        let isInsideRoot = candidate.path.hasPrefix(rootPrefix) || candidate.path == rootURL.path
        let resolvedURL: URL?
        if isInsideRoot, FileManager.default.fileExists(atPath: candidate.path) {
            resolvedURL = candidate
        } else if !candidate.pathExtension.isEmpty {
            // Do not mask missing JS/CSS/image assets with HTTP 200 index.html
            resolvedURL = nil
        } else {
            resolvedURL = rootURL.appendingPathComponent("index.html")
        }

        guard let fileURL = resolvedURL else {
            Self.sendResponse(
                task: urlSchemeTask,
                url: requestURL,
                statusCode: 404,
                mimeType: "text/plain; charset=utf-8",
                data: Data("Not found".utf8)
            )
            return
        }

        do {
            let data = try Data(contentsOf: fileURL)
            let mime = Self.mimeType(for: fileURL.pathExtension.lowercased())
            Self.sendResponse(
                task: urlSchemeTask,
                url: requestURL,
                statusCode: 200,
                mimeType: mime,
                data: data
            )
        } catch {
            urlSchemeTask.didFailWithError(error)
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Synchronous local bundle reads finish immediately.
    }

    private static func sendResponse(
        task: WKURLSchemeTask,
        url: URL,
        statusCode: Int,
        mimeType: String,
        data: Data
    ) {
        let headers: [String: String] = [
            "Content-Type": mimeType,
            "Content-Length": "\(data.count)",
            "Cache-Control": "no-cache",
            "Access-Control-Allow-Origin": "*",
        ]
        guard let response = HTTPURLResponse(
            url: url,
            statusCode: statusCode,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) else {
            task.didFailWithError(URLError(.cannotDecodeContentData))
            return
        }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    private static func mimeType(for ext: String) -> String {
        switch ext {
        case "html", "htm": return "text/html; charset=utf-8"
        case "js", "mjs": return "application/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "ico": return "image/x-icon"
        case "webmanifest": return "application/manifest+json; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "txt", "xml": return "text/plain; charset=utf-8"
        case "woff2": return "font/woff2"
        default: return "application/octet-stream"
        }
    }
}

/// Bundles learnfun offline inside a calm, non-bouncing WKWebView with custom-scheme ES module
/// loading, WebContent process crash recovery, native haptics, share/print, and JSON backup mirroring.
struct LearnFunWebView: UIViewRepresentable {
    static let appScheme = "learnfun"
    static let startURL = URL(string: "learnfun://app/index.html")!
    private static let handlerNames = [
        "learnfunHaptics",
        "learnfunStorage",
        "learnfunShare",
        "learnfunPrint",
    ]

    private let webDistURL: URL? = Bundle.main.url(
        forResource: "WebDist",
        withExtension: nil
    )

    func makeCoordinator() -> HapticsBridgeCoordinator {
        HapticsBridgeCoordinator()
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()

        if let rootURL = webDistURL {
            config.setURLSchemeHandler(LearnFunSchemeHandler(rootURL: rootURL), forURLScheme: Self.appScheme)
        }

        // Inject durable native backup before any JS executes so child progress survives WebKit eviction
        if let savedJson = NativeFamilyStorage.loadBackupJSON(),
           let encoded = try? JSONSerialization.data(withJSONObject: [savedJson]),
           let arrayStr = String(data: encoded, encoding: .utf8) {
            let script = WKUserScript(
                source: "window.__LEARNFUN_NATIVE_BACKUP__ = (\(arrayStr))[0];",
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true
            )
            config.userContentController.addUserScript(script)
        }

        for name in Self.handlerNames {
            config.userContentController.add(context.coordinator, name: name)
        }

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.96, green: 0.94, blue: 0.90, alpha: 1.0)
        webView.allowsLinkPreview = false
        context.coordinator.webView = webView

        webView.load(URLRequest(url: Self.startURL))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    static func dismantleUIView(_ uiView: WKWebView, coordinator: HapticsBridgeCoordinator) {
        for name in handlerNames {
            uiView.configuration.userContentController.removeScriptMessageHandler(forName: name)
        }
        uiView.navigationDelegate = nil
        coordinator.webView = nil
    }
}
