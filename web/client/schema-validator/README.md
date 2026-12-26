# Schema Markup Validator

Parses JSON-LD and checks basic structure, @context, @type and @graph usage. It is not a full Schema.org or rich-result validator.

The tool is integrated into the single root `index.html` Web Engineering workspace and coordinated by `web/client/web-tools.js`. It runs locally in the browser and requires no paid API or server. Results describe only the source supplied by the user and include explicit scope limitations. The AI Assistant area generates copyable prompts from the actual report; no prompt or source is sent to an AI provider.

## Client modules
- `schema-validator.js` contains this tool's dedicated source-analysis logic and registers it with the shared Web Tools workspace.
- `schema-validator.css` contains tool-scoped styling hooks.
- Shared workspace navigation, input handling, report rendering and prompt generation remain in `../web-tools.js` and `../web-tools.css`.
