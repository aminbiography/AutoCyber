/**
 * Author: Mohammad Aminul Islam
 * File: meta-tag-analyzer.js
 * Purpose: Dedicated meta analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzeMeta(source) {
    const doc = parseHtml(source);
    const title = (doc.querySelector('title')?.textContent || '').trim();
    const metas = [...doc.querySelectorAll('meta[name],meta[property]')];
    const keys = metas.map(m => `${m.hasAttribute('property') ? 'property' : 'name'}:${(m.getAttribute('property') || m.getAttribute('name') || '').toLowerCase()}`);
    const duplicates = unique(keys.filter((k, i) => keys.indexOf(k) !== i));
    const get = (key, attr = 'property') => doc.querySelector(`meta[${attr}="${key}" i]`)?.content?.trim() || '';
    const desc = get('description', 'name');
    const ogTitle = get('og:title'), ogDesc = get('og:description'), ogImage = get('og:image');
    const twCard = get('twitter:card', 'name'), twTitle = get('twitter:title', 'name'), twDesc = get('twitter:description', 'name'), twImage = get('twitter:image', 'name');
    const checks = [
      check('Title tag is present', !!title, title ? `${title.length} characters.` : 'Missing <title>.', 'issue'),
      check('Title length is within a practical review range', title.length >= 20 && title.length <= 60, `${title.length} characters. Search display lengths vary by device and query.`, 'review'),
      check('Description is present', !!desc, desc ? `${desc.length} characters.` : 'Missing meta description.', 'issue'),
      check('Description length is within a practical review range', desc.length >= 70 && desc.length <= 160, `${desc.length} characters. This is an editorial guideline, not a guaranteed snippet limit.`, 'review'),
      check('Open Graph title, description and image are present', !!(ogTitle && ogDesc && ogImage), `${[ogTitle, ogDesc, ogImage].filter(Boolean).length}/3 core Open Graph properties found.`, 'review'),
      check('Twitter Card type is declared', !!twCard, twCard || 'No twitter:card meta tag.', 'review'),
      check('Twitter title, description and image are present', !!(twTitle && twDesc && twImage), `${[twTitle, twDesc, twImage].filter(Boolean).length}/3 Twitter properties found.`, 'review'),
      check('No duplicate named / property metadata keys', duplicates.length === 0, duplicates.length ? `Duplicate key(s): ${duplicates.join(', ')}.` : `${metas.length} unique metadata entries.`, 'issue')
    ];
    return { checks, metrics: [['Meta entries', metas.length], ['Title chars', title.length], ['Description chars', desc.length], ['Open Graph fields', [ogTitle,ogDesc,ogImage].filter(Boolean).length+'/3'], ['Twitter fields', [twCard,twTitle,twDesc,twImage].filter(Boolean).length+'/4'], ['Duplicate keys', duplicates.length]], evidence: `Title: ${title || 'missing'}; description: ${desc || 'missing'}; duplicate keys: ${duplicates.join(', ') || 'none'}.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['meta'] =   analyzeMeta;
})();
