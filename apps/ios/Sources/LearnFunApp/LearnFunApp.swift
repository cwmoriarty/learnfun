import SwiftUI

@main
struct LearnFunMainApp: App {
    var body: some Scene {
        WindowGroup {
            LearnFunWebView()
                .ignoresSafeArea()
                .background(Color(red: 0.96, green: 0.94, blue: 0.90))
        }
    }
}
