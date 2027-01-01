# Website Heatmap Analyzer — Stage 1

Browser-side JavaScript implementation for GitHub Pages.

## Included
- Tracking snippet for clicks, throttled pointer samples, scroll depth and visible-page duration.
- Cross-origin `postMessage` event intake from the configured preview iframe, with exact origin and source validation.
- Local browser storage on the AutoCyber origin.
- Canvas click/pointer density visualization.
- JSON session export and import.

## Important scope
- The tracking snippet must run on a website the user owns or is authorized to instrument.
- A URL alone cannot reveal actual visitor interactions.
- The preview requires iframe embedding permission. CSP `frame-ancestors` and `X-Frame-Options` can prevent it.
- This stage stores only the events received in the current AutoCyber browser origin. It does not aggregate visitors across browsers or devices.
- The heatmap is an interaction density canvas, not a pixel-perfect screenshot overlay.
- No form values, passwords, page text, or keystrokes are collected.

## Install
Copy the generated snippet from the tool and add it to the target site's shared template before `</body>`. Reload the target in AutoCyber and interact with the preview. Export JSON to retain or move a local session.


## Analysis modes

- **Interactive Elements** inspects visible links, buttons, form controls and common ARIA interactive roles in the preview DOM, then visualizes their distribution. Browser same-origin restrictions apply; arbitrary cross-origin pages cannot be inspected from the GitHub Pages origin.
- **Check Clicks** visualizes click events received from an instrumented target page.
- **Check Pointer** visualizes pointer samples received from an instrumented target page.

The interactive-elements mode is structural page analysis, not visitor engagement. Click and pointer modes require the tracking snippet to be installed on a site the operator owns or is authorized to instrument.
