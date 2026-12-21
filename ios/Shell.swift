import SwiftUI
import WebKit

@main struct N0iseApp: App {
    var body: some Scene { WindowGroup { Shell() } }
}

final class Session: NSObject, ObservableObject, WKNavigationDelegate {
    // Change only for a trusted HTTPS deployment; never accept a URL from a deep link.
    let home = URL(string: "https://n0ise.art/")!
    let web = WKWebView(frame: .zero)
    @Published var problem: String?
    @Published var canBack = false

    override init() {
        super.init()
        web.navigationDelegate = self
        // Reserve system edges in SwiftUI; leave horizontal gestures to the editors.
        web.allowsBackForwardNavigationGestures = false
        retry()
    }
    func retry() {
        problem = nil
        web.load(URLRequest(url: web.url.flatMap { allowed($0) ? $0 : nil } ?? home))
    }
    func allowed(_ url: URL) -> Bool {
        url.scheme?.lowercased() == "https" &&
        url.host?.lowercased() == home.host?.lowercased() &&
        (url.port ?? 443) == (home.port ?? 443) && url.user == nil && url.password == nil
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler decide: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let frame = action.targetFrame else { decide(.cancel); return }
        if frame.isMainFrame {
            guard let url = action.request.url, allowed(url) else { decide(.cancel); return }
        }
        decide(.allow)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        canBack = web.canGoBack
    }
    func showError(_ error: Error) {
        let e = error as NSError
        guard !(e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled) else { return }
        problem = e.localizedDescription
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { showError(error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { showError(error) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        problem = "The editor stopped. Unsaved work might not be recoverable."
    }
}
struct Canvas: UIViewRepresentable {
    let view: WKWebView
    func makeUIView(context: Context) -> WKWebView { view }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
struct Shell: View {
    @StateObject private var session = Session()
    @State private var confirmReload = false
    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Button("Back") { session.web.goBack() }.disabled(!session.canBack)
                Spacer()
                Text("n0ise").font(.headline)
                Spacer()
                Button("Reload") { confirmReload = true }
            }.padding(.horizontal).frame(height: 44)
            if let problem = session.problem {
                VStack(spacing: 12) {
                    Text("Couldn’t open n0ise").font(.headline)
                    Text(problem)
                    Button("Try again") { session.retry() }
                }.padding()
            }
            Canvas(view: session.web)
        }.confirmationDialog("Reload the editor? Unsaved edits may be lost.", isPresented: $confirmReload, titleVisibility: .visible) {
            Button("Reload editor", role: .destructive) { session.retry() }
            Button("Cancel", role: .cancel) {}
        }
    }
}
