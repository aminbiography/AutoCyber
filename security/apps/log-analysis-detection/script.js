

/* ==========================================================
   Migrated page-level JavaScript
   Extracted from index.html; kept in source order.
   ========================================================== */

/* Migrated inline script block 1. */
// ------------------------------
    // Tabs & utilities
    // ------------------------------
    const $ = (id) => document.getElementById(id);
    const nowStr = () => new Date().toLocaleString();

    function setTab(active){
      const tabs = ["auth","web","rules","timeline"];
      for(const t of tabs){
        $("tab-"+t).setAttribute("aria-selected", String(t===active));
        $("panel-"+t).classList.toggle("hidden", t!==active);
      }
    }
    ["auth","web","rules","timeline"].forEach(t => $("tab-"+t).addEventListener("click", ()=>setTab(t)));

    function clearList(el){ while(el.firstChild) el.removeChild(el.firstChild); }
    function escapeHtml(s){
      return String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
    }
    function badgeClass(sev){
      const s = String(sev||"").toUpperCase();
      if(s === "CRITICAL" || s === "HIGH") return "bad";
      if(s === "MEDIUM") return "warn";
      return "good";
    }

    // ------------------------------
    // Common parsing helpers
    // ------------------------------
    const ipRe = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/;

    function parseIsoOrCommonTime(s, assumeUtc=false){
      // Try ISO first.
      const iso = s.match(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/);
      if(iso){
        const txt = iso[0];
        const d = assumeUtc ? new Date(txt.replace(/Z?$/,'Z')) : new Date(txt);
        if(!isNaN(d.getTime())) return d;
      }
      // Apache: 10/Oct/2000:13:55:36 +0000
      const ap = s.match(/\b(\d{2})\/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+\-]\d{4})\b/);
      if(ap){
        const months = {Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
        const day = Number(ap[1]);
        const mon = months[ap[2]];
        const year = Number(ap[3]);
        const hh = Number(ap[4]), mm = Number(ap[5]), ss = Number(ap[6]);
        const tz = ap[7];
        const sign = tz.startsWith('-') ? -1 : 1;
        const tzh = Number(tz.slice(1,3));
        const tzm = Number(tz.slice(3,5));
        // Construct as UTC then offset.
        const utc = Date.UTC(year, mon, day, hh, mm, ss);
        const offsetMs = sign * (tzh*60+tzm) * 60_000;
        return new Date(utc - offsetMs);
      }
      // Syslog: "Jan 12 10:44:01" (no year). Assume current year.
      const sys = s.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})\b/);
      if(sys){
        const months = {Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
        const year = new Date().getFullYear();
        const d = new Date(year, months[sys[1]], Number(sys[2]), Number(sys[3]), Number(sys[4]), Number(sys[5]));
        return d;
      }
      return null;
    }

    function splitLines(raw){
      return raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
    }

    // ------------------------------
    // AUTH detector
    // ------------------------------
    function parseAuthLine(line, mode){
      const lower = line.toLowerCase();
      let ts = parseIsoOrCommonTime(line, false);
      let ip = (line.match(ipRe) || [""])[0] || "";
      let user = "";
      let outcome = "";
      let service = "";

      if(mode === "auto"){
        if(lower.includes("sshd") || lower.includes("failed password") || lower.includes("accepted password") || lower.includes("invalid user")) mode = "linux";
        else if(lower.includes("event id") || lower.includes("4625") || lower.includes("4624")) mode = "windows";
        else if(line.includes("=") && (lower.includes("user=") || lower.includes("username="))) mode = "generic";
        else mode = "linux";
      }

      if(mode === "linux"){
        service = "sshd";
        const u1 = line.match(/for (invalid user )?([\w\-\.@]+)/i);
        if(u1) user = u1[2] || "";
        if(lower.includes("failed password") || lower.includes("authentication failure") || lower.includes("invalid user")) outcome = "FAIL";
        if(lower.includes("accepted password") || lower.includes("accepted publickey")) outcome = "SUCCESS";
      }

      if(mode === "windows"){
        service = "windows";
        if(lower.includes("4625")) outcome = "FAIL";
        if(lower.includes("4624")) outcome = "SUCCESS";
        const u = line.match(/account name\s*[:=]\s*([^\s,;]+)/i) || line.match(/user(name)?\s*[:=]\s*([^\s,;]+)/i);
        if(u) user = (u[2] || u[1] || "").trim();
      }

      if(mode === "generic"){
        const kv = Object.fromEntries([...line.matchAll(/(\w+)\s*=\s*([^\s]+)/g)].map(m => [m[1].toLowerCase(), m[2]]));
        user = kv.user || kv.username || user;
        ip = kv.ip || kv.srcip || kv.sourceip || kv.remoteip || ip;
        const o = (kv.outcome || kv.result || kv.status || "").toLowerCase();
        if(["fail","failed","deny","denied"].includes(o)) outcome = "FAIL";
        if(["success","ok","allowed","allow"].includes(o)) outcome = "SUCCESS";
        service = kv.service || kv.app || "generic";
        if(!ts && kv.ts) ts = parseIsoOrCommonTime(kv.ts, false);
      }

      if(!ts) ts = new Date(); // fallback

      if(!outcome) return null; // ignore lines not clearly auth outcome
      return { ts, ip: ip || "(unknown)", user: user || "(unknown)", outcome, service, raw: line };
    }

    function groupByWindow(events, windowMin){
      const wMs = windowMin * 60_000;
      const groups = new Map();
      for(const e of events){
        const bucket = Math.floor(e.ts.getTime()/wMs);
        const key = `${bucket}|${e.ip}`;
        if(!groups.has(key)) groups.set(key, { bucket, ip: e.ip, users: new Set(), fails: 0, success: 0, first: e.ts, last: e.ts, samples: []});
        const g = groups.get(key);
        g.first = new Date(Math.min(g.first.getTime(), e.ts.getTime()));
        g.last  = new Date(Math.max(g.last.getTime(),  e.ts.getTime()));
        g.users.add(e.user);
        if(e.outcome === "FAIL") g.fails++;
        if(e.outcome === "SUCCESS") g.success++;
        if(g.samples.length < 4) g.samples.push(e.raw);
      }
      return [...groups.values()];
    }

    function analyzeAuth(events, cfg){
      const { windowMin, threshold, userThreshold, resetOnSuccess } = cfg;
      const sorted = [...events].sort((a,b)=>a.ts-b.ts);

      // Optional: reset burst accounting when a success occurs.
      let effective = sorted;
      if(resetOnSuccess){
        const out = [];
        const lastSuccessByIp = new Map();
        for(const e of sorted){
          if(e.outcome === "SUCCESS"){
            lastSuccessByIp.set(e.ip, e.ts.getTime());
            out.push(e);
            continue;
          }
          const lastOk = lastSuccessByIp.get(e.ip);
          // Keep failures; they will fall into window buckets naturally.
          out.push(e);
        }
        effective = out;
      }

      const groups = groupByWindow(effective, windowMin);
      const alerts = [];
      const suspiciousIps = new Set();
      const targetedUsers = new Set();

      for(const g of groups){
        if(g.fails >= threshold){
          alerts.push({
            kind: "BRUTE_FORCE",
            severity: g.fails >= threshold*2 ? "HIGH" : "MEDIUM",
            ip: g.ip,
            window: `${g.first.toLocaleString()} → ${g.last.toLocaleString()}`,
            detail: `${g.fails} failed logins in window`,
            users: [...g.users].slice(0,12),
            samples: g.samples
          });
          suspiciousIps.add(g.ip);
          for(const u of g.users) targetedUsers.add(u);
        }
        if(g.users.size >= userThreshold && g.fails >= Math.max(3, Math.floor(threshold/2))){
          alerts.push({
            kind: "PASSWORD_SPRAY",
            severity: g.users.size >= userThreshold*2 ? "HIGH" : "MEDIUM",
            ip: g.ip,
            window: `${g.first.toLocaleString()} → ${g.last.toLocaleString()}`,
            detail: `${g.users.size} unique users targeted in window`,
            users: [...g.users].slice(0,12),
            samples: g.samples
          });
          suspiciousIps.add(g.ip);
          for(const u of g.users) targetedUsers.add(u);
        }
        // Rare-success anomaly: success after non-trivial failures in same window.
        if(g.success >= 1 && g.fails >= Math.max(4, Math.floor(threshold/2))){
          alerts.push({
            kind: "SUCCESS_AFTER_FAILURES",
            severity: "HIGH",
            ip: g.ip,
            window: `${g.first.toLocaleString()} → ${g.last.toLocaleString()}`,
            detail: `${g.success} success with ${g.fails} failures in window`,
            users: [...g.users].slice(0,12),
            samples: g.samples
          });
          suspiciousIps.add(g.ip);
          for(const u of g.users) targetedUsers.add(u);
        }
      }

      // Rank alerts: HIGH first, then by fail count inferred from detail.
      const sevRank = {CRITICAL:3,HIGH:2,MEDIUM:1,LOW:0};
      alerts.sort((a,b)=>{
        const sa = sevRank[a.severity] ?? 0;
        const sb = sevRank[b.severity] ?? 0;
        if(sa !== sb) return sb-sa;
        const na = Number((a.detail.match(/(\d+)/)||[0,0])[1]);
        const nb = Number((b.detail.match(/(\d+)/)||[0,0])[1]);
        return nb-na;
      });

      return { alerts, suspiciousIps: [...suspiciousIps], targetedUsers: [...targetedUsers] };
    }

    function renderAuth(out, parsedCount){
      $("auth-last").textContent = nowStr();
      $("auth-events").textContent = String(parsedCount);
      $("auth-kpi-alerts").textContent = String(out.alerts.length);
      $("auth-kpi-ips").textContent = String(out.suspiciousIps.length);
      $("auth-kpi-users").textContent = String(out.targetedUsers.length);

      const list = $("auth-list");
      clearList(list);

      if(out.alerts.length === 0){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `<div class="small">No alerts triggered with current thresholds.</div>`;
        list.appendChild(li);
        return;
      }

      for(const a of out.alerts){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `
          <div class="top">
            <div>
              <div><span class="mono">${escapeHtml(a.kind)}</span> <span class="small">(${escapeHtml(a.window)})</span></div>
              <div class="small" style="margin-top:6px">IP: <span class="mono">${escapeHtml(a.ip)}</span> · ${escapeHtml(a.detail)}</div>
              <div class="small" style="margin-top:6px">Users (sample): <span class="mono">${escapeHtml(a.users.join(", ") || "—")}</span></div>
              <details style="margin-top:8px">
                <summary class="small">Samples</summary>
                <div class="small mono" style="margin-top:6px; white-space:pre-wrap">${escapeHtml(a.samples.join("\n"))}</div>
              </details>
            </div>
            <span class="badge ${badgeClass(a.severity)}">${escapeHtml(a.severity)}</span>
          </div>
        `;
        list.appendChild(li);
      }
    }

    $("auth-demo").addEventListener("click", ()=>{
      $("auth-format").value = "linux";
      $("auth-raw").value = [
        "Jan 12 10:44:01 host sshd[111]: Failed password for invalid user admin from 203.0.113.10 port 51234 ssh2",
        "Jan 12 10:44:03 host sshd[111]: Failed password for invalid user admin from 203.0.113.10 port 51235 ssh2",
        "Jan 12 10:44:05 host sshd[111]: Failed password for root from 203.0.113.10 port 51236 ssh2",
        "Jan 12 10:44:07 host sshd[111]: Failed password for ubuntu from 203.0.113.10 port 51237 ssh2",
        "Jan 12 10:44:08 host sshd[111]: Failed password for postgres from 203.0.113.10 port 51238 ssh2",
        "Jan 12 10:44:09 host sshd[111]: Failed password for test from 203.0.113.10 port 51239 ssh2",
        "Jan 12 10:44:10 host sshd[111]: Accepted password for ubuntu from 203.0.113.10 port 51240 ssh2",
        "Jan 12 11:05:01 host sshd[222]: Failed password for invalid user guest from 198.51.100.23 port 40001 ssh2",
        "Jan 12 11:05:03 host sshd[222]: Failed password for invalid user guest from 198.51.100.23 port 40002 ssh2",
        "Jan 12 11:05:05 host sshd[222]: Failed password for invalid user guest from 198.51.100.23 port 40003 ssh2",
        "Jan 12 11:05:07 host sshd[222]: Failed password for invalid user guest from 198.51.100.23 port 40004 ssh2"
      ].join("\n");
    });

    $("auth-clear").addEventListener("click", ()=>{
      $("auth-raw").value = "";
      $("auth-err").textContent = "";
      $("auth-last").textContent = "—";
      $("auth-events").textContent = "0";
      $("auth-kpi-alerts").textContent = "0";
      $("auth-kpi-ips").textContent = "0";
      $("auth-kpi-users").textContent = "0";
      clearList($("auth-list"));
    });

    $("auth-run").addEventListener("click", ()=>{
      $("auth-err").textContent = "";
      try{
        const mode = $("auth-format").value;
        const lines = splitLines($("auth-raw").value);
        const events = [];
        for(const line of lines){
          const e = parseAuthLine(line, mode);
          if(e) events.push(e);
        }

        const cfg = {
          windowMin: Math.max(1, Number($("auth-window").value) || 10),
          threshold: Math.max(2, Number($("auth-threshold").value) || 8),
          userThreshold: Math.max(2, Number($("auth-user-threshold").value) || 6),
          resetOnSuccess: $("auth-success-reset").value === "yes"
        };

        const out = analyzeAuth(events, cfg);
        renderAuth(out, events.length);
      } catch(e){
        $("auth-err").textContent = `Error: ${e.message}`;
      }
    });

    // ------------------------------
    // WEB scanner
    // ------------------------------
    function parseAccessLine(line, mode){
      // Combined-ish: IP - - [10/Oct/2000:13:55:36 +0000] "GET /path?x=1 HTTP/1.1" 200 123 "ref" "ua"
      // Minimal: IP - - [..] "METHOD PATH" STATUS BYTES
      let ip = (line.match(/^\s*([^\s]+)/) || [""])[1] || "";
      if(!ipRe.test(ip)) ip = (line.match(ipRe) || [""])[0] || "";
      const ts = parseIsoOrCommonTime(line, false) || new Date();

      const req = line.match(/\"(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\s+([^\s\"]+)/i);
      const method = req ? req[1].toUpperCase() : "";
      const path = req ? req[2] : "";

      const statusM = line.match(/\"\s*(\d{3})\s+/);
      const status = statusM ? Number(statusM[1]) : null;

      // UA is last quoted string in combined logs.
      const quotes = [...line.matchAll(/\"([^\"]*)\"/g)].map(m=>m[1]);
      const ua = quotes.length ? quotes[quotes.length-1] : "";

      if(!ip || !method || !path) return null;
      return { ts, ip, method, path, status, ua, raw: line };
    }

    function scoreWebEvent(e, cfg){
      const p = e.path.toLowerCase();
      const ua = (e.ua || "").toLowerCase();
      const status = e.status;
      const include200 = cfg.include200;

      // If focusing on errors, ignore obvious normal 2xx.
      if(!include200 && status && status < 400) return null;

      let score = 0;
      const hits = [];

      const patterns = [
        {name:"Traversal", re:/(\.\.\/|%2e%2e%2f|%2e%2e\\)/i, w:18},
        {name:"SQLi markers", re:/(\bunion\b\s+\bselect\b|\bor\b\s+1=1|%27|%22|\'\s*or\s*\d=\d)/i, w:16},
        {name:"Command injection", re:/(;|\|\||&&)\s*(cat|whoami|id|curl|wget|bash|sh)\b/i, w:18},
        {name:"SSRF-ish", re:/(https?:\/\/)(127\.0\.0\.1|localhost|169\.254\.169\.254)/i, w:18},
        {name:"Sensitive file probe", re:/(\/\.env\b|\/wp-admin\b|\/phpmyadmin\b|\/admin\b|\/\.git\b|\/etc\/passwd|\/config\b)/i, w:16},
        {name:"Credential stuffing", re:/(\/login\b|\/signin\b|\/session\b)/i, w:10},
        {name:"Scanner UA", re:/(sqlmap|nikto|nmap|acunetix|nessus|masscan|curl\/|python-requests)/i, w:14},
        {name:"XSS markers", re:/(<script|%3cscript|onerror=|onload=)/i, w:12}
      ];

      for(const pat of patterns){
        if(pat.re.test(p) || pat.re.test(e.raw)){
          score += pat.w;
          hits.push(pat.name);
        }
      }

      // Status adds signal.
      if(status){
        if(status === 401 || status === 403) score += 6;
        if(status === 404) score += 3;
        if(status >= 500) score += 8;
      }

      // UA anomaly weighting.
      const uaWeight = cfg.uaWeight;
      if(uaWeight !== "low"){
        const botty = /(bot|spider|crawler)/.test(ua);
        const empty = !ua.trim();
        if(empty) score += (uaWeight === "high" ? 10 : 6);
        if(botty) score += (uaWeight === "high" ? 8 : 4);
      }

      if(score <= 0) return null;

      // Convert to severity.
      let sev = "LOW";
      if(score >= 40) sev = "HIGH";
      else if(score >= 24) sev = "MEDIUM";

      return { score, sev, hits };
    }

    function findBursts(events, windowSec, threshold){
      // Sliding window per IP using two pointers.
      const byIp = new Map();
      for(const e of events){
        if(!byIp.has(e.ip)) byIp.set(e.ip, []);
        byIp.get(e.ip).push(e);
      }

      const bursts = [];
      for(const [ip, arr] of byIp.entries()){
        arr.sort((a,b)=>a.ts-b.ts);
        let i=0;
        for(let j=0;j<arr.length;j++){
          while(arr[j].ts - arr[i].ts > windowSec*1000) i++;
          const count = j - i + 1;
          if(count >= threshold){
            const first = arr[i].ts;
            const last = arr[j].ts;
            bursts.push({ ip, count, first, last });
            // Skip ahead to avoid duplicates.
            i = j;
          }
        }
      }
      bursts.sort((a,b)=>b.count-a.count);
      return bursts;
    }

    function renderWeb(out){
      $("web-last").textContent = nowStr();
      $("web-events").textContent = String(out.parsed);
      $("web-kpi-alerts").textContent = String(out.alerts.length);
      $("web-kpi-bursts").textContent = String(out.bursts.length);
      $("web-kpi-top").textContent = out.topIp || "—";

      const list = $("web-list");
      clearList(list);

      // Bursts summary first.
      if(out.bursts.length){
        const b = out.bursts[0];
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `
          <div class="top">
            <div>
              <div><span class="mono">REQUEST_BURST</span> <span class="small">(top burst)</span></div>
              <div class="small" style="margin-top:6px">IP: <span class="mono">${escapeHtml(b.ip)}</span> · ${b.count} reqs · ${b.first.toLocaleString()} → ${b.last.toLocaleString()}</div>
              <div class="small" style="margin-top:6px">Suggested follow-up: validate WAF/rate-limits, check targeted endpoints, and correlate with auth failures.</div>
            </div>
            <span class="badge bad">HIGH</span>
          </div>
        `;
        list.appendChild(li);
      }

      // Then per-request alerts.
      if(out.alerts.length === 0){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `<div class="small">No suspicious request patterns detected with current settings.</div>`;
        list.appendChild(li);
        return;
      }

      for(const a of out.alerts.slice(0, 250)){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `
          <div class="top">
            <div>
              <div><span class="mono">${escapeHtml(a.ip)}</span> <span class="small">${escapeHtml(a.ts.toLocaleString())}</span></div>
              <div class="small" style="margin-top:6px"><span class="mono">${escapeHtml(a.method)}</span> ${escapeHtml(a.path)} ${a.status!=null?`<span class="small">(HTTP ${a.status})</span>`:""}</div>
              <div class="small" style="margin-top:6px">Signals: <span class="mono">${escapeHtml(a.hits.join(", "))}</span></div>
              <div class="small" style="margin-top:6px">UA: <span class="mono">${escapeHtml((a.ua||"").slice(0,160) || "—")}</span></div>
            </div>
            <span class="badge ${badgeClass(a.sev)}">${escapeHtml(a.sev)}</span>
          </div>
        `;
        list.appendChild(li);
      }
    }

    $("web-demo").addEventListener("click", ()=>{
      $("web-raw").value = [
        '203.0.113.10 - - [12/Jan/2025:10:44:01 +0000] "GET /wp-admin HTTP/1.1" 404 153 "-" "Mozilla/5.0"',
        '203.0.113.10 - - [12/Jan/2025:10:44:05 +0000] "GET /?id=1%27%20or%201=1 HTTP/1.1" 200 512 "-" "sqlmap/1.7"',
        '198.51.100.23 - - [12/Jan/2025:10:44:10 +0000] "GET /.env HTTP/1.1" 404 153 "-" "curl/7.81.0"',
        '198.51.100.23 - - [12/Jan/2025:10:44:12 +0000] "GET /../../../../etc/passwd HTTP/1.1" 403 22 "-" "python-requests/2.31"',
        '192.0.2.55 - - [12/Jan/2025:10:44:15 +0000] "POST /login HTTP/1.1" 401 64 "-" "Mozilla/5.0"',
        '192.0.2.55 - - [12/Jan/2025:10:44:16 +0000] "POST /login HTTP/1.1" 401 64 "-" "Mozilla/5.0"'
      ].join("\n");
    });

    $("web-clear").addEventListener("click", ()=>{
      $("web-raw").value = "";
      $("web-err").textContent = "";
      $("web-last").textContent = "—";
      $("web-events").textContent = "0";
      $("web-kpi-alerts").textContent = "0";
      $("web-kpi-bursts").textContent = "0";
      $("web-kpi-top").textContent = "—";
      clearList($("web-list"));
    });

    $("web-run").addEventListener("click", ()=>{
      $("web-err").textContent = "";
      try{
        const mode = $("web-format").value;
        const lines = splitLines($("web-raw").value);
        const events = [];
        for(const line of lines){
          const e = parseAccessLine(line, mode);
          if(e) events.push(e);
        }

        const cfg = {
          windowSec: Math.max(1, Number($("web-window").value) || 30),
          rate: Math.max(5, Number($("web-rate").value) || 60),
          uaWeight: $("web-ua-weight").value,
          include200: $("web-include-200").value === "yes"
        };

        const alerts = [];
        const ipCounts = new Map();
        for(const e of events){
          ipCounts.set(e.ip, (ipCounts.get(e.ip)||0)+1);
          const s = scoreWebEvent(e, cfg);
          if(!s) continue;
          alerts.push({ ...e, ...s });
        }

        alerts.sort((a,b)=>{
          const rank = {HIGH:2,MEDIUM:1,LOW:0};
          const ra = rank[a.sev]??0, rb = rank[b.sev]??0;
          if(ra !== rb) return rb-ra;
          return b.score - a.score;
        });

        const bursts = findBursts(events, cfg.windowSec, cfg.rate);

        let topIp = "—";
        let topN = 0;
        for(const [ip, n] of ipCounts.entries()){
          if(n>topN){ topN=n; topIp=ip; }
        }

        renderWeb({ parsed: events.length, alerts, bursts, topIp });
      } catch(e){
        $("web-err").textContent = `Error: ${e.message}`;
      }
    });

    // ------------------------------
    // Rule engine (YAML-lite)
    // ------------------------------
    function parseYamlLite(text){
      // Very small subset: list of objects started by "-".
      // Keys: name, severity, match, tags.
      const lines = text.split(/\r?\n/);
      const rules = [];
      let cur = null;

      function commit(){
        if(!cur) return;
        if(cur.name && cur.match){ rules.push(cur); }
        cur = null;
      }

      for(const raw of lines){
        const line = raw.trim();
        if(!line || line.startsWith("#")) continue;
        if(line.startsWith("- ")){
          commit();
          cur = {};
          const rest = line.slice(2).trim();
          if(rest){
            const idx = rest.indexOf(":");
            if(idx>0){
              const k = rest.slice(0, idx).trim();
              const v = rest.slice(idx+1).trim();
              cur[k] = stripQuotes(v);
            }
          }
          continue;
        }
        if(!cur) continue;
        const idx = line.indexOf(":");
        if(idx<=0) continue;
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx+1).trim();
        if(key === "tags"){
          cur.tags = parseTags(val);
        } else {
          cur[key] = stripQuotes(val);
        }
      }
      commit();

      // Normalize.
      return rules.map(r => ({
        name: String(r.name || "Rule").trim(),
        severity: String(r.severity || "MEDIUM").trim().toUpperCase(),
        match: String(r.match || "").trim(),
        tags: Array.isArray(r.tags) ? r.tags : []
      }));
    }

    function stripQuotes(s){
      const t = s.trim();
      if((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))){
        return t.slice(1,-1);
      }
      return t;
    }

    function parseTags(v){
      // [a, b] or comma-separated
      const t = v.trim();
      if(t.startsWith("[") && t.endsWith("]")){
        return t.slice(1,-1).split(",").map(x=>x.trim()).filter(Boolean);
      }
      return t.split(",").map(x=>x.trim()).filter(Boolean);
    }

    function runRules(rules, lines, forceI){
      const alerts = [];
      const perRule = new Map();

      for(const rule of rules){
        let re;
        try{
          if(forceI){
            // If rule has inline flags, this is still fine; RegExp will treat them as part of pattern if present.
            re = new RegExp(rule.match, "i");
          } else {
            re = new RegExp(rule.match);
          }
        } catch(e){
          alerts.push({ rule: rule.name, severity: "MEDIUM", line: "(rule parse error)", why: e.message });
          continue;
        }

        for(const line of lines){
          if(re.test(line)){
            alerts.push({
              rule: rule.name,
              severity: rule.severity,
              tags: rule.tags,
              line,
            });
            perRule.set(rule.name, (perRule.get(rule.name)||0)+1);
          }
        }
      }

      const sevRank = {CRITICAL:3,HIGH:2,MEDIUM:1,LOW:0};
      alerts.sort((a,b)=>{
        const sa = sevRank[a.severity]??0;
        const sb = sevRank[b.severity]??0;
        if(sa !== sb) return sb-sa;
        return (a.rule||"").localeCompare(b.rule||"");
      });

      let topRule = "—";
      let topCount = 0;
      for(const [r, c] of perRule.entries()){
        if(c>topCount){ topCount=c; topRule=r; }
      }

      const highish = alerts.filter(a => a.severity === "HIGH" || a.severity === "CRITICAL").length;
      return { alerts, highish, topRule, ruleCount: rules.length };
    }

    function renderRules(out, lineCount, ruleCount){
      $("rules-last").textContent = nowStr();
      $("rules-lines").textContent = String(lineCount);
      $("rules-count").textContent = String(ruleCount);
      $("rules-kpi-alerts").textContent = String(out.alerts.length);
      $("rules-kpi-high").textContent = String(out.highish);
      $("rules-kpi-top").textContent = out.topRule || "—";

      const list = $("rules-list");
      clearList(list);

      if(out.alerts.length === 0){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `<div class="small">No matches.</div>`;
        list.appendChild(li);
        return;
      }

      for(const a of out.alerts.slice(0, Number($("rules-max").value)||200)){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `
          <div class="top">
            <div>
              <div><span class="mono">${escapeHtml(a.rule)}</span> <span class="small">${a.tags?.length?`[${escapeHtml(a.tags.join(", "))}]`:""}</span></div>
              <div class="small mono" style="margin-top:6px; white-space:pre-wrap">${escapeHtml(a.line).slice(0, 500)}${a.line.length>500?"…":""}</div>
            </div>
            <span class="badge ${badgeClass(a.severity)}">${escapeHtml(a.severity)}</span>
          </div>
        `;
        list.appendChild(li);
      }
    }

    $("rules-demo").addEventListener("click", ()=>{
      $("rules").value = [
        "- name: Possible SQLi",
        "  severity: HIGH",
        "  match: '(?i)union\\s+select|or\\s+1=1|%27%20or%201=1'",
        "  tags: [web, sqli]",
        "- name: Directory traversal",
        "  severity: HIGH",
        "  match: '(?i)\\.\\.\\/|%2e%2e%2f|/etc/passwd'",
        "  tags: [web, traversal]",
        "- name: SSH failed password",
        "  severity: MEDIUM",
        "  match: '(?i)failed password'",
        "  tags: [auth]"
      ].join("\n");

      $("rules-raw").value = [
        '203.0.113.10 - - [12/Jan/2025:10:44:05 +0000] "GET /?id=1%27%20or%201=1 HTTP/1.1" 200 512 "-" "sqlmap/1.7"',
        'Jan 12 10:44:01 host sshd[111]: Failed password for invalid user admin from 203.0.113.10 port 51234 ssh2',
        '198.51.100.23 - - [12/Jan/2025:10:44:12 +0000] "GET /../../../../etc/passwd HTTP/1.1" 403 22 "-" "python-requests/2.31"'
      ].join("\n");
    });

    $("rules-clear").addEventListener("click", ()=>{
      $("rules").value = "";
      $("rules-raw").value = "";
      $("rules-err").textContent = "";
      $("rules-last").textContent = "—";
      $("rules-lines").textContent = "0";
      $("rules-count").textContent = "0";
      $("rules-kpi-alerts").textContent = "0";
      $("rules-kpi-high").textContent = "0";
      $("rules-kpi-top").textContent = "—";
      clearList($("rules-list"));
    });

    $("rules-run").addEventListener("click", ()=>{
      $("rules-err").textContent = "";
      try{
        const rules = parseYamlLite($("rules").value);
        const lines = splitLines($("rules-raw").value);
        const forceI = $("rules-case").value === "i";
        const out = runRules(rules, lines, forceI);
        renderRules(out, lines.length, out.ruleCount);
      } catch(e){
        $("rules-err").textContent = `Error: ${e.message}`;
      }
    });

    // ------------------------------
    // Timeline builder
    // ------------------------------
    function tagAndSeverity(line){
      const s = line.toLowerCase();
      const tags = [];
      let sev = "LOW";

      const add = (t, level) => {
        tags.push(t);
        const rank = {LOW:0,MEDIUM:1,HIGH:2,CRITICAL:3};
        if(rank[level] > rank[sev]) sev = level;
      };

      if(s.includes("failed password") || s.includes("4625") || s.includes("invalid user")) add("auth_fail", "MEDIUM");
      if(s.includes("accepted password") || s.includes("4624")) add("auth_success", "LOW");
      if(/\bwp-admin\b|phpmyadmin|\/\.env\b|\/\.git\b/.test(s)) add("probe_sensitive", "MEDIUM");
      if(/\.\.\/|%2e%2e%2f|\/etc\/passwd/.test(s)) add("traversal", "HIGH");
      if(/union\s+select|or\s+1=1|sqlmap/.test(s)) add("sqli", "HIGH");
      if(/\b500\b|\b502\b|\b503\b|\b504\b/.test(s)) add("server_error", "MEDIUM");
      if(/\b401\b|\b403\b/.test(s)) add("authz", "LOW");

      if(tags.length === 0) tags.push("other");
      return { tags: tags.join(","), sev };
    }

    let timelineCache = [];

    function buildTimeline(lines, assumeUtc, max){
      const out = [];
      for(const line of lines.slice(0, max)){
        const ts = parseIsoOrCommonTime(line, assumeUtc);
        const time = ts ? ts : new Date();
        const t = tagAndSeverity(line);
        out.push({ time, severity: t.sev, tag: t.tags, message: line });
      }
      return out;
    }

    function renderTimeline(arr, order){
      const body = $("tl-body");
      body.innerHTML = "";

      const rank = {CRITICAL:3,HIGH:2,MEDIUM:1,LOW:0};
      const sorted = [...arr].sort((a,b)=> order==="asc" ? (a.time-b.time) : (b.time-a.time));

      for(const e of sorted){
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="mono">${escapeHtml(e.time.toLocaleString())}</td>
          <td><span class="badge ${badgeClass(e.severity)}">${escapeHtml(e.severity)}</span></td>
          <td class="mono">${escapeHtml(e.tag)}</td>
          <td class="small" style="white-space:pre-wrap">${escapeHtml(e.message)}</td>
        `;
        body.appendChild(tr);
      }
    }

    function exportCsv(rows){
      const header = ["time","severity","tag","message"];
      const lines = [header.join(",")];
      for(const r of rows){
        const vals = [
          r.time.toISOString(),
          r.severity,
          r.tag,
          r.message.replaceAll('"','""')
        ];
        lines.push(vals.map(v => `"${v}"`).join(","));
      }
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "timeline.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    $("tl-demo").addEventListener("click", ()=>{
      $("tl-raw").value = [
        'Jan 12 10:44:01 host sshd[111]: Failed password for invalid user admin from 203.0.113.10 port 51234 ssh2',
        '203.0.113.10 - - [12/Jan/2025:10:44:05 +0000] "GET /?id=1%27%20or%201=1 HTTP/1.1" 200 512 "-" "sqlmap/1.7"',
        '198.51.100.23 - - [12/Jan/2025:10:44:12 +0000] "GET /../../../../etc/passwd HTTP/1.1" 403 22 "-" "python-requests/2.31"',
        'Jan 12 10:44:10 host sshd[111]: Accepted password for ubuntu from 203.0.113.10 port 51240 ssh2',
        '192.0.2.55 - - [12/Jan/2025:10:44:15 +0000] "POST /login HTTP/1.1" 401 64 "-" "Mozilla/5.0"',
        '192.0.2.55 - - [12/Jan/2025:10:44:20 +0000] "GET /wp-admin HTTP/1.1" 404 153 "-" "Mozilla/5.0"'
      ].join("\n");
    });

    $("tl-clear").addEventListener("click", ()=>{
      $("tl-raw").value = "";
      $("tl-err").textContent = "";
      $("tl-last").textContent = "—";
      $("tl-events").textContent = "0";
      timelineCache = [];
      $("tl-body").innerHTML = "";
    });

    $("tl-run").addEventListener("click", ()=>{
      $("tl-err").textContent = "";
      try{
        const lines = splitLines($("tl-raw").value);
        const assumeUtc = $("tl-tz").value === "utc";
        const max = Math.max(50, Number($("tl-max").value) || 2000);
        timelineCache = buildTimeline(lines, assumeUtc, max);
        $("tl-last").textContent = nowStr();
        $("tl-events").textContent = String(timelineCache.length);
        renderTimeline(timelineCache, $("tl-sort").value);
      } catch(e){
        $("tl-err").textContent = `Error: ${e.message}`;
      }
    });

    $("tl-sort").addEventListener("change", ()=>{
      if(!timelineCache.length) return;
      renderTimeline(timelineCache, $("tl-sort").value);
    });

    $("tl-export").addEventListener("click", ()=>{
      if(!timelineCache.length){
        $("tl-err").textContent = "Nothing to export. Build a timeline first.";
        return;
      }
      exportCsv(timelineCache);
    });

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
