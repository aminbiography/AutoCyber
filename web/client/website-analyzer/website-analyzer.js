/**
 * Author: Mohammad Aminul Islam
 * File: website-analyzer.js
 * Purpose: API-free, browser-based inspection of accessible or user-supplied HTML.
 *
 * Browser security note:
 * Cross-origin website requests are subject to CORS. When a target does not
 * permit browser access, the user can upload a saved HTML document for local
 * analysis. This tool does not claim to perform Lighthouse or field-metric tests.
 */
(() => {
  'use strict';

  const MAX_FILE_BYTES = 5 * 1024 * 1024;
  const FETCH_TIMEOUT_MS = 12000;

  const byId = (id) => document.getElementById(id);

  function safeUrl(value) {
    let url;
    try {
      url = new URL(value.trim());
    } catch {
      throw new Error('Enter a valid website URL, including https:// or http://.');
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error('Only HTTP and HTTPS website URLs are supported.');
    }
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.localhost') ||
        host === '::1' || /^127\./.test(host) ||
        /^10\./.test(host) || /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
      throw new Error('Local and private network addresses cannot be analyzed from this public tool.');
    }
    return url;
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function setStatus(message, kind = 'info') {
    const result = byId('web-audit-result');
    if (!result) return;
    result.replaceChildren();
    const styles = {
      info: 'text-cyan-300',
      error: 'text-rose-300',
      warning: 'text-amber-300',
      loading: 'text-cyan-300'
    };
    const wrap = node('div', 'flex items-start gap-3 text-sm text-slate-300');
    const icon = node('i', `fa-solid ${kind === 'error' ? 'fa-triangle-exclamation' : kind === 'loading' ? 'fa-circle-notch fa-spin' : kind === 'warning' ? 'fa-circle-exclamation' : 'fa-circle-info'} ${styles[kind] || styles.info} mt-0.5`);
    wrap.append(icon, node('span', '', message));
    result.append(wrap);
  }

  function getMeta(doc, name, attribute = 'name') {
    const item = doc.querySelector(`meta[${attribute}="${name}"]`);
    return item ? (item.getAttribute('content') || '').trim() : '';
  }

  function analyzeHtml(source, sourceLabel, sourceUrl = '') {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    const title = (doc.querySelector('title')?.textContent || '').trim();
    const description = getMeta(doc, 'description');
    const viewport = getMeta(doc, 'viewport');
    const robots = getMeta(doc, 'robots');
    const canonical = doc.querySelector('link[rel~="canonical"]')?.getAttribute('href')?.trim() || '';
    const lang = doc.documentElement.getAttribute('lang')?.trim() || '';
    const headings = [1, 2, 3, 4, 5, 6].map(level => ({ level, count: doc.querySelectorAll(`h${level}`).length }));
    const images = Array.from(doc.images);
    const missingAlt = images.filter(img => !img.hasAttribute('alt')).length;
    const emptyAlt = images.filter(img => img.hasAttribute('alt') && !img.getAttribute('alt').trim()).length;
    const links = Array.from(doc.querySelectorAll('a[href]'));
    const emptyLinks = links.filter(a => !a.textContent.trim() && !a.querySelector('img[alt], svg title')).length;
    const scripts = Array.from(doc.scripts);
    const stylesheets = Array.from(doc.querySelectorAll('link[rel~="stylesheet"]'));
    const jsonLd = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
    let jsonLdValid = 0, jsonLdInvalid = 0;
    jsonLd.forEach(script => { try { JSON.parse(script.textContent); jsonLdValid += 1; } catch { jsonLdInvalid += 1; } });
    const ids = Array.from(doc.querySelectorAll('[id]')).map(el => el.id).filter(Boolean);
    const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
    const forms = Array.from(doc.forms);
    const controls = Array.from(doc.querySelectorAll('input:not([type="hidden"]),select,textarea'));
    const unlabeledControls = controls.filter(el => {
      if (el.labels?.length) return false;
      const id = el.id;
      return !(id && doc.querySelector(`label[for="${CSS.escape(id)}"]`)) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby');
    }).length;
    const unnamedButtons = Array.from(doc.querySelectorAll('button,[role="button"]')).filter(el =>
      !el.textContent.trim() && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.querySelector('svg title')
    ).length;
    const externalLinks = links.filter(a => { try { return sourceUrl && new URL(a.href, sourceUrl).origin !== new URL(sourceUrl).origin; } catch { return false; } }).length;
    const internalLinks = Math.max(0, links.length - externalLinks);
    const blankTargets = links.filter(a => a.target === '_blank' && !/\bnoopener\b/i.test(a.rel)).length;
    const mixedContent = sourceUrl.startsWith('https:') ? Array.from(doc.querySelectorAll('[src], [href]')).filter(el => {
      const value = el.getAttribute('src') || el.getAttribute('href') || '';
      return /^http:\/\//i.test(value);
    }).length : 0;
    const inlineHandlers = doc.querySelectorAll('*').length ? Array.from(doc.querySelectorAll('*')).reduce((n, el) =>
      n + Array.from(el.attributes).filter(a => /^on/i.test(a.name)).length, 0) : 0;
    const text = (doc.body?.innerText || doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
    const wordCount = text ? text.split(' ').length : 0;
    const imageNoDimensions = images.filter(img => !img.hasAttribute('width') || !img.hasAttribute('height')).length;
    const imagesNotLazy = images.filter(img => !img.loading || img.loading === 'eager').length;
    const iframes = doc.querySelectorAll('iframe').length;
    const externalScripts = scripts.filter(el => el.src).length;
    const inlineScripts = scripts.filter(el => !el.src && el.textContent.trim()).length;
    const metaRefresh = Boolean(doc.querySelector('meta[http-equiv="refresh" i]'));
    const doctypePresent = /^\s*<!doctype\s+html/i.test(source);
    const charset = Boolean(doc.querySelector('meta[charset],meta[http-equiv="Content-Type" i]'));
    const ogTitle = getMeta(doc, 'og:title', 'property');
    const ogDescription = getMeta(doc, 'og:description', 'property');
    const ogImage = getMeta(doc, 'og:image', 'property');
    const twitterCard = getMeta(doc, 'twitter:card');
    const favicon = Boolean(doc.querySelector('link[rel~="icon"]'));
    const hreflang = doc.querySelectorAll('link[rel~="alternate"][hreflang]').length;
    const mainLandmarks = doc.querySelectorAll('main,[role="main"]').length;
    const headingsOutOfOrder = headings.slice(1).some((h, i) => h.count && headings.slice(0, i + 1).every(prev => !prev.count));
    const checks = [
      { group: 'SEO & metadata', label: 'Document title is present', ok: Boolean(title), detail: title ? `${title.length} characters` : 'No title element found' },
      { group: 'SEO & metadata', label: 'Meta description is present', ok: Boolean(description), detail: description ? `${description.length} characters` : 'No meta description found' },
      { group: 'SEO & metadata', label: 'Canonical URL is declared', ok: Boolean(canonical), detail: canonical || 'No canonical link found' },
      { group: 'SEO & metadata', label: 'Robots directive allows indexing', ok: !/\bnoindex\b/i.test(robots), detail: robots || 'No explicit robots meta directive' },
      { group: 'SEO & metadata', label: 'Open Graph metadata', ok: Boolean(ogTitle && ogDescription && ogImage), detail: `${[ogTitle, ogDescription, ogImage].filter(Boolean).length}/3 core properties found` },
      { group: 'SEO & metadata', label: 'Twitter Card metadata', ok: Boolean(twitterCard), detail: twitterCard || 'No twitter:card declaration' },
      { group: 'SEO & metadata', label: 'Favicon is declared', ok: favicon, detail: favicon ? 'Icon link found' : 'No icon link found' },
      { group: 'SEO & metadata', label: 'Hreflang annotations', ok: hreflang > 0, detail: `${hreflang} alternate language link(s)` },
      { group: 'Content & structure', label: 'Exactly one H1 heading', ok: headings[0].count === 1, detail: `${headings[0].count} H1 element(s) found` },
      { group: 'Content & structure', label: 'Heading hierarchy has no obvious skipped levels', ok: !headingsOutOfOrder, detail: headings.map(h => `H${h.level}: ${h.count}`).join(' · ') },
      { group: 'Content & structure', label: 'Main content landmark exists', ok: mainLandmarks > 0, detail: `${mainLandmarks} main landmark(s)` },
      { group: 'Content & structure', label: 'Text content is present', ok: wordCount > 0, detail: `Approximately ${wordCount} words in source text` },
      { group: 'Technical configuration', label: 'HTML5 doctype is present', ok: doctypePresent, detail: doctypePresent ? 'HTML doctype found' : 'Doctype missing or not HTML5' },
      { group: 'Technical configuration', label: 'Character encoding is declared', ok: charset, detail: charset ? 'Charset declaration found' : 'No charset meta declaration' },
      { group: 'Technical configuration', label: 'Document language is declared', ok: Boolean(lang), detail: lang || 'The html element has no lang attribute' },
      { group: 'Technical configuration', label: 'Viewport metadata is present', ok: Boolean(viewport), detail: viewport || 'No viewport meta tag found' },
      { group: 'Technical configuration', label: 'No meta refresh redirect', ok: !metaRefresh, detail: metaRefresh ? 'Meta refresh directive detected' : 'No meta refresh directive found' },
      { group: 'Accessibility', label: 'Images have alt attributes', ok: missingAlt === 0, detail: `${missingAlt} missing alt; ${emptyAlt} empty alt value(s)` },
      { group: 'Accessibility', label: 'Links have discernible content', ok: emptyLinks === 0, detail: `${emptyLinks} link(s) may have no accessible name` },
      { group: 'Accessibility', label: 'Form controls have labels', ok: unlabeledControls === 0, detail: `${unlabeledControls} of ${controls.length} control(s) lack a detectable label` },
      { group: 'Accessibility', label: 'Buttons have accessible names', ok: unnamedButtons === 0, detail: `${unnamedButtons} button(s) may have no accessible name` },
      { group: 'Accessibility', label: 'Element IDs are unique', ok: duplicateIds.length === 0, detail: duplicateIds.length ? `Duplicate: ${[...new Set(duplicateIds)].join(', ')}` : `${ids.length} unique ID(s)` },
      { group: 'Performance indicators', label: 'Images declare dimensions', ok: imageNoDimensions === 0, detail: `${imageNoDimensions} of ${images.length} image(s) missing width or height` },
      { group: 'Performance indicators', label: 'Images use lazy loading where declared', ok: imagesNotLazy === 0 || images.length === 0, detail: `${imagesNotLazy} image(s) are not marked loading="lazy" (not automatically an issue for above-fold images)` },
      { group: 'Performance indicators', label: 'External resource footprint', ok: externalScripts + stylesheets.length < 30, detail: `${externalScripts} external script(s), ${stylesheets.length} stylesheet link(s); count only, not load timing` },
      { group: 'Security signals', label: 'No HTTP mixed-content references', ok: mixedContent === 0, detail: `${mixedContent} HTTP resource reference(s) found in HTTPS page HTML` },
      { group: 'Security signals', label: 'New-tab links include noopener', ok: blankTargets === 0, detail: `${blankTargets} target="_blank" link(s) without rel="noopener"` },
      { group: 'Security signals', label: 'Inline event-handler attributes', ok: inlineHandlers === 0, detail: `${inlineHandlers} inline on* handler attribute(s); review against CSP policy` },
      { group: 'Navigation & links', label: 'Link references are populated', ok: links.length > 0 && links.every(a => a.getAttribute('href')?.trim()), detail: `${internalLinks} internal / ${externalLinks} external link(s); targets not fetched` },
      { group: 'Structured data', label: 'JSON-LD parses successfully', ok: jsonLdInvalid === 0, detail: `${jsonLdValid} valid block(s), ${jsonLdInvalid} invalid block(s)` }
    ];

    renderReport({
      sourceLabel, sourceUrl, title, description, headings, images: images.length, links: links.length,
      scripts: scripts.length, stylesheets: stylesheets.length, checks, jsonLdCount: jsonLd.length,
      metrics: { wordCount, forms: forms.length, controls: controls.length, iframes, externalScripts,
        inlineScripts, internalLinks, externalLinks, hreflang, missingAlt, emptyAlt, duplicateIds: [...new Set(duplicateIds)].length }
    });
  }

  function renderReport(data) {
    const result = byId('web-audit-result');
    if (!result) return;
    result.replaceChildren();
    const passed = data.checks.filter(check => check.ok).length;
    const failed = data.checks.length - passed;
    const groups = [...new Set(data.checks.map(check => check.group))];
    const header = node('div', 'flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5');
    const titleWrap = node('div');
    titleWrap.append(node('div', 'text-[10px] font-mono uppercase tracking-wider text-cyan-400', 'INTERNAL HTML INSPECTION'),
      node('h3', 'text-white font-semibold mt-1 break-all', data.sourceUrl || data.sourceLabel),
      node('p', 'text-xs text-slate-500 mt-1', 'Source: ' + data.sourceLabel));
    header.append(titleWrap, node('span', 'shrink-0 text-[10px] font-mono rounded-lg px-3 py-2 border border-emerald-500/20 bg-emerald-500/5 text-emerald-300', 'ANALYSIS COMPLETE · NO API'));
    result.append(header);

    const summary = node('div', 'grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5');
    [[ 'Checks passed', `${passed}/${data.checks.length}`, 'text-emerald-300' ],
      [ 'Needs review', String(failed), 'text-amber-300' ], [ 'Images / Links', `${data.images} / ${data.links}`, 'text-cyan-300' ],
      [ 'Scripts / CSS', `${data.scripts} / ${data.stylesheets}`, 'text-fuchsia-300' ]].forEach(([label, value, color]) => {
      const card = node('div', 'rounded-xl border border-indigo-500/15 bg-slate-900/80 p-3');
      card.append(node('div', 'text-[11px] text-slate-400', label), node('div', `text-xl font-bold mt-1 ${color}`, value)); summary.append(card);
    });
    result.append(summary);

    const metrics = node('section', 'rounded-xl border border-indigo-500/15 bg-slate-900/60 p-4 mb-4');
    metrics.append(node('h4', 'text-sm font-semibold text-white mb-3', 'Analysis overview'));
    const metricGrid = node('div', 'grid grid-cols-2 sm:grid-cols-4 gap-3');
    [['Approx. words', data.metrics.wordCount], ['Forms', data.metrics.forms], ['Form controls', data.metrics.controls],
      ['Iframes', data.metrics.iframes], ['Internal links', data.metrics.internalLinks], ['External links', data.metrics.externalLinks],
      ['External scripts', data.metrics.externalScripts], ['Inline scripts', data.metrics.inlineScripts], ['Hreflang links', data.metrics.hreflang],
      ['Missing image alt', data.metrics.missingAlt], ['Empty image alt', data.metrics.emptyAlt], ['Duplicate IDs', data.metrics.duplicateIds]
    ].forEach(([label, value]) => {
      const item = node('div', 'rounded-lg bg-slate-950/60 p-3');
      item.append(node('div', 'text-[10px] text-slate-500', label), node('div', 'text-sm font-semibold text-slate-200 mt-1', String(value)));
      metricGrid.append(item);
    });
    metrics.append(metricGrid); result.append(metrics);

    const overview = node('section', 'rounded-xl border border-indigo-500/15 bg-slate-900/60 p-4 mb-4');
    overview.append(node('h4', 'text-sm font-semibold text-white mb-3', 'Page metadata & structure'));
    [['Title', data.title || 'Missing'], ['Meta description', data.description || 'Missing'],
      ['Heading counts', data.headings.map(h => `H${h.level}: ${h.count}`).join(' · ')], ['JSON-LD blocks', String(data.jsonLdCount)]].forEach(([label, value]) => {
      const row = node('div', 'py-2 border-b border-slate-800 last:border-0');
      row.append(node('div', 'text-[10px] uppercase tracking-wide text-slate-500', label), node('div', 'text-xs text-slate-300 mt-1 break-words', value)); overview.append(row);
    });
    result.append(overview);

    const details = node('div', 'space-y-4');
    groups.forEach(group => {
      const section = node('section', 'rounded-xl border border-indigo-500/15 bg-slate-900/60 p-4');
      const groupChecks = data.checks.filter(check => check.group === group);
      const groupPassed = groupChecks.filter(check => check.ok).length;
      section.append(node('h4', 'text-sm font-semibold text-white mb-2', `${group} · ${groupPassed}/${groupChecks.length} passed`));
      groupChecks.forEach(check => {
        const row = node('div', 'flex items-start gap-2 py-2 border-t border-slate-800 first:border-0');
        row.append(node('i', `fa-solid ${check.ok ? 'fa-circle-check text-emerald-400' : 'fa-circle-exclamation text-amber-400'} mt-0.5`));
        const copy = node('div', 'min-w-0');
        copy.append(node('div', 'text-xs text-slate-200', check.label), node('div', 'text-[11px] text-slate-500 mt-0.5 break-words', check.detail));
        row.append(copy); section.append(row);
      });
      details.append(section);
    });
    result.append(details);
    result.append(node('p', 'text-[11px] text-slate-500 mt-4', 'Scope: checks inspect supplied HTML source only. Resource URLs are counted, not fetched. The analyzer does not crawl linked pages, execute target scripts, verify DNS/TLS or HTTP headers, measure Core Web Vitals, or produce a Lighthouse score. Findings are indicators for review, not a full compliance or security certification.'));
  }

  function renderRestrictedReport(url, durationMs, reason) {
    const result = byId('web-audit-result');
    if (!result) return;
    result.replaceChildren();

    const report = node('div', 'space-y-5');
    report.id = 'website-intelligence-report';
    const header = node('div', 'flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3');
    const heading = node('div');
    heading.append(
      node('div', 'text-[10px] font-mono tracking-widest text-cyan-400 uppercase', 'WEBSITE INTELLIGENCE REPORT'),
      node('h3', 'text-xl font-bold text-white mt-1', 'Analysis overview'),
      node('a', 'text-sm text-cyan-300 break-all hover:underline mt-2 inline-block', url.href)
    );
    const link = heading.querySelector('a');
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    header.append(heading, node('span', 'text-[10px] font-mono text-amber-300 border border-amber-500/20 bg-amber-500/5 rounded-lg px-3 py-2', 'ACCESS RESTRICTED'));
    report.append(header);

    const cards = node('div', 'grid grid-cols-2 lg:grid-cols-4 gap-3');
    const metrics = [
      ['SEO Analysis', 'Unavailable', 'HTML could not be read'],
      ['Performance', `${Math.max(0, Math.round(durationMs))} ms`, 'Browser fetch duration only'],
      ['Security', url.protocol === 'https:' ? 'HTTPS' : 'HTTP', 'URL scheme only'],
      ['Availability', 'Unverified', 'Not confirmed offline']
    ];
    metrics.forEach(([label, value, note]) => {
      const card = node('div', 'rounded-xl border border-indigo-500/20 bg-slate-900/80 p-3');
      card.append(node('div', 'text-[11px] text-slate-400', label),
        node('div', 'text-lg font-bold text-white mt-1', value),
        node('div', 'text-[10px] text-slate-500 mt-1', note));
      cards.append(card);
    });
    report.append(cards);

    const findings = node('section', 'rounded-xl border border-indigo-500/20 bg-slate-900/60 p-4');
    findings.append(node('h4', 'text-sm font-semibold text-white', 'Analysis findings'));
    findings.append(node('p', 'text-xs text-slate-300 mt-2', 'The URL passed local validation, but the browser could not obtain a readable response. Treat availability as unverified, not offline.'));
    const sections = [
      ['SEO & page structure', 'HTML content unavailable', 'The target did not provide a browser-readable CORS response. SEO elements cannot be inspected from this page.'],
      ['Performance', 'Browser request duration', `${Math.max(0, Math.round(durationMs))} ms measured from this browser. This is a single fetch measurement, not a lab performance score or Core Web Vitals.`],
      ['Security signals', url.protocol === 'https:' ? 'HTTPS URL' : 'HTTP URL', url.protocol === 'https:' ? 'The submitted URL uses HTTPS. This does not independently validate certificate quality or the site’s overall security.' : 'The submitted URL uses HTTP and does not use an encrypted HTTPS connection.'],
      ['Availability', 'Availability could not be verified', 'The browser could not read a response. This does not prove that the website is offline.']
    ];
    sections.forEach(([title, label, detail]) => {
      const item = node('div', 'border-t border-slate-800 mt-3 pt-3');
      item.append(node('div', 'text-[10px] uppercase tracking-wide text-cyan-300', title),
        node('div', 'text-xs font-semibold text-white mt-1', label),
        node('p', 'text-xs text-slate-400 mt-1', detail));
      findings.append(item);
    });
    report.append(findings);

    const limitations = node('section', 'rounded-xl border border-amber-500/20 bg-amber-500/5 p-4');
    limitations.append(node('h4', 'text-sm font-semibold text-amber-200', 'Unavailable / limited checks'));
    limitations.append(node('p', 'text-xs text-slate-300 mt-2', 'The request failed or was blocked by CORS, DNS, TLS, network policy, a browser extension, or the target server. Browser JavaScript cannot reliably distinguish these causes.'));
    limitations.append(node('p', 'text-xs text-slate-300 mt-2', 'When a website does not allow cross-origin access, its HTML, HTTP status, and response headers cannot be inspected from this client.'));
    report.append(limitations);

    const recommendations = node('section', 'rounded-xl border border-indigo-500/20 bg-slate-900/60 p-4');
    recommendations.append(node('h4', 'text-sm font-semibold text-white', 'Recommendations'));
    recommendations.append(node('p', 'text-xs text-slate-300 mt-2', 'Allow trusted cross-origin inspection'));
    recommendations.append(node('p', 'text-xs text-slate-400 mt-1', 'If you control the target website, configure an appropriate Access-Control-Allow-Origin response header for the AutoCyber origin. Do not use a permissive wildcard when credentials or sensitive content are involved.'));
    recommendations.append(node('p', 'text-xs text-slate-300 mt-3', 'Use server-side inspection for deeper analysis'));
    recommendations.append(node('p', 'text-xs text-slate-400 mt-1', 'A future AutoCyber Python server can retrieve public pages and inspect response headers under strict SSRF protections.'));
    report.append(recommendations);

    const footer = node('p', 'text-[10px] text-slate-500', `Browser-only assessment · Generated ${new Date().toLocaleString()} · Request result: ${reason}`);
    report.append(footer);
    result.append(report);

    const actions = node('div', 'flex flex-wrap gap-2 mt-4');
    const pdfButton = node('button', 'brand-gradient-btn rounded-xl px-4 py-2.5 text-xs font-semibold text-white inline-flex items-center gap-2', 'Download PDF Report ↓');
    pdfButton.type = 'button';
    pdfButton.addEventListener('click', () => openPrintableReport(report, url.href));
    actions.append(pdfButton);
    const htmlButton = node('button', 'rounded-xl border border-indigo-500/30 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-indigo-500/10', 'Download HTML Report');
    htmlButton.type = 'button';
    htmlButton.addEventListener('click', () => downloadHtmlReport(report, url.hostname));
    actions.append(htmlButton);
    result.append(actions);
  }

  function reportDocument(report, title) {
    const clone = report.cloneNode(true);
    clone.querySelectorAll('a').forEach(a => {
      a.style.color = '#0891b2';
      a.style.textDecoration = 'underline';
    });
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - Website Intelligence Report</title><style>
      *{box-sizing:border-box}body{font:14px/1.55 Inter,Arial,sans-serif;color:#172033;background:#fff;margin:0;padding:36px}
      h3{font-size:25px;margin:8px 0;color:#101827}h4{font-size:16px;margin:0;color:#111827}
      p{margin:8px 0;color:#374151}.text-cyan-400,.text-cyan-300{color:#087e9b}.text-white{color:#111827}
      .text-slate-400,.text-slate-300,.text-slate-500{color:#4b5563}.text-amber-300,.text-amber-200{color:#92400e}
      .text-emerald-300{color:#047857}.text-xs{font-size:12px}.text-sm{font-size:14px}.text-lg{font-size:19px}
      .font-bold,.font-semibold{font-weight:700}.uppercase{text-transform:uppercase}.tracking-widest{letter-spacing:.12em}
      .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.rounded-xl{border-radius:10px}
      .border{border:1px solid #d1d5db}.border-t{border-top:1px solid #e5e7eb}.p-3{padding:12px}.p-4{padding:16px}
      .mt-1{margin-top:4px}.mt-2{margin-top:8px}.mt-3{margin-top:12px}.mt-5{margin-top:20px}.pt-3{padding-top:12px}
      .space-y-5>*+*{margin-top:20px}.break-all{overflow-wrap:anywhere}
      @media(max-width:650px){body{padding:18px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media print{body{padding:18px}@page{size:A4;margin:14mm}}
    </style></head><body>${clone.outerHTML}<script>window.addEventListener('load',()=>window.print());</script></body></html>`;
  }

  function openPrintableReport(report, hostname) {
    const win = window.open('', '_blank');
    if (!win) {
      setStatus('Your browser blocked the report window. Allow pop-ups for this site and try again.', 'warning');
      return;
    }
    win.opener = null;
    win.document.open();
    win.document.write(reportDocument(report, hostname));
    win.document.close();
  }

  function downloadHtmlReport(report, hostname) {
    const blob = new Blob([reportDocument(report, hostname)], { type: 'text/html;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = `${hostname || 'website'}-intelligence-report.html`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  async function inspectUrl(rawUrl) {
    const url = safeUrl(rawUrl);
    const started = performance.now();
    setStatus('Attempting to retrieve page HTML. Browser access may be restricted by the target website’s CORS policy.', 'loading');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(url.href, {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'Accept': 'text/html,application/xhtml+xml' }
      });
      const duration = performance.now() - started;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const type = response.headers.get('content-type') || '';
      if (type && !/html|xhtml/i.test(type)) throw new Error('Non-HTML response');
      const source = await response.text();
      if (!source.trim()) throw new Error('Empty response');
      if (source.length > MAX_FILE_BYTES) throw new Error('Response exceeds 5 MB');
      analyzeHtml(source, 'Direct browser fetch', url.href);
    } catch (error) {
      const duration = performance.now() - started;
      const reason = error.name === 'AbortError' ? 'Timed out' : error.message || 'Browser request failed';
      renderRestrictedReport(url, duration, reason);
    } finally {
      window.clearTimeout(timeout);
    }
  }


  function bind() {
    const form = byId('web-audit-form');
    const urlInput = byId('web-audit-url');
    const fileInput = byId('web-audit-file');
    const refreshButton = byId('web-audit-refresh');
    if (!form || !urlInput || !fileInput) return;

    refreshButton?.addEventListener('click', () => {
      // Reset only the Website Analyzer section; do not rerun the audit or
      // reload the surrounding AutoCyber application.
      urlInput.value = '';
      fileInput.value = '';
      setStatus('Enter a public URL to attempt a direct HTML inspection. If the website blocks browser access through CORS, upload its saved HTML file instead. The analyzer will not invent performance scores or claim to run Lighthouse.');
      urlInput.focus();
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      inspectUrl(urlInput.value).catch(error => setStatus(error.message, 'error'));
    });

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      if (file.size > MAX_FILE_BYTES) {
        setStatus('The selected file exceeds the 5 MB limit.', 'error');
        fileInput.value = '';
        return;
      }
      try {
        setStatus('Reading and analyzing the selected HTML file locally…', 'loading');
        const source = await file.text();
        if (!source.trim()) throw new Error('The selected file is empty.');
        analyzeHtml(source, `Uploaded file: ${file.name}`, urlInput.value.trim());
      } catch (error) {
        setStatus(error.message || 'The HTML file could not be read.', 'error');
      } finally {
        fileInput.value = '';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind, { once: true });
  } else {
    bind();
  }
})();
