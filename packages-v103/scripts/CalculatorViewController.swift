private final class CalculatorViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let browser = WKWebView(frame: .zero)
    private let bar = UIToolbar()
    private let address = UIBarButtonItem(title: "", style: .plain, target: nil, action: nil)
    private var top: NSLayoutConstraint!
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        browser.underPageBackgroundColor = .black
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.allowsBackForwardNavigationGestures = true
        let close = UIBarButtonItem(barButtonSystemItem: .close, target: self, action: #selector(home))
        bar.items = [close, UIBarButtonItem(barButtonSystemItem: .flexibleSpace, target: nil, action: nil), address]
        for item in [bar, browser] as [UIView] {
            item.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(item)
        }
        NSLayoutConstraint.activate([
            bar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bar.heightAnchor.constraint(equalToConstant: 44),
            browser.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            browser.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            browser.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
        home()
    }

    @objc private func home() {
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "public") else { return }
        browser.stopLoading()
        browser.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        let local = webView.url?.isFileURL == true
        bar.isHidden = local
        address.title = webView.url?.host
        top?.isActive = false
        top = browser.topAnchor.constraint(equalTo: local ? view.topAnchor : bar.bottomAnchor)
        top.isActive = true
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
