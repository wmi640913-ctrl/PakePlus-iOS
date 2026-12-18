private final class CalculatorViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let browser = WKWebView(frame: .zero)
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        browser.underPageBackgroundColor = .black
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.allowsBackForwardNavigationGestures = true
        browser.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(browser)
        NSLayoutConstraint.activate([
            browser.topAnchor.constraint(equalTo: view.topAnchor),
            browser.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            browser.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            browser.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
        home()
    }

    private func home() {
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "public") else { return }
        browser.stopLoading()
        browser.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        let scheme = url.scheme?.lowercased()
        let web = scheme == "https" || scheme == "http"
        if web && action.targetFrame == nil {
            decisionHandler(.cancel)
            webView.load(action.request)
            return
        }
        let local = url.isFileURL && (webView.url == nil || webView.url?.isFileURL == true || action.navigationType == .backForward || url.lastPathComponent == "index.html")
        decisionHandler(web || local || scheme == "about" || scheme == "blob" || (scheme == "data" && action.targetFrame?.isMainFrame == false) ? .allow : .cancel)
    }
}
