import SwiftUI
import WebKit

/// Bundles learnfun offline inside a calm, non-bouncing WKWebView with native haptic feedback.
struct LearnFunWebView: UIViewRepresentable {
    private let bundleURL: URL? = Bundle.main.url(
        forResource: "index",
        withExtension: "html",
        subdirectory: "WebDist"
    )

    func makeCoordinator() -> HapticsBridgeCoordinator {
        HapticsBridgeCoordinator()
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        config.userContentController.add(context.coordinator, name: "learnfunHaptics")

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.96, green: 0.94, blue: 0.90, alpha: 1.0)
        webView.allowsLinkPreview = false

        if let localIndex = bundleURL {
            webView.loadFileURL(
                localIndex,
                allowingReadAccessTo: localIndex.deletingLastPathComponent()
            )
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
