import SwiftUI
import WebKit

/// One open tool. It stays alive while the person visits another, so coming back does not lose the canvas.
final class Editor: NSObject, ObservableObject, Identifiable, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    // Change only for a trusted HTTPS deployment; never accept a URL from a deep link.
    static let home = URL(string: "https://n0ise.art/")!
    let tool: Tool
    let web: WKWebView
    @Published var problem: String?
    @Published var loading = true
    @Published var canBack = false
    @Published var saved: SavedFile?
    var openTool: (Tool) -> Void = { _ in }
    var goHome: () -> Void = {}
    private var files: [ObjectIdentifier: URL] = [:]

    init(_ tool: Tool) {
        self.tool = tool
        let c = WKWebViewConfiguration()
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.limitsNavigationsToAppBoundDomains = true   // with WKAppBoundDomains, lets the site's own offline cache run
        web = WKWebView(frame: .zero, configuration: c)
        super.init()
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsBackForwardNavigationGestures = false   // sideways drags belong to the editors
        load()
    }
    func load() {
        problem = nil; loading = true
        let initial = URL(string: tool.page, relativeTo: Self.home)!.absoluteURL
        guard Self.ours(initial) else { problem = "Untrusted tool address."; loading = false; return }
        web.load(URLRequest(url: web.url.flatMap { Self.ours($0) ? $0 : nil } ?? initial))
    }
    static func ours(_ url: URL) -> Bool {
        url.scheme?.lowercased() == "https" && url.host?.lowercased() == home.host && (url.port ?? 443) == 443 && url.user == nil && url.password == nil
    }

    private static func trusted(_ frame: WKFrameInfo) -> Bool {
        frame.isMainFrame && frame.request.url.map(ours) == true &&
        frame.securityOrigin.protocol.lowercased() == "https" &&
        frame.securityOrigin.host.lowercased() == home.host &&
        (frame.securityOrigin.port == 0 || frame.securityOrigin.port == 443)
    }
    private static func downloadURL(_ url: URL) -> Bool {
        if ours(url) || url.scheme?.lowercased() == "data" { return true }
        guard url.scheme?.lowercased() == "blob", let origin = URL(string: String(url.absoluteString.dropFirst(5))) else { return false }
        return ours(origin)
    }

    // MARK: links
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler decide: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decide(.cancel); return }
        if action.shouldPerformDownload { decide(Self.trusted(action.sourceFrame) && Self.downloadURL(url) ? .download : .cancel); return }
        guard let frame = action.targetFrame else { decide(.cancel); if Self.trusted(action.sourceFrame) { route(url, tapped: action.navigationType == .linkActivated) }; return }
        guard frame.isMainFrame else { decide(.allow); return }
        guard Self.ours(url) else { decide(.cancel); if Self.trusted(action.sourceFrame) { route(url, tapped: action.navigationType == .linkActivated) }; return }
        if let next = Tool.at(url), next.id == tool.id || Set([next.id, tool.id]) == ["camera", "effects"] { decide(.allow); return }
        if Tool.pageName(url) == "offline" { decide(.allow); return }
        decide(.cancel); if Self.trusted(action.sourceFrame) { route(url, tapped: action.navigationType == .linkActivated) }
    }
    /// A link away from this tool: another tool opens natively, anything else of ours is the home screen, the rest is Safari.
    private func route(_ url: URL, tapped: Bool) {
        if Self.ours(url) {
            guard let next = Tool.at(url) else { goHome(); return }
            // A link may carry work with it (?project=…); the exact address goes to the tool.
            openTool(Tool(id: next.id, name: next.name, hint: next.hint, page: url.absoluteString, icon: next.icon))
        } else if tapped, ["https", "mailto"].contains(url.scheme?.lowercased() ?? "") { UIApplication.shared.open(url) }
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if Self.trusted(action.sourceFrame), let url = action.request.url { route(url, tapped: action.navigationType == .linkActivated) }
        return nil
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { loading = false; canBack = web.canGoBack }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { fail(error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { fail(error) }
    private func fail(_ error: Error) {
        let e = error as NSError
        loading = false
        // Cancelled, or turned into a download or another tool: not a failure.
        if (e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled) || (e.domain == "WebKitErrorDomain" && e.code == 102) { return }
        problem = e.localizedDescription
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loading = false
        problem = "iOS closed this tool to free memory. Changes since its last save may be gone."
    }

    // MARK: saving files
    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler decide: @escaping (WKNavigationResponsePolicy) -> Void) {
        guard response.isForMainFrame else { decide(response.canShowMIMEType ? .allow : .cancel); return }
        guard let url = response.response.url else { decide(.cancel); return }
        if response.canShowMIMEType { decide(Self.ours(url) ? .allow : .cancel) }
        else { decide(webView.url.map(Self.ours) == true && Self.downloadURL(url) ? .download : .cancel) }
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        guard let url = response.url, Self.downloadURL(url) else { completionHandler(nil); return }
        let name = (suggestedFilename as NSString).lastPathComponent
        let clean = [".", "..", "/", ""].contains(name) ? "n0ise" : name
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let file = folder.appendingPathComponent(clean.isEmpty ? "n0ise" : clean)
            files[ObjectIdentifier(download)] = file
            completionHandler(file)
        } catch { completionHandler(nil); alert("Couldn’t save the file. \(error.localizedDescription)") }
    }
    func downloadDidFinish(_ download: WKDownload) {
        if let file = files.removeValue(forKey: ObjectIdentifier(download)) { saved = SavedFile(url: file) }
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        files.removeValue(forKey: ObjectIdentifier(download))
        alert("Couldn’t save the file. \(error.localizedDescription)")
    }

    // MARK: what a page may ask for
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        // Never grant capture automatically. WebKit + iOS ask the person; only the trusted main frame may ask.
        decisionHandler(Self.trusted(frame) && origin.protocol.lowercased() == "https" &&
                        origin.host.lowercased() == Self.home.host &&
                        (origin.port == 0 || origin.port == 443) ? .prompt : .deny)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard Self.trusted(frame) else { completionHandler(); return }
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        if !present(a) { completionHandler() }
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard Self.trusted(frame) else { completionHandler(false); return }
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        if !present(a) { completionHandler(false) }
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        guard Self.trusted(frame) else { completionHandler(nil); return }
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { [weak a] _ in completionHandler(a?.textFields?.first?.text ?? "") })
        if !present(a) { completionHandler(nil) }
    }
    private func alert(_ text: String) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default))
        _ = present(a)
    }
    private func present(_ a: UIAlertController) -> Bool {
        guard var top = web.window?.rootViewController else { return false }
        while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
        top.present(a, animated: true)
        return true
    }
}

struct SavedFile: Identifiable { let id = UUID(); let url: URL }

/// Save to Files or Photos, AirDrop, or open in another app. The temporary copy goes when the sheet closes.
struct ShareSheet: UIViewControllerRepresentable {
    let file: SavedFile
    func makeUIViewController(context: Context) -> UIActivityViewController {
        let c = UIActivityViewController(activityItems: [file.url], applicationActivities: nil), folder = file.url.deletingLastPathComponent()
        c.completionWithItemsHandler = { activity, done, _, _ in if done || activity == nil { try? FileManager.default.removeItem(at: folder) } }
        return c
    }
    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}

struct Canvas: UIViewRepresentable {
    let view: WKWebView
    func makeUIView(context: Context) -> WKWebView { view }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
