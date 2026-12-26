/**
 * Author: Mohammad Aminul Islam
 * File: schema-validator.js
 * Purpose: Dedicated schema analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzeSchema(source) {
    let blocks = [];
    const trimmed = source.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) blocks = [trimmed];
    else blocks = [...parseHtml(source).querySelectorAll('script[type="application/ld+json" i]')].map(s => s.textContent.trim());
    const parsed = [], errors = [];
    blocks.forEach((raw, i) => { try { parsed.push({ index: i + 1, value: JSON.parse(raw) }); } catch (e) { errors.push(`Block ${i + 1}: ${e.message}`); } });
    const objects = parsed.flatMap(p => Array.isArray(p.value) ? p.value : [p.value]);
    const types = objects.flatMap(o => Array.isArray(o?.['@type']) ? o['@type'] : o?.['@type'] ? [o['@type']] : []);
    const contexts = objects.filter(o => o && typeof o === 'object' && o['@context']).length;
    const graphCount = objects.reduce((n, o) => n + (Array.isArray(o?.['@graph']) ? o['@graph'].length : 0), 0);
    const malformedGraphs = objects.filter(o => o && Object.prototype.hasOwnProperty.call(o, '@graph') && !Array.isArray(o['@graph'])).length;
    const checks = [
      check('At least one JSON-LD block is supplied', blocks.length > 0, `${blocks.length} JSON-LD block(s) found in the supplied input.`, 'issue'),
      check('All JSON-LD blocks parse as JSON', errors.length === 0 && blocks.length > 0, errors.length ? errors.join(' | ') : `${parsed.length}/${blocks.length} block(s) parsed successfully.`, 'issue'),
      check('Top-level values are objects or arrays', objects.every(o => o && typeof o === 'object'), `${objects.length} top-level object(s) inspected.`, 'issue'),
      check('Schema context is declared', contexts === objects.length && objects.length > 0, `${contexts}/${objects.length} top-level object(s) include @context.`, 'review'),
      check('Schema type is declared', types.length > 0, types.length ? `Detected type(s): ${unique(types).join(', ')}.` : 'No @type property detected in top-level objects.', 'review'),
      check('Any @graph declarations use an array', malformedGraphs === 0, `${graphCount} @graph node(s) detected; ${malformedGraphs} malformed @graph declaration(s).`, 'issue')
    ];
    return { checks, metrics: [['JSON-LD blocks', blocks.length], ['Parsed blocks', parsed.length], ['Top-level objects', objects.length], ['Contexts', contexts], ['Types', unique(types).length], ['Graph nodes', graphCount]], evidence: `Detected schema type(s): ${unique(types).join(', ') || 'none'}. Parser errors: ${errors.join(' | ') || 'none'}.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['schema'] =   analyzeSchema;
})();
