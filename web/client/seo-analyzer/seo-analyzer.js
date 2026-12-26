/**
 * Author: Mohammad Aminul Islam
 * File: seo-analyzer.js
 * Purpose: Dedicated seo analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzeSeo(source) {
    const doc = parseHtml(source);
    const title = (doc.querySelector('title')?.textContent || '').trim();
    const desc = doc.querySelector('meta[name="description" i]')?.content?.trim() || '';
    const canonical = doc.querySelector('link[rel~="canonical"]')?.getAttribute('href')?.trim() || '';
    const robots = doc.querySelector('meta[name="robots" i]')?.content?.trim() || '';
    const headings = [...doc.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => Number(h.tagName.slice(1)));
    const skipped = headings.some((level, i) => i > 0 && level > headings[i - 1] + 1);
    const links = [...doc.querySelectorAll('a[href]')];
    const hreflang = doc.querySelectorAll('link[rel="alternate"][hreflang]').length;
    const checks = [
      check('Title is present and not excessive', !!title && title.length <= 60, title ? `${title.length} characters: “${title}”. A length guideline is not a ranking rule.` : 'No title element found.', 'issue'),
      check('Meta description is present', !!desc, desc ? `${desc.length} characters.` : 'No meta description found.', 'issue'),
      check('Canonical URL is declared', !!canonical && absoluteUrl(canonical), canonical || 'No absolute canonical URL found.', 'review'),
      check('No explicit noindex directive', !/\bnoindex\b/i.test(robots), robots || 'No robots meta directive found; absence does not prove crawl/index status.', 'issue'),
      check('Document language is declared', !!doc.documentElement.getAttribute('lang'), doc.documentElement.getAttribute('lang') || 'Missing html lang attribute.', 'issue'),
      check('Exactly one H1 heading', doc.querySelectorAll('h1').length === 1, `${doc.querySelectorAll('h1').length} H1 heading(s).`, 'issue'),
      check('Heading levels do not obviously skip', !skipped, skipped ? `Heading sequence: ${headings.map(n => `H${n}`).join(' → ')}.` : `Heading sequence: ${headings.map(n => `H${n}`).join(' → ') || 'No headings found'}.`, 'review'),
      check('Links have non-empty destinations', links.length > 0 && links.every(a => a.getAttribute('href')?.trim()), `${links.length} link(s) with href found. Destinations were not fetched.`, 'review'),
      check('Hreflang annotations are present when needed', hreflang > 0, `${hreflang} hreflang alternate link(s) found. This is only relevant for multi-language / multi-region variants.`, 'review')
    ];
    return { checks, metrics: [['Title chars', title.length], ['Description chars', desc.length], ['H1 count', doc.querySelectorAll('h1').length], ['Canonical', canonical ? 'Present' : 'Missing'], ['Hreflang links', hreflang], ['Anchors', links.length]], evidence: `Robots meta: ${robots || 'not declared'}; canonical: ${canonical || 'not declared'}.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['seo'] =   analyzeSeo;
})();
