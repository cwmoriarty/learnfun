import UIKit
import WebKit
import StoreKit

/// Bridges WebView tactile cues to native iOS/iPadOS haptic generators
/// and exposes StoreKit 2 Family Plan verification behind the Parental Gate.
@MainActor
final class HapticsBridgeCoordinator: NSObject, WKScriptMessageHandler {
    private let lightImpact = UIImpactFeedbackGenerator(style: .light)
    private let softImpact = UIImpactFeedbackGenerator(style: .soft)
    private let mediumImpact = UIImpactFeedbackGenerator(style: .medium)
    private let notify = UINotificationFeedbackGenerator()

    override init() {
        super.init()
        lightImpact.prepare()
        softImpact.prepare()
    }

    nonisolated func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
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
}

actor LearnFunSubscriptionManager {
    static let familyMonthlyProductID = "com.cwmoriarty.learnfun.family.monthly"

    func hasActiveEntitlement() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let tx) = result, tx.productID == Self.familyMonthlyProductID {
                return true
            }
        }
        return false
    }
}
