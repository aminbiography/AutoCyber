# Sitemap Analyzer

Parses supplied sitemap XML or sitemap-index XML and checks root element, loc URLs, duplicates and lastmod date values.

The tool is integrated into the single root `index.html` Web Engineering workspace and coordinated by `web/client/web-tools.js`. It runs locally in the browser and requires no paid API or server. Results describe only the source supplied by the user and include explicit scope limitations. The AI Assistant area generates copyable prompts from the actual report; no prompt or source is sent to an AI provider.

## Client modules
- `sitemap-analyzer.js` contains this tool's dedicated source-analysis logic and registers it with the shared Web Tools workspace.
- `sitemap-analyzer.css` contains tool-scoped styling hooks.
- Shared workspace navigation, input handling, report rendering and prompt generation remain in `../web-tools.js` and `../web-tools.css`.
