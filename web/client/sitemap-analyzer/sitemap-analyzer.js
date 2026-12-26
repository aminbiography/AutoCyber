/**
 * Author: Mohammad Aminul Islam
 * File: sitemap-analyzer.js
 * Purpose: Dedicated sitemap analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzeSitemap(source) {
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    const parserError = doc.querySelector('parsererror');
    const root = doc.documentElement;
    const rootName = root?.localName || '';
    const locs = [...doc.getElementsByTagNameNS('*', 'loc')].map(n => n.textContent.trim()).filter(Boolean);
    const duplicates = unique(locs.filter((v, i) => locs.indexOf(v) !== i));
    const invalid = locs.filter(v => !absoluteUrl(v));
    const lastmods = [...doc.getElementsByTagNameNS('*', 'lastmod')].map(n => n.textContent.trim()).filter(Boolean);
    const invalidDates = lastmods.filter(v => Number.isNaN(Date.parse(v)));
    const validRoot = ['urlset', 'sitemapindex'].includes(rootName);
    const checks = [
      check('XML is well-formed', !parserError, parserError ? (parserError.textContent || 'XML parser error').trim().slice(0, 400) : 'Browser XML parser found no well-formedness error.', 'issue'),
      check('Root element is urlset or sitemapindex', validRoot, `Root element: ${rootName || 'unavailable'}.`, 'issue'),
      check('At least one loc entry exists', locs.length > 0, `${locs.length} non-empty <loc> element(s).`, 'issue'),
      check('All loc entries are absolute HTTP(S) URLs', invalid.length === 0, invalid.length ? `Invalid location(s): ${invalid.slice(0, 5).join(', ')}.` : `${locs.length} absolute HTTP(S) location(s).`, 'issue'),
      check('No duplicate loc entries', duplicates.length === 0, duplicates.length ? `Duplicate URL(s): ${duplicates.slice(0, 5).join(', ')}.` : 'No duplicate location values detected.', 'review'),
      check('lastmod values are parseable dates', invalidDates.length === 0, `${invalidDates.length} invalid of ${lastmods.length} lastmod value(s).`, 'review')
    ];
    return { checks, metrics: [['Root element', rootName || '—'], ['Locations', locs.length], ['Invalid URLs', invalid.length], ['Duplicates', duplicates.length], ['lastmod entries', lastmods.length], ['Invalid dates', invalidDates.length]], evidence: `XML namespace: ${root?.namespaceURI || 'not declared'}; sitemap type: ${rootName || 'unknown'}.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['sitemap'] =   analyzeSitemap;
})();
