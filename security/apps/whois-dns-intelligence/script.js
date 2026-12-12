

/* ==========================================================
   Migrated page-level JavaScript
   Extracted from index.html; kept in source order.
   ========================================================== */

/* Migrated inline script block 1. */
// ---------- Utilities ----------
  function nowIso() { return new Date().toISOString(); }

  function setStatus(msg, kind = "info") {
    const el = document.getElementById("status");
    el.textContent = msg;
    el.dataset.kind = kind;
  }

  function pretty(obj) {
    return JSON.stringify(obj, null, 2);
  }

  function normalizeDomain(input) {
    // Remove scheme, path, port, fragments; keep hostname.
    let s = (input || "").trim();
    if (!s) return "";
    try {
      if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) {
        // Add scheme to leverage URL parsing when user enters raw domain.
        s = "https://" + s;
      }
      const u = new URL(s);
      return (u.hostname || "").toLowerCase().replace(/\.$/, "");
    } catch {
      // Fallback: crude cleanup
      return s.toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "")
        .replace(/:.*$/, "")
        .replace(/\.$/, "");
    }
  }

  function isIpLiteral(host) {
    // Basic IPv4/IPv6 literal check (not exhaustive)
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
    if (/^[0-9a-fA-F:]+$/.test(host) && host.includes(":")) return true;
    return false;
  }

  function registrableGuess(host) {
    // Simple heuristic: last two labels (does not handle all public suffixes).
    // For accurate eTLD+1, use a public suffix list on the server side.
    const parts = host.split(".").filter(Boolean);
    if (parts.length <= 2) return host;
    return parts.slice(-2).join(".");
  }

  async function fetchJson(url, opts = {}) {
    const res = await fetch(url, {
      method: "GET",
      mode: "cors",
      cache: "no-store",
      ...opts
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); }
    catch { data = { _nonJson: true, text }; }
    if (!res.ok) {
      const err = new Error("HTTP " + res.status);
      err.status = res.status;
      err.body = data;
      throw err;
    }
    return data;
  }

  // ---------- DNS via DNS-over-HTTPS (Google JSON API) ----------
  // Docs: https://dns.google/resolve?name=example.com&type=A
  async function dohQuery(name, type) {
    const url = new URL("https://dns.google/resolve");
    url.searchParams.set("name", name);
    url.searchParams.set("type", type);
    // Optional: CD=0, DO=1 for DNSSEC in some contexts; not guaranteed in JSON API.
    return await fetchJson(url.toString());
  }

  async function collectDns(host) {
    // Query common record types. You can add more (CAA, SOA, PTR, etc.).
    const types = ["A", "AAAA", "NS", "MX", "TXT", "CAA", "SOA"];
    const results = {};
    for (const t of types) {
      try {
        results[t] = await dohQuery(host, t);
      } catch (e) {
        results[t] = { error: true, message: e.message, status: e.status || null, body: e.body || null };
      }
    }
    return results;
  }

  function extractDnsSummary(dns) {
    const out = { a: [], aaaa: [], ns: [], mx: [] };

    const aAns = dns?.A?.Answer || [];
    for (const rr of aAns) if (rr?.data) out.a.push(rr.data);

    const aaaaAns = dns?.AAAA?.Answer || [];
    for (const rr of aaaaAns) if (rr?.data) out.aaaa.push(rr.data);

    const nsAns = dns?.NS?.Answer || [];
    for (const rr of nsAns) if (rr?.data) out.ns.push(rr.data.replace(/\.$/, ""));

    const mxAns = dns?.MX?.Answer || [];
    for (const rr of mxAns) {
      // MX "data" format is like: "10 mail.example.com."
      if (rr?.data) out.mx.push(rr.data.replace(/\.$/, ""));
    }
    return out;
  }

  // ---------- RDAP (WHOIS-equivalent) ----------
  // rdap.org provides a redirector; final server depends on TLD.
  async function collectRdap(domain) {
    // rdap.org supports:
    // - https://rdap.org/domain/{domain}
    // It returns the RDAP JSON, and typically includes links to the authoritative RDAP server.
    const url = `https://rdap.org/domain/${encodeURIComponent(domain)}`;
    const data = await fetchJson(url);
    return { url, data };
  }

  function extractRdapSummary(rdapData) {
    // RDAP responses vary by registry; extract common fields carefully.
    const s = {
      handle: null,
      ld: null,
      status: [],
      nameservers: [],
      registrar: null,
      events: {}
    };

    s.handle = rdapData?.handle || null;
    s.ld = rdapData?.ldhName || rdapData?.unicodeName || null;
    if (Array.isArray(rdapData?.status)) s.status = rdapData.status;

    if (Array.isArray(rdapData?.nameservers)) {
      for (const ns of rdapData.nameservers) {
        const n = ns?.ldhName || ns?.unicodeName;
        if (n) s.nameservers.push(String(n).replace(/\.$/, ""));
      }
    }

    // registrar: look for entity with roles including "registrar"
    if (Array.isArray(rdapData?.entities)) {
      const registrarEntity = rdapData.entities.find(e => Array.isArray(e.roles) && e.roles.includes("registrar"));
      if (registrarEntity) {
        s.registrar = registrarEntity.vcardArray?.[1]?.find(x => x?.[0] === "fn")?.[3] || registrarEntity.handle || null;
      }
    }

    // events: registration/expiration/last changed etc.
    if (Array.isArray(rdapData?.events)) {
      for (const ev of rdapData.events) {
        if (ev?.eventAction && ev?.eventDate) {
          s.events[ev.eventAction] = ev.eventDate;
        }
      }
    }

    return s;
  }

  function findRdapServerHint(rdap) {
    // Try to infer authoritative RDAP server from "links"
    const links = rdap?.links || [];
    for (const l of links) {
      if (l?.rel === "related" || l?.rel === "self") {
        if (typeof l?.href === "string" && l.href.startsWith("https://")) {
          try {
            const u = new URL(l.href);
            return u.origin;
          } catch { /* ignore */ }
        }
      }
    }
    return null;
  }

  // ---------- UI wiring ----------
  const domainEl = document.getElementById("domain");
  const runBtn = document.getElementById("run");
  const clearBtn = document.getElementById("clear");
  const copyBtn = document.getElementById("copy");
  const downloadBtn = document.getElementById("download");

  const dnsOut = document.getElementById("dnsOut");
  const rdapOut = document.getElementById("rdapOut");
  const allOut = document.getElementById("allOut");

  function setSummary({ norm, reg, rdapServer, ns, ip, mx }) {
    document.getElementById("s_norm").textContent = norm || "—";
    document.getElementById("s_reg").textContent = reg || "—";
    document.getElementById("s_rdap").textContent = rdapServer || "—";
    document.getElementById("s_ns").textContent = ns || "—";
    document.getElementById("s_ip").textContent = ip || "—";
    document.getElementById("s_mx").textContent = mx || "—";
  }

  function resetOutputs() {
    dnsOut.value = "";
    rdapOut.value = "";
    allOut.value = "";
    setSummary({ norm: null, reg: null, rdapServer: null, ns: null, ip: null, mx: null });
    setStatus("Idle.");
  }

  async function run() {
    const raw = domainEl.value;
    const host = normalizeDomain(raw);

    if (!host) {
      setStatus("Please enter a domain or hostname.", "warn");
      return;
    }
    if (isIpLiteral(host)) {
      setStatus("IP literals are not supported in this browser-only RDAP domain flow. Enter a domain name.", "warn");
      return;
    }

    runBtn.disabled = true;
    setStatus("Collecting DNS and RDAP data...", "info");
    resetOutputs(); // clears outputs/status; we will set status again immediately
    setStatus("Collecting DNS and RDAP data...", "info");

    const started = nowIso();
    const registrable = registrableGuess(host);

    const output = {
      collected_at: started,
      input: raw,
      normalized_host: host,
      registrable_guess: registrable,
      sources: {
        dns_over_https: "https://dns.google/resolve",
        rdap: "https://rdap.org/domain/{domain}"
      },
      dns: null,
      rdap: null,
      summaries: null,
      errors: []
    };

    try {
      const [dns, rdapWrap] = await Promise.all([
        collectDns(host),
        collectRdap(registrable)
      ]);

      output.dns = dns;
      output.rdap = rdapWrap;

      dnsOut.value = pretty(dns);
      rdapOut.value = pretty(rdapWrap);

      const dnsSummary = extractDnsSummary(dns);
      const rdapSummary = extractRdapSummary(rdapWrap.data);
      const rdapServer = findRdapServerHint(rdapWrap.data);

      output.summaries = {
        dns: dnsSummary,
        rdap: rdapSummary,
        rdap_server_hint: rdapServer
      };

      const nsText = (dnsSummary.ns.length ? dnsSummary.ns.join(", ") : (rdapSummary.nameservers?.length ? rdapSummary.nameservers.join(", ") : "—"));
      const ipText = [
        dnsSummary.a.length ? `A: ${dnsSummary.a.join(", ")}` : null,
        dnsSummary.aaaa.length ? `AAAA: ${dnsSummary.aaaa.join(", ")}` : null
      ].filter(Boolean).join(" | ") || "—";
      const mxText = dnsSummary.mx.length ? dnsSummary.mx.join(", ") : "—";

      setSummary({
        norm: host,
        reg: registrable,
        rdapServer: rdapServer || "—",
        ns: nsText,
        ip: ipText,
        mx: mxText
      });

      allOut.value = pretty(output);
      setStatus("Done. You can copy or download the unified JSON.", "ok");
    } catch (e) {
      output.errors.push({ message: e.message, status: e.status || null, body: e.body || null });
      allOut.value = pretty(output);
      setStatus("Collection completed with errors. See unified output for details.", "warn");
    } finally {
      runBtn.disabled = false;
    }
  }

  async function copyJson() {
    const txt = allOut.value || "";
    if (!txt) { setStatus("Nothing to copy yet.", "warn"); return; }
    try {
      await navigator.clipboard.writeText(txt);
      setStatus("Unified JSON copied to clipboard.", "ok");
    } catch {
      // fallback
      allOut.focus();
      allOut.select();
      document.execCommand("copy");
      setStatus("Unified JSON copied (fallback).", "ok");
    }
  }

  function downloadJson() {
    const txt = allOut.value || "";
    if (!txt) { setStatus("Nothing to download yet.", "warn"); return; }
    const blob = new Blob([txt], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const host = normalizeDomain(domainEl.value) || "output";
    a.download = `intel_${host}_${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setStatus("Downloaded unified JSON.", "ok");
  }

  runBtn.addEventListener("click", run);
  clearBtn.addEventListener("click", resetOutputs);
  copyBtn.addEventListener("click", copyJson);
  downloadBtn.addEventListener("click", downloadJson);

  domainEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") run();
  });

  // Initial state
  resetOutputs();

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
