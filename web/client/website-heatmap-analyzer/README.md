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


## Screenshot fallback for cross-origin pages

When the browser blocks DOM inspection, users can upload a PNG, JPEG or WebP screenshot of the target page. In Interactive Elements mode, they can click the approximate centers of visible buttons, links, navigation items and form controls to place visual markers on the screenshot. This is a manual visual annotation fallback: it does not automatically recognize controls, prove that an element is interactive, or measure visitor activity. DOM inspection remains preferred when same-origin access is available. Click and pointer analytics still require the authorized tracking snippet.


## Browser-native screenshot capture

When the target page DOM is blocked by cross-origin browser security, the Interactive Elements mode offers **Capture Screenshot**. It calls the browser's `getDisplayMedia()` API and requires the user to select a tab/window/screen and approve the browser permission prompt. AutoCyber captures one still frame, immediately stops the capture tracks, and lets the user manually mark visible interactive areas. It does not silently capture the page, and the captured image is not an automatic interactive-element detector.

Screen capture requires a supported browser and a secure context (HTTPS or localhost). If screen capture is unavailable or permission is declined, the PNG/JPEG/WebP upload fallback remains available.
