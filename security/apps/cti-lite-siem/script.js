

/* ==========================================================
   Migrated page-level JavaScript
   Extracted from index.html; kept in source order.
   ========================================================== */

/* Migrated inline script block 1. */
/* =========================
   Utilities: normalization
   ========================= */
function normLineList(text) {
  return (text || "")
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith("#"));
}
function normDomain(d) { return (d || "").toLowerCase().replace(/^\.+|\.+$/g, ""); }
function normUrl(u) { return (u || "").trim(); }
function normHash(h) { return (h || "").toLowerCase().trim(); }

function setPill(el, text, kind) {
  el.textContent = text;
  el.classList.remove("ok","warn","bad");
  if (kind) el.classList.add(kind);
}
function escapeHtml(s) {
  return (s || "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"
  }[c]));
}

/* =========================
   IOC extraction (conservative)
   ========================= */
const IPV4_RE = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\b/g;
const URL_RE = /\bhttps?:\/\/[^\s"'<>]+/gi;
const MD5_RE = /\b[a-fA-F0-9]{32}\b/g;
const SHA1_RE = /\b[a-fA-F0-9]{40}\b/g;
const SHA256_RE = /\b[a-fA-F0-9]{64}\b/g;
const DOMAIN_RE = /\b(?:[a-zA-Z0-9-]{1,63}\.)+(?:[a-zA-Z]{2,24})\b/g;

function extractIOCs(text) {
  const iocs = [];
  if (!text) return iocs;

  const ips = new Set(text.match(IPV4_RE) || []);
  ips.forEach(v => iocs.push({type:"ip", value:v}));

  const urls = new Set(text.match(URL_RE) || []);
  urls.forEach(v => iocs.push({type:"url", value:normUrl(v)}));

  const hashes = new Set([...(text.match(MD5_RE)||[]), ...(text.match(SHA1_RE)||[]), ...(text.match(SHA256_RE)||[])]);
  hashes.forEach(v => iocs.push({type:"hash", value:normHash(v)}));

  const domains = new Set(text.match(DOMAIN_RE) || []);
  domains.forEach(v => {
    const dl = normDomain(v);
    if (dl.endsWith(".exe") || dl.endsWith(".dll") || dl.endsWith(".sys") || dl.endsWith(".json") || dl.endsWith(".xml") || dl.endsWith(".local")) return;
    iocs.push({type:"domain", value:dl});
  });

  const seen = new Set();
  const out = [];
  for (const i of iocs) {
    const key = i.type + ":" + i.value;
    if (!seen.has(key)) { seen.add(key); out.push(i); }
  }
  return out;
}

/* =========================
   Parsing: Windows Event Log XML (wevtutil) and JSON
   ========================= */
function getText(node, tagName) {
  const el = node.getElementsByTagName(tagName)[0];
  return el ? el.textContent : null;
}

function parseWindowsEventXml(xmlText, maxEvents) {
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const events = Array.from(doc.getElementsByTagName("Event"));
  const out = [];
  for (let idx = 0; idx < events.length && out.length < maxEvents; idx++) {
    const ev = events[idx];
    const system = ev.getElementsByTagName("System")[0];
    const channel = system ? getText(system, "Channel") : null;

    const providerNode = system ? system.getElementsByTagName("Provider")[0] : null;
    const provider = providerNode ? providerNode.getAttribute("Name") : null;

    const eventId = system ? parseInt(getText(system, "EventID") || "0", 10) : null;

    const timeCreatedNode = system ? system.getElementsByTagName("TimeCreated")[0] : null;
    const timeCreated = timeCreatedNode ? timeCreatedNode.getAttribute("SystemTime") : null;

    const computer = system ? getText(system, "Computer") : null;

    let msg = "";
    const renderingInfos = ev.getElementsByTagName("RenderingInfo");
    if (renderingInfos && renderingInfos[0]) {
      msg = renderingInfos[0].textContent || "";
    } else {
      const eventData = ev.getElementsByTagName("EventData")[0];
      const userData = ev.getElementsByTagName("UserData")[0];
      msg = (eventData ? eventData.textContent : "") + "\n" + (userData ? userData.textContent : "");
    }

    out.push({
      channel: channel || "Unknown",
      provider: provider || "Unknown",
      eventId: Number.isFinite(eventId) ? eventId : null,
      time: timeCreated || null,
      computer: computer || null,
      message: (msg || "").trim()
    });
  }
  return out;
}

function safeStringify(obj) { try { return JSON.stringify(obj); } catch { return String(obj); } }

function parseJsonEvents(jsonText, maxEvents, jsonFieldsCsv) {
  const fields = (jsonFieldsCsv || "message").split(",").map(s => s.trim()).filter(Boolean);
  let data;
  try {
    data = JSON.parse(jsonText);
  } catch {
    const lines = jsonText.split(/\r?\n/).filter(l => l.trim().length);
    data = lines.map(l => JSON.parse(l));
  }
  const arr = Array.isArray(data) ? data : (data && Array.isArray(data.events) ? data.events : []);
  const out = [];
  for (let i = 0; i < arr.length && out.length < maxEvents; i++) {
    const e = arr[i] || {};
    const channel = e.channel || e.Channel || e.log_name || "Unknown";
    const eventId = e.event_id ?? e.EventID ?? e.id ?? null;
    const time = e.time ?? e.TimeCreated ?? e.timestamp ?? e["@timestamp"] ?? null;

    let msgParts = [];
    for (const f of fields) {
      if (e[f] != null) msgParts.push(typeof e[f] === "string" ? e[f] : safeStringify(e[f]));
    }
    if (msgParts.length === 0) msgParts.push(safeStringify(e));

    out.push({
      channel,
      provider: e.provider || e.Provider || "Unknown",
      eventId: eventId != null ? Number(eventId) : null,
      time,
      computer: e.computer || e.Computer || null,
      message: msgParts.join("\n").trim()
    });
  }
  return out;
}

/* =========================
   CTI Feed handling + matching
   ========================= */
function loadFeeds() {
  const ips = new Set(normLineList(document.getElementById("feedIps").value));
  const domains = new Set(normLineList(document.getElementById("feedDomains").value).map(normDomain));
  const urls = new Set(normLineList(document.getElementById("feedUrls").value).map(normUrl));
  const hashes = new Set(normLineList(document.getElementById("feedHashes").value).map(normHash));

  const total = ips.size + domains.size + urls.size + hashes.size;

  // Note: feedStatus is in the purple header row (white pill). Keep it readable there.
  const feedStatus = document.getElementById("feedStatus");
  feedStatus.textContent = `Feeds: ${total} (ip:${ips.size} domain:${domains.size} url:${urls.size} hash:${hashes.size})`;

  return {ips, domains, urls, hashes};
}

function severityForType(type) {
  if (type === "hash") return "HIGH";
  if (type === "url") return "HIGH";
  if (type === "domain") return "MEDIUM";
  if (type === "ip") return "MEDIUM";
  return "LOW";
}
function severityRank(s) { return s === "HIGH" ? 3 : (s === "MEDIUM" ? 2 : 1); }
function snippet(text, maxLen=220) {
  const t = (text || "").replace(/\s+/g, " ").trim();
  return t.length > maxLen ? t.slice(0, maxLen) + "…" : t;
}

/* =========================
   State
   ========================= */
let STATE = {
  events: [],
  feeds: {ips:new Set(), domains:new Set(), urls:new Set(), hashes:new Set()},
  findings: [],
  report: null
};

function renderFindings(findings) {
  const tbody = document.getElementById("tbody");
  tbody.innerHTML = "";

  if (!findings.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="7" class="muted">No CTI matches found with the current feeds and logs.</td>`;
    tbody.appendChild(tr);
    return;
  }

  for (const f of findings) {
    const tr = document.createElement("tr");
    const sevClass = f.severity === "HIGH" ? "bad" : (f.severity === "MEDIUM" ? "warn" : "ok");
    tr.innerHTML = `
      <td><span class="badge ${sevClass}">${escapeHtml(f.severity)}</span></td>
      <td class="mono">${escapeHtml(f.ioc)}</td>
      <td>${escapeHtml(f.type)}</td>
      <td>${escapeHtml(f.channel)}</td>
      <td>${f.eventId != null ? escapeHtml(String(f.eventId)) : ""}</td>
      <td class="mono">${escapeHtml(f.time || "")}</td>
      <td>${escapeHtml(f.evidence)}</td>
    `;
    tbody.appendChild(tr);
  }
}

function updateKPIs() {
  document.getElementById("kpiEvents").textContent = String(STATE.events.length);
  const totalIocs = STATE.report ? STATE.report.stats.extracted_iocs : 0;
  document.getElementById("kpiIocs").textContent = String(totalIocs);
  const matches = STATE.findings.length;
  document.getElementById("kpiMatches").textContent = String(matches);
  const uniq = STATE.report ? STATE.report.stats.unique_matched_iocs : 0;
  document.getElementById("kpiUnique").textContent = String(uniq);
}

/* =========================
   Actions
   ========================= */
async function readSelectedFile(fileInput) {
  const f = fileInput.files && fileInput.files[0];
  if (!f) return null;
  return await f.text();
}

document.getElementById("btnLoadSampleFeeds").addEventListener("click", () => {
  document.getElementById("feedIps").value = "185.234.247.11\n45.142.212.17";
  document.getElementById("feedDomains").value = "bad-example.test\nevil-tld.test";
  document.getElementById("feedUrls").value = "http://bad-example.test/payload\nhttps://evil-tld.test/drop";
  document.getElementById("feedHashes").value =
    "44d88612fea8a8f36de82e1278abb02f\n" +
    "275a021bbfb6489e54d471899f7db9d6";
  STATE.feeds = loadFeeds();
});

document.getElementById("btnClearFeeds").addEventListener("click", () => {
  document.getElementById("feedIps").value = "";
  document.getElementById("feedDomains").value = "";
  document.getElementById("feedUrls").value = "";
  document.getElementById("feedHashes").value = "";
  STATE.feeds = loadFeeds();
});

document.getElementById("btnParse").addEventListener("click", async () => {
  const status = document.getElementById("logStatus");
  status.textContent = "Reading file…";

  const text = await readSelectedFile(document.getElementById("logFile"));
  if (!text) {
    status.textContent = "No logs loaded";
    return;
  }

  const maxEvents = Number(document.getElementById("maxEvents").value || 3000);
  const jsonFields = document.getElementById("jsonFields").value;

  try {
    let events = [];
    if (text.includes("<Event") && text.includes("</Event>")) {
      events = parseWindowsEventXml(text, maxEvents);
      status.textContent = `Parsed XML: ${events.length} events`;
    } else {
      events = parseJsonEvents(text, maxEvents, jsonFields);
      status.textContent = `Parsed JSON: ${events.length} events`;
    }

    STATE.events = events;
    STATE.report = null;
    STATE.findings = [];
    renderFindings([]);
    updateKPIs();
  } catch (e) {
    console.error(e);
    status.textContent = "Parse failed (see console)";
  }
});

document.getElementById("btnRun").addEventListener("click", () => {
  const runStatus = document.getElementById("runStatus");
  runStatus.textContent = "Running…";

  STATE.feeds = loadFeeds();
  const feedsTotal = STATE.feeds.ips.size + STATE.feeds.domains.size + STATE.feeds.urls.size + STATE.feeds.hashes.size;

  if (!STATE.events.length) { runStatus.textContent = "No events loaded"; return; }
  if (!feedsTotal) { runStatus.textContent = "No CTI feeds loaded"; return; }

  const minSev = document.getElementById("minSeverity").value;
  const minRank = severityRank(minSev);

  let extractedCount = 0;
  const findings = [];
  const uniqMatched = new Set();

  for (const ev of STATE.events) {
    const text = ev.message || "";
    const iocs = extractIOCs(text);
    extractedCount += iocs.length;

    for (const ioc of iocs) {
      let hit = false;
      if (ioc.type === "ip") hit = STATE.feeds.ips.has(ioc.value);
      else if (ioc.type === "domain") hit = STATE.feeds.domains.has(normDomain(ioc.value));
      else if (ioc.type === "url") hit = STATE.feeds.urls.has(ioc.value);
      else if (ioc.type === "hash") hit = STATE.feeds.hashes.has(normHash(ioc.value));
      if (!hit) continue;

      const sev = severityForType(ioc.type);
      if (severityRank(sev) < minRank) continue;

      uniqMatched.add(ioc.type + ":" + ioc.value);

      findings.push({
        severity: sev,
        ioc: ioc.value,
        type: ioc.type,
        channel: ev.channel || "Unknown",
        eventId: ev.eventId ?? null,
        time: ev.time || "",
        evidence: snippet(ev.message, 240)
      });
    }
  }

  findings.sort((a,b) => {
    const d = severityRank(b.severity) - severityRank(a.severity);
    if (d !== 0) return d;
    return String(b.time||"").localeCompare(String(a.time||""));
  });

  STATE.findings = findings;
  STATE.report = {
    generated_at: new Date().toISOString(),
    stats: {
      parsed_events: STATE.events.length,
      extracted_iocs: extractedCount,
      matches: findings.length,
      unique_matched_iocs: uniqMatched.size
    },
    findings
  };

  renderFindings(findings);
  updateKPIs();
  runStatus.textContent = `Done: ${findings.length} matches`;
});

document.getElementById("btnExport").addEventListener("click", () => {
  if (!STATE.report) { alert("Run Matching first to generate a report."); return; }
  const blob = new Blob([JSON.stringify(STATE.report, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cti-lite-siem-report.json";
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("search").addEventListener("input", (e) => {
  const q = (e.target.value || "").toLowerCase().trim();
  if (!q) { renderFindings(STATE.findings); return; }
  const filtered = STATE.findings.filter(f => (
    String(f.ioc).toLowerCase().includes(q) ||
    String(f.type).toLowerCase().includes(q) ||
    String(f.channel).toLowerCase().includes(q) ||
    String(f.eventId ?? "").toLowerCase().includes(q) ||
    String(f.time ?? "").toLowerCase().includes(q) ||
    String(f.evidence ?? "").toLowerCase().includes(q)
  ));
  renderFindings(filtered);
});

/* Initialize */
STATE.feeds = loadFeeds();

/* Migrated inline script block 2. */
(function(){
 const dataEl=document.getElementById('ac-guide-data');
 if(!dataEl)return;
 let guide;try{guide=JSON.parse(dataEl.textContent)}catch(e){return}
 const heading=document.querySelector('header h1, h1');
 if(!heading)return;
 const trigger=document.createElement('button');
 trigger.type='button';trigger.className='ac-guide-trigger';
 trigger.innerHTML='<span aria-hidden="true">ⓘ</span> How to use this tool';
 trigger.setAttribute('aria-haspopup','dialog');
 trigger.setAttribute('aria-expanded','false');
 heading.insertAdjacentElement('afterend',trigger);
 const backdrop=document.createElement('div');
 backdrop.className='ac-guide-backdrop';
 backdrop.innerHTML='<section class="ac-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="ac-guide-title"><div class="ac-guide-head"><div><p class="ac-guide-kicker">Quick start guide</p><h2 id="ac-guide-title"></h2></div><button type="button" class="ac-guide-close" aria-label="Close guide">Close ✕</button></div><ol class="ac-guide-list"></ol><p class="ac-guide-note"></p></section>';
 document.body.appendChild(backdrop);
 backdrop.querySelector('h2').textContent=guide.title.replace(/&amp;/g,'&');
 const list=backdrop.querySelector('ol');
 guide.steps.forEach(item=>{const li=document.createElement('li');const strong=document.createElement('strong');strong.textContent=item[0]+': ';li.append(strong,document.createTextNode(item[1]));list.appendChild(li)});
 backdrop.querySelector('.ac-guide-note').textContent=guide.note;
 const close=()=>{backdrop.classList.remove('is-open');trigger.setAttribute('aria-expanded','false');trigger.focus()};
 const open=()=>{backdrop.classList.add('is-open');trigger.setAttribute('aria-expanded','true');backdrop.querySelector('.ac-guide-close').focus()};
 trigger.addEventListener('click',open);
 backdrop.querySelector('.ac-guide-close').addEventListener('click',close);
 backdrop.addEventListener('click',e=>{if(e.target===backdrop)close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&backdrop.classList.contains('is-open'))close()});
})();

/* Migrated inline script block 3. */
(() => {
  const shell = document.querySelector('.ac-shell');
  const toggle = document.getElementById('acSidebarToggle');
  if (!shell || !toggle) return;
  toggle.addEventListener('click', () => {
    const collapsed = shell.classList.toggle('ac-sidebar-collapsed');
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    toggle.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  });
})();

/* Migrated inline script block 4. */
(function(){
  'use strict';
  const toolTitle = (document.querySelector('.topbar h1, header h1, h1')?.textContent || document.title || 'AutoCyber Security Report').trim();
  const slug = location.pathname.split('/').filter(Boolean).slice(-2,-1)[0] || 'security-tool';
  const $ = id => document.getElementById(id);
  const activePanel = () => document.querySelector('main [role="tabpanel"]:not([hidden]):not(.hidden), main section[id^="panel-"]:not([hidden]):not(.hidden)') || document.querySelector('main');
  const activeToolName = () => {
    const tab = document.querySelector('main [role="tab"][aria-selected="true"]');
    if (tab) return tab.textContent.trim();
    const h = document.querySelector('main h2, main h3');
    return h ? h.textContent.trim() : toolTitle;
  };
  const safeText = (node) => (node?.innerText || node?.textContent || '').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').trim();
  const isSecretWorkspace = slug === 'cloud-devsecops-lite' && activePanel()?.id === 'panel-secrets';
  function collectReport(){
    const panel = activePanel();
    const panelId = panel?.id || 'main';
    const tool = activeToolName();
    const fields = {};
    if (panel) {
      panel.querySelectorAll('input:not([type="file"]):not([type="password"]),select,textarea').forEach(el=>{
        if (!el.id) return;
        const label = panel.querySelector('label[for="'+CSS.escape(el.id)+'"]')?.textContent?.trim() || el.id;
        if (el.tagName === 'TEXTAREA') {
          const raw = el.value || '';
          fields[label] = isSecretWorkspace
            ? '[REDACTED — source content intentionally excluded]'
            : {characters: raw.length, preview: raw.trim().slice(0,500), truncated: raw.trim().length > 500};
        } else {
          fields[label] = el.value;
        }
      });
    }
    const selectors = {
      'cti-lite-siem':['#logStatus','#feedStatus','#kpiEvents','#kpiIocs','#kpiMatches','#kpiUnique','#runStatus','#tbody'],
      'log-analysis-detection':['[id$="-last"]','[id$="-events"]','[id$="-kpi-alerts"]','[id$="-kpi-ips"]','[id$="-kpi-users"]','[id$="-kpi-bursts"]','[id$="-kpi-top"]','[id$="-kpi-high"]','[id$="-count"]','[id$="-list"]','[id$="-lines"]','[id$="-body"]','[id$="-err"]'],
      'vulnerability-assessment':['[id$="-status"]','[id$="-api"]','[id$="-last"]','[id$="-kpis"]','[id$="-kpi-vulns"]','[id$="-kpi-high"]','[id$="-kpi-open"]','[id$="-kpi-risk"]','[id$="-kpi-score"]','[id$="-kpi-missing"]','[id$="-kpi-issues"]','[id$="-list"]','[id$="-err"]'],
      'whois-dns-intelligence':['#status','#summary','#dnsOut','#rdapOut','#allOut'],
      'cloud-devsecops-lite':['[id$="-last"]','[id$="-count"]','[id$="-kpi-high"]','[id$="-kpi-med"]','[id$="-kpi-low"]','[id$="-list"]','[id$="-suggest"]','[id$="-err"]'],
      'security-reporting':['#r-last','#r-score','#r-sev','#r-sla','#r-rec','#r-why','#r-summary','#v-last','#v-count','#v-body','#v-err','#m-last','#m-score','#m-gaps','#m-topgap','#m-list','#m-plan','#m-err','#e-last','#e-out','#e-err']
    };
    const output = [];
    const chosen = selectors[slug] || [];
    chosen.forEach(sel=>{
      panel?.querySelectorAll(sel).forEach(node=>{
        const text = safeText(node);
        if (!text || text === '—' || text === '0' && /last|status/i.test(node.id)) return;
        output.push({section:node.id || node.tagName.toLowerCase(), content:text.slice(0,12000)});
      });
    });
    // Include visible summary cards and tables when a tool uses a different result layout.
    if (!output.length && panel) {
      panel.querySelectorAll('table tbody, pre, .results, .result, .output, .kvs').forEach(node=>{
        const text=safeText(node); if(text) output.push({section:node.id || node.className || node.tagName.toLowerCase(),content:text.slice(0,12000)});
      });
    }
    const status = slug === 'whois-dns-intelligence' ? safeText($('status')) :
      slug === 'cti-lite-siem' ? safeText($('runStatus')) : '';
    return {
      product:'AutoCyber Security',
      reportType:'Security Analysis Report',
      tool:toolTitle,
      workspace:tool,
      generatedAt:new Date().toISOString(),
      page:location.pathname,
      status:status || 'Current workspace snapshot',
      parameters:fields,
      findings:output,
      disclaimer:'This report records the output produced by the selected browser-based utility. Validate findings and context before making security decisions. This tool output is not a substitute for a complete security assessment.'
    };
  }
  function meaningful(report){
    const hasFinding = report.findings.some(x=>x.content && !/^(idle|no findings yet|—|0)$/i.test(x.content));
    const hasSummary = report.parameters && Object.keys(report.parameters).length > 0;
    return hasFinding;
  }
  function filename(ext){
    const d=new Date().toISOString().slice(0,10);
    const clean=(activeToolName()||'security-report').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    return 'autocyber-'+clean+'-'+d+'.'+ext;
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function jsonExport(report){
    download(new Blob([JSON.stringify(report,null,2)],{type:'application/json;charset=utf-8'}),filename('json'));
  }
  function csvExport(report){
    const rows=[['Section','Field','Value']];
    Object.entries(report.parameters).forEach(([k,v])=>rows.push(['Parameters',k,typeof v==='object'?JSON.stringify(v):String(v)]));
    report.findings.forEach(item=>rows.push(['Results',item.section,item.content]));
    rows.push(['Metadata','Generated',report.generatedAt],['Metadata','Disclaimer',report.disclaimer]);
    const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
    download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),filename('csv'));
  }
  function ascii(s){
    return String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7E]/g,' ').replace(/\s+/g,' ').trim();
  }
  function pdfEscape(s){return ascii(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');}
  function makePdf(report){
    const lines=[];
    lines.push('AUTOCYBER SECURITY');
    lines.push('SECURITY ANALYSIS REPORT');
    lines.push('');
    lines.push('Tool: '+report.tool);
    lines.push('Workspace: '+report.workspace);
    lines.push('Generated: '+new Date(report.generatedAt).toLocaleString());
    lines.push('Status: '+report.status);
    lines.push('');
    lines.push('EXECUTIVE OVERVIEW');
    lines.push('This document summarizes the current results visible in the selected AutoCyber Security workspace.');
    lines.push('');
    lines.push('ANALYSIS PARAMETERS');
    if(Object.keys(report.parameters).length){
      Object.entries(report.parameters).forEach(([k,v])=>{
        const value=typeof v==='object'?(v.preview ? v.preview+(v.truncated?' [preview truncated]':'') : JSON.stringify(v)):String(v);
        lines.push(k+': '+value);
      });
    } else lines.push('No additional parameters were captured.');
    lines.push('');
    lines.push('RESULTS AND FINDINGS');
    if(report.findings.length){
      report.findings.forEach((item,i)=>{
        lines.push((i+1)+'. '+item.section);
        String(item.content).split(/\r?\n/).forEach(line=>lines.push('   '+line));
        lines.push('');
      });
    } else lines.push('No result output was available in the selected workspace at export time.');
    lines.push('');
    lines.push('IMPORTANT NOTES');
    lines.push(report.disclaimer);
    lines.push('Source input may be summarized or omitted from this report, particularly in secret-scanning workflows.');
    const wrapped=[];
    lines.forEach(line=>{
      const clean=ascii(line);
      if(!clean){wrapped.push('');return;}
      let remaining=clean;
      while(remaining.length>94){let cut=remaining.lastIndexOf(' ',94);if(cut<35)cut=94;wrapped.push(remaining.slice(0,cut));remaining=remaining.slice(cut).trim();}
      wrapped.push(remaining);
    });
    const pages=[];for(let i=0;i<wrapped.length;i+=48)pages.push(wrapped.slice(i,i+48));
    const objects=[];
    const add=o=>(objects.push(o),objects.length);
    const catalogId=add(''); const pagesId=add('');
    const fontId=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const pageIds=[];
    pages.forEach((page,pi)=>{
      let stream='BT\n/F1 10 Tf\n48 790 Td\n14 TL\n';
      page.forEach((line,li)=>{
        if(pi===0 && li===0) stream+='/F1 18 Tf\n';
        if(pi===0 && li===1) stream+='/F1 11 Tf\n';
        stream+='('+pdfEscape(line)+') Tj\nT*\n';
        if(pi===0 && li===0) stream+='/F1 10 Tf\n';
      });
      stream+='ET\nBT\n/F1 8 Tf\n48 34 Td\n(AutoCyber Security | Confidentiality depends on the data supplied by the operator) Tj\n452 0 Td\n';
      stream+='('+pdfEscape('Page '+(pi+1)+' of '+pages.length)+') Tj\nET';
      const contentId=add('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');
      const pageId=add('<< /Type /Page /Parent '+pagesId+' 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 '+fontId+' 0 R >> >> /Contents '+contentId+' 0 R >>');
      pageIds.push(pageId);
    });
    objects[catalogId-1]='<< /Type /Catalog /Pages '+pagesId+' 0 R >>';
    objects[pagesId-1]='<< /Type /Pages /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')+'] /Count '+pageIds.length+' >>';
    let pdf='%PDF-1.4\n%ACReport\n',offsets=[0];
    objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
    const xref=pdf.length;pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
    for(let i=1;i<offsets.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
    pdf+='trailer\n<< /Size '+(objects.length+1)+' /Root '+catalogId+' 0 R >>\nstartxref\n'+xref+'\n%%EOF';
    download(new Blob([pdf],{type:'application/pdf'}),filename('pdf'));
  }
  function status(message){const el=$('acExportStatus');if(el)el.textContent=message;}
  function run(kind){
    const report=collectReport();
    if(!meaningful(report)){status('Run the selected analysis first. There are no reportable results yet.');return;}
    if(kind==='pdf')makePdf(report);
    if(kind==='json')jsonExport(report);
    if(kind==='csv')csvExport(report);
    status(kind.toUpperCase()+' report generated from the current '+report.workspace+' workspace.');
  }
  $('acExportPdf')?.addEventListener('click',()=>run('pdf'));
  $('acExportJson')?.addEventListener('click',()=>run('json'));
  $('acExportCsv')?.addEventListener('click',()=>run('csv'));
  document.querySelectorAll('main [role="tab"]').forEach(tab=>tab.addEventListener('click',()=>{setTimeout(()=>status('Ready to export results from '+activeToolName()+'.'),0);}));
  document.querySelectorAll('main button').forEach(btn=>btn.addEventListener('click',()=>{if(!btn.id?.startsWith('acExport'))setTimeout(()=>{const r=collectReport();if(meaningful(r))status('Results updated. Export the current report when ready.');},100);}));
})();

/* Migrated inline script block 5. */
(()=>{const b=document.getElementById('acMobileMenu'),d=document.getElementById('acMainDrawer'),o=document.getElementById('acDrawerBackdrop'),c=document.getElementById('acDrawerClose');if(!b||!d||!o)return;const close=()=>{d.classList.remove('is-open');document.body.classList.remove('ac-menu-open');b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Open main menu');b.innerHTML='<i class="fa-solid fa-bars" aria-hidden="true"></i>';};b.setAttribute('aria-controls','acMainDrawer');b.addEventListener('click',()=>{const open=!d.classList.contains('is-open');d.classList.toggle('is-open',open);document.body.classList.toggle('ac-menu-open',open);b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Close main menu':'Open main menu');b.innerHTML=`<i class="fa-solid ${open?'fa-xmark':'fa-bars'}" aria-hidden="true"></i>`;});o.addEventListener('click',close);c?.addEventListener('click',close);d.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});})();

/* V38 — one drawer controller for both the global mobile hamburger
   and the desktop sidebar's "All Main Sections" control. */
(()=>{
  const drawer=document.getElementById('acMainDrawer');
  const backdrop=document.getElementById('acDrawerBackdrop');
  const closeButton=document.getElementById('acDrawerClose');
  const triggers=[
    document.getElementById('acGlobalMenu'),
    document.getElementById('acSidebarGlobalMenu')
  ].filter(Boolean);
  if(!drawer||!backdrop||!triggers.length)return;

  const setOpen=(open)=>{
    drawer.classList.toggle('is-open',open);
    document.body.classList.toggle('ac-menu-open',open);
    triggers.forEach(button=>{
      button.setAttribute('aria-expanded',String(open));
      button.setAttribute('aria-label',open?'Close main menu':'Open main menu');
      if(button.id==='acGlobalMenu'){
        button.innerHTML=`<i class="fa-solid ${open?'fa-xmark':'fa-bars'}" aria-hidden="true"></i>`;
      }
    });
  };
  triggers.forEach(button=>button.addEventListener('click',()=>{
    setOpen(!drawer.classList.contains('is-open'));
  }));
  backdrop.addEventListener('click',()=>setOpen(false));
  closeButton?.addEventListener('click',()=>setOpen(false));
  drawer.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>setOpen(false)));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')setOpen(false);
  });
})();


/* Version 20: measure the actual Security sidebar edge before showing the
   global drawer, and keep the offset synchronized when the sidebar changes. */
(()=> {
  const sidebar = document.getElementById('acSecuritySidebar');
  const drawer = document.getElementById('acMainDrawer');
  const backdrop = document.getElementById('acDrawerBackdrop');
  const trigger = document.getElementById('acSidebarGlobalMenu');
  if (!sidebar || !drawer || !backdrop) return;

  const syncGlobalDrawerOffset = () => {
    if (window.matchMedia('(max-width: 680px)').matches) {
      document.documentElement.style.setProperty('--ac-global-menu-left', '0px');
      return;
    }
    const edge = Math.max(0, Math.round(sidebar.getBoundingClientRect().right));
    document.documentElement.style.setProperty('--ac-global-menu-left', `${edge}px`);
  };

  syncGlobalDrawerOffset();
  window.addEventListener('resize', syncGlobalDrawerOffset, { passive: true });
  window.addEventListener('orientationchange', syncGlobalDrawerOffset, { passive: true });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(syncGlobalDrawerOffset);
    observer.observe(sidebar);
  }

  trigger?.addEventListener('click', syncGlobalDrawerOffset);
  document.getElementById('acMobileMenu')?.addEventListener('click', syncGlobalDrawerOffset);
  document.getElementById('acSidebarToggle')?.addEventListener('click', () => {
    requestAnimationFrame(syncGlobalDrawerOffset);
    setTimeout(syncGlobalDrawerOffset, 240);
  });
})();

/* Version 21: synchronize drawer placement with the real sidebar width.
   The hamburger trigger and All Main Sections trigger share the same drawer. */
(()=> {
  const sidebar = document.getElementById('acSecuritySidebar');
  const shell = document.querySelector('.ac-shell');
  const drawer = document.getElementById('acMainDrawer');
  const backdrop = document.getElementById('acDrawerBackdrop');
  if (!sidebar || !shell || !drawer || !backdrop) return;

  const syncEdge = () => {
    if (window.matchMedia('(max-width: 680px)').matches) {
      document.documentElement.style.setProperty('--ac-local-sidebar-edge', '0px');
      return;
    }
    const width = Math.round(sidebar.getBoundingClientRect().width);
    document.documentElement.style.setProperty('--ac-local-sidebar-edge', `${width}px`);
  };

  syncEdge();
  window.addEventListener('resize', syncEdge, { passive: true });
  window.addEventListener('orientationchange', syncEdge, { passive: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(syncEdge);
    observer.observe(sidebar);
    observer.observe(shell);
  }
  document.getElementById('acSidebarToggle')?.addEventListener('click', () => {
    requestAnimationFrame(syncEdge);
    setTimeout(syncEdge, 260);
  });
  document.getElementById('acSidebarGlobalMenu')?.addEventListener('click', syncEdge);
  document.querySelector('.ac-global-menu')?.addEventListener('click', syncEdge);
})();
