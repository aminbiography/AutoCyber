# Performance Analyzer

Reviews static source indicators such as script execution attributes, image dimensions and loading hints, stylesheet count and inline payload size. It does not measure runtime performance.

The tool is integrated into the single root `index.html` Web Engineering workspace and coordinated by `web/client/web-tools.js`. It runs locally in the browser and requires no paid API or server. Results describe only the source supplied by the user and include explicit scope limitations. The AI Assistant area generates copyable prompts from the actual report; no prompt or source is sent to an AI provider.

## Client modules
- `performance-analyzer.js` contains this tool's dedicated source-analysis logic and registers it with the shared Web Tools workspace.
- `performance-analyzer.css` contains tool-scoped styling hooks.
- Shared workspace navigation, input handling, report rendering and prompt generation remain in `../web-tools.js` and `../web-tools.css`.
