# AutoCyber Broken Link Checker

Browser-native, evidence-based link checking for one submitted HTML page.

- Fetches the submitted page using the browser Fetch API.
- Extracts up to 150 unique HTTP/HTTPS links from anchor and area elements.
- Resolves relative URLs and identifies internal versus external links.
- Verifies destinations using HEAD requests, falling back to GET when HEAD is unsupported.
- Displays exact URLs, source page, link text, HTTP status and verification explanation.
- Filters results and copies confirmed broken URLs.

## Classification
- HTTP 404, 410 and other non-authentication 4xx responses: broken.
- HTTP 401, 403 and 429: unverified because authentication, access policy or rate limiting may be responsible.
- HTTP 5xx: server error for review, not automatically a permanent broken link.
- Successful 2xx/3xx responses: valid.
- CORS, network errors and timeouts: unverified, never confirmed broken.

## Browser-only scope
This initial version scans the submitted page only, not every page across the website. Both page retrieval and destination verification require browser-readable CORS responses. Comprehensive multi-page crawling and broader HTTP verification can be added with a backend.

No scan results are sent to an AutoCyber backend or AI provider by this module.
