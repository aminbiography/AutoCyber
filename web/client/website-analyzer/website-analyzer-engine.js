/**
 * Author: Mohammad Aminul Islam
 * File: website-analyzer-engine.js
 * Purpose: Dedicated website analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzeWebsite(source) {
    const doc = parseHtml(source);
    const title = (doc.querySelector('title')?.textContent || '').trim();
    const desc = doc.querySelector('meta[name="description" i]')?.content?.trim() || '';
    const imgs = [...doc.images];
    const links = [...doc.querySelectorAll('a[href]')];
    const ids = [...doc.querySelectorAll('[id]')].map(el => el.id).filter(Boolean);
    const duplicates = unique(ids.filter((id, i) => ids.indexOf(id) !== i));
    const jsonld = [...doc.querySelectorAll('script[type="application/ld+json" i]')];
    let jsonValid = 0;
    jsonld.forEach(s => { try { JSON.parse(s.textContent); jsonValid++; } catch {} });
    const checks = [
      check('Document title exists', !!title, title ? `Found title: “${title.slice(0, 160)}” (${title.length} characters).` : 'No <title> element was found.', 'issue'),
      check('Meta description exists', !!desc, desc ? `Found description (${desc.length} characters).` : 'No meta description was found.', 'issue'),
      check('HTML language is declared', !!doc.documentElement.getAttribute('lang'), doc.documentElement.getAttribute('lang') || 'The <html> element has no lang attribute.', 'issue'),
      check('Exactly one H1 is present', doc.querySelectorAll('h1').length === 1, `${doc.querySelectorAll('h1').length} H1 element(s) found.`, 'issue'),
      check('Images expose alt attributes', imgs.every(img => img.hasAttribute('alt')), `${imgs.filter(img => !img.hasAttribute('alt')).length} of ${imgs.length} image(s) are missing alt attributes.`, 'issue'),
      check('Links have href values', [...doc.querySelectorAll('a')].every(a => (a.getAttribute('href') || '').trim()), `${links.length} anchor(s) with href; ${doc.querySelectorAll('a').length - links.length} anchor(s) without href.`, 'review'),
      check('Element IDs are unique', duplicates.length === 0, duplicates.length ? `Duplicate ID value(s): ${duplicates.join(', ')}.` : `${ids.length} ID value(s), no duplicates detected.`, 'issue'),
      check('Embedded JSON-LD parses', jsonValid === jsonld.length, `${jsonValid}/${jsonld.length} JSON-LD block(s) parsed successfully.`, 'issue')
    ];
    return { checks, metrics: [['Words (approx.)', countWords(doc.body?.textContent || '')], ['Images', imgs.length], ['Links', links.length], ['Scripts', doc.scripts.length], ['Stylesheets', doc.querySelectorAll('link[rel~="stylesheet"]').length], ['JSON-LD blocks', jsonld.length]], evidence: `Page title: ${title || 'Missing'}; description: ${desc ? `${desc.length} characters` : 'Missing'}; heading count: ${[1,2,3,4,5,6].map(n => `H${n}:${doc.querySelectorAll('h'+n).length}`).join(' · ')}.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['website'] =   analyzeWebsite;
})();
