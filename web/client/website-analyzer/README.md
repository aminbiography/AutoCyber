# Website Analyzer

The Website Analyzer is one of the eight Web Engineering tools rendered inside the root `index.html`. Its current workspace is coordinated by `web/client/web-tools.js`; tool-specific checks inspect supplied HTML source locally in the browser.

No additional HTML page, paid API, server endpoint or external AI integration is required. Results include evidence and scope limitations. The prompt builder creates copyable prompts from the actual analysis results for use in a separately chosen AI platform.

## Client modules
- `website-analyzer-engine.js` contains this tool's dedicated source-analysis logic and registers it with the shared Web Tools workspace.
- `website-analyzer-engine.css` contains tool-scoped styling hooks.
- Shared workspace navigation, input handling, report rendering and prompt generation remain in `../web-tools.js` and `../web-tools.css`.
