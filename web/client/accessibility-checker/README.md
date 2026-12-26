# Accessibility Checker

Checks source-level image alternatives, link and button names, form labels, heading order, language and main landmarks.

The tool is integrated into the single root `index.html` Web Engineering workspace and coordinated by `web/client/web-tools.js`. It runs locally in the browser and requires no paid API or server. Results describe only the source supplied by the user and include explicit scope limitations. The AI Assistant area generates copyable prompts from the actual report; no prompt or source is sent to an AI provider.

## Client modules
- `accessibility-checker.js` contains this tool's dedicated source-analysis logic and registers it with the shared Web Tools workspace.
- `accessibility-checker.css` contains tool-scoped styling hooks.
- Shared workspace navigation, input handling, report rendering and prompt generation remain in `../web-tools.js` and `../web-tools.css`.
