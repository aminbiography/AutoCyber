/**
 * Author: Mohammad Aminul Islam
 * File: performance-analyzer.js
 * Purpose: Dedicated performance analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzePerformance(source) {
    const doc = parseHtml(source);
    const imgs = [...doc.images];
    const scripts = [...doc.scripts].filter(s => s.src);
    const blocking = scripts.filter(s => !s.async && !s.defer && (s.type || '').toLowerCase() !== 'module');
    const styles = [...doc.querySelectorAll('link[rel~="stylesheet"]')];
    const inlineScripts = [...doc.scripts].filter(s => !s.src && s.textContent.trim());
    const inlineScriptBytes = inlineScripts.reduce((n, s) => n + s.textContent.length, 0);
    const inlineStyleBytes = [...doc.querySelectorAll('style')].reduce((n, s) => n + s.textContent.length, 0);
    const noDimensions = imgs.filter(i => !i.hasAttribute('width') || !i.hasAttribute('height'));
    const eagerImages = imgs.filter(i => !i.loading || i.loading === 'eager');
    const preloads = doc.querySelectorAll('link[rel="preload" i]').length;
    const preconnects = doc.querySelectorAll('link[rel="preconnect" i]').length;
    const checks = [
      check('External scripts use async, defer or module where appropriate', blocking.length === 0, `${blocking.length} of ${scripts.length} external script(s) lack async, defer or module. Review execution order before changing.`, 'review'),
      check('Images declare intrinsic dimensions', noDimensions.length === 0, `${noDimensions.length} of ${imgs.length} image(s) are missing width and/or height attributes.`, 'review'),
      check('Below-the-fold images can be lazy-loaded', eagerImages.length === 0, `${eagerImages.length} image(s) are not marked loading="lazy". Above-the-fold and LCP images may intentionally remain eager.`, 'review'),
      check('Stylesheet count is controlled', styles.length <= 5, `${styles.length} stylesheet link(s) detected in supplied source. This is a count, not a measured cost.`, 'review'),
      check('Inline script payload is modest', inlineScriptBytes <= 50000, `${inlineScriptBytes.toLocaleString()} characters across ${inlineScripts.length} inline script block(s).`, 'review'),
      check('Inline style payload is modest', inlineStyleBytes <= 20000, `${inlineStyleBytes.toLocaleString()} characters across ${doc.querySelectorAll('style').length} style block(s).`, 'review'),
      check('Resource hints are present where useful', preloads + preconnects > 0, `${preloads} preload and ${preconnects} preconnect hint(s) found. Their usefulness depends on actual critical resources.`, 'review')
    ];
    return { checks, metrics: [['Images', imgs.length], ['External scripts', scripts.length], ['Blocking candidates', blocking.length], ['Stylesheets', styles.length], ['Images without dimensions', noDimensions.length], ['Inline JS chars', inlineScriptBytes.toLocaleString()]], evidence: `Static source inventory only. No page was executed and no network timing was measured.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['performance'] =   analyzePerformance;
})();
