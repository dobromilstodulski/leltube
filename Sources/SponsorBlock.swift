import WebKit

/// Fetches skip segments natively, so the page's security policy cannot block the request.
final class SponsorBlock: NSObject, WKScriptMessageHandlerWithReply {
    private let categories = #"["sponsor","selfpromo","interaction"]"#

    func userContentController(_ controller: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let id = message.body as? String,
              var url = URLComponents(string: "https://sponsor.ajay.app/api/skipSegments") else {
            return replyHandler([Any](), nil)
        }
        url.queryItems = [URLQueryItem(name: "videoID", value: id),
                          URLQueryItem(name: "categories", value: categories)]
        URLSession.shared.dataTask(with: url.url!) { data, response, error in
            // 404 means no segments for this video. nil asks the page to retry later.
            let status = (response as? HTTPURLResponse)?.statusCode
            let json = data.flatMap { try? JSONSerialization.jsonObject(with: $0) }
            let result: Any? = status == 200 ? json : (status == 404 ? [Any]() : nil)
            DispatchQueue.main.async { replyHandler(result, nil) }
        }.resume()
    }
}
