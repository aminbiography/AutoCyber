# Website Technology Stack Inspector

Browser-first technology fingerprinting for accessible HTML pages or user-supplied HTML source.

## Detection
- CMS and platforms: WordPress, Shopify, Blogger, Wix, Squarespace, Webflow, Drupal, Joomla, Magento / Adobe Commerce, Ghost and PrestaShop.
- JavaScript frameworks/libraries: Next.js, React, Vue.js, Angular, Svelte and jQuery.
- CSS/UI fingerprints: Bootstrap, Tailwind CSS, Bulma, Foundation and Material UI.
- Limited public server-side clues: PHP and Express response fingerprints where exposed.

## Limitations
The tool inspects HTML and publicly visible resource fingerprints. Browser CORS restrictions can prevent remote HTML retrieval; users can paste or upload HTML as a fallback. It cannot prove that a site is custom-built, reveal hidden server frameworks, or determine private dependency/version information. Findings are evidence-based and confidence-labelled.

No backend, API key, AI service or third-party detection API is used.
