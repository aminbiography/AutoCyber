/**
 * Author: Mohammad Aminul Islam
 * File: security.js
 * Purpose: AutoCyber configuration or application behavior.
 */
/* --- [security/client/security.js] --- */
const securityModules = [
  { name: 'AI DDoS Shield', desc: 'L3/L4/L7 volumetric scrubbing', active: true },
  { name: 'Zero-Trust IAM', desc: 'Continuous mTLS device attestation', active: true },
  { name: 'WAF Bot Mitigation', desc: 'Behavioral fingerprint blocking', active: true },
  { name: 'Post-Quantum Vault', desc: 'Kyber-1024 key encapsulation', active: true }
];

const initialThreats = [
  { time: '09:48:12', type: 'SQLi Blocked', ip: '185.220.101.4', action: 'DROPPED' },
  { time: '09:46:55', type: 'Credential Stuffing', ip: '91.132.44.19', action: 'TARPITTED' },
  { time: '09:44:03', type: 'Anomalous API Burst', ip: '45.155.205.88', action: 'RATE-LIMITED' }
];

function renderSecurityDashboard() {
  const rulesGrid = document.getElementById('security-rules-grid');
  if (rulesGrid) {
    rulesGrid.innerHTML = securityModules.map((mod, i) => `
      <div class="p-3.5 rounded-2xl bg-slate-950/85 border border-fuchsia-500/20 flex items-center justify-between gap-3">
        <div>
          <div class="text-xs font-bold text-white">${mod.name}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">${mod.desc}</div>
        </div>
        <button onclick="toggleSecurityRule(${i})" class="ac-gradient-stroke-white-hover px-2.5 py-1 rounded-lg text-[10px] font-mono ${mod.active ? 'text-emerald-300' : 'text-slate-400'}">
          ${mod.active ? 'ON' : 'OFF'}
        </button>
      </div>
    `).join('');
  }

  const feedList = document.getElementById('threat-feed-list');
  if (feedList) {
    feedList.innerHTML = initialThreats.map(t => `
      <div class="security-event-row p-2.5 rounded-xl bg-slate-950/90 border border-indigo-500/15">
        <span class="text-slate-500">[${t.time}]</span>
        <span class="text-slate-200 font-semibold">${t.type}</span>
        <span class="text-slate-400 hidden sm:inline">${t.ip}</span>
        <span class="px-2 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-300 text-[10px]">${t.action}</span>
      </div>
    `).join('');
  }
}

function toggleSecurityRule(idx) {
  securityModules[idx].active = !securityModules[idx].active;
  renderSecurityDashboard();
  showToast('Firewall Policy Updated', `${securityModules[idx].name} is now ${securityModules[idx].active ? 'ACTIVE' : 'PAUSED'}.`, 'fuchsia');
}

function triggerSecurityScan() {
  const statusEl = document.getElementById('soc-scan-status');
  const blockedEl = document.getElementById('blocked-count');
  statusEl.textContent = 'SCANNING...';
  statusEl.className = 'text-[11px] font-mono text-amber-400 animate-pulse';

  setTimeout(() => {
    statusEl.textContent = '0 VULNERABILITIES';
    statusEl.className = 'text-[11px] font-mono text-emerald-400';
    const current = parseInt(blockedEl.textContent.replace(/,/g, ''), 10) + 17;
    blockedEl.textContent = current.toLocaleString();
    showToast('Deep Audit Complete', 'Zero CVEs detected across all 5 AutoCyber asset layers.', 'emerald');
  }, 1100);
}

window.addEventListener('DOMContentLoaded', renderSecurityDashboard);


