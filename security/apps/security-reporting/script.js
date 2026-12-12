

/* ==========================================================
   Migrated page-level JavaScript
   Extracted from index.html; kept in source order.
   ========================================================== */

/* Migrated inline script block 1. */
// ------------------------------
    // Tabs & shared utilities
    // ------------------------------
    const $ = (id) => document.getElementById(id);
    const nowStr = () => new Date().toLocaleString();

    function setTab(active){
      const tabs = ["risk","vuln","maturity","report"];
      for(const t of tabs){
        $("tab-"+t).setAttribute("aria-selected", String(t===active));
        $("panel-"+t).classList.toggle("hidden", t!==active);
      }
    }
    ["risk","vuln","maturity","report"].forEach(t => $("tab-"+t).addEventListener("click", ()=>setTab(t)));

    function escapeHtml(s){
      return String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
    }
    function badgeClass(sev){
      const s = String(sev||"").toUpperCase();
      if(s === "CRITICAL" || s === "HIGH") return "bad";
      if(s === "MEDIUM") return "warn";
      return "good";
    }
    function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }

    // ------------------------------
    // 1) Risk Scoring
    // ------------------------------
    function riskSeverity(score){
      if(score >= 80) return "CRITICAL";
      if(score >= 60) return "HIGH";
      if(score >= 35) return "MEDIUM";
      return "LOW";
    }

    function riskSla(sev){
      if(sev === "CRITICAL") return "24–72 hours";
      if(sev === "HIGH") return "7–14 days";
      if(sev === "MEDIUM") return "30–60 days";
      return "90+ days / backlog";
    }

    function riskRecommendation(score, sev){
      if(sev === "CRITICAL") return "Prioritize immediate remediation or compensating controls (access restriction, segmentation, temporary disablement). Escalate to incident-response readiness if exploit likely.";
      if(sev === "HIGH") return "Schedule remediation within a defined sprint, apply compensating controls, and ensure detection/monitoring coverage.";
      if(sev === "MEDIUM") return "Plan remediation with normal change control. Consider acceptance only with documented rationale and monitoring.";
      return "Track in backlog; remediate during routine maintenance or as part of hardening initiatives.";
    }

    function calcRisk(){
      const asset = Number($("r-asset").value);
      const exposure = Number($("r-exposure").value);
      const L = clamp(Number($("r-likelihood").value)||3, 1, 5);
      const I = clamp(Number($("r-impact").value)||3, 1, 5);
      const exploit = Number($("r-exploit").value);
      const detect = Number($("r-detect").value);

      // Base L×I mapped to 0..100 (max 25).
      const base = (L * I) / 25 * 100;

      // Context multiplier: asset + exposure modestly increase.
      const ctxMult = 1 + ((asset-1) * 0.10) + ((exposure-1) * 0.12);

      // Modifiers (additive): exploit availability and detectability.
      const mod = (exploit * 5) + ((detect-1) * 4);

      const score = clamp(Math.round(base * ctxMult + mod), 0, 100);
      const sev = riskSeverity(score);

      const why = [
        `Likelihood=${L}/5, Impact=${I}/5 (base ${(Math.round(base))})`,
        `Asset criticality factor=${asset}, Exposure factor=${exposure} (mult ${(ctxMult).toFixed(2)})`,
        `Exploit availability=${exploit} (adds ${exploit*5}), Detectability=${detect} (adds ${(detect-1)*4})`
      ].join(". ");

      const rec = riskRecommendation(score, sev);
      const sla = riskSla(sev);
      const notes = $("r-notes").value.trim();

      const summary = [
        `Risk score: ${score}/100 (${sev}). Suggested SLA: ${sla}.`,
        `Rationale: ${why}.`,
        notes ? `Notes: ${notes}` : ""
      ].filter(Boolean).join("\n");

      return { score, sev, sla, rec, why, summary };
    }

    function renderRisk(out){
      $("r-last").textContent = nowStr();
      $("r-score").textContent = String(out.score);
      $("r-sev").textContent = out.sev;
      $("r-sla").textContent = out.sla;
      $("r-bar").style.width = `${out.score}%`;
      $("r-rec").textContent = out.rec;
      $("r-why").textContent = out.why;
      $("r-summary").value = out.summary;
      $("r-badge").textContent = out.sev;
      $("r-badge").className = `badge ${badgeClass(out.sev)}`;
    }

    $("r-calc").addEventListener("click", ()=>{
      renderRisk(calcRisk());
    });

    $("r-demo").addEventListener("click", ()=>{
      $("r-asset").value = "4";
      $("r-exposure").value = "3";
      $("r-likelihood").value = "4";
      $("r-impact").value = "5";
      $("r-exploit").value = "3";
      $("r-detect").value = "3";
      $("r-notes").value = "Internet-facing payments API with privileged access path; exploit circulating in the wild per vendor advisory.";
      renderRisk(calcRisk());
    });

    $("r-clear").addEventListener("click", ()=>{
      $("r-asset").value = "2";
      $("r-exposure").value = "2";
      $("r-likelihood").value = "3";
      $("r-impact").value = "3";
      $("r-exploit").value = "1";
      $("r-detect").value = "2";
      $("r-notes").value = "";
      $("r-last").textContent = "—";
      $("r-score").textContent = "0";
      $("r-sev").textContent = "—";
      $("r-sla").textContent = "—";
      $("r-bar").style.width = "0%";
      $("r-rec").textContent = "—";
      $("r-why").textContent = "";
      $("r-summary").value = "";
      $("r-badge").textContent = "—";
      $("r-badge").className = "badge";
    });

    // ------------------------------
    // 2) Vulnerability Prioritization
    // ------------------------------
    function parseCsvLike(raw){
      const lines = raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
      if(!lines.length) return [];

      // If first line includes known columns, treat as header.
      const header = lines[0].toLowerCase().split(",").map(s=>s.trim());
      const hasHeader = header.includes("id") && header.includes("title");

      const cols = hasHeader ? header : ["id","title","asset","exposure","cvss","exploit","age_days","owner"];
      const start = hasHeader ? 1 : 0;

      const out = [];
      for(const line of lines.slice(start)){
        const parts = splitCsvLine(line);
        const obj = {};
        for(let i=0;i<cols.length;i++) obj[cols[i]] = (parts[i] ?? "").trim();
        out.push(obj);
      }
      return out;
    }

    function splitCsvLine(line){
      // Simple CSV splitting with quotes.
      const res = [];
      let cur = "";
      let q = false;
      for(let i=0;i<line.length;i++){
        const c = line[i];
        if(c === '"'){
          if(q && line[i+1] === '"'){ cur += '"'; i++; }
          else q = !q;
          continue;
        }
        if(c === "," && !q){ res.push(cur); cur = ""; continue; }
        cur += c;
      }
      res.push(cur);
      return res;
    }

    function normExposure(x){
      const s = (x||"").toLowerCase();
      if(s.includes("internet") || s.includes("public")) return 3;
      if(s.includes("internal") || s.includes("corp") || s.includes("intranet")) return 2;
      return 1;
    }

    function normExploit(x){
      const s = (x||"").toLowerCase();
      if(s.includes("weapon") || s.includes("active") || s.includes("in the wild")) return 3;
      if(s.includes("poc") || s.includes("proof")) return 2;
      if(s.includes("none") || s.includes("unlikely")) return 1;
      return 0;
    }

    function assetCriticalityFromName(asset){
      const s = (asset||"").toLowerCase();
      if(/payment|auth|identity|prod|customer|core|gateway|bank|pii|billing|checkout/.test(s)) return 4;
      if(/api|portal|crm|internal|admin/.test(s)) return 3;
      if(/dev|test|staging|sandbox/.test(s)) return 1;
      return 2;
    }

    function planForSeverity(sev){
      if(sev === "CRITICAL") return "Immediate fix or compensating control; validate exposure; notify stakeholders";
      if(sev === "HIGH") return "Schedule within sprint; apply mitigations; verify patching and monitoring";
      if(sev === "MEDIUM") return "Plan remediation; consider hardening/headers/config";
      return "Backlog; remediate during routine maintenance";
    }

    function vulnSeverity(score){
      if(score >= 80) return "CRITICAL";
      if(score >= 60) return "HIGH";
      if(score >= 35) return "MEDIUM";
      return "LOW";
    }

    function scoreFinding(f, wCvss, wCtx){
      const cvss = clamp(Number(f.cvss)||0, 0, 10);
      const cvssScaled = (cvss/10)*100;

      const exposure = normExposure(f.exposure);
      const exploit = normExploit(f.exploit);
      const assetCrit = assetCriticalityFromName(f.asset);
      const age = clamp(Number(f.age_days)||0, 0, 3650);

      // Context score: asset + exposure + exploit + age.
      // Age gives small bump (stale findings accumulate risk).
      const ctx = clamp(
        (assetCrit-1)*14 + (exposure-1)*16 + exploit*10 + Math.min(12, Math.round(age/30)*2),
        0, 100
      );

      const score = clamp(Math.round(cvssScaled*wCvss + ctx*wCtx), 0, 100);
      const sev = vulnSeverity(score);

      return { score, sev, cvssScaled: Math.round(cvssScaled), ctx };
    }

    let vulnCache = [];

    function renderVulns(rows){
      $("v-last").textContent = nowStr();
      $("v-count").textContent = String(rows.length);

      const critical = rows.filter(r=>r.sev==="CRITICAL").length;
      const high = rows.filter(r=>r.sev==="HIGH").length;
      const backlog = rows.filter(r=>r.sev==="LOW" || r.sev==="MEDIUM").length;
      $("v-kpi-critical").textContent = String(critical);
      $("v-kpi-high").textContent = String(high);
      $("v-kpi-backlog").textContent = String(backlog);

      const body = $("v-body");
      body.innerHTML = "";

      const topN = Math.max(5, Number($("v-topn").value)||25);
      const show = rows.slice(0, topN);
      show.forEach((r, idx) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="mono">${idx+1}</td>
          <td class="mono">${escapeHtml(r.id)}</td>
          <td><span class="badge ${badgeClass(r.sev)}">${escapeHtml(r.sev)}</span></td>
          <td class="mono">${r.score}</td>
          <td>${escapeHtml(r.asset)}</td>
          <td class="mono">${escapeHtml(r.exposure)}</td>
          <td class="mono">${escapeHtml(r.cvss)}</td>
          <td class="mono">${escapeHtml(r.exploit)}</td>
          <td class="mono">${escapeHtml(r.age_days)}</td>
          <td>${escapeHtml(r.owner)}</td>
          <td class="small">${escapeHtml(r.plan)}</td>
        `;
        body.appendChild(tr);
      });

      if(rows.length > topN){
        const tr = document.createElement("tr");
        tr.innerHTML = `<td colspan="11" class="small">Showing top ${topN} of ${rows.length}. Export CSV for the full ranked list.</td>`;
        body.appendChild(tr);
      }
    }

    function exportCsv(rows, filename){
      const header = ["rank","id","title","asset","exposure","cvss","exploit","age_days","owner","score","severity","plan"];
      const lines = [header.join(",")];
      for(let i=0;i<rows.length;i++){
        const r = rows[i];
        const vals = [
          i+1, r.id, r.title, r.asset, r.exposure, r.cvss, r.exploit, r.age_days, r.owner, r.score, r.sev, r.plan
        ].map(v => `"${String(v??"").replaceAll('"','""') }"`);
        lines.push(vals.join(","));
      }
      const blob = new Blob([lines.join("\n")], {type:"text/csv;charset=utf-8"});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    }

    $("v-run").addEventListener("click", ()=>{
      $("v-err").textContent = "";
      try{
        const raw = $("v-input").value;
        const ownerDefault = $("v-default-owner").value.trim() || "Unassigned";
        const wCvss = clamp(Number($("v-w-cvss").value)||0.55, 0, 1);
        const wCtx = clamp(Number($("v-w-context").value)||0.45, 0, 1);

        // If weights do not sum to 1, normalize.
        const sum = (wCvss + wCtx) || 1;
        const wc = wCvss/sum, wx = wCtx/sum;

        const findings = parseCsvLike(raw).map(f => ({
          id: f.id || "(no-id)",
          title: f.title || "",
          asset: f.asset || "(unknown)",
          exposure: f.exposure || "internal",
          cvss: f.cvss || "",
          exploit: f.exploit || "unknown",
          age_days: f.age_days || "0",
          owner: (f.owner || "").trim() || ownerDefault
        }));

        const scored = findings.map(f => {
          const s = scoreFinding(f, wc, wx);
          const plan = planForSeverity(s.sev);
          return { ...f, score: s.score, sev: s.sev, plan };
        });

        scored.sort((a,b)=> b.score - a.score);
        vulnCache = scored;
        renderVulns(scored);
      } catch(e){
        $("v-err").textContent = `Error: ${e.message}`;
      }
    });

    $("v-demo").addEventListener("click", ()=>{
      $("v-input").value = [
        "id,title,asset,exposure,cvss,exploit,age_days,owner",
        "CVE-2024-XXXX,OpenSSL vuln,Payments API,internet,9.8,weaponized,3,Platform",
        "CVE-2025-YYYY,Auth bypass,Customer Portal,internet,8.6,poc,14,AppTeam",
        "INT-12,Missing HSTS,Marketing site,internet,4.3,poc,60,WebTeam",
        "APP-77,Outdated library,Internal portal,internal,7.5,poc,30,AppTeam",
        "CFG-19,Public S3 bucket,Data pipeline,internet,0.0,active,1,CloudOps",
        "OPS-05,Weak SSH config,Bastion host,internet,6.8,unknown,120,Platform"
      ].join("\n");
      $("v-default-owner").value = "Unassigned";
      $("v-topn").value = "25";
      $("v-w-cvss").value = "0.55";
      $("v-w-context").value = "0.45";
      $("v-run").click();
    });

    $("v-export").addEventListener("click", ()=>{
      if(!vulnCache.length){
        $("v-err").textContent = "Nothing to export. Run prioritization first.";
        return;
      }
      exportCsv(vulnCache, "prioritized_findings.csv");
    });

    $("v-clear").addEventListener("click", ()=>{
      $("v-input").value = "";
      $("v-err").textContent = "";
      $("v-last").textContent = "—";
      $("v-count").textContent = "0";
      $("v-kpi-critical").textContent = "0";
      $("v-kpi-high").textContent = "0";
      $("v-kpi-backlog").textContent = "0";
      $("v-body").innerHTML = "";
      vulnCache = [];
    });

    // ------------------------------
    // 3) Maturity Tracker
    // ------------------------------
    const maturityPresets = {
      basic: [
        { key:"governance", name:"Governance & Policy", controls:["Security policy", "Risk register", "Third-party management"] },
        { key:"identity", name:"Identity & Access", controls:["MFA coverage", "Privileged access", "Joiner/mover/leaver"] },
        { key:"endpoint", name:"Endpoint & Hardening", controls:["EDR coverage", "Patch management", "Secure baselines"] },
        { key:"logging", name:"Logging & Detection", controls:["Central logging", "Alert triage", "Use-case coverage"] },
        { key:"vuln", name:"Vulnerability Management", controls:["Scanning cadence", "Remediation SLAs", "Exception process"] },
        { key:"ir", name:"Incident Response", controls:["Playbooks", "Tabletop exercises", "Post-incident reviews"] }
      ],
      nist: [
        { key:"identify", name:"Identify", controls:["Asset inventory", "Business environment", "Risk assessment"] },
        { key:"protect", name:"Protect", controls:["Access control", "Training", "Data security"] },
        { key:"detect", name:"Detect", controls:["Anomalies/events", "Continuous monitoring", "Detection processes"] },
        { key:"respond", name:"Respond", controls:["Response planning", "Communications", "Improvements"] },
        { key:"recover", name:"Recover", controls:["Recovery planning", "Improvements", "Communications"] }
      ]
    };

    function buildMaturityInputs(){
      const preset = $("m-model").value;
      const scale = $("m-scale").value;
      const items = maturityPresets[preset];

      const wrap = $("m-controls");
      wrap.innerHTML = "";

      items.forEach((d, di) => {
        const block = document.createElement("div");
        block.className = "item";
        block.innerHTML = `<div><b>${escapeHtml(d.name)}</b><div class="small">Rate each control.</div></div>`;

        const table = document.createElement("table");
        table.innerHTML = `
          <thead><tr><th>Control</th><th style="width:140px">Score</th><th>Notes</th></tr></thead>
          <tbody></tbody>
        `;
        const tb = table.querySelector("tbody");

        d.controls.forEach((c, ci) => {
          const tr = document.createElement("tr");
          const id = `m-${d.key}-${ci}`;
          const noteId = `${id}-n`;

          const select = document.createElement("select");
          select.id = id;
          const [min, max] = scale === "0-4" ? [0,4] : [1,5];
          for(let s=min;s<=max;s++){
            const o = document.createElement("option");
            o.value = String(s);
            o.textContent = String(s);
            if(s === (scale === "0-4" ? 2 : 3)) o.selected = true;
            select.appendChild(o);
          }

          const note = document.createElement("input");
          note.id = noteId;
          note.placeholder = "Optional";

          const td1 = document.createElement("td"); td1.textContent = c;
          const td2 = document.createElement("td"); td2.appendChild(select);
          const td3 = document.createElement("td"); td3.appendChild(note);

          tr.appendChild(td1); tr.appendChild(td2); tr.appendChild(td3);
          tb.appendChild(tr);
        });

        block.appendChild(table);
        wrap.appendChild(block);
      });

      $("m-preset").textContent = preset;
    }

    function computeMaturity(){
      const preset = $("m-model").value;
      const scale = $("m-scale").value;
      const target = Number($("m-target").value);
      const items = maturityPresets[preset];
      const [min, max] = scale === "0-4" ? [0,4] : [1,5];

      const domainScores = [];
      const planLines = [];

      for(const d of items){
        let sum = 0;
        const n = d.controls.length;
        const notes = [];
        for(let i=0;i<n;i++){
          const s = Number($("m-"+d.key+"-"+i).value);
          const note = $("m-"+d.key+"-"+i+"-n").value.trim();
          sum += s;
          if(note) notes.push(`- ${d.controls[i]}: ${note}`);
        }
        const avg = sum / n;
        // Normalize to 0..4 scale for reporting.
        const norm = scale === "0-4" ? avg : ((avg - 1) / 4) * 4;
        domainScores.push({ key:d.key, name:d.name, avgRaw:avg, score: Number(norm.toFixed(2)), below: (scale==="0-4"?avg:avg-1) < (scale==="0-4"?target:target) , notes });

        if((scale==="0-4"?avg:avg) < target){
          planLines.push(`${d.name}: prioritize uplift from ${(avg).toFixed(1)} to ${target}. Focus on: ${d.controls.slice(0,2).join(", ")}…`);
        }
      }

      const overall = domainScores.reduce((a,b)=>a+b.score,0) / Math.max(1, domainScores.length);
      const below = domainScores.filter(d=>d.score < (scale==="0-4"?target: (target-1)/4*4)).length;
      const topGap = [...domainScores].sort((a,b)=>a.score-b.score)[0];

      // Improvement plan with top 3 gaps.
      const gaps = [...domainScores].sort((a,b)=>a.score-b.score).slice(0,3);
      const plan = [
        `Target maturity: ${target} (${scale}).`,
        `Top gaps:`
      ].concat(gaps.map((g,i)=>`${i+1}. ${g.name} (score ${g.score}/4)`))
       .concat(["", "Recommended 90-day focus:"])
       .concat(gaps.map(g=>`- ${g.name}: define milestones, assign owner, and measure progress monthly.`))
       .join("\n");

      return { preset, scale, target, overall: Number(overall.toFixed(2)), below, topGap: topGap?.name || "—", domainScores, plan };
    }

    function renderMaturity(out){
      $("m-last").textContent = nowStr();
      $("m-score").textContent = String(out.overall);
      $("m-gaps").textContent = String(out.below);
      $("m-topgap").textContent = out.topGap;
      $("m-plan").value = out.plan;

      const list = $("m-list");
      list.innerHTML = "";

      out.domainScores.sort((a,b)=>a.score-b.score);
      for(const d of out.domainScores){
        const sev = d.score < 2.0 ? "HIGH" : (d.score < 3.0 ? "MEDIUM" : "LOW");
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `
          <div class="top">
            <div>
              <div><b>${escapeHtml(d.name)}</b></div>
              <div class="small" style="margin-top:6px">Score: <span class="mono">${d.score}/4</span> (avg ${d.avgRaw.toFixed(1)} on ${escapeHtml(out.scale)})</div>
              <div style="margin-top:8px" class="bar"><div style="width:${clamp((d.score/4)*100,0,100)}%"></div></div>
              ${d.notes?.length ? `<details style="margin-top:8px"><summary class="small">Notes</summary><div class="small" style="margin-top:6px; white-space:pre-wrap">${escapeHtml(d.notes.join("\n"))}</div></details>` : ""}
            </div>
            <span class="badge ${badgeClass(sev)}">${escapeHtml(sev)}</span>
          </div>
        `;
        list.appendChild(li);
      }
    }

    $("m-model").addEventListener("change", buildMaturityInputs);
    $("m-scale").addEventListener("change", buildMaturityInputs);

    $("m-run").addEventListener("click", ()=>{
      $("m-err").textContent = "";
      try{
        renderMaturity(computeMaturity());
      } catch(e){
        $("m-err").textContent = `Error: ${e.message}`;
      }
    });

    $("m-demo").addEventListener("click", ()=>{
      // Apply a plausible uneven posture.
      buildMaturityInputs();
      const preset = $("m-model").value;
      const items = maturityPresets[preset];
      // Lower a couple domains.
      if(items[3]){ // logging/detect
        for(let i=0;i<items[3].controls.length;i++){
          const el = $("m-"+items[3].key+"-"+i);
          if(el) el.value = "1";
        }
      }
      if(items[4]){ // vuln
        for(let i=0;i<items[4].controls.length;i++){
          const el = $("m-"+items[4].key+"-"+i);
          if(el) el.value = "2";
        }
      }
      // Stronger identity.
      if(items[1]){
        for(let i=0;i<items[1].controls.length;i++){
          const el = $("m-"+items[1].key+"-"+i);
          if(el) el.value = "3";
        }
      }
      $("m-run").click();
    });

    $("m-export").addEventListener("click", ()=>{
      try{
        const out = computeMaturity();
        const blob = new Blob([JSON.stringify(out, null, 2)], {type:"application/json;charset=utf-8"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = "maturity_posture.json";
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      } catch(e){
        $("m-err").textContent = `Error: ${e.message}`;
      }
    });

    $("m-clear").addEventListener("click", ()=>{
      buildMaturityInputs();
      $("m-last").textContent = "—";
      $("m-score").textContent = "0";
      $("m-gaps").textContent = "0";
      $("m-topgap").textContent = "—";
      $("m-plan").value = "";
      $("m-list").innerHTML = "";
      $("m-err").textContent = "";
    });

    // ------------------------------
    // 4) Executive Summary Generator
    // ------------------------------
    function bulletize(raw){
      return raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=> l.startsWith("-") ? l.slice(1).trim() : l);
    }

    function generateExecutive(){
      const period = $("e-period").value.trim() || "(period not specified)";
      const audience = $("e-audience").value;
      const tone = $("e-tone").value;
      const length = $("e-length").value;

      const kpis = bulletize($("e-kpis").value);
      const risks = bulletize($("e-risks").value);
      const actions = bulletize($("e-actions").value);

      const audienceLine = audience === "exec" ? "Executive Summary" : (audience === "it" ? "IT Leadership Update" : "Security Leadership Update");

      const toneLine = tone === "urgent"
        ? "Overall posture remains risk-forward; timely decisions are required to reduce exposure."
        : tone === "optimistic"
          ? "Overall posture shows measurable progress, with targeted investment required to sustain improvement."
          : "Overall posture is stable; focus remains on closing highest-risk gaps.";

      const header = `${audienceLine} — ${period}`;

      const sections = [];
      if(length === "medium"){
        sections.push(toneLine);
        sections.push("");
      }

      const fmtBullets = (title, items, min=1) => {
        const out = [];
        out.push(title);
        if(items.length < min) out.push("- (none provided)");
        else items.slice(0, length==="short"?6:10).forEach(x => out.push(`- ${x}`));
        return out;
      };

      sections.push(...fmtBullets("Key metrics", kpis));
      sections.push("");
      sections.push(...fmtBullets("Top risks", risks));
      sections.push("");
      sections.push(...fmtBullets("Actions / decisions requested", actions));

      // Closing line tailored to audience.
      const close = audience === "exec"
        ? "Next checkpoint: validate remediation progress on top risks and confirm resourcing for agreed actions."
        : audience === "it"
          ? "Next checkpoint: confirm delivery timelines, owners, and operational constraints for remediation workstreams."
          : "Next checkpoint: refine detection coverage and update risk register with current status and exceptions.";

      sections.push("");
      sections.push(close);

      return `${header}\n\n${sections.join("\n")}`;
    }

    $("e-run").addEventListener("click", ()=>{
      $("e-err").textContent = "";
      try{
        $("e-last").textContent = nowStr();
        $("e-out").value = generateExecutive();
      } catch(e){
        $("e-err").textContent = `Error: ${e.message}`;
      }
    });

    $("e-demo").addEventListener("click", ()=>{
      $("e-period").value = "01–15 Dec 2025";
      $("e-audience").value = "exec";
      $("e-tone").value = "neutral";
      $("e-length").value = "short";

      $("e-kpis").value = [
        "- Open critical findings: 4 (↓1)",
        "- Open high findings: 18 (↑2)",
        "- MTTR (high): 21 days (↑3)",
        "- Incident count: 1 (no customer impact)",
        "- Phishing report rate: 3.0% (↑0.2)"
      ].join("\n");

      $("e-risks").value = [
        "- Internet-facing legacy admin path lacks MFA",
        "- Patch latency on public web tier exceeds target for High findings",
        "- Centralized logging coverage gaps for two critical systems"
      ].join("\n");

      $("e-actions").value = [
        "- Approve enforced MFA rollout for all admin paths (policy exception removal)",
        "- Prioritize patching sprint for public web tier (High backlog)",
        "- Fund/approve log pipeline expansion for critical systems (Detect)"
      ].join("\n");

      $("e-run").click();
    });

    $("e-copy").addEventListener("click", async ()=>{
      $("e-err").textContent = "";
      try{
        await navigator.clipboard.writeText($("e-out").value || "");
        $("e-err").textContent = "Copied.";
      } catch(e){
        $("e-err").textContent = "Copy failed (clipboard permissions).";
      }
    });

    $("e-clear").addEventListener("click", ()=>{
      $("e-period").value = "";
      $("e-audience").value = "exec";
      $("e-kpis").value = "";
      $("e-risks").value = "";
      $("e-actions").value = "";
      $("e-tone").value = "neutral";
      $("e-length").value = "short";
      $("e-last").textContent = "—";
      $("e-out").value = "";
      $("e-err").textContent = "";
    });

    // ------------------------------
    // Init
    // ------------------------------
    buildMaturityInputs();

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
