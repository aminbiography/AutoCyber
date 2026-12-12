/* Marketing Analyzer — browser-side calculations, CSV import and downloadable exports. */
(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const saved = {};
  const titles = {
    overview:["Marketing Analyzer","Analyze marketing performance, understand audience engagement and identify growth opportunities using your own data."],
    campaign:["Campaign Performance Analyzer","Calculate campaign efficiency and return metrics from your campaign totals."],
    website:["Website Traffic & Engagement Analyzer","Review traffic volume and engagement signals from your reporting period."],
    search:["Search Performance Analyzer","Evaluate organic search visibility and click-through performance."],
    social:["Social Media Performance Analyzer","Review aggregate social channel activity and audience growth."],
    funnel:["Conversion & Funnel Analyzer","Measure conversion rates and drop-offs between funnel stages."],
    report:["Marketing Report & Insights Generator","Combine your saved analysis results into a downloadable marketing report."]
  };
  const fmt = (n, digits=2) => Number.isFinite(n) ? n.toLocaleString(undefined,{maximumFractionDigits:digits}) : "—";
  const pct = n => Number.isFinite(n) ? `${fmt(n)}%` : "—";
  const val = (form, name) => {
    const el = form.elements.namedItem(name);
    if (!el) return "";
    return el.type === "number" ? Number(el.value || 0) : el.value.trim();
  };
  const safeDiv = (a,b) => b > 0 ? a/b : 0;

  // V61 — shared-style mobile main-sections drawer and horizontal tool swiper.
  const mainDrawer=$("#marketingMainDrawer");
  const drawerBackdrop=$("#marketingDrawerBackdrop");
  const globalMenu=$("#acGlobalMenu");
  const closeDrawerButton=$("#marketingDrawerClose");
  function syncMainMenuAnchor(){const sidebar=$("#sidebar"),shell=$("#shell");if(!sidebar||!shell)return;document.body.style.setProperty("--ac-local-sidebar-width",`${sidebar.getBoundingClientRect().width}px`);document.body.classList.toggle("ac-local-sidebar-collapsed",shell.classList.contains("collapsed"));}
  function setMainDrawer(open){
    syncMainMenuAnchor();document.body.classList.toggle("ac-main-sections-open",open);
    mainDrawer?.classList.toggle("is-open",open);mainDrawer?.setAttribute("aria-hidden",String(!open));
    drawerBackdrop?.classList.toggle("is-open",open);
    globalMenu?.setAttribute("aria-expanded",String(open));
    globalMenu?.setAttribute("aria-label",open?"Close main sections":"Open main sections");
    if(globalMenu) globalMenu.innerHTML=`<i class="fa-solid ${open?"fa-xmark":"fa-bars"}" aria-hidden="true"></i>`;
  }
  $("#openMarketingMainSections")?.addEventListener("click",()=>globalMenu?.click());
  $("#openMarketingMainSectionsMobile")?.addEventListener("click",()=>globalMenu?.click());
  globalMenu?.addEventListener("click",()=>setMainDrawer(!mainDrawer.classList.contains("is-open")));
  closeDrawerButton?.addEventListener("click",()=>setMainDrawer(false));
  drawerBackdrop?.addEventListener("click",()=>setMainDrawer(false));
  mainDrawer?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>setMainDrawer(false)));
  document.addEventListener("keydown",e=>{if(e.key==="Escape")setMainDrawer(false);});
  function syncMobileToolNav(id){
    document.querySelectorAll(".mobile-tool").forEach(b=>{
      b.classList.toggle("active",b.dataset.panel===id);
      if(b.dataset.panel===id) b.scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"});
    });
  }
  document.querySelectorAll(".mobile-tool").forEach(b=>b.addEventListener("click",()=>setPanel(b.dataset.panel)));

  function setPanel(id) {
    $$(".panel").forEach(p=>p.classList.toggle("active",p.id===`panel-${id}`));
    $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.panel===id));
    syncMobileToolNav(id);
    setMainDrawer(false);
    $("#pageTitle").textContent=titles[id][0];
    $("#pageDescription").textContent=titles[id][1];
    window.scrollTo({top:0,behavior:"smooth"});
  }
  $$("[data-panel]").forEach(b=>b.addEventListener("click",()=>setPanel(b.dataset.panel)));
  $$("[data-open]").forEach(b=>b.addEventListener("click",()=>setPanel(b.dataset.open)));
  $("#collapse").addEventListener("click",()=>{const on=$("#shell")?.classList.toggle("collapsed");$("#collapse").setAttribute("aria-expanded",String(!on));$("#collapse").setAttribute("aria-label",on?"Expand sidebar":"Collapse sidebar");$("#collapse").title=on?"Expand sidebar":"Collapse sidebar";syncMainMenuAnchor();});
  syncMainMenuAnchor();window.addEventListener("resize",syncMainMenuAnchor);
  // Shell ID is applied below for the collapse control.
  $("#year").textContent=new Date().getFullYear();

  function metricsHTML(items){return items.map(([label,value,note=""])=>`<div class="metric"><span>${label}</span><strong>${value}</strong>${note?`<small>${note}</small>`:""}</div>`).join("");}
  function save(tool,title,inputs,metrics,insights=[]){
    saved[tool]={tool,title,generatedAt:new Date().toISOString(),inputs,metrics,insights};
    renderExport(tool);
  }
  function renderExport(tool){
    const host=$(`[data-export="${tool}"]`);
    if(!host)return;
    host.innerHTML=`<button class="btn" data-download="csv" data-tool="${tool}">Export CSV</button><button class="btn" data-download="json" data-tool="${tool}">Export JSON</button><button class="btn" data-download="pdf" data-tool="${tool}">Print / Save PDF</button>`;
  }
  function runCampaign(f){
    const spend=val(f,"spend"),impressions=val(f,"impressions"),clicks=val(f,"clicks"),conversions=val(f,"conversions"),revenue=val(f,"revenue"),currency=val(f,"currency")||"USD";
    const data={campaign:val(f,"campaignName"),spend,impressions,clicks,conversions,revenue,currency};
    const m=[
      ["Click-through rate",pct(safeDiv(clicks,impressions)*100)],
      ["Cost per click",`${currency} ${fmt(safeDiv(spend,clicks))}`],
      ["Conversion rate",pct(safeDiv(conversions,clicks)*100)],
      ["Cost per acquisition",`${currency} ${fmt(safeDiv(spend,conversions))}`],
      ["Return on ad spend",`${fmt(safeDiv(revenue,spend),2)}×`],
      ["Revenue after ad spend",`${currency} ${fmt(revenue-spend)}`]
    ];
    const insights=[]; if(impressions&&clicks/impressions<.02)insights.push("CTR is below 2% in this input set; review audience relevance and creative messaging."); if(clicks&&conversions/clicks<.02)insights.push("Conversion rate is below 2%; review landing-page alignment and conversion friction."); if(spend>0&&revenue/spend<1)insights.push("Attributed revenue is below ad spend in this input set."); else if(spend>0&&revenue/spend>=3)insights.push("ROAS is at least 3× in this input set; validate attribution and margin before scaling.");
    $("#campaignResults").innerHTML=metricsHTML(m);save("campaign","Campaign Performance Analyzer",data,m,insights);
  }
  function runWebsite(f){
    const users=val(f,"users"),sessions=val(f,"sessions"),engaged=val(f,"engaged"),pageviews=val(f,"pageviews"),conversions=val(f,"conversions");
    const data={property:val(f,"property"),users,sessions,engagedSessions:engaged,pageViews:pageviews,conversions};
    const m=[["Users",fmt(users,0)],["Sessions",fmt(sessions,0)],["Engagement rate",pct(safeDiv(engaged,sessions)*100)],["Views per session",fmt(safeDiv(pageviews,sessions))],["Sessions per user",fmt(safeDiv(sessions,users))],["Session conversion rate",pct(safeDiv(conversions,sessions)*100)]];
    const insights=[]; if(sessions&&engaged/sessions<.4)insights.push("Engagement rate is below 40% in this input set; review landing-page relevance and visitor intent."); if(sessions&&conversions/sessions<.01)insights.push("Session conversion rate is below 1%; review calls to action and conversion paths.");
    $("#websiteResults").innerHTML=metricsHTML(m);save("website","Website Traffic & Engagement Analyzer",data,m,insights);
  }
  function runSearch(f){
    const clicks=val(f,"clicks"),impressions=val(f,"impressions"),position=val(f,"position"),queries=val(f,"queries"),pages=val(f,"pages");
    const data={property:val(f,"property"),clicks,impressions,averagePosition:position,queriesReviewed:queries,pagesReviewed:pages};
    const m=[["Organic clicks",fmt(clicks,0)],["Impressions",fmt(impressions,0)],["Search CTR",pct(safeDiv(clicks,impressions)*100)],["Average position",fmt(position)],["Queries reviewed",fmt(queries,0)],["Pages reviewed",fmt(pages,0)]];
    const insights=[]; if(impressions&&clicks/impressions<.02)insights.push("Search CTR is below 2% in this input set; review titles and descriptions for query alignment."); if(position>10)insights.push("Average position is beyond the first ten results; prioritize relevant pages with improvement potential.");
    $("#searchResults").innerHTML=metricsHTML(m);save("search","Search Performance Analyzer",data,m,insights);
  }
  function runSocial(f){
    const start=val(f,"followersStart"),end=val(f,"followersEnd"),reach=val(f,"reach"),engagements=val(f,"engagements"),clicks=val(f,"linkClicks"),posts=val(f,"posts"),growth=end-start;
    const data={platform:val(f,"platform"),followersStart:start,followersEnd:end,reach,engagements,linkClicks:clicks,posts};
    const m=[["Follower change",`${growth>=0?"+":""}${fmt(growth,0)}`],["Follower growth rate",pct(safeDiv(growth,start)*100)],["Engagement rate by reach",pct(safeDiv(engagements,reach)*100)],["Link click rate by reach",pct(safeDiv(clicks,reach)*100)],["Engagements per post",fmt(safeDiv(engagements,posts))],["Posts published",fmt(posts,0)]];
    const insights=[]; if(growth<0)insights.push("Follower count declined during the period; review audience fit and publishing consistency."); if(reach&&engagements/reach<.02)insights.push("Engagement rate by reach is below 2% in this input set; review content relevance and format.");
    $("#socialResults").innerHTML=metricsHTML(m);save("social","Social Media Performance Analyzer",data,m,insights);
  }
  function runFunnel(f){
    const visitors=val(f,"visitors"),leads=val(f,"leads"),qualified=val(f,"qualified"),customers=val(f,"customers");
    const data={funnel:val(f,"funnelName"),visitors,leads,qualifiedLeads:qualified,customers};
    const m=[["Visitor-to-lead rate",pct(safeDiv(leads,visitors)*100)],["Lead qualification rate",pct(safeDiv(qualified,leads)*100)],["Lead-to-customer rate",pct(safeDiv(customers,leads)*100)],["Visitor-to-customer rate",pct(safeDiv(customers,visitors)*100)],["Visitor drop-off",fmt(Math.max(0,visitors-leads),0)],["Lead drop-off",fmt(Math.max(0,leads-customers),0)]];
    const insights=[]; if(leads>visitors||qualified>leads||customers>qualified)insights.push("One or more funnel stage counts exceed the preceding stage. Check that all figures use the same period and definitions."); if(visitors&&customers/visitors<.01)insights.push("Visitor-to-customer conversion is below 1% in this input set; inspect the largest stage drop-off.");
    $("#funnelResults").innerHTML=metricsHTML(m);save("funnel","Conversion & Funnel Analyzer",data,m,insights);
  }
  const runners={campaign:runCampaign,website:runWebsite,search:runSearch,social:runSocial,funnel:runFunnel};
  $$("form[data-tool]").forEach(form=>form.addEventListener("submit",e=>{e.preventDefault();try{runners[form.dataset.tool](form);}catch(err){alert("Please review the input values and try again.");}}));
  $$("form[data-tool]").forEach(form=>form.addEventListener("reset",()=>setTimeout(()=>{const id=form.dataset.tool;const host=$(`#${id}Results`);if(host)host.innerHTML='<p class="empty">Submit the inputs to calculate metrics.</p>';delete saved[id];$(`[data-export="${id}"]`).innerHTML="";},0)));

  function renderReport(){
    const entries=Object.values(saved);
    if(!entries.length){$("#reportOutput").innerHTML='<p class="empty">No analysis results saved yet. Run one or more analyzers, then generate the report.</p>';return;}
    $("#reportOutput").innerHTML=`<div class="report-group"><h4>Report overview</h4><p class="muted">Generated ${new Date().toLocaleString()}. Includes ${entries.length} analyzer result(s).</p></div>`+entries.map(entry=>`<div class="report-group"><h4>${entry.title}</h4><div class="report-list">${entry.metrics.map(([k,v])=>`<span>${k}: <strong>${v}</strong></span>`).join("")}</div>${entry.insights.length?`<p><strong>Review points</strong></p><ul>${entry.insights.map(i=>`<li>${i}</li>`).join("")}</ul>`:"<p class='muted'>No automated review flags from the configured threshold checks.</p>"}</div>`).join("");
    renderExport("report");
  }
  $("#buildReport").addEventListener("click",renderReport);

  function download(name,content,type){
    const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  }
  function csvEscape(v){const s=String(v??"");return `"${s.replace(/"/g,'""')}"`;}
  function exportData(tool,format){
    let data;
    if(tool==="report"){renderReport();data={title:"Marketing Report & Insights Generator",generatedAt:new Date().toISOString(),results:Object.values(saved)};}
    else data=saved[tool];
    if(!data){alert("Run this analyzer first to create exportable results.");return;}
    const slug=tool+"-marketing-analysis";
    if(format==="json"){download(`${slug}.json`,JSON.stringify(data,null,2),"application/json");return;}
    if(format==="csv"){
      const rows=[["Section","Metric","Value"],...Object.entries(data.inputs||{}).map(([k,v])=>["Input",k,v]),...(data.metrics||[]).map(([k,v])=>["Result",k,v]),...(data.insights||[]).map((v,i)=>["Insight",`Review point ${i+1}`,v])];
      download(`${slug}.csv`,rows.map(r=>r.map(csvEscape).join(",")).join("\r\n"),"text/csv;charset=utf-8");return;
    }
    const printable=tool==="report"?$("#reportOutput").innerHTML:`<h2>${data.title}</h2><p>Generated ${new Date(data.generatedAt).toLocaleString()}</p><h3>Results</h3><ul>${(data.metrics||[]).map(([k,v])=>`<li>${k}: ${v}</li>`).join("")}</ul><h3>Review points</h3><ul>${(data.insights||[]).map(i=>`<li>${i}</li>`).join("")}</ul>`;
    const win=window.open("","_blank");if(!win){alert("Allow pop-ups to print or save this report as PDF.");return;}
    win.document.write(`<!doctype html><html><head><title>${data.title}</title><style>body{font:14px Arial,sans-serif;color:#222;padding:30px}h1,h2,h3{color:#292044}li{margin:7px 0}</style></head><body><h1>AutoCyber — ${data.title}</h1>${printable}<p>Generated by AutoCyber Marketing Analyzer.</p><script>window.onload=()=>window.print()<\/script></body></html>`);win.document.close();
  }
  document.addEventListener("click",e=>{const b=e.target.closest("[data-download]");if(b)exportData(b.dataset.tool,b.dataset.download);});

  // CSV upload support: choose a CSV file, map its header names to matching form fields,
  // and fill the first data row. It does not transmit file contents.
  const csvButton=document.createElement("input");csvButton.type="file";csvButton.accept=".csv,text/csv";csvButton.id="csvImport";csvButton.hidden=true;document.body.appendChild(csvButton);
  const importBtn=document.createElement("button");importBtn.className="btn secondary";importBtn.type="button";importBtn.textContent="Import CSV";importBtn.id="importCsv";
  $$(".form-card .actions").forEach(host=>host.prepend(importBtn.cloneNode(true)));
  document.addEventListener("click",e=>{if(e.target.id==="importCsv"){const form=e.target.closest("form");csvButton.dataset.form=form.dataset.tool;csvButton.click();}});
  csvButton.addEventListener("change",async()=>{
    const file=csvButton.files[0],tool=csvButton.dataset.form;if(!file)return;
    const form=$(`form[data-tool="${tool}"]`);const text=await file.text();
    const rows=text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean).map(line=>line.split(",").map(v=>v.trim().replace(/^"|"$/g,"").replace(/""/g,'"')));
    if(rows.length<2){alert("The CSV needs a header row and at least one data row.");return;}
    const headers=rows[0].map(h=>h.toLowerCase().replace(/[^a-z0-9]/g,""));
    const aliases={
      spend:["spend","cost","adspend"],impressions:["impressions"],clicks:["clicks"],conversions:["conversions","purchases"],revenue:["revenue","sales"],users:["users","totalusers"],sessions:["sessions"],engaged:["engagedsessions","engaged"],pageviews:["pageviews","views"],position:["averageposition","position"],queries:["queries"],pages:["pages"],followersStart:["followersstart","startfollowers"],followersEnd:["followersend","endfollowers"],reach:["reach"],engagements:["engagements","interactions"],linkClicks:["linkclicks"],posts:["posts","postspublished"],visitors:["visitors"],leads:["leads"],qualified:["qualified","qualifiedleads"],customers:["customers"]
    };
    let mapped=0;
    Object.entries(aliases).forEach(([field,keys])=>{const idx=headers.findIndex(h=>keys.includes(h));if(idx>=0&&form.elements.namedItem(field)){form.elements.namedItem(field).value=rows[1][idx]||"";mapped++;}});
    if(!mapped)alert("No matching metric columns were found. Use headers such as spend, impressions, clicks, conversions, revenue, sessions, engagedSessions, pageviews, position, reach, engagements, visitors, leads or customers.");
    else alert(`Imported ${mapped} matching metric field(s) from the first CSV data row. Review the values, then run the analysis.`);
    csvButton.value="";
  });
})();