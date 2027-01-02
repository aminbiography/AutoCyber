# Canonical URL & Indexability Checker

Inspects supplied HTML for canonical link declarations, canonical URL validity, duplicate declarations, alignment with the fetched page URL when available, and page-level `robots`, `googlebot` and `bingbot` indexing directives.

## Scope
- Browser-side source analysis; no paid API or server dependency.
- Direct URL inspection requires the target server to permit browser CORS access.
- The tool cannot confirm actual search-engine index status, crawler rendering, robots.txt access, authentication behavior, or non-exposed `X-Robots-Tag` response headers.
- A missing `noindex` directive is not proof that a URL is indexed or indexable. A canonical URL differing from the inspected URL is a review signal, not automatically an error.

## Integration
- `canonical-indexability-checker.js` registers the analyzer in `window.AutoCyberWebAnalyzers`.
- `canonical-indexability-checker.css` contains tool-scoped styling hooks.
- Shared workspace routing, rendering, report downloads and AI starter instructions remain in `../web-tools.js`.
