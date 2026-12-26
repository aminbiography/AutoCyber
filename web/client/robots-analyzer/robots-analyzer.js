/**
 * Author: Mohammad Aminul Islam
 * File: robots-analyzer.js
 * Purpose: Dedicated robots analysis module for AutoCyber Web Intelligence.
 * Execution: Browser-side source analysis; no external API required.
 */
(() => {
  'use strict';
  const parseHtml = source => new DOMParser().parseFromString(source, 'text/html');
const check = (label, ok, evidence, severity = 'review') => ({ label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity });
const unique = values => [...new Set(values)];
const absoluteUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; } };
const countWords = text => { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; };

  function analyzeRobots(source) {
    const lines = source.split(/\r?\n/);
    const directives = [], groups = [];
    let current = null;
    lines.forEach((raw, index) => {
      const line = raw.replace(/#.*/, '').trim();
      if (!line) return;
      const match = line.match(/^([A-Za-z][A-Za-z-]*)\s*:\s*(.*)$/);
      if (!match) { directives.push({ line: index + 1, key: 'invalid', value: line }); return; }
      const key = match[1].toLowerCase(), value = match[2].trim();
      directives.push({ line: index + 1, key, value });
      if (key === 'user-agent') { if (!current || current.rules.length) { current = { agents: [], rules: [] }; groups.push(current); } current.agents.push(value); }
      else if (['allow', 'disallow'].includes(key)) {
        if (!current) { current = { agents: [], rules: [] }; groups.push(current); }
        current.rules.push({ key, value, line: index + 1 });
      }
    });
    const agents = groups.flatMap(g => g.agents);
    const rules = groups.flatMap(g => g.rules);
    const sitemaps = directives.filter(d => d.key === 'sitemap');
    const unknown = directives.filter(d => !['user-agent','allow','disallow','sitemap','crawl-delay','host'].includes(d.key));
    const emptyDisallow = rules.filter(r => r.key === 'disallow' && !r.value);
    const checks = [
      check('At least one user-agent group is declared', agents.length > 0, `${agents.length} user-agent declaration(s) across ${groups.length} group(s).`, 'issue'),
      check('Allow / Disallow rules belong to a group', rules.every(r => groups.some(g => g.rules.includes(r) && g.agents.length)), `${rules.length} Allow / Disallow rule(s); rules without a preceding user-agent group may be ambiguous.`, 'issue'),
      check('Directive syntax is recognized', unknown.length === 0 && !directives.some(d => d.key === 'invalid'), `${unknown.length} unrecognized directive(s), ${directives.filter(d => d.key === 'invalid').length} malformed line(s).`, 'review'),
      check('Sitemap declarations use absolute URLs', sitemaps.every(s => absoluteUrl(s.value)), `${sitemaps.length} Sitemap declaration(s); ${sitemaps.filter(s => !absoluteUrl(s.value)).length} invalid URL(s).`, 'review'),
      check('No empty Disallow rule is mistaken for a block', emptyDisallow.length === 0, `${emptyDisallow.length} empty Disallow value(s). An empty Disallow generally does not block paths.`, 'review'),
      check('No unsupported crawl-delay assumptions', !directives.some(d => d.key === 'crawl-delay'), `${directives.filter(d => d.key === 'crawl-delay').length} crawl-delay directive(s). Support varies by crawler; Google does not use it.`, 'review')
    ];
    return { checks, metrics: [['User-agent groups', groups.length], ['Agent declarations', agents.length], ['Allow / Disallow rules', rules.length], ['Sitemap entries', sitemaps.length], ['Unrecognized directives', unknown.length], ['Source lines', lines.length]], evidence: `Agents: ${unique(agents).join(', ') || 'none'}; sitemap: ${sitemaps.map(s => s.value).join(', ') || 'none'}.` };
  }
  window.AutoCyberWebAnalyzers = window.AutoCyberWebAnalyzers || Object.create(null);
  window.AutoCyberWebAnalyzers['robots'] =   analyzeRobots;
})();