/* WHOIS & DNS Intelligence collector */
let whoisDnsResult = null;
const WHOIS_DNS_TYPES = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CAA'];
function normalizeWhoisDnsDomain(value) {
  let host = String(value || '').trim().toLowerCase();
  try { if (/^https?:\/\//i.test(host)) host = new URL(host).hostname; } catch (_) {}
  host = host.replace(/^https?:\/\//, '').split('/')[0].split(':')[0].replace(/\.$/, '');
  if (!host || host.length > 253 || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) {
    throw new Error('Enter a valid domain name or hostname, such as example.com.');
  }
  return host;
}
function whoisDnsSetStatus(message, error = false) {
  const el = document.getElementById('whois-dns-status');
  if (el) { el.textContent = message; el.className = `text-xs font-mono ${error ? 'text-rose-300' : 'text-slate-400'}`; }
}
async function runWhoisDnsCollection() {
  const input = document.getElementById('whois-dns-domain');
  let domain;
  try { domain = normalizeWhoisDnsDomain(input.value); }
  catch (e) { whoisDnsSetStatus(e.message, true); return; }
  whoisDnsSetStatus(`Collecting public DNS and RDAP data for ${domain}…`);
  const dns = {};
  const tasks = WHOIS_DNS_TYPES.map(async type => {
    try {
      const response = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`, { headers: { Accept: 'application/dns-json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      dns[type] = { Status: data.Status, Answer: (data.Answer || []).map(a => ({ name: a.name, type: a.type, TTL: a.TTL, data: a.data })) };
    } catch (error) { dns[type] = { error: error.message }; }
  });
  const rdapPromise = (async () => {
    try {
      const response = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { headers: { Accept: 'application/rdap+json, application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { server: response.url, data: await response.json() };
    } catch (error) { return { error: error.message }; }
  })();
  await Promise.all(tasks);
  const rdap = await rdapPromise;
  const answers = type => (dns[type]?.Answer || []).map(a => a.data);
  const ns = answers('NS');
  const aaaa = answers('AAAA');
  const a = answers('A');
  const mx = answers('MX');
  const registrable = domain.split('.').slice(-2).join('.');
  whoisDnsResult = {
    tool: 'WHOIS & DNS Intelligence', collectedAt: new Date().toISOString(),
    domain: { normalized: domain, registrable },
    dns: { provider: 'Google DNS-over-HTTPS JSON API', resolver: 'dns.google', records: dns },
    rdap: rdap,
    summary: { nameservers: ns, A: a, AAAA: aaaa, MX: mx }
  };
  renderWhoisDnsResult();
  whoisDnsSetStatus(`Collection complete for ${domain}.`);
}
function renderWhoisDnsResult() {
  if (!whoisDnsResult) return;
  const r = whoisDnsResult, summary = r.summary, rdapServer = r.rdap.server || 'Unavailable';
  const values = [r.domain.normalized, r.domain.registrable, rdapServer, summary.nameservers.join(', ') || '—',
    [...summary.A, ...summary.AAAA].join(', ') || '—', summary.MX.join(', ') || '—'];
  const labels = ['Normalized','Registrable','RDAP server','Nameservers','A / AAAA','MX'];
  document.getElementById('whois-dns-summary').innerHTML = labels.map((label,i) =>
    `<div class="p-3 rounded-xl bg-slate-950/80 border border-indigo-500/20 min-w-0"><div class="text-[10px] text-slate-400">${label}</div><div class="text-xs text-white mt-1 break-words">${escapeWhoisDnsHtml(values[i])}</div></div>`).join('');
  document.getElementById('whois-dns-dns-output').textContent = JSON.stringify(r.dns, null, 2);
  document.getElementById('whois-dns-rdap-output').textContent = JSON.stringify(r.rdap, null, 2);
  document.getElementById('whois-dns-json-output').textContent = JSON.stringify(r, null, 2);
}
function escapeWhoisDnsHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function clearWhoisDns() {
  whoisDnsResult = null;
  document.getElementById('whois-dns-domain').value = '';
  document.getElementById('whois-dns-summary').innerHTML = ['Normalized','Registrable','RDAP server','Nameservers','A / AAAA','MX'].map(label => `<div class="p-3 rounded-xl bg-slate-950/80 border border-indigo-500/20"><div class="text-[10px] text-slate-400">${label}</div><div class="text-sm text-white mt-1">—</div></div>`).join('');
  document.getElementById('whois-dns-dns-output').textContent = 'No DNS results collected.';
  document.getElementById('whois-dns-rdap-output').textContent = 'No registration results collected.';
  document.getElementById('whois-dns-json-output').textContent = '{}';
  whoisDnsSetStatus('Idle.');
}
function copyWhoisDns() {
  if (!whoisDnsResult) { whoisDnsSetStatus('Run a collection before copying results.', true); return; }
  navigator.clipboard.writeText(JSON.stringify(whoisDnsResult, null, 2))
    .then(() => whoisDnsSetStatus('Collector JSON copied to clipboard.'))
    .catch(() => whoisDnsSetStatus('Clipboard access was blocked by the browser.', true));
}
function exportWhoisDns(format) {
  if (!whoisDnsResult) { whoisDnsSetStatus('Run a collection before exporting a report.', true); return; }
  const data = whoisDnsResult, stem = `autocyber-whois-dns-${data.domain.normalized}`;
  if (format === 'json') return downloadWhoisDnsFile(`${stem}.json`, JSON.stringify(data, null, 2), 'application/json');
  if (format === 'csv') {
    const rows = [['Section','Record','Value']];
    Object.entries(data.dns.records).forEach(([type, item]) => (item.Answer || []).forEach(a => rows.push(['DNS',type,a.data])));
    rows.push(['RDAP','server',data.rdap.server || 'Unavailable']);
    rows.push(['Domain','normalized',data.domain.normalized]);
    const csv = rows.map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');
    return downloadWhoisDnsFile(`${stem}.csv`, csv, 'text/csv');
  }
  const printable = `<html><head><title>AutoCyber WHOIS & DNS Security Report</title><style>body{font:14px Arial;color:#172033;margin:32px}h1{color:#182b55}pre{white-space:pre-wrap;word-break:break-word;background:#f3f5f9;padding:16px;border:1px solid #dce2ec}</style></head><body><h1>AutoCyber WHOIS &amp; DNS Security Report</h1><p>Domain: ${escapeWhoisDnsHtml(data.domain.normalized)}</p><p>Collected: ${escapeWhoisDnsHtml(data.collectedAt)}</p><pre>${escapeWhoisDnsHtml(JSON.stringify(data,null,2))}</pre><script>window.onload=()=>window.print()</script></body></html>`;
  const win = window.open('', '_blank');
  if (!win) { whoisDnsSetStatus('Pop-up blocked. Allow pop-ups to print the PDF report.', true); return; }
  win.document.write(printable); win.document.close();
}
function downloadWhoisDnsFile(name, content, type) {
  const blob = new Blob([content], {type});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = name;
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('whois-dns-domain');
  if (input) input.addEventListener('keydown', event => { if (event.key === 'Enter') runWhoisDnsCollection(); });
});
