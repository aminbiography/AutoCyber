/**
 * Author: Mohammad Aminul Islam
 * File: accessibility-checker.js
 * Purpose: Dedicated accessibility analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzeAccessibility(source) {
    const doc = parseHtml(source);
    const images = [...doc.images];
    const missingAlt = images.filter(i => !i.hasAttribute('alt'));
    const emptyAlt = images.filter(i => i.hasAttribute('alt') && !i.alt.trim());
    const links = [...doc.querySelectorAll('a')];
    const buttons = [...doc.querySelectorAll('button,[role="button"]')];
    const controls = [...doc.querySelectorAll('input:not([type="hidden"]),select,textarea')];
    const hasName = el => { const image = el.querySelector('img[alt]'); const svgTitle = el.querySelector('svg title'); return !!((el.textContent || '').trim() || el.getAttribute('aria-label')?.trim() || el.getAttribute('aria-labelledby') || (image && image.alt.trim()) || (svgTitle && svgTitle.textContent.trim())); };
    const unlabeled = controls.filter(el => !(el.labels?.length) && !(el.id && doc.querySelector(`label[for="${CSS.escape(el.id)}"]`)) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'));
    const unnamedLinks = links.filter(a => !hasName(a));
    const unnamedButtons = buttons.filter(b => !hasName(b));
    const levels = [...doc.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => Number(h.tagName.slice(1)));
    const skipped = levels.some((v, i) => i > 0 && v > levels[i - 1] + 1);
    const checks = [
      check('Images have alt attributes', missingAlt.length === 0, `${missingAlt.length} of ${images.length} image(s) are missing alt attributes. Empty alt may be correct for decorative images.`, 'issue'),
      check('Links have discernible names', unnamedLinks.length === 0, `${unnamedLinks.length} of ${links.length} link(s) may have no accessible name.`, 'issue'),
      check('Buttons have discernible names', unnamedButtons.length === 0, `${unnamedButtons.length} of ${buttons.length} button-like control(s) may have no accessible name.`, 'issue'),
      check('Form controls have programmatic labels', unlabeled.length === 0, `${unlabeled.length} of ${controls.length} form control(s) lack a detected label association.`, 'issue'),
      check('Heading levels do not obviously skip', !skipped, `Heading sequence: ${levels.map(n => `H${n}`).join(' → ') || 'none'}.`, 'review'),
      check('Document language is declared', !!doc.documentElement.getAttribute('lang'), doc.documentElement.getAttribute('lang') || 'Missing lang attribute on <html>.', 'issue'),
      check('A main landmark is present', !!doc.querySelector('main,[role="main"]'), `${doc.querySelectorAll('main,[role="main"]').length} main landmark(s) found.`, 'review'),
      check('Page title is present', !!(doc.querySelector('title')?.textContent || '').trim(), (doc.querySelector('title')?.textContent || '').trim() || 'No page title found.', 'issue')
    ];
    return { checks, metrics: [['Images', images.length], ['Missing alt', missingAlt.length], ['Links without names', unnamedLinks.length], ['Buttons without names', unnamedButtons.length], ['Unlabeled controls', unlabeled.length], ['Heading elements', levels.length]], evidence: `Empty-alt images: ${emptyAlt.length}; main landmarks: ${doc.querySelectorAll('main,[role="main"]').length}; controls reviewed: ${controls.length}.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['accessibility'] =   analyzeAccessibility;
})();
