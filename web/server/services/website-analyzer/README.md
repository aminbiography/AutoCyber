# Website Analyzer — Future server Requirements

## Current status

The current GitHub Pages implementation is client-only and API-free. It analyzes HTML that is directly accessible under browser CORS rules or supplied by the user as a local file.

## Future server purpose

A Python service may add safe server-side URL retrieval, redirect-aware inspection, multi-page crawling, response-header checks, browser-rendered DOM analysis, Lighthouse execution, and asynchronous audit jobs.

## Suggested implementation

- Python with FastAPI.
- Separate URL validation and fetching modules.
- Background worker/queue for Lighthouse and multi-page jobs.
- Structured response schema shared with the client.
- Optional cache keyed by normalized URL, audit profile, and relevant version.

## Hosting and domain

GitHub Pages cannot execute Python. Deploy the API separately to a Python-capable host. A dedicated API subdomain may be configured later, for example `api.example.com` (placeholder only). Configure production CORS to allow only the deployed AutoCyber client origins.

## Security requirements

- Allow only HTTP and HTTPS.
- Reject localhost, private, loopback, link-local, multicast, and reserved IP ranges.
- Resolve and validate DNS results; revalidate every redirect and defend against DNS rebinding.
- Block cloud metadata endpoints and internal service names.
- Enforce request timeouts, response-size limits, redirect limits, and concurrency/rate limits.
- Run browser audits in an isolated environment without access to internal networks or secrets.
- Do not expose server credentials or API keys in client JavaScript.
- Treat fetched HTML and page content as untrusted input.

## client contract

The client should call the server only after an API endpoint is configured. Display server-derived measurements separately from local HTML checks. Never invent missing scores or results.
