import SwiftUI
import UIKit
import WebKit

// The game is the same page as the website (Game.bundle, written by build.py), running in a full-screen web view.
// This file is the shell around it: it serves the bundled files, plays haptics, and keeps a second copy of the save.

struct GameView: UIViewRepresentable {
    func makeCoordinator() -> GameShell { GameShell() }
    func makeUIView(context: Context) -> WKWebView { context.coordinator.makeWebView() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

final class GameShell: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    static let home = URL(string: "topple://game/index.html")!
    private let haptics = Haptics()
    private weak var web: WKWebView?

    func makeWebView() -> WKWebView {
        let config = WKWebViewConfiguration()
        // A scheme of our own gives the page a fixed address, so its storage survives app updates.
        config.setURLSchemeHandler(BundleFiles(), forURLScheme: "topple")
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.isTextInteractionEnabled = false
        let page = config.userContentController
        page.add(self, name: "haptic")
        page.add(self, name: "save")
        page.addUserScript(WKUserScript(source: Self.boot(), injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        view.isOpaque = false
        view.backgroundColor = UIColor(named: "Room")
        view.scrollView.backgroundColor = UIColor(named: "Room")
        view.scrollView.isScrollEnabled = false
        view.scrollView.bounces = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.allowsLinkPreview = false
        #if DEBUG
        page.add(self, name: "log")
        view.isInspectable = true       // Safari > Develop > your iPhone
        #endif
        web = view
        NotificationCenter.default.addObserver(self, selector: #selector(leaving), name: UIApplication.didEnterBackgroundNotification, object: nil)
        view.load(URLRequest(url: Self.home))
        #if DEBUG
        let args = ProcessInfo.processInfo.arguments          // -js "code": run it every 3 seconds and print the answer
        if let i = args.firstIndex(of: "-js"), i + 1 < args.count {
            Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak view] _ in
                view?.evaluateJavaScript(args[i + 1]) { value, error in print("[js]", value ?? "nil", error.map { "\($0)" } ?? ""); fflush(stdout) }
            }
        }
        #endif
        return view
    }

    /// Runs before the page: hands it the saved copy, in case the web view's own storage was cleared.
    private static func boot() -> String {
        // Music obeys the silent switch and doesn't stop whatever you're already listening to.
        var js = "try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}\n"
        if let save = SaveFile.read(), let quoted = try? JSONEncoder().encode(save), let text = String(data: quoted, encoding: .utf8) {
            js += "window.__shellSave = \(text);\n"
        }
        #if DEBUG
        js += """
        for (const k of ['error', 'warn', 'log']) { const f = console[k]; console[k] = (...a) => { webkit.messageHandlers.log.postMessage(k + ' ' + Math.round(performance.now()) + 'ms ' + a.map(String).join(' ').slice(0, 1500)); f.apply(console, a); }; }
        addEventListener('error', e => webkit.messageHandlers.log.postMessage('ERROR ' + e.message + ' @' + e.lineno));
        addEventListener('unhandledrejection', e => webkit.messageHandlers.log.postMessage('ERROR ' + e.reason));
        addEventListener('load', () => webkit.messageHandlers.log.postMessage('loaded ' + innerWidth + 'x' + innerHeight + ' cards ' + document.querySelectorAll('#strip .card').length));

        """
        let args = ProcessInfo.processInfo.arguments
        if args.contains("-fresh") { js += "localStorage.clear(); window.__shellSave = null;\n" }
        if let i = args.firstIndex(of: "-room"), i + 1 < args.count {   // open straight into a room: -room bedroom
            js += "sessionStorage.setItem('topple-room', '\(args[i + 1])');\n"
        }
        #endif
        return js
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "haptic":
            let body = message.body as? [String: Any]
            haptics.play(body?["kind"] as? String ?? "tap", ms: (body?["ms"] as? NSNumber)?.doubleValue ?? 8)
        case "save":
            if let text = message.body as? String { SaveFile.write(text) }
        case "log":
            print("[page]", message.body)
            fflush(stdout)
        default: break
        }
    }

    /// Going to the background: give the page a moment to write its save.
    @objc private func leaving() {
        let app = UIApplication.shared
        var task = UIBackgroundTaskIdentifier.invalid
        let done = { if task != .invalid { app.endBackgroundTask(task); task = .invalid } }
        task = app.beginBackgroundTask(expirationHandler: done)
        web?.evaluateJavaScript("window.dispatchEvent(new Event('pagehide')); 0") { _, _ in done() }
    }

    /// iOS can reclaim the page's memory while the app is away. The page reopens in the same room.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if webView.url == nil { webView.load(URLRequest(url: Self.home)) } else { webView.reload() }
    }

    /// The game never leaves its own files.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        if action.navigationType == .linkActivated, let url, url.scheme == "https" { UIApplication.shared.open(url) }   // the megaZINE mark opens in Safari
        decisionHandler(url?.scheme == "topple" ? .allow : .cancel)
    }
}

/// Serves Game.bundle at topple://game/
final class BundleFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.url(forResource: "Game", withExtension: "bundle")!.standardizedFileURL
    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "woff2": "font/woff2", "txt": "text/plain; charset=utf-8"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file, options: .mappedIfSafe),
              let reply = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
                "Content-Type": types[file.pathExtension] ?? "application/octet-stream",
                "Content-Length": String(data.count),
                "Cache-Control": "no-cache"]) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        task.didReceive(reply)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}   // every reply is already finished
}

/// The save, kept in Application Support so it's part of the phone's backup.
enum SaveFile {
    private static let url: URL = {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("save.json")
    }()
    static func read() -> String? { try? String(contentsOf: url, encoding: .utf8) }
    static func write(_ text: String) { try? Data(text.utf8).write(to: url, options: .atomic) }
}
