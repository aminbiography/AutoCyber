/**
 * AutoCyber WHOIS & DNS Analyzer
 * Comprehensive domain intelligence: RDAP, DNS, lifecycle, email security,
 * infrastructure observations and evidence-based findings.
 */
(() => {
  'use strict';

  const DNS_TYPES = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA', 'CAA'];
  const DKIM_SELECTORS = ['default', 'selector1', 'selector2', 'google', 's1', 's2'];
  const state = { domain: '', data: null, busy: new Set() };
  const $ = (id) => document.getElementById(id);

  function normalizeDomain(raw) {
    const value = String(raw || '').trim();
    if (!value) throw new Error('Enter a domain name first.');
    let hostname;
    try { hostname = /^https?:\/\//i.test(value) ? new URL(value).hostname : new URL(`https://${value}`).hostname; }
    catch { throw new Error('Enter a valid domain such as example.com.'); }
    hostname = hostname.toLowerCase().replace(/\.$/, '');
    if (hostname.length > 253 || !hostname.includes('.') || hostname.split('.').some(label =>
      !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label))) {
      throw new Error('Enter a valid public domain name, such as example.com.');
    }
    return hostname;
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  function button(label, action, cls = 'ac-whois-action') {
    const b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }
  function panel(title, subtitle) {
    const box = el('section', 'ac-whois-panel');
    const head = el('div', 'ac-whois-panel-head');
    const copy = el('div');
    copy.append(el('h4', 'ac-whois-panel-title', title));
    if (subtitle) copy.append(el('p', 'ac-whois-muted', subtitle));
    head.append(copy);
    box.append(head);
    return box;
  }
  function statusPill(status) {
    const map = {
      complete: ['Complete', 'ac-whois-status is-good'],
      partial: ['Partial', 'ac-whois-status is-warn'],
      failed: ['Unavailable', 'ac-whois-status is-bad'],
      running: ['Running…', 'ac-whois-status is-running'],
      pending: ['Not run', 'ac-whois-status']
    };
    const [label, cls] = map[status] || map.pending;
    return el('span', cls, label);
  }
  function recordRow(parent, label, value) {
    const row = el('div', 'ac-whois-data-row');
    row.append(el('span', 'ac-whois-data-label', label), el('span', 'ac-whois-data-value', value || 'Not published'));
    parent.append(row);
  }
  function dateForEvent(data, token) {
    const found = (data?.events || []).find(x => String(x.eventAction || '').toLowerCase().includes(token));
    if (!found?.eventDate) return null;
    const date = new Date(found.eventDate);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  function dateText(date) { return date ? date.toLocaleString() : 'Not published'; }
  function registrar(data) {
    const entity = (data?.entities || []).find(x => (x.roles || []).includes('registrar'));
    return entity?.vcardArray?.[1]?.find(x => x[0] === 'fn')?.[3] || entity?.handle || 'Not published';
  }
  async function fetchRdap(domain) {
    const response = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { accept: 'application/rdap+json, application/json' }, credentials: 'omit', cache: 'no-store'
    });
    if (!response.ok) throw new Error(response.status === 404 ? 'No RDAP registration record was returned.' : `RDAP HTTP ${response.status}`);
    return response.json();
  }
  async function fetchDns(name, type) {
    const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`;
    const response = await fetch(url, { headers: { accept: 'application/dns-json' }, credentials: 'omit', cache: 'no-store' });
    if (!response.ok) throw new Error(`Resolver HTTP ${response.status}`);
    const data = await response.json();
    if (data.Status !== 0 && data.Status !== 3) throw new Error(`DNS response status ${data.Status}`);
    const codes = { A: 1, NS: 2, CNAME: 5, SOA: 6, MX: 15, TXT: 16, AAAA: 28, PTR: 12, CAA: 257 };
    return (data.Answer || []).filter(r => r.type === codes[type]).map(r => r.data);
  }
  async function settled(promise) {
    try { return { ok: true, value: await promise }; }
    catch (error) { return { ok: false, error: error?.message || 'Request failed.' }; }
  }

  async function runRegistration(domain) {
    const result = await settled(fetchRdap(domain));
    if (!result.ok) return { status: 'failed', error: result.error };
    const data = result.value;
    return {
      status: 'complete', raw: data, registrar: registrar(data),
      registration: dateForEvent(data, 'registration'), expiration: dateForEvent(data, 'expiration'),
      changed: dateForEvent(data, 'last changed'), statuses: data.status || [],
      handle: data.handle || 'Not published', nameservers: (data.nameservers || []).map(n => n.ldhName).filter(Boolean)
    };
  }
  async function runDns(domain) {
    const pairs = await Promise.all(DNS_TYPES.map(async type => [type, await settled(fetchDns(domain, type))]));
    const records = Object.fromEntries(pairs.map(([type, result]) => [type, result.ok
      ? { status: 'complete', values: result.value }
      : { status: 'failed', values: [], error: result.error }]));
    const dmarc = await settled(fetchDns(`_dmarc.${domain}`, 'TXT'));
    const spf = records.TXT.values.filter(x => /^"?v=spf1\b/i.test(x));
    return { status: Object.values(records).some(x => x.status === 'complete') ? 'complete' : 'failed', records, spf,
      dmarc: dmarc.ok ? dmarc.value.filter(x => /^"?v=DMARC1\b/i.test(x)) : [], dmarcError: dmarc.ok ? null : dmarc.error };
  }
  async function runEmail(domain, dns) {
    const candidates = await Promise.all(DKIM_SELECTORS.map(async selector => {
      const result = await settled(fetchDns(`${selector}._domainkey.${domain}`, 'TXT'));
      return { selector, values: result.ok ? result.value : [], error: result.ok ? null : result.error };
    }));
    const dmarc = dns?.dmarc || [];
    const spf = dns?.spf || [];
    return { status: 'complete', spf, dmarc, dkimCandidates: candidates.filter(x => x.values.length), selectorsChecked: DKIM_SELECTORS };
  }
  async function runInfrastructure(domain, dns) {
    const a = dns.records.A.values;
    const aaaa = dns.records.AAAA.values;
    const ptr = await Promise.all(a.slice(0, 5).map(async ip => {
      const reverse = ip.split('.').reverse().join('.') + '.in-addr.arpa';
      const result = await settled(fetchDns(reverse, 'PTR'));
      return { ip, values: result.ok ? result.value : [], error: result.ok ? null : result.error };
    }));
    return { status: 'complete', ipv4: a, ipv6: aaaa, mx: dns.records.MX.values, nameservers: dns.records.NS.values, ptr };
  }

  function buildFindings(data) {
    const f = [];
    const reg = data.registration, dns = data.dns, email = data.email, infra = data.infrastructure;
    if (reg.status === 'failed') f.push({ level: 'warning', title: 'Registration data unavailable', evidence: reg.error, action: 'Retry RDAP or consult the authoritative registry RDAP service.' });
    else {
      if (!reg.expiration) f.push({ level: 'info', title: 'Expiration date not published', evidence: 'The RDAP response did not include an expiration event.', action: 'Confirm renewal details with the registrar.' });
      else {
        const days = Math.ceil((reg.expiration.getTime() - Date.now()) / 86400000);
        if (days < 0) f.push({ level: 'warning', title: 'Reported domain expiration is in the past', evidence: dateText(reg.expiration), action: 'Verify current registration status with the registrar; RDAP data may be delayed.' });
        else if (days <= 30) f.push({ level: 'warning', title: 'Domain expiration is approaching', evidence: `${days} day(s) until ${dateText(reg.expiration)}.`, action: 'Confirm renewal and auto-renewal settings with the registrar.' });
        else f.push({ level: 'info', title: 'Domain expiration date is available', evidence: `${days} days until ${dateText(reg.expiration)}.`, action: 'Keep renewal ownership and billing details current.' });
      }
      if (!reg.nameservers.length && !dns.records.NS.values.length) f.push({ level: 'warning', title: 'Nameserver information unavailable', evidence: 'No nameservers were present in RDAP or the DNS NS response.', action: 'Verify delegation at the registrar and authoritative DNS provider.' });
    }
    if (dns.records.A.status === 'failed' && dns.records.AAAA.status === 'failed') f.push({ level: 'warning', title: 'Address record lookups failed', evidence: 'A and AAAA queries did not return usable responses.', action: 'Retry with another resolver and verify authoritative zone data.' });
    else if (!infra.ipv4.length && !infra.ipv6.length) f.push({ level: 'info', title: 'No address records returned', evidence: 'Neither A nor AAAA returned an address.', action: 'Confirm whether the domain is intended to resolve directly.' });
    if (!email.spf.length) f.push({ level: 'warning', title: 'SPF record not detected', evidence: 'No TXT answer beginning with v=spf1 was found at the domain.', action: 'If the domain sends email, publish an SPF policy that reflects authorized senders.' });
    if (!email.dmarc.length) f.push({ level: 'warning', title: 'DMARC record not detected', evidence: 'No DMARC TXT record was found at _dmarc.' + data.domain, action: 'If the domain sends email, assess and deploy a DMARC policy after validating SPF and DKIM.' });
    if (!email.dkimCandidates.length) f.push({ level: 'info', title: 'Common DKIM selectors not detected', evidence: `Checked ${email.selectorsChecked.join(', ')}. DKIM selectors are provider-specific and cannot be exhaustively discovered.`, action: 'Check the selector names configured by the email provider.' });
    if (dns.records.CAA.status === 'complete' && !dns.records.CAA.values.length) f.push({ level: 'info', title: 'No CAA record returned', evidence: 'The resolver returned no CAA records for the queried name.', action: 'Consider whether a CAA issuance policy is appropriate for this domain.' });
    return f;
  }

  function renderSummary(root, data) {
    const wrap = el('section', 'ac-whois-summary');
    wrap.append(el('div', 'ac-whois-eyebrow', 'AUTOCYBER · DOMAIN INTELLIGENCE'));
    wrap.append(el('h3', 'ac-whois-domain-title', data.domain));
    wrap.append(el('p', 'ac-whois-muted', `Retrieved ${new Date(data.retrievedAt).toLocaleString()} · RDAP and Cloudflare DNS-over-HTTPS`));
    const grid = el('div', 'ac-whois-summary-grid');
    const expiry = data.registration.expiration;
    const values = [
      ['Registration', data.registration.status === 'complete' ? 'Retrieved' : 'Unavailable'],
      ['Registrar', data.registration.registrar || 'Not published'],
      ['DNS resolution', data.dns.status === 'complete' ? 'Responses received' : 'Partial / unavailable'],
      ['Expiration', expiry ? expiry.toLocaleDateString() : 'Not published']
    ];
    values.forEach(([label, value]) => {
      const item = el('div', 'ac-whois-metric');
      item.append(el('span', 'ac-whois-data-label', label), el('strong', '', value));
      grid.append(item);
    });
    wrap.append(grid);
    root.append(wrap);
  }
  function renderRegistration(root, data) {
    const p = panel('WHOIS / RDAP registration', 'Public registry registration information');
    const body = el('div', 'ac-whois-data-list');
    if (data.status === 'failed') body.append(el('p', 'ac-whois-warning', data.error));
    else {
      recordRow(body, 'Registrar', data.registrar);
      recordRow(body, 'Registration', dateText(data.registration));
      recordRow(body, 'Expiration', dateText(data.expiration));
      recordRow(body, 'Last changed', dateText(data.changed));
      recordRow(body, 'Domain status', data.statuses.join(', ') || 'Not published');
      recordRow(body, 'Registry handle', data.handle);
      recordRow(body, 'Nameservers', data.nameservers.join(', ') || 'Not published');
    }
    p.append(body); root.append(p);
  }
  function renderDns(root, data) {
    const p = panel('DNS configuration', 'Records queried from the selected public DNS-over-HTTPS resolver');
    const grid = el('div', 'ac-whois-record-grid');
    Object.entries(data.records).forEach(([type, result]) => {
      const card = el('div', 'ac-whois-record');
      const head = el('div', 'ac-whois-record-head');
      head.append(el('strong', '', type), statusPill(result.status));
      card.append(head);
      if (result.error) card.append(el('p', 'ac-whois-warning', result.error));
      else if (!result.values.length) card.append(el('p', 'ac-whois-muted', 'No record returned'));
      else result.values.forEach(value => card.append(el('p', 'ac-whois-record-value', value)));
      grid.append(card);
    });
    p.append(grid); root.append(p);
  }
  function renderLifecycle(root, data) {
    const p = panel('Domain lifecycle analysis', 'Interpretation of published registration events');
    const body = el('div', 'ac-whois-data-list');
    const created = data.registration.registration, expiry = data.registration.expiration;
    const days = expiry ? Math.ceil((expiry - Date.now()) / 86400000) : null;
    recordRow(body, 'Domain age', created ? `${Math.max(0, Math.floor((Date.now() - created) / 86400000))} days (calculated from registration event)` : 'Cannot calculate — registration date unavailable');
    recordRow(body, 'Time to expiration', days === null ? 'Not published' : days < 0 ? `Reported expired ${Math.abs(days)} days ago` : `${days} days`);
    recordRow(body, 'Last registry update', dateText(data.registration.changed));
    p.append(body); root.append(p);
  }
  function renderEmail(root, data) {
    const p = panel('Email security observations', 'DNS-based observations; not a complete email security audit');
    const body = el('div', 'ac-whois-data-list');
    recordRow(body, 'SPF', data.email.spf.length ? data.email.spf.join(' | ') : 'No SPF TXT record detected');
    recordRow(body, 'DMARC', data.email.dmarc.length ? data.email.dmarc.join(' | ') : 'No DMARC record detected');
    recordRow(body, 'DKIM selectors checked', data.email.selectorsChecked.join(', '));
    recordRow(body, 'DKIM candidates found', data.email.dkimCandidates.length ? data.email.dkimCandidates.map(x => `${x.selector}: ${x.values.join(' ')}`).join(' | ') : 'No common selector returned a TXT record');
    p.append(body);
    p.append(el('p', 'ac-whois-muted ac-whois-note', 'DKIM selector discovery is not exhaustive. Confirm the selector from the sending platform. SPF / DMARC presence alone does not prove correct mail authentication.'));
    root.append(p);
  }
  function renderInfrastructure(root, data) {
    const p = panel('Domain infrastructure mapping', 'Relationships inferred from returned DNS data');
    const body = el('div', 'ac-whois-data-list');
    recordRow(body, 'IPv4 addresses', data.infrastructure.ipv4.join(', ') || 'No A record returned');
    recordRow(body, 'IPv6 addresses', data.infrastructure.ipv6.join(', ') || 'No AAAA record returned');
    recordRow(body, 'Mail exchangers', data.infrastructure.mx.join(', ') || 'No MX record returned');
    recordRow(body, 'Nameservers', data.infrastructure.nameservers.join(', ') || 'No NS record returned');
    data.infrastructure.ptr.forEach(item => recordRow(body, `Reverse DNS · ${item.ip}`, item.values.join(', ') || (item.error || 'No PTR record returned')));
    p.append(body); root.append(p);
  }
  function renderFindings(root, findings) {
    const p = panel('Findings & recommendations', 'Evidence-based observations; informational items are not necessarily faults');
    const counts = el('div', 'ac-whois-findings-counts');
    const count = level => findings.filter(x => x.level === level).length;
    [['warning', 'Warnings'], ['info', 'Informational']].forEach(([level, label]) => {
      const n = el('span', 'ac-whois-count', `${label}: ${count(level)}`); counts.append(n);
    });
    p.append(counts);
    if (!findings.length) p.append(el('p', 'ac-whois-muted', 'No observations were generated from the available data.'));
    findings.forEach(item => {
      const row = el('article', `ac-whois-finding is-${item.level}`);
      row.append(el('strong', '', item.title), el('p', 'ac-whois-muted', `Evidence: ${item.evidence}`), el('p', 'ac-whois-finding-action', `Recommended action: ${item.action}`));
      p.append(row);
    });
    root.append(p);
  }

  function render(data, target, selected = new Set(MODULE_IDS)) {
    target.replaceChildren();
    renderSummary(target, data);
    const moduleHost = el('div', 'ac-whois-modules');
    const modules = [
      ['registration', 'Registration intelligence', () => renderRegistration(moduleHost, data.registration)],
      ['dns', 'DNS configuration', () => renderDns(moduleHost, data.dns)],
      ['lifecycle', 'Domain lifecycle', () => renderLifecycle(moduleHost, data)],
      ['email', 'Email security', () => renderEmail(moduleHost, data)],
      ['infrastructure', 'Infrastructure mapping', () => renderInfrastructure(moduleHost, data)],
      ['findings', 'Findings & recommendations', () => renderFindings(moduleHost, data.findings)]
    ];
    modules.forEach(([id, label, draw]) => {
      const section = el('section', 'ac-whois-module');
      section.dataset.module = id;
      const head = el('div', 'ac-whois-module-toolbar');
      const title = el('h4', 'ac-whois-module-title', label);
      const controls = el('div', 'ac-whois-module-actions');
      const moduleStatus = !selected.has(id) ? 'pending' : id === 'registration' || id === 'lifecycle' ? data.registration.status
        : id === 'dns' ? data.dns.status : id === 'findings' ? 'complete'
        : (id === 'email' ? data.email.status : data.infrastructure.status);
      const rerun = button('Rerun module', () => rerunModule(id, target));
      rerun.disabled = !selected.has(id);
      if (!selected.has(id)) rerun.title = 'Enable this module in Domain Analysis Settings to run it.';
      controls.append(statusPill(moduleStatus), rerun);
      head.append(title, controls);
      section.append(head);
      const content = el('div', 'ac-whois-module-content');
      section.append(content);
      // Render each module into its own content region.
      const originalHost = moduleHost;
      const oldDraw = draw;
      const renderers = {
        registration: () => renderRegistration(content, data.registration),
        dns: () => renderDns(content, data.dns),
        lifecycle: () => renderLifecycle(content, data),
        email: () => renderEmail(content, data),
        infrastructure: () => renderInfrastructure(content, data),
        findings: () => renderFindings(content, data.findings)
      };
      if (selected.has(id)) renderers[id]();
      else content.append(el('p', 'ac-whois-muted', 'Not run in this analysis. Enable this module in Domain Analysis Settings and analyze again.'));
      moduleHost.append(section);
    });
    target.append(moduleHost);
    const exports = el('div', 'ac-whois-export-bar');
    exports.append(el('span', 'ac-whois-muted', 'Export reports'));
    exports.append(button('Registration JSON', () => downloadJson('registration')));
    exports.append(button('Registration PDF', () => downloadPdf('registration')));
    exports.append(button('DNS JSON', () => downloadJson('dns')));
    exports.append(button('DNS PDF', () => downloadPdf('dns')));
    exports.append(button('Complete JSON', () => downloadJson('all'), 'ac-whois-action is-primary'));
    exports.append(button('Complete PDF', () => downloadPdf('all'), 'ac-whois-action is-primary'));
    target.append(exports);
    target.append(el('p', 'ac-whois-limitations', 'Limitations: RDAP may redact or omit registration fields. DNS results reflect the selected public resolver and may vary by cache, geography or time. Missing records are not automatically errors. SPF and DMARC observations do not prove correct mail authentication; DKIM selector checks cover only common candidate names and are not exhaustive. This is not a security certification.'));
  }

  async function rerunModule(id, target) {
    if (!state.data || state.busy.has(id)) return;
    const data = state.data;
    const section = target.querySelector(`[data-module="${id}"]`);
    const content = section?.querySelector('.ac-whois-module-content');
    const pill = section?.querySelector('.ac-whois-status');
    const action = section?.querySelector('button');
    state.busy.add(id);
    if (pill) { pill.className = 'ac-whois-status is-running'; pill.textContent = 'Running…'; }
    if (action) action.disabled = true;
    if (content) content.replaceChildren(el('p', 'ac-whois-muted', 'Refreshing this module…'));
    try {
      if (id === 'registration' || id === 'lifecycle') {
        data.registration = await runRegistration(data.domain);
        data.findings = buildFindings(data);
      }
      if (id === 'dns') {
        data.dns = await runDns(data.domain);
        data.email = await runEmail(data.domain, data.dns);
        data.infrastructure = await runInfrastructure(data.domain, data.dns);
        data.findings = buildFindings(data);
      }
      if (id === 'email') {
        data.email = await runEmail(data.domain, data.dns);
        data.findings = buildFindings(data);
      }
      if (id === 'infrastructure') data.infrastructure = await runInfrastructure(data.domain, data.dns);
      if (id === 'findings') data.findings = buildFindings(data);
      // Re-render the full report to keep cross-module dependencies and summary consistent.
      render(data, target, selectedModules());
    } catch (error) {
      if (content) content.replaceChildren(el('p', 'ac-whois-warning', error.message || 'Module refresh failed.'));
      if (pill) { pill.className = 'ac-whois-status is-bad'; pill.textContent = 'Unavailable'; }
    } finally { state.busy.delete(id); }
  }

  function reportPayload(scope) {
    const d = state.data;
    const safeDate = x => x instanceof Date ? x.toISOString() : null;
    const registration = d.registration.status === 'complete' ? {
      registrar: d.registration.registrar, registration: safeDate(d.registration.registration),
      expiration: safeDate(d.registration.expiration), lastChanged: safeDate(d.registration.changed),
      statuses: d.registration.statuses, handle: d.registration.handle, nameservers: d.registration.nameservers
    } : { status: d.registration.status, error: d.registration.error };
    const dns = d.dns.records;
    const email = { spf: d.email.spf, dmarc: d.email.dmarc, dkimCandidates: d.email.dkimCandidates, selectorsChecked: d.email.selectorsChecked };
    const infrastructure = d.infrastructure;
    const payload = { reportTitle: 'AutoCyber Domain Intelligence Report', brand: 'AutoCyber', domain: d.domain, retrievedAt: d.retrievedAt, sources: ['RDAP via rdap.org', 'Cloudflare DNS-over-HTTPS'], registration, dns, email, infrastructure, findings: d.findings, limitations: 'Public registry and DNS data may be redacted, cached, incomplete or unavailable. Findings are observations, not a security certification.' };
    if (scope === 'registration') return { reportTitle: payload.reportTitle, domain: d.domain, retrievedAt: d.retrievedAt, registration };
    if (scope === 'dns') return { reportTitle: payload.reportTitle, domain: d.domain, retrievedAt: d.retrievedAt, dns };
    return payload;
  }
  function downloadJson(scope) {
    if (!state.data) return;
    const blob = new Blob([JSON.stringify(reportPayload(scope), null, 2)], { type: 'application/json;charset=utf-8' });
    saveBlob(blob, `autocyber-${state.data.domain}-${scope}-report.json`);
  }
  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function downloadPdf(scope = 'all') {
    if (!state.data) return;
    const payload = reportPayload('all');
    const lines = [`AutoCyber Domain Intelligence Report`, `Domain: ${payload.domain}`, `Retrieved: ${new Date(payload.retrievedAt).toLocaleString()}`, ''];
    if (scope === 'registration' || scope === 'all') {
      lines.push('REGISTRATION');
      lines.push(...Object.entries(payload.registration).map(([k,v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v ?? 'Not published'}`));
      lines.push('');
    }
    if (scope === 'dns' || scope === 'all') {
      lines.push('DNS RECORDS');
      lines.push(...Object.entries(payload.dns).flatMap(([type, v]) => [`${type}:`, ...(v.error ? [v.error] : (v.values || []).length ? v.values : ['No record returned'])]));
      lines.push('');
    }
    if (scope === 'all') {
      lines.push('EMAIL SECURITY', `SPF: ${payload.email.spf.join(' | ') || 'Not detected'}`, `DMARC: ${payload.email.dmarc.join(' | ') || 'Not detected'}`,
        `DKIM candidates: ${payload.email.dkimCandidates.map(x => x.selector).join(', ') || 'None found among common selectors'}`,
        '', 'INFRASTRUCTURE', `IPv4: ${payload.infrastructure.ipv4.join(', ')}`, `IPv6: ${payload.infrastructure.ipv6.join(', ')}`, `MX: ${payload.infrastructure.mx.join(', ')}`, `NS: ${payload.infrastructure.nameservers.join(', ')}`,
        '', 'FINDINGS', ...payload.findings.flatMap(x => [`${x.level.toUpperCase()}: ${x.title}`, `Evidence: ${x.evidence}`, `Action: ${x.action}`, '']),
        'SCOPE AND LIMITATIONS', payload.limitations, 'AutoCyber | Web Engineering');
    }
    const clean = x => String(x ?? '').replace(/[^\x20-\x7E]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const pages = [];
    for (let i=0; i<lines.length; i+=48) pages.push(lines.slice(i,i+48));
    const objs = []; const add = x => (objs.push(x), objs.length);
    const catalog = add(''); const pagesObj = add(''); const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const pageIds = [];
    pages.forEach(rows => {
      const stream = ['BT','/F1 9 Tf','50 790 Td','13 TL',...rows.flatMap((line,i)=>[...(i?['T*']:[]),`(${clean(line).slice(0,115)}) Tj`]),'ET'].join('\n');
      const content = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      pageIds.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
    });
    objs[catalog-1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
    objs[pagesObj-1] = `<< /Type /Pages /Kids [${pageIds.map(x=>`${x} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    let pdf='%PDF-1.4\n'; const offsets=[0];
    objs.forEach((obj,i)=>{ offsets.push(pdf.length); pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`; });
    const xref=pdf.length; pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach(n=>pdf+=`${String(n).padStart(10,'0')} 00000 n \n`);
    pdf+=`trailer\n<< /Size ${objs.length+1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    saveBlob(new Blob([pdf], {type:'application/pdf'}), `autocyber-${state.data.domain}-${scope}-domain-report.pdf`);
  }

  const MODULE_IDS = ['registration', 'dns', 'lifecycle', 'email', 'infrastructure', 'findings'];
  function selectedModules() {
    const master = $('ac-domain-comprehensive');
    const checks = [...document.querySelectorAll('[data-domain-module]')];
    if (!checks.length || master?.checked) return new Set(MODULE_IDS);
    return new Set(checks.filter(x => x.checked).map(x => x.dataset.domainModule));
  }
  function bindSettings() {
    const master = $('ac-domain-comprehensive');
    const checks = [...document.querySelectorAll('[data-domain-module]')];
    if (!master || master.dataset.bound) return;
    master.dataset.bound = '1';
    master.addEventListener('change', () => checks.forEach(x => { x.checked = master.checked; }));
    checks.forEach(x => x.addEventListener('change', () => { master.checked = checks.every(y => y.checked); }));
  }
  function emptyDns() {
    return { status: 'pending', records: Object.fromEntries(DNS_TYPES.map(type => [type, { status: 'pending', values: [] }])), spf: [], dmarc: [], dmarcError: null };
  }
  function pendingRegistration() { return { status: 'pending', registrar: 'Not run', registration: null, expiration: null, changed: null, statuses: [], handle: 'Not run', nameservers: [] }; }

  async function run(input, button, resultsTarget) {
    let domain;
    try { domain = normalizeDomain(input.value); }
    catch (error) { resultsTarget.replaceChildren(el('div', 'ac-whois-error', error.message)); input.focus(); return; }
    bindSettings();
    const selected = selectedModules();
    if (!selected.size) {
      resultsTarget.replaceChildren(el('div', 'ac-whois-error', 'Select at least one analysis module.'));
      return;
    }
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i>Analyzing domain…';
    resultsTarget.replaceChildren(el('div', 'ac-whois-loading', `Running ${selected.size} selected domain intelligence module(s). Required DNS and registration dependencies will be fetched automatically…`));
    try {
      const needRegistration = selected.has('registration') || selected.has('lifecycle') || selected.has('findings');
      const needDns = selected.has('dns') || selected.has('email') || selected.has('infrastructure') || selected.has('findings');
      const registration = needRegistration ? await runRegistration(domain) : pendingRegistration();
      const dns = needDns ? await runDns(domain) : emptyDns();
      const email = (selected.has('email') || selected.has('findings')) ? await runEmail(domain, dns) : { status: 'pending', spf: dns.spf || [], dmarc: dns.dmarc || [], dkimCandidates: [], selectorsChecked: DKIM_SELECTORS };
      const infrastructure = (selected.has('infrastructure') || selected.has('findings')) ? await runInfrastructure(domain, dns) : { status: 'pending', ipv4: [], ipv6: [], mx: [], nameservers: [], ptr: [] };
      const data = { domain, retrievedAt: new Date().toISOString(), registration, dns, email, infrastructure, findings: [] };
      if (selected.has('findings')) data.findings = buildFindings(data);
      state.domain = domain; state.data = data;
      render(data, resultsTarget, selected);
    } catch (error) {
      resultsTarget.replaceChildren(el('div', 'ac-whois-error', error.message || 'Domain analysis failed.'));
    } finally { button.disabled = false; button.innerHTML = original; }
  }

  window.AutoCyberWhoisDnsAnalyzer = { run };
})();
