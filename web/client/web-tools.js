/**
 * Author: Mohammad Aminul Islam
 * File: web-tools.js
 * Purpose: Web Engineering tools, including domain intelligence and evidence-based analyzers and result-aware prompt builder.
 * Hosting: Static HTML/CSS/JavaScript; no paid APIs or server dependency.
 */
(() => {
  'use strict';

  const MAX_FILE_BYTES = 5 * 1024 * 1024;
  const $ = (id) => document.getElementById(id);
  let activeTool = 'website';
  let lastReport = null;

  const tools = {
    'whois-dns': { title: 'WHOIS & DNS Analyzer', kicker: 'DOMAIN INTELLIGENCE', description: 'Inspect public domain registration data through RDAP and query common DNS record types through a public DNS-over-HTTPS resolver. Results depend on registry and resolver availability.', label: 'Domain name', placeholder: 'example.com', accept: '', mode: 'domain' },
    website: { title: 'Website Analyzer', kicker: 'WEBSITE INTELLIGENCE', description: 'Inspect supplied HTML for document structure, technical metadata, links, images, scripts, duplicate IDs and embedded structured data.', label: 'Optional pasted HTML source', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.html,.htm,text/html', mode: 'html' },
    performance: { title: 'Performance Analyzer', kicker: 'RUNTIME EFFICIENCY', description: 'Review source-level performance indicators including image dimensions and loading hints, script execution attributes, stylesheet footprint and resource hints.', label: 'Optional pasted HTML source', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.html,.htm,text/html', mode: 'html' },
    'canonical-indexability': { title: 'Canonical URL & Indexability Checker', kicker: 'CANONICAL & INDEX CONTROL', description: 'Inspect canonical link declarations, URL validity, duplicate canonical tags and page-level indexing directives. Review the signals visible in supplied HTML without claiming confirmed search-engine index status.', label: 'Optional pasted HTML source', placeholder: 'Paste the page HTML when direct URL access is blocked…', accept: '.html,.htm,text/html', mode: 'html' },
    seo: { title: 'SEO Analyzer', kicker: 'SEARCH VISIBILITY', description: 'Review on-page search signals: title, description, canonical URL, index directives, language, heading structure and link references.', label: 'Optional pasted HTML source', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.html,.htm,text/html', mode: 'html' },
    meta: { title: 'Meta Tag Analyzer', kicker: 'PAGE METADATA', description: 'Inventory title and meta declarations, inspect Open Graph and Twitter Card coverage, and flag duplicate or unusually sized metadata.', label: 'Optional pasted HTML source', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.html,.htm,text/html', mode: 'html' },
    schema: { title: 'Schema Markup Validator', kicker: 'STRUCTURED DATA', description: 'Parse embedded JSON-LD blocks and inspect their JSON structure, context, type declarations and graph usage. This is a syntax and structure check, not a full Schema.org validator.', label: 'Optional pasted HTML or JSON-LD source', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.html,.htm,.json,application/json,text/html', mode: 'schema' },
    sitemap: { title: 'Sitemap Analyzer', kicker: 'CRAWL DISCOVERY', description: 'Parse an XML sitemap or sitemap index and inspect root structure, location entries, absolute URLs, duplicate locations and last-modified values.', label: 'Optional pasted sitemap XML', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.xml,application/xml,text/xml', mode: 'xml' },
    robots: { title: 'Robots.txt Analyzer', kicker: 'CRAWL DIRECTIVES', description: 'Read robots.txt directives, identify user-agent groups, Allow / Disallow rules, Sitemap declarations and directives that are not part of the core robots.txt convention.', label: 'Optional pasted robots.txt content', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.txt,text/plain', mode: 'text' },
    'technology-stack': { title: 'Website Technology Stack Inspector', kicker: 'PLATFORM & TECHNOLOGY INTELLIGENCE', description: 'Identify recognizable website platforms and public technology fingerprints from accessible HTML, script references, stylesheet paths and metadata. Findings include evidence and confidence; unavailable technologies are not guessed.', label: 'Website URL', placeholder: 'https://example.com', accept: '.html,.htm,text/html', mode: 'technology-stack' },
    broken: { title: 'Broken Link Checker', kicker: 'LINK VALIDATION INTELLIGENCE', description: 'Scan a page URL, extract its links, verify destinations where browser access permits, and report exact broken URLs with source-page context. CORS-restricted checks are reported as unverified, not broken.', label: 'Website or page URL', placeholder: 'https://example.com/page', accept: '.html,.htm,text/html', mode: 'broken-links' },
    accessibility: { title: 'Accessibility Checker', kicker: 'INCLUSIVE EXPERIENCE', description: 'Run source-level checks for image alternatives, accessible names, form labels, heading order, document language and primary landmarks.', label: 'Optional pasted HTML source', placeholder: 'Use this fallback if direct URL access is blocked…', accept: '.html,.htm,text/html', mode: 'html' }
  };

  function parseHtml(source) {
    return new DOMParser().parseFromString(source, 'text/html');
  }
  function check(label, ok, evidence, severity = 'review') {
    return { label, ok: Boolean(ok), evidence: String(evidence), severity: ok ? 'pass' : severity };
  }
  function unique(values) { return [...new Set(values)]; }
  function absoluteUrl(value) {
    try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol); } catch { return false; }
  }
  function countWords(text) { const clean = text.trim(); return clean ? clean.split(/\s+/).length : 0; }

















  function analyze(source, toolId, context = {}) {
    const analyzer = window.AutoCyberWebAnalyzers?.[toolId];
    if (typeof analyzer !== 'function') throw new Error(`Analyzer module not loaded: ${toolId}.`);
    return analyzer(source, context);
  }

  function addText(parent, tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    parent.append(el);
    return el;
  }

  function renderReport(report, toolId, targetId = 'web-tool-results') {
    const target = $(targetId);
    if (!target) return;
    target.replaceChildren();
    const passed = report.checks.filter(c => c.ok).length;
    const failed = report.checks.length - passed;
    const head = document.createElement('div');
    head.className = 'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3';
    const title = document.createElement('div');
    addText(title, 'div', 'text-[10px] font-mono uppercase tracking-widest text-cyan-400', 'AUTOCYBER · WEB ENGINEERING');
    addText(title, 'h4', 'text-lg font-bold text-white mt-1', 'AutoCyber Website Analysis Report');
    addText(title, 'p', 'text-xs text-slate-400 mt-1', `${tools[toolId].title} · Local Analysis`);
    addText(title, 'p', 'text-xs text-slate-500 mt-1', `Completed ${new Date().toLocaleString()}. Source was processed in this browser.`);
    head.append(title);
    const actions = document.createElement('div');
    actions.className = 'flex flex-wrap items-center gap-2';
    addText(actions, 'span', 'text-[10px] font-mono rounded-lg px-3 py-2 border border-emerald-500/20 bg-emerald-500/5 text-emerald-300', 'ANALYSIS COMPLETE');
    const download = document.createElement('button');
    const pdfDownload = document.createElement('button');
    pdfDownload.type = 'button';
    pdfDownload.className = 'web-tool-secondary ac-gradient-stroke-white-hover';
    pdfDownload.innerHTML = '<i class="fa-solid fa-file-pdf mr-1.5"></i>Download PDF';
    pdfDownload.addEventListener('click', () => downloadWebToolPdf(report, toolId));
    const jsonDownload = document.createElement('button');
    jsonDownload.type = 'button';
    jsonDownload.className = 'web-tool-secondary ac-gradient-stroke-white-hover';
    jsonDownload.innerHTML = '<i class="fa-solid fa-file-code mr-1.5"></i>Download JSON';
    jsonDownload.addEventListener('click', () => downloadWebToolJson(report, toolId));
    actions.append(pdfDownload, jsonDownload);
    head.append(actions);
    target.append(head);

    const summary = document.createElement('div');
    summary.className = 'grid grid-cols-2 sm:grid-cols-4 gap-3';
    [['Checks passed', `${passed}/${report.checks.length}`, 'text-emerald-300'], ['Needs review', String(failed), 'text-amber-300'], ['Tool', tools[toolId].title, 'text-cyan-300'], ['Mode', 'Local / static', 'text-indigo-300']].forEach(([label, value, color]) => {
      const card = document.createElement('div'); card.className = 'rounded-xl border border-indigo-500/15 bg-slate-900/75 p-3 min-w-0';
      addText(card, 'div', 'text-[10px] text-slate-500', label); addText(card, 'div', `text-sm sm:text-base font-bold mt-1 break-words ${color}`, value); summary.append(card);
    });
    target.append(summary);

    const metricGrid = document.createElement('div'); metricGrid.className = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2';
    report.metrics.forEach(([label, value]) => { const card = document.createElement('div'); card.className = 'rounded-lg border border-indigo-500/10 bg-slate-900/60 p-3'; addText(card, 'div', 'text-[10px] text-slate-500', label); addText(card, 'div', 'text-sm font-semibold text-slate-200 mt-1 break-words', String(value)); metricGrid.append(card); });
    target.append(metricGrid);

    const evidence = document.createElement('div'); evidence.className = 'rounded-xl border border-indigo-500/15 bg-slate-900/50 p-4';
    addText(evidence, 'h5', 'text-xs font-bold uppercase tracking-wider text-slate-300 mb-2', 'Source evidence');
    addText(evidence, 'p', 'text-xs text-slate-400 break-words', report.evidence); target.append(evidence);

    const checksWrap = document.createElement('div'); checksWrap.className = 'rounded-xl border border-indigo-500/15 bg-slate-900/50 p-4';
    addText(checksWrap, 'h5', 'text-xs font-bold uppercase tracking-wider text-slate-300 mb-2', 'Automated checks');
    report.checks.forEach(item => {
      const row = document.createElement('div'); row.className = 'web-tool-check-row';
      const icon = document.createElement('i'); icon.className = `fa-solid ${item.ok ? 'fa-circle-check text-emerald-400' : 'fa-circle-exclamation text-amber-300'} mt-0.5`;
      const body = document.createElement('div'); body.className = 'min-w-0';
      addText(body, 'div', 'text-xs font-semibold text-slate-200', item.label);
      addText(body, 'p', 'text-[11px] text-slate-500 mt-1 break-words', item.evidence);
      row.append(icon, body); checksWrap.append(row);
    });
    target.append(checksWrap);

    const limitation = document.createElement('div'); limitation.className = 'rounded-xl border border-amber-500/15 bg-amber-500/5 p-4';
    addText(limitation, 'div', 'text-[10px] font-mono tracking-wider text-amber-300 mb-1', 'SCOPE & LIMITATIONS');
    const notes = {
      website: 'Inspects only the supplied source. It does not crawl linked pages, execute scripts, fetch resources, verify HTTP responses, DNS, TLS or server headers.',
      performance: 'Static source indicators only. This does not execute the page or measure Core Web Vitals, LCP, INP, CLS, real-user data, network transfer size or Lighthouse scores.',
      seo: 'Reviews source-level on-page signals only. It cannot confirm indexing, rankings, rendered content, backlinks, search snippets or crawler access.',
      meta: 'Reviews metadata text and declarations only. It does not predict final search snippets or social-platform rendering, which can vary by platform and context.',
      schema: 'Checks JSON syntax and a limited structural subset. It does not validate every Schema.org property, Google rich-result eligibility or search appearance.',
      sitemap: 'Parses the supplied XML only. It does not fetch listed URLs, verify page status, confirm search-engine discovery or enforce all sitemap protocol size limits.',
      robots: 'Parses directive syntax and grouping in the supplied text. Robots.txt is a crawler request, not access control; crawler support for directives varies.',
      'canonical-indexability': 'Checks canonical markup and indexing directives visible in supplied HTML. It cannot inspect non-exposed X-Robots-Tag response headers, robots.txt rules, authentication, crawler rendering or actual search-engine index status. A missing noindex directive does not prove that a page is indexed.',
      accessibility: 'Source-level automated checks are not a WCAG conformance audit. Keyboard operation, screen-reader behavior, contrast, focus order and dynamic states require manual and assistive-technology testing.'
    };
    addText(limitation, 'p', 'text-[11px] text-slate-400 leading-relaxed', notes[toolId]); target.append(limitation);
  }

  function createWebToolReportPayload(report, toolId) {
    return {
      reportTitle: 'AutoCyber Website Analysis Report',
      brand: 'AutoCyber',
      tool: tools[toolId].title,
      generatedAt: new Date().toISOString(),
      processing: 'Local browser analysis of supplied source; no external API.',
      summary: {
        checksPassed: report.checks.filter(item => item.ok).length,
        needsReview: report.checks.filter(item => !item.ok).length
      },
      metrics: report.metrics.map(([label, value]) => ({ label, value })),
      evidence: report.evidence,
      checks: report.checks.map(item => ({
        label: item.label,
        status: item.ok ? 'passed' : 'needs-review',
        evidence: item.evidence
      }))
    };
  }

  function saveWebToolBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadWebToolJson(report, toolId) {
    const payload = createWebToolReportPayload(report, toolId);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    saveWebToolBlob(blob, `autocyber-${toolId}-analysis-report-${new Date().toISOString().slice(0, 10)}.json`);
  }

  function downloadWebToolPdf(report, toolId) {
    const payload = createWebToolReportPayload(report, toolId);
    const plain = value => String(value ?? '').replace(/[^\x20-\x7E]/g, '?');
    const wrap = (value, max = 88) => {
      const words = plain(value).split(/\s+/);
      const rows = [];
      let row = '';
      words.forEach(word => {
        if (row && (row + ' ' + word).length > max) { rows.push(row); row = word; }
        else row = row ? row + ' ' + word : word;
      });
      if (row) rows.push(row);
      return rows.length ? rows : [''];
    };
    const lines = [
      'AutoCyber Website Analysis Report',
      `${payload.tool} | Local Analysis`,
      `Generated: ${new Date(payload.generatedAt).toLocaleString()}`,
      ' ',
      'SUMMARY',
      `Checks passed: ${payload.summary.checksPassed}`,
      `Needs review: ${payload.summary.needsReview}`,
      ' ',
      'METRICS',
      ...payload.metrics.flatMap(metric => wrap(`${metric.label}: ${metric.value}`)),
      ' ',
      'SOURCE EVIDENCE',
      ...wrap(payload.evidence),
      ' ',
      'AUTOMATED CHECKS',
      ...payload.checks.flatMap(item => [
        ...wrap(`${item.status.toUpperCase()} - ${item.label}`),
        ...wrap(item.evidence).map(line => `  ${line}`)
      ]),
      ' ',
      'SCOPE',
      'This report reflects local analysis of the supplied source only. Findings should be',
      'validated in the target environment before being treated as confirmed production issues.',
      ' ',
      'AutoCyber | Web Engineering'
    ];
    const pages = [];
    for (let i = 0; i < lines.length; i += 48) pages.push(lines.slice(i, i + 48));
    const objects = [];
    const addObject = value => { objects.push(value); return objects.length; };
    const catalogId = addObject('');
    const pagesId = addObject('');
    const fontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const pageIds = [];
    pages.forEach((pageLines, pageIndex) => {
      const stream = [
        'BT',
        '/F1 10 Tf',
        '50 790 Td',
        '14 TL',
        ...pageLines.flatMap((line, index) => {
          const safe = plain(line).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
          return [index === 0 ? `(${safe}) Tj` : `T* (${safe}) Tj`];
        }),
        'ET'
      ].join('\n');
      const streamId = addObject(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${streamId} 0 R >>`);
      pageIds.push(pageId);
    });
    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach(offset => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    saveWebToolBlob(new Blob([pdf], { type: 'application/pdf' }), `autocyber-${toolId}-analysis-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  const STARTER_INSTRUCTIONS = [
    {
      title: 'Prioritize Analysis Findings',
      instruction: 'AutoCyber Assistant, generate an advanced AI prompt to prioritize website analysis findings by severity, user impact, technical risk, and urgency. Require evidence-based explanations and a clear order of work.'
    },
    {
      title: 'Create an Actionable Remediation Plan',
      instruction: 'AutoCyber Assistant, generate an advanced AI prompt to create an actionable remediation plan for the website analysis findings. Include implementation guidance, dependencies, validation steps, and regression risks.'
    },
    {
      title: 'Review Limitations and Verification',
      instruction: 'AutoCyber Assistant, generate an advanced AI prompt to review the analysis limitations and verification requirements. Separate confirmed evidence from assumptions and identify the manual or external checks still needed.'
    }
  ];

  function renderStarterInstructions() {
    const wrap = $('web-tool-prompts');
    if (!wrap) return;
    wrap.replaceChildren();

    const intro = document.createElement('p');
    intro.className = 'text-xs text-slate-400 leading-relaxed';
    intro.textContent = 'Copy a starter instruction and paste it into AutoCyber Assistant. The assistant will prepare a detailed prompt for use with an external AI platform.';
    wrap.append(intro);

    STARTER_INSTRUCTIONS.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'web-tool-starter-card rounded-xl border border-indigo-500/15 bg-slate-950/60 p-3';

      const row = document.createElement('div');
      row.className = 'flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2';

      addText(row, 'div', 'text-xs font-semibold text-slate-200', `${index + 1}. ${item.title}`);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'web-tool-secondary ac-gradient-stroke-white-hover web-tool-copy self-start sm:self-auto';
      button.innerHTML = '<i class="fa-regular fa-copy"></i><span>Copy Instruction</span>';
      button.addEventListener('click', () => copyText(item.instruction, button));

      const description = document.createElement('p');
      description.className = 'text-[10px] text-slate-500 leading-relaxed';
      description.textContent = item.instruction;

      row.append(button);
      card.append(row, description);
      wrap.append(card);
    });
  }

  function buildPrompts(report, toolId) {
    const failed = report.checks.filter(c => !c.ok).map(c => `- ${c.label}: ${c.evidence}`);
    const passed = report.checks.filter(c => c.ok).map(c => `- ${c.label}: ${c.evidence}`);
    const summary = `${tools[toolId].title} findings\nNeeds review (${failed.length}):\n${failed.join('\n') || '- None'}\nPassed (${passed.length}):\n${passed.join('\n') || '- None'}\nEvidence: ${report.evidence}`;

    // Share the latest locally generated findings with the same-page assistant.
    window.AutoCyberPromptContext = { title: tools[toolId].title, summary };

    // Keep the starter-instruction section visually constant before and after analysis.
    renderStarterInstructions();
  }

  async function copyText(text, button) {
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const area = document.createElement('textarea'); area.value = text; area.style.position = 'fixed'; area.style.opacity = '0'; document.body.append(area); area.select();
        const ok = document.execCommand('copy'); area.remove(); if (!ok) throw new Error('Clipboard unavailable');
      }
      const old = button.innerHTML; button.innerHTML = '<i class="fa-solid fa-check"></i><span>Copied</span>'; setTimeout(() => { button.innerHTML = old; }, 1600);
      if (typeof showToast === 'function') showToast('Prompt copied', 'Paste it into your preferred external AI platform.', 'cyan');
    } catch { if (typeof showToast === 'function') showToast('Copy unavailable', 'Select and copy the prompt from your browser.', 'amber'); }
  }

  function showToolPage(toolId, reset = false) {
    if (!tools[toolId]) return;
    const cfg = tools[toolId];
    const changedTool = activeTool !== toolId;
    activeTool = toolId;
    if (reset || changedTool) {
      lastReport = null;
      window.AutoCyberPromptContext = null;
      $('web-tool-url').value = '';
      $('web-tool-source').value = '';
      $('web-tool-file').value = '';
      $('web-tool-file-name').textContent = 'HTML / XML / TXT · 5 MB max';
      $('web-tool-url-results').innerHTML = '<div class="rounded-xl border border-indigo-500/15 bg-slate-900/50 p-4 text-sm text-slate-400">URL analysis results will appear here after you analyze a URL.</div>';
      $('web-tool-source-results').innerHTML = '<div class="rounded-xl border border-indigo-500/15 bg-slate-900/50 p-4 text-sm text-slate-400">Source analysis results will appear here after you analyze pasted or uploaded content.</div>';
      renderStarterInstructions();
    }
    $('web-tool-workspace').hidden = false;
    $('web-tool-workspace').dataset.tool = toolId;
    renderStarterInstructions();
    $('web-tool-kicker').textContent = cfg.kicker;
    $('web-tool-workspace-title').textContent = cfg.title;
    $('web-tool-description').textContent = cfg.description;
    const backButton = $('web-tool-workspace').querySelector('.web-tool-close');
    if (backButton) {
      const backLabel = toolId === 'seo' ? 'Back To Marketing' : 'Back To Web';
      backButton.setAttribute('aria-label', backLabel);
      const labelNode = backButton.querySelector('span');
      if (labelNode) labelNode.textContent = backLabel;
    }
    $('web-tool-source-label').textContent = cfg.label;
    $('web-tool-source').placeholder = cfg.placeholder;
    $('web-tool-file').accept = cfg.accept;
    const domainMode = cfg.mode === 'domain';
    const urlInput = $('web-tool-url');
    const urlLabel = document.querySelector('label[for="web-tool-url"]');
    const urlButton = $('web-tool-url-analyze');
    const inputNote = $('web-tool-input-note');
    if (urlLabel) urlLabel.textContent = domainMode ? 'Domain name' : (cfg.mode === 'broken-links' ? 'Website or page URL' : (cfg.mode === 'technology-stack' ? 'Website URL' : 'Website or resource URL'));
    if (urlInput) {
      urlInput.type = domainMode ? 'text' : 'url';
      urlInput.inputMode = domainMode ? 'url' : 'url';
      urlInput.autocomplete = domainMode ? 'off' : 'url';
      urlInput.placeholder = domainMode ? 'example.com' : (cfg.mode === 'xml' ? 'https://example.com/sitemap.xml or https://example.com' : cfg.mode === 'text' ? 'https://example.com/robots.txt or https://example.com' : 'https://example.com/page');
    }
    if (urlButton) urlButton.innerHTML = domainMode ? '<i class="fa-solid fa-magnifying-glass mr-1.5"></i>Analyze Domain' : (cfg.mode === 'broken-links' ? '<i class="fa-solid fa-link mr-1.5"></i>Scan Links' : (cfg.mode === 'technology-stack' ? '<i class="fa-solid fa-microchip mr-1.5"></i>Inspect Technology' : '<i class="fa-solid fa-globe mr-1.5"></i>Analyze URL'));
    if (inputNote) inputNote.textContent = domainMode
      ? 'Uses public RDAP registration data and Cloudflare DNS-over-HTTPS. No account or API key is required. Public data may be redacted or unavailable.'
      : (cfg.mode === 'broken-links' ? 'Scans links found on the submitted page. Destination status checks require browser-readable responses (CORS); blocked checks are reported as unverified. This browser-only version scans one page at a time.' : (cfg.mode === 'technology-stack' ? 'Inspects accessible HTML and public technology fingerprints. If CORS blocks the page, paste or upload its HTML source below. Platform and framework findings are evidence-based, not guesses.' : 'Enter a public URL. The browser requests it directly; the target server must permit cross-origin access (CORS). No proxy or paid API is used.'));
    const fallback = $('web-tool-source-fallback');
    const aiPanel = $('web-tool-ai');
    if (aiPanel) aiPanel.hidden = domainMode;
    const domainSettings = $('ac-domain-settings');
    if (domainSettings) domainSettings.hidden = !domainMode;
    const urlError = $('web-tool-url-error');
    if (urlError) {
      urlError.textContent = '';
      urlError.classList.add('hidden');
    }
    if (fallback) {
      // Domain lookups do not accept pasted HTML; keep the shared source workflow hidden.
      fallback.classList.toggle('hidden', domainMode || cfg.mode === 'broken-links');
      fallback.open = cfg.mode === 'technology-stack' || (!domainMode && cfg.mode !== 'broken-links');
    }
    $('web-tool-file-name').textContent = cfg.accept ? cfg.accept.replaceAll(',', ' · ') + ' · 5 MB max' : 'Not used for domain lookups';
    document.body.classList.add('web-tool-route-active');
    document.querySelectorAll('[data-web-tool]').forEach(card => card.classList.remove('is-selected'));
  }

  const toolRouteSlugs = {
    'whois-dns': 'whois-dns-analyzer',
    website: 'website-analyzer',
    performance: 'performance-analyzer',
    seo: 'seo-analyzer',
    'canonical-indexability': 'canonical-url-indexability-checker',
    meta: 'meta-tag-analyzer',
    schema: 'schema-markup-validator',
    sitemap: 'sitemap-analyzer',
    robots: 'robots-txt-analyzer',
    accessibility: 'accessibility-checker',
    broken: 'broken-link-checker',
    'technology-stack': 'website-technology-stack-inspector'
  };
  const toolIdFromRoute = Object.fromEntries(
    Object.entries(toolRouteSlugs).map(([id, slug]) => [slug, id])
  );

  window.selectWebTool = function (toolId) {
    if (!tools[toolId]) return;
    const route = toolId === 'whois-dns' ? '#security/whois-dns-analyzer' : `#web/${toolRouteSlugs[toolId] || toolId}`;
    if (window.location.hash === route) showToolPage(toolId, true);
    else window.location.hash = route;
  };

  window.closeWebToolWorkspace = function () {
    if (activeTool === 'seo') {
      if (typeof window.navigateTo === 'function') window.navigateTo('marketing');
      else window.location.hash = '#marketing';
      return;
    }
    if (activeTool === 'broken') {
      if (typeof window.navigateTo === 'function') window.navigateTo('web');
      else window.location.hash = '#web';
      return;
    }
    if (activeTool === 'whois-dns') {
      if (typeof window.navigateTo === 'function') window.navigateTo('security');
      else window.location.hash = '#security';
      return;
    }
    $('web-tool-workspace').hidden = true;
    document.body.classList.remove('web-tool-route-active');
  };

  function activateWebPageForToolRoute(toolId) {
    const isMarketingTool = toolId === 'seo';
    const isSecurityTool = toolId === 'whois-dns';
    const workspace = $('web-tool-workspace');
    const destination = $(isMarketingTool ? 'page-marketing' : (isSecurityTool ? 'page-security' : 'page-web'));
    if (workspace && destination) destination.appendChild(workspace);

    document.querySelectorAll('.page-section').forEach(section => {
      section.classList.toggle('active', section.id === (isMarketingTool ? 'page-marketing' : (isSecurityTool ? 'page-security' : 'page-web')));
    });

    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.route === (isMarketingTool ? 'marketing' : (isSecurityTool ? 'security' : 'web')));
    });

    const headerAsset = $('header-active-asset');
    if (headerAsset) headerAsset.textContent = isMarketingTool ? 'marketing/client/' : (isSecurityTool ? 'security/client/' : 'web/client/');
  }

  function syncToolRoute() {
    const hash = window.location.hash;
    const hierarchicalMatch = hash.match(/^#web\/([a-z0-9-]+)$/);
    const securityToolMatch = hash.match(/^#security\/whois-dns-analyzer$/);
    const legacyMatch = hash.match(/^#web-tool\/([a-z-]+)$/);
    const toolId = securityToolMatch ? 'whois-dns' : (hierarchicalMatch
      ? (toolIdFromRoute[hierarchicalMatch[1]] || (tools[hierarchicalMatch[1]] ? hierarchicalMatch[1] : null))
      : (legacyMatch ? legacyMatch[1] : null));

    if (toolId && tools[toolId]) {
      if (legacyMatch) {
        history.replaceState(null, '', window.location.pathname + window.location.search + `#web/${toolRouteSlugs[toolId] || toolId}`);
      }
      activateWebPageForToolRoute(toolId);
      showToolPage(toolId, activeTool !== toolId);
    } else {
      $('web-tool-workspace').hidden = true;
      document.body.classList.remove('web-tool-route-active');
    }
  }

  window.clearWebToolInput = function () {
    $('web-tool-source').value = '';
    $('web-tool-file').value = '';
    $('web-tool-file-name').textContent = 'HTML / XML / TXT · 5 MB max';
    $('web-tool-source-results').innerHTML = '<div class="rounded-xl border border-indigo-500/15 bg-slate-900/50 p-4 text-sm text-slate-400">Source input cleared. Add source content and analyze it to see the report here.</div>';
    renderStarterInstructions();
    lastReport = null;
  };

  function resourceUrlForTool(raw, toolId) {
    let url;
    try { url = new URL(raw.trim()); } catch { throw new Error('Enter a complete URL beginning with https:// or http://.'); }
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only HTTP and HTTPS URLs can be analyzed.');
    if (toolId === 'sitemap' && (url.pathname === '/' || !/\.xml$/i.test(url.pathname))) {
      url.pathname = url.pathname.replace(/\/?$/, '/') + 'sitemap.xml';
    }
    if (toolId === 'robots' && (url.pathname === '/' || !/robots\.txt$/i.test(url.pathname))) {
      url.pathname = url.pathname.replace(/\/?$/, '/') + 'robots.txt';
    }
    return url.href;
  }

  window.clearWebToolUrl = function () {
    const input = $('web-tool-url');
    const error = $('web-tool-url-error');
    if (input) {
      input.value = '';
      input.focus();
    }
    if (error) {
      error.textContent = '';
      error.classList.add('hidden');
    }
    const results = $('web-tool-url-results');
    if (results) results.innerHTML = '<div class="rounded-xl border border-indigo-500/15 bg-slate-900/50 p-4 text-sm text-slate-400">URL input cleared. Enter a URL to run another analysis.</div>';
  };

  window.runWebToolUrlAnalysis = async function () {
    if (activeTool === 'whois-dns') {
      if (!window.AutoCyberWhoisDnsAnalyzer) {
        $('web-tool-url-results').textContent = 'WHOIS & DNS Analyzer module did not load. Refresh the page and try again.';
        return;
      }
      return window.AutoCyberWhoisDnsAnalyzer.run($('web-tool-url'), $('web-tool-url-analyze'), $('web-tool-url-results'));
    }
    if (activeTool === 'broken') {
      return window.AutoCyberBrokenLinkChecker?.run($('web-tool-url'), $('web-tool-url-analyze'), $('web-tool-url-results'));
    }
    if (activeTool === 'technology-stack') {
      return window.AutoCyberTechnologyStackInspector?.run($('web-tool-url'), $('web-tool-url-analyze'), $('web-tool-url-results'));
    }
    const input = $('web-tool-url');
    const button = $('web-tool-url-analyze');
    const raw = input.value.trim();
    if (!raw) {
      $('web-tool-url-results').innerHTML = '<div class="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200">Enter a website or resource URL first.</div>';
      input.focus(); return;
    }
    let target;
    try { target = resourceUrlForTool(raw, activeTool); }
    catch (error) {
      const panel = document.createElement('div');
      panel.className = 'rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200';
      panel.textContent = error.message;
      $('web-tool-url-results').replaceChildren(panel);
      input.focus(); return;
    }
    const oldButton = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i>Fetching…';
    $('web-tool-url-results').innerHTML = '<div class="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-sm text-cyan-200">Requesting the URL from your browser. Waiting for the target server response…</div>';
    try {
      const response = await fetch(target, { method: 'GET', mode: 'cors', credentials: 'omit', redirect: 'follow', cache: 'no-store' });
      if (!response.ok) throw new Error(`The server returned HTTP ${response.status} ${response.statusText}.`);
      const source = await response.text();
      if (!source.trim()) throw new Error('The URL returned an empty response.');
      if (source.length > MAX_FILE_BYTES) throw new Error('The response exceeds the 5 MB analysis limit.');
      const report = analyze(source, activeTool, { pageUrl: response.url || target, xRobotsTag: response.headers.get('x-robots-tag') || '' });
      report.evidence = `Fetched URL: ${response.url || target}. HTTP status: ${response.status}. Response content type: ${response.headers.get('content-type') || 'not exposed'}. ${report.evidence}`;
      lastReport = report;
      renderReport(report, activeTool, 'web-tool-url-results');
      buildPrompts(report, activeTool);
      if (activeTool === 'website') {
        const urlError = $('web-tool-url-error');
        const fallback = $('web-tool-source-fallback');
        if (urlError) { urlError.textContent = ''; urlError.classList.add('hidden'); }
        if (fallback) { fallback.classList.remove('hidden'); fallback.open = true; }
      }
    } catch (error) {
      const message = error instanceof TypeError
        ? 'The browser could not read this URL. The site may block cross-origin requests (CORS), require authentication, or be unreachable. This is a browser security limitation, not proof that the website is down. Use the alternative source input to paste or upload the resource.'
        : `${error.message} If the server blocks cross-origin access, use the alternative source input to paste or upload the resource.`;
      if (activeTool === 'website') {
        const urlError = $('web-tool-url-error');
        const fallback = $('web-tool-source-fallback');
        if (urlError) {
          urlError.textContent = 'The browser could not read this URL. The site may block cross-origin requests (CORS), require authentication, or be unreachable. This is a browser security limitation, not proof that the website is down. Use the alternative source input to paste or upload the resource.';
          urlError.classList.remove('hidden');
        }
        if (fallback) {
          fallback.classList.remove('hidden');
          fallback.open = true;
        }
      } else {
        const panel = document.createElement('div');
        panel.className = 'rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200';
        panel.textContent = message;
        $('web-tool-url-results').replaceChildren(panel);
      }
    } finally {
      button.disabled = false;
      button.innerHTML = oldButton;
    }
  };

  window.runWebToolAnalysis = function () {
    const source = $('web-tool-source').value;
    if (activeTool === 'technology-stack') {
      window.AutoCyberTechnologyStackInspector?.runSource(source, $('web-tool-source-results'));
      return;
    }
    if (!source.trim()) {
      $('web-tool-source-results').innerHTML = '<div class="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200">Paste or load source content before running this analysis.</div>';
      $('web-tool-source').focus(); return;
    }
    if (source.length > MAX_FILE_BYTES) {
      $('web-tool-source-results').innerHTML = '<div class="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-200">Source exceeds the 5 MB analysis limit.</div>'; return;
    }
    try {
      const report = analyze(source, activeTool, { pageUrl: $('web-tool-url')?.value.trim() || '' });
      lastReport = report;
      renderReport(report, activeTool, 'web-tool-source-results');
      buildPrompts(report, activeTool);
    } catch (error) {
      $('web-tool-source-results').innerHTML = '';
      const msg = document.createElement('p'); msg.className = 'rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-200'; msg.textContent = `Analysis could not be completed: ${error.message}`;
      $('web-tool-source-results').append(msg);
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    syncToolRoute();
    window.addEventListener('hashchange', syncToolRoute);
    const fileInput = $('web-tool-file');
    if (fileInput) fileInput.addEventListener('change', async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (file.size > MAX_FILE_BYTES) { $('web-tool-file-name').textContent = 'File exceeds 5 MB limit'; fileInput.value = ''; return; }
      try {
        $('web-tool-source').value = await file.text();
        $('web-tool-file-name').textContent = `${file.name} · ${(file.size / 1024).toFixed(1)} KB`;
        if (typeof showToast === 'function') showToast('Source loaded', `${file.name} is ready for local analysis.`, 'cyan');
      } catch { $('web-tool-file-name').textContent = 'Unable to read selected file'; }
    });
  });
})();
