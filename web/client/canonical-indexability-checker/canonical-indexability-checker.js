/**
 * Author: Mohammad Aminul Islam
 * File: canonical-indexability-checker.js
 * Purpose: Evidence-based canonical URL and page-level indexability checks.
 * Execution: Browser-side HTML source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
  const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
  const isHttpUrl = value => { try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol); } catch { return false; } };
  const tokens = value => String(value || '').toLowerCase().split(/[\s,]+/).map(item => item.trim()).filter(Boolean);

  function analyzeCanonicalIndexability(source, context = {}) {
    const doc = parseHtml(source);
    const canonicalNodes = [...doc.querySelectorAll('link[rel]')].filter(node => tokens(node.getAttribute('rel')).includes('canonical'));
    const canonicalValues = canonicalNodes.map(node => (node.getAttribute('href') || '').trim());
    const canonical = canonicalValues[0] || '';
    const baseHref = doc.querySelector('base[href]')?.getAttribute('href') || context.pageUrl || '';
    let resolvedCanonical = '';
    let canonicalValid = false;
    if (canonical) {
      try {
        const parsed = new URL(canonical, baseHref || undefined);
        canonicalValid = ['http:', 'https:'].includes(parsed.protocol);
        if (canonicalValid) resolvedCanonical = parsed.href;
      } catch { canonicalValid = false; }
    }

    const robotsMeta = [...doc.querySelectorAll('meta[name]')].filter(node => ['robots', 'googlebot', 'bingbot'].includes((node.getAttribute('name') || '').trim().toLowerCase()));
    const directives = robotsMeta.flatMap(node => tokens(node.getAttribute('content')));
    const noindexTokens = directives.filter(token => token === 'noindex' || token.startsWith('noindex:'));
    const nofollowTokens = directives.filter(token => token === 'nofollow' || token.startsWith('nofollow:'));
    const indexTokens = directives.filter(token => token === 'index' || token.startsWith('index:'));
    const conflictingIndexDirectives = noindexTokens.length > 0 && indexTokens.length > 0;
    const pageUrl = context.pageUrl || '';
    const duplicateCanonicalValues = new Set(canonicalValues.map(value => value.toLowerCase())).size < canonicalValues.length;
    const canonicalMatchesPage = Boolean(pageUrl && resolvedCanonical && (() => {
      try { const a = new URL(pageUrl); const b = new URL(resolvedCanonical); a.hash = ''; b.hash = ''; return a.href.replace(/\/$/, '') === b.href.replace(/\/$/, ''); } catch { return false; }
    })());
    const xRobotsHeader = context.xRobotsTag || '';
    const xRobotsDirectives = tokens(xRobotsHeader);
    const xRobotsNoindex = xRobotsDirectives.some(token => token === 'noindex' || token.startsWith('noindex:'));
    const checks = [
      check('Canonical link is declared', canonicalNodes.length > 0, canonicalNodes.length ? `${canonicalNodes.length} canonical link declaration(s) found.` : 'No link rel="canonical" declaration found.', 'issue'),
      check('Exactly one canonical declaration', canonicalNodes.length === 1, `${canonicalNodes.length} canonical declaration(s) found. Multiple declarations can create conflicting signals.`, 'issue'),
      check('Canonical href is a valid HTTP(S) URL', canonicalValid, canonical ? `Resolved canonical: ${resolvedCanonical || canonical}` : 'No canonical href is available.', 'issue'),
      check('Canonical declarations are not duplicated', !duplicateCanonicalValues, duplicateCanonicalValues ? 'Repeated canonical href values were found.' : 'No repeated canonical href values found.', 'review'),
      check('Canonical points to the inspected URL', !pageUrl || canonicalMatchesPage, pageUrl ? (canonicalMatchesPage ? `Canonical matches fetched page URL: ${pageUrl}` : `Fetched page: ${pageUrl}; canonical: ${resolvedCanonical || canonical || 'not declared'}. A different canonical may be intentional; verify the preferred URL.`) : 'Page URL context was not supplied, so self-canonical alignment cannot be determined.', 'review'),
      check('No page-level noindex directive detected', noindexTokens.length === 0, noindexTokens.length ? `Detected directive(s): ${noindexTokens.join(', ')}.` : (robotsMeta.length ? 'No noindex directive found in robots-related meta tags.' : 'No robots, googlebot or bingbot meta tag found; absence does not prove indexability.'), 'issue'),
      check('Robots meta directives are not internally conflicting', !conflictingIndexDirectives, conflictingIndexDirectives ? `Both index and noindex tokens appear: ${directives.join(', ')}.` : `Index directives: ${directives.join(', ') || 'none declared'}.`, 'review'),
      check('No X-Robots-Tag noindex directive detected', !xRobotsNoindex, xRobotsHeader ? `Exposed X-Robots-Tag: ${xRobotsHeader}` : 'No X-Robots-Tag value was exposed to this browser. Header visibility depends on server CORS configuration.', 'issue')
    ];
    return {
      checks,
      metrics: [
        ['Canonical tags', canonicalNodes.length],
        ['Canonical valid', canonicalValid ? 'Yes' : 'No'],
        ['Noindex signals', noindexTokens.length],
        ['Robots meta tags', robotsMeta.length],
        ['Nofollow signals', nofollowTokens.length],
        ['Page URL context', pageUrl ? 'Available' : 'Not supplied']
      ],
      evidence: `Canonical href: ${canonical || 'not declared'}; resolved canonical: ${resolvedCanonical || 'not resolved'}; robots directives: ${directives.join(', ') || 'not declared'}; X-Robots-Tag: ${xRobotsHeader || 'not supplied'}.`
    };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['canonical-indexability'] = analyzeCanonicalIndexability;
})();
