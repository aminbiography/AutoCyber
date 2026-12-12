

/* ==========================================================
   Migrated page-level JavaScript
   Extracted from index.html; kept in source order.
   ========================================================== */

/* Migrated inline script block 1. */
// -------------------------------
    // Tabs & utilities
    // -------------------------------
    const $ = (id) => document.getElementById(id);
    const nowStr = () => new Date().toLocaleString();

    function setTab(active){
      const tabs = ["iac","secrets","cicd","iam"];
      for(const t of tabs){
        $("tab-"+t).setAttribute("aria-selected", String(t===active));
        $("panel-"+t).classList.toggle("hidden", t!==active);
      }
    }
    ["iac","secrets","cicd","iam"].forEach(t => $("tab-"+t).addEventListener("click", ()=>setTab(t)));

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

    function clearList(el){ while(el.firstChild) el.removeChild(el.firstChild); }

    function renderFindings(prefix, findings){
      $(prefix+"-last").textContent = nowStr();
      $(prefix+"-count").textContent = String(findings.length);
      const high = findings.filter(f=>f.sev==="HIGH"||f.sev==="CRITICAL").length;
      const med  = findings.filter(f=>f.sev==="MEDIUM").length;
      const low  = findings.filter(f=>f.sev==="LOW").length;
      $(prefix+"-kpi-high").textContent = String(high);
      $(prefix+"-kpi-med").textContent  = String(med);
      $(prefix+"-kpi-low").textContent  = String(low);

      const list = $(prefix+"-list");
      clearList(list);
      if(!findings.length){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `<div class="small">No findings.</div>`;
        list.appendChild(li);
        return;
      }
      for(const f of findings){
        const li = document.createElement("li");
        li.className = "item";
        li.innerHTML = `
          <div class="top">
            <div>
              <div><span class="mono">${escapeHtml(f.code||"FINDING")}</span> <span class="small">${escapeHtml(f.title||"")}</span></div>
              <div class="small" style="margin-top:6px">${escapeHtml(f.detail||"")}</div>
              ${f.fix ? `<div class="small" style="margin-top:6px"><b>Fix:</b> ${escapeHtml(f.fix)}</div>` : ""}
              ${f.snip ? `<details style="margin-top:8px"><summary class="small">Snippet</summary><div class="small mono" style="margin-top:6px; white-space:pre-wrap">${escapeHtml(f.snip)}</div></details>` : ""}
            </div>
            <span class="badge ${badgeClass(f.sev)}">${escapeHtml(f.sev)}</span>
          </div>
        `;
        list.appendChild(li);
      }
    }

    // ------------------------------
    // IaC Guardrails
    // ------------------------------
    function detectIacKind(raw){
      const s = raw.trim();
      if(!s) return "terraform";
      if(/^\s*resource\s+\"/m.test(s) || /^\s*provider\s+\"/m.test(s) || /^\s*module\s+\"/m.test(s)) return "terraform";
      if(/^\s*apiVersion\s*:/m.test(s) || /^\s*kind\s*:/m.test(s)) return "k8s";
      return "terraform";
    }

    function lintTerraform(raw, profile, cloud){
      const s = raw;
      const strict = profile === "strict";
      const f = [];

      // Very small HCL-ish heuristics.
      if(/\bingress\b[\s\S]*\bcidr_blocks\b[\s\S]*\"0\.0\.0\.0\/0\"/m.test(s)){
        f.push({
          sev: strict ? "HIGH" : "MEDIUM",
          code: "TF-NET-OPEN",
          title: "Security group allows 0.0.0.0/0",
          detail: "Ingress appears to allow unrestricted IPv4 access.",
          fix: "Restrict CIDRs, use security group references, or front with a load balancer/WAF.",
          snip: extractSnippet(s, /ingress[\s\S]{0,400}cidr_blocks[\s\S]{0,120}0\.0\.0\.0\/0/i)
        });
      }

      if(/\bpublicly_accessible\s*=\s*true\b/i.test(s)){
        f.push({
          sev: "HIGH",
          code: "TF-DB-PUBLIC",
          title: "Database marked publicly accessible",
          detail: "Resource sets publicly_accessible=true.",
          fix: "Set publicly_accessible=false and enforce private subnet placement.",
          snip: extractSnippet(s, /publicly_accessible\s*=\s*true/i)
        });
      }

      if(/\bencrypted\s*=\s*false\b/i.test(s) || /\bserver_side_encryption\b[\s\S]*\benabled\s*=\s*false\b/i.test(s)){
        f.push({
          sev: strict ? "HIGH" : "MEDIUM",
          code: "TF-ENC-OFF",
          title: "Encryption disabled",
          detail: "An encryption-related flag is set to false.",
          fix: "Enable encryption at rest and enforce a customer-managed key where required.",
          snip: extractSnippet(s, /(encrypted\s*=\s*false|enabled\s*=\s*false)/i)
        });
      }

      if(/\bversioning\b[\s\S]*\benabled\s*=\s*false\b/i.test(s)){
        f.push({
          sev: "LOW",
          code: "TF-OBJ-NOVERSION",
          title: "Object versioning disabled",
          detail: "Versioning appears disabled for object storage.",
          fix: "Enable versioning for recovery and protection against accidental deletes.",
          snip: extractSnippet(s, /versioning[\s\S]{0,200}enabled\s*=\s*false/i)
        });
      }

      if(/\b("\*"|\*)\b/.test(s) && /\bpolicy\b/i.test(s)){
        f.push({
          sev: strict ? "HIGH" : "MEDIUM",
          code: "TF-IAM-WILDCARD",
          title: "Possible wildcard IAM permissions",
          detail: "Policy content includes wildcard(s) which may be overly broad.",
          fix: "Scope actions/resources; require conditions; split admin vs app roles.",
          snip: extractSnippet(s, /(policy\s*=\s*<<|policy\s*=\s*\"|\"Action\"|\"Resource\")/i)
        });
      }

      // Cloud-specific nudges.
      if(cloud === "aws" && !/\baws_cloudtrail\b|cloudtrail/i.test(s)){
        f.push({
          sev: "LOW",
          code: "TF-AWS-LOG",
          title: "No obvious CloudTrail configuration in snippet",
          detail: "If this is account baseline IaC, ensure CloudTrail is enabled and log integrity is enforced.",
          fix: "Enable CloudTrail with multi-region trails and log file validation (and centralize logs)."
        });
      }

      return f;
    }

    function lintK8s(raw, profile){
      const s = raw;
      const strict = profile === "strict";
      const f = [];

      if(/\bhostNetwork\s*:\s*true\b/i.test(s)){
        f.push({
          sev: strict ? "HIGH" : "MEDIUM",
          code: "K8S-HOSTNET",
          title: "Pod uses hostNetwork",
          detail: "hostNetwork=true can bypass network policy expectations.",
          fix: "Avoid hostNetwork unless required; document exception and constrain via PSP/OPA/PSA equivalent.",
          snip: extractSnippet(s, /hostNetwork\s*:\s*true/i)
        });
      }

      if(/\bprivileged\s*:\s*true\b/i.test(s)){
        f.push({
          sev: "HIGH",
          code: "K8S-PRIV",
          title: "Privileged container",
          detail: "privileged=true grants broad host capabilities.",
          fix: "Remove privileged; use least capabilities and drop all by default.",
          snip: extractSnippet(s, /privileged\s*:\s*true/i)
        });
      }

      if(/\ballowPrivilegeEscalation\s*:\s*true\b/i.test(s)){
        f.push({
          sev: strict ? "HIGH" : "MEDIUM",
          code: "K8S-APE",
          title: "AllowPrivilegeEscalation enabled",
          detail: "allowPrivilegeEscalation=true increases risk.",
          fix: "Set allowPrivilegeEscalation=false and define explicit capabilities.",
          snip: extractSnippet(s, /allowPrivilegeEscalation\s*:\s*true/i)
        });
      }

      if(/\b(runAsNonRoot|runAsUser)\b/i.test(s) === false){
        f.push({
          sev: "MEDIUM",
          code: "K8S-NONROOT",
          title: "No explicit non-root configuration detected",
          detail: "Consider setting runAsNonRoot and a non-zero runAsUser.",
          fix: "Set securityContext.runAsNonRoot=true and runAsUser to non-zero; enforce via admission policies."
        });
      }

      if(/\bresources\s*:\s*\n\s*limits\s*:/i.test(s) === false){
        f.push({
          sev: "LOW",
          code: "K8S-LIMITS",
          title: "No resource limits detected",
          detail: "Missing CPU/memory limits can lead to noisy neighbor / DoS risk.",
          fix: "Set requests/limits and enforce via LimitRanges/Policies."
        });
      }

      if(/\bimage\s*:\s*[^\n]+:latest\b/i.test(s)){
        f.push({
          sev: "MEDIUM",
          code: "K8S-LATEST",
          title: "Image tag uses :latest",
          detail: "Mutable tags reduce supply chain integrity and reproducibility.",
          fix: "Pin image tags or use digests (sha256:...).",
          snip: extractSnippet(s, /image\s*:\s*[^\n]+:latest/i)
        });
      }

      return f;
    }

    function extractSnippet(text, re){
      const m = text.match(re);
      if(!m || m.index == null) return "";
      const start = Math.max(0, m.index - 140);
      const end = Math.min(text.length, m.index + 260);
      return text.slice(start, end);
    }

    $("iac-run").addEventListener("click", ()=>{
      $("iac-err").textContent = "";
      try{
        const raw = $("iac-raw").value || "";
        let kind = $("iac-kind").value;
        if(kind === "auto") kind = detectIacKind(raw);
        const profile = $("iac-profile").value;
        const cloud = $("iac-cloud").value;

        const findings = kind === "k8s" ? lintK8s(raw, profile) : lintTerraform(raw, profile, cloud);
        // Rank findings.
        const rank = {CRITICAL:3,HIGH:2,MEDIUM:1,LOW:0};
        findings.sort((a,b)=>(rank[b.sev]??0)-(rank[a.sev]??0));

        renderFindings("iac", findings);
      } catch(e){
        $("iac-err").textContent = `Error: ${e.message}`;
      }
    });

    $("iac-demo").addEventListener("click", ()=>{
      $("iac-kind").value = "auto";
      $("iac-profile").value = "strict";
      $("iac-cloud").value = "aws";
      $("iac-raw").value = [
        'resource "aws_security_group" "web" {',
        '  name = "web"',
        '  ingress {',
        '    from_port = 22',
        '    to_port = 22',
        '    protocol = "tcp"',
        '    cidr_blocks = ["0.0.0.0/0"]',
        '  }',
        '}',
        '',
        'resource "aws_db_instance" "db" {',
        '  allocated_storage    = 20',
        '  engine               = "postgres"',
        '  publicly_accessible  = true',
        '  encrypted            = false',
        '}'
      ].join("\n");
      $("iac-run").click();
    });

    $("iac-clear").addEventListener("click", ()=>{
      $("iac-kind").value = "auto";
      $("iac-profile").value = "baseline";
      $("iac-cloud").value = "agnostic";
      $("iac-raw").value = "";
      $("iac-err").textContent = "";
      $("iac-last").textContent = "—";
      $("iac-count").textContent = "0";
      $("iac-kpi-high").textContent = "0";
      $("iac-kpi-med").textContent = "0";
      $("iac-kpi-low").textContent = "0";
      clearList($("iac-list"));
    });

    // ------------------------------
    // Secrets hygiene
    // ------------------------------
    function entropy(str){
      // Shannon entropy approximation.
      const s = String(str);
      if(!s) return 0;
      const freq = new Map();
      for(const ch of s) freq.set(ch, (freq.get(ch)||0)+1);
      let ent = 0;
      for(const c of freq.values()){
        const p = c / s.length;
        ent -= p * Math.log2(p);
      }
      return ent;
    }

    function redact(val){
      const s = String(val);
      if(s.length <= 8) return "****";
      return s.slice(0,3) + "…" + s.slice(-3);
    }

    function scanSecrets(raw, scope, doRedact, maxFindings){
      const lines = raw.split(/\r?\n/);
      const f = [];

      // Conservative patterns (no attempt to validate, only detection).
      const patterns = [
        { code:"SEC-PRIVATEKEY", sev:"HIGH", title:"Private key material", re:/-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/ },
        { code:"SEC-AWS-ACCESS", sev:"HIGH", title:"AWS Access Key ID", re:/\b(AKI|ASIA)[0-9A-Z]{16}\b/ },
        { code:"SEC-GH-TOKEN", sev:"HIGH", title:"GitHub token", re:/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/ },
        { code:"SEC-JWT", sev:"MEDIUM", title:"JWT-like token", re:/\beyJ[A-Za-z0-9_\-]+=*\.[A-Za-z0-9_\-]+=*\.[A-Za-z0-9_\-]+=*\b/ },
        { code:"SEC-GCP-KEY", sev:"HIGH", title:"GCP service account key hint", re:/"type"\s*:\s*"service_account"|"private_key"\s*:\s*"-----BEGIN PRIVATE KEY-----/ },
        { code:"SEC-AZURE-CONN", sev:"MEDIUM", title:"Azure connection string hint", re:/\b(DefaultEndpointsProtocol=|AccountKey=|SharedAccessSignature=)/ },
      ];

      const varHint = /(api[_-]?key|token|secret|password|passwd|private[_-]?key|access[_-]?key)/i;

      // Scope controls.
      const entThresh = scope === "strict" ? 3.5 : scope === "minimal" ? 4.5 : 4.0;
      const lenThresh = scope === "strict" ? 20 : scope === "minimal" ? 32 : 24;

      for(let i=0;i<lines.length;i++){
        const line = lines[i];
        if(!line.trim()) continue;

        // Pattern matches.
        for(const p of patterns){
          const m = line.match(p.re);
          if(m){
            const match = m[0];
            f.push({
              code: p.code,
              sev: p.sev,
              title: p.title,
              detail: `Line ${i+1}: matched ${p.title}.`,
              fix: "Remove secrets from code/logs, rotate credentials, and use a secrets manager (plus pre-commit scanning).",
              snip: doRedact ? line.replace(match, redact(match)) : line
            });
            if(f.length >= maxFindings) return f;
          }
        }

        // Heuristic: variable assignment with high-entropy value.
        const kv = line.match(/\b([A-Za-z_][A-Za-z0-9_\-]{1,40})\s*[:=]\s*(["']?)([^"'\s]{8,})(\2)/);
        if(kv && varHint.test(kv[1])){
          const val = kv[3];
          if(val.length >= lenThresh && entropy(val) >= entThresh){
            f.push({
              code: "SEC-HIENTROPY",
              sev: scope === "minimal" ? "MEDIUM" : "HIGH",
              title: "High-entropy value near secret-like variable",
              detail: `Line ${i+1}: ${kv[1]} appears to hold a secret/token.`,
              fix: "Move value to secret store; avoid printing in logs; rotate if exposed.",
              snip: doRedact ? line.replace(val, redact(val)) : line
            });
            if(f.length >= maxFindings) return f;
          }
        }
      }

      return f;
    }

    $("sec-run").addEventListener("click", ()=>{
      $("sec-err").textContent = "";
      try{
        const raw = $("sec-raw").value || "";
        const scope = $("sec-scope").value;
        const doRedact = $("sec-redact").value === "yes";
        const maxFindings = Math.max(10, Number($("sec-max").value)||200);
        const findings = scanSecrets(raw, scope, doRedact, maxFindings);

        // Rank
        const rank = {CRITICAL:3,HIGH:2,MEDIUM:1,LOW:0};
        findings.sort((a,b)=>(rank[b.sev]??0)-(rank[a.sev]??0));
        renderFindings("sec", findings);
      } catch(e){
        $("sec-err").textContent = `Error: ${e.message}`;
      }
    });

    $("sec-demo").addEventListener("click", ()=>{
      $("sec-scope").value = "balanced";
      $("sec-redact").value = "yes";
      $("sec-raw").value = [
        'AWS_ACCESS_KEY_ID=AKIA1234567890ABCDEF',
        'AWS_SECRET_ACCESS_KEY="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"',
        'GITHUB_TOKEN=ghp_abcdefghijklmnopqrstuvwxyz1234567890ABCDEFG',
        'db_password: S3cr3tP@ssw0rd',
        'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
      ].join("\n");
      $("sec-run").click();
    });

    $("sec-clear").addEventListener("click", ()=>{
      $("sec-scope").value = "balanced";
      $("sec-redact").value = "yes";
      $("sec-max").value = "200";
      $("sec-raw").value = "";
      $("sec-err").textContent = "";
      $("sec-last").textContent = "—";
      $("sec-count").textContent = "0";
      $("sec-kpi-high").textContent = "0";
      $("sec-kpi-med").textContent = "0";
      $("sec-kpi-low").textContent = "0";
      clearList($("sec-list"));
    });

    // ------------------------------
    // CI/CD risk checks
    // ------------------------------
    function detectCiKind(raw){
      const s = raw.toLowerCase();
      if(/\bname\s*:\s*.*\b(on\s*:\s*|jobs\s*:\s*)/m.test(s) || /uses\s*:\s*actions\//.test(s)) return "gha";
      if(/\bstages\s*:\s*\n|\bscript\s*:\s*\n|\bon\s*:\s*\n/.test(s) && /gitlab/.test(s)) return "gitlab";
      if(/pipeline\s*\{|stage\s*\(/.test(raw)) return "jenkins";
      return "generic";
    }

    function ciFindings(raw, kind, profile, repo){
      const strict = profile === "strict";
      const highRepo = repo === "high";
      const s = raw;
      const out = [];

      // Unpinned actions (GitHub): uses: org/action@v1 instead of @<sha>
      const uses = [...s.matchAll(/\buses\s*:\s*([^\s@]+\/[^\s@]+)@([^\s\n]+)/g)];
      for(const m of uses){
        const ref = m[2];
        if(/^[0-9a-f]{40}$/i.test(ref)) continue; // pinned
        // Allow official actions at major version? still flagged in strict
        const sev = (strict || highRepo) ? "HIGH" : "MEDIUM";
        out.push({
          sev,
          code: "CI-UNPINNED",
          title: "Unpinned action reference",
          detail: `Action ${m[1]} uses ref '${ref}', not a commit SHA.`,
          fix: "Pin third-party actions to a commit SHA; review regularly; consider allowlist.",
          snip: extractAround(s, m.index, 180)
        });
      }

      // Broad permissions (GitHub Actions)
      if(/\bpermissions\s*:\s*\n[\s\S]{0,200}\bcontents\s*:\s*write\b/i.test(s) || /\bpermissions\s*:\s*write-all\b/i.test(s)){
        out.push({
          sev: (strict || highRepo) ? "HIGH" : "MEDIUM",
          code: "CI-PERM",
          title: "Broad workflow permissions",
          detail: "Workflow appears to request write permissions broadly.",
          fix: "Use least-privilege permissions per job; avoid write-all; prefer OIDC with short-lived creds.",
          snip: extractSnippet(s, /permissions\s*:/i)
        });
      }

      // Unsafe curl | bash
      if(/curl\s+[^\n]+\|\s*(bash|sh)\b/i.test(s) || /wget\s+[^\n]+\|\s*(bash|sh)\b/i.test(s)){
        out.push({
          sev: "HIGH",
          code: "CI-PIPE-SHELL",
          title: "Piping remote script to shell",
          detail: "Pipeline runs remote content directly (curl|bash).",
          fix: "Vendor/verify scripts, pin checksums, and use signed releases (SLSA/provenance).",
          snip: extractSnippet(s, /(curl|wget)[^\n]{0,200}\|\s*(bash|sh)/i)
        });
      }

      // Missing artifact integrity/provenance
      if(highRepo && !/cosign|slsa|provenance|attestation|sigstore/i.test(s)){
        out.push({
          sev: "MEDIUM",
          code: "CI-PROVENANCE",
          title: "No artifact provenance/signing signals detected",
          detail: "For high-sensitivity repos, consider signing artifacts and generating provenance.",
          fix: "Adopt artifact signing (Sigstore/Cosign) and provenance (SLSA)."
        });
      }

      // Printing secrets
      if(/\becho\s+\$\{?\{?\s*secrets\./i.test(s) || /\becho\s+\$\w*(secret|token|key)\w*/i.test(s)){
        out.push({
          sev: "HIGH",
          code: "CI-SECRET-PRINT",
          title: "Potential secret output to logs",
          detail: "Pipeline appears to echo secrets or secret-like variables.",
          fix: "Do not print secrets; rely on masked variables; use OIDC and short-lived credentials.",
          snip: extractSnippet(s, /echo\s+/i)
        });
      }

      // PR from forks + secrets
      if(/pull_request_target/i.test(s) && /secrets\./i.test(s)){
        out.push({
          sev: "HIGH",
          code: "CI-PR-TARGET",
          title: "pull_request_target used with secrets",
          detail: "This pattern can expose secrets to untrusted PR code if misconfigured.",
          fix: "Avoid exposing secrets to untrusted contexts; use pull_request with restricted permissions.",
          snip: extractSnippet(s, /pull_request_target/i)
        });
      }

      // Generic: allowlist for downloads
      if(/\b(apt-get|yum|apk)\s+install\b/i.test(s) && strict){
        out.push({
          sev: "LOW",
          code: "CI-PKG",
          title: "Package installs in CI",
          detail: "Ensure base images are pinned and packages are installed from trusted repositories.",
          fix: "Pin images/digests and consider dependency caching with integrity checks."
        });
      }

      // Deduplicate similar issues
      const uniq = [];
      const seen = new Set();
      for(const x of out){
        const key = x.code + "|" + (x.detail||"");
        if(seen.has(key)) continue;
        seen.add(key);
        uniq.push(x);
      }

      const rank = {CRITICAL:3,HIGH:2,MEDIUM:1,LOW:0};
      uniq.sort((a,b)=>(rank[b.sev]??0)-(rank[a.sev]??0));
      return uniq;
    }

    function extractAround(text, idx, span){
      const start = Math.max(0, idx - Math.floor(span/2));
      const end = Math.min(text.length, idx + Math.floor(span/2));
      return text.slice(start, end);
    }

    let ciCache = [];

    $("ci-run").addEventListener("click", ()=>{
      $("ci-err").textContent = "";
      try{
        const raw = $("ci-raw").value || "";
        let kind = $("ci-kind").value;
        if(kind === "auto") kind = detectCiKind(raw);
        const profile = $("ci-profile").value;
        const repo = $("ci-repo").value;

        const findings = ciFindings(raw, kind, profile, repo);
        ciCache = findings;
        renderFindings("ci", findings);
      } catch(e){
        $("ci-err").textContent = `Error: ${e.message}`;
      }
    });

    $("ci-demo").addEventListener("click", ()=>{
      $("ci-kind").value = "gha";
      $("ci-profile").value = "strict";
      $("ci-repo").value = "high";
      $("ci-raw").value = [
        'name: CI',
        'on: [push, pull_request_target]',
        'permissions: write-all',
        'jobs:',
        '  build:',
        '    runs-on: ubuntu-latest',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - uses: some-org/some-action@v1',
        '      - name: Install',
        '        run: curl -sSL https://example.com/install.sh | bash',
        '      - name: Debug',
        '        run: echo ${{ secrets.PROD_TOKEN }}'
      ].join("\n");
      $("ci-run").click();
    });

    $("ci-export").addEventListener("click", ()=>{
      $("ci-err").textContent = "";
      try{
        if(!ciCache.length){
          $("ci-err").textContent = "Nothing to export. Run analysis first.";
          return;
        }
        const blob = new Blob([JSON.stringify({generated_at: new Date().toISOString(), findings: ciCache}, null, 2)], {type:"application/json;charset=utf-8"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = "cicd_risk_report.json";
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      } catch(e){
        $("ci-err").textContent = `Error: ${e.message}`;
      }
    });

    $("ci-clear").addEventListener("click", ()=>{
      $("ci-kind").value = "auto";
      $("ci-profile").value = "baseline";
      $("ci-repo").value = "normal";
      $("ci-raw").value = "";
      $("ci-err").textContent = "";
      $("ci-last").textContent = "—";
      $("ci-count").textContent = "0";
      $("ci-kpi-high").textContent = "0";
      $("ci-kpi-med").textContent = "0";
      $("ci-kpi-low").textContent = "0";
      clearList($("ci-list"));
      ciCache = [];
    });

    // ------------------------------
    // IAM least privilege
    // ------------------------------
    function parseJsonSafe(raw){
      try{ return JSON.parse(raw); } catch{ return null; }
    }

    function asArray(x){
      if(Array.isArray(x)) return x;
      if(x == null) return [];
      return [x];
    }

    function iamReview(policy, profile, scope){
      const strict = profile === "strict";
      const isAdmin = scope === "admin";

      const out = [];
      const suggest = {
        Version: "2012-10-17",
        Statement: []
      };

      const statements = asArray(policy?.Statement);
      if(!statements.length){
        out.push({sev:"MEDIUM", code:"IAM-PARSE", title:"No statements found", detail:"Policy does not contain a Statement array.", fix:"Ensure policy JSON is valid and includes Statement."});
        return { findings: out, suggestion: JSON.stringify(suggest, null, 2) };
      }

      const riskyActions = [
        "iam:*","sts:AssumeRole","kms:Decrypt","s3:*","ec2:*","lambda:*","secretsmanager:*","ssm:*","ecr:*","logs:*"
      ];

      for(const st of statements){
        const effect = (st.Effect||"").toLowerCase();
        const actions = asArray(st.Action).map(String);
        const resources = asArray(st.Resource).map(String);
        const hasWildcardAction = actions.some(a=>a.includes("*") || a === "*");
        const hasWildcardRes = resources.some(r=>r.includes("*") || r === "*");
        const cond = st.Condition;

        if(effect === "allow" && (hasWildcardAction || hasWildcardRes)){
          out.push({
            sev: (strict || !isAdmin) ? "HIGH" : "MEDIUM",
            code: "IAM-WILDCARD",
            title: "Wildcard permissions detected",
            detail: `Allow statement uses wildcard Action/Resource (Action=${actions.join(";")||""}, Resource=${resources.join(";")||""}).`,
            fix: "Scope actions to required verbs and resources to specific ARNs; add Condition (e.g., aws:PrincipalArn, aws:SourceVpce, aws:RequestedRegion).",
            snip: JSON.stringify(st, null, 2)
          });
        }

        // Flag sensitive actions.
        for(const ra of riskyActions){
          const base = ra.replace("*", "");
          if(actions.some(a => a.toLowerCase().startsWith(base.toLowerCase()))){
            out.push({
              sev: (strict || !isAdmin) ? "HIGH" : "MEDIUM",
              code: "IAM-RISKY",
              title: "High-impact actions present",
              detail: `Statement includes '${ra}'.`,
              fix: "Ensure this is necessary; prefer narrow actions and add conditions; split privileged operations to a break-glass role.",
              snip: JSON.stringify(st, null, 2)
            });
          }
        }

        if(effect === "allow" && !cond && (strict || !isAdmin)){
          out.push({
            sev: "MEDIUM",
            code: "IAM-NOCOND",
            title: "No Condition on Allow statement",
            detail: "Allow statement lacks a Condition block; this may be acceptable but often increases blast radius.",
            fix: "Add context conditions where possible (VPC endpoints, source IP, MFA, resource tags, principal tags).",
            snip: JSON.stringify(st, null, 2)
          });
        }

        // Build a conservative rewrite template for Allow statements.
        if(effect === "allow"){
          const narrowedActions = actions
            .filter(a=>a && a !== "*")
            .map(a=>a.includes(":*") ? a.replace(":*", ":List") : a)
            .slice(0, 20);
          suggest.Statement.push({
            Sid: st.Sid || "ScopedAccess",
            Effect: "Allow",
            Action: narrowedActions.length ? narrowedActions : ["<service:Action>"] ,
            Resource: resources.some(r=>r && r !== "*") ? resources : ["<specific-arn>"] ,
            Condition: st.Condition || { "StringEquals": { "aws:RequestedRegion": ["<region>"] } }
          });
        }
      }

      // Dedup by code+title.
      const uniq = [];
      const seen = new Set();
      for(const x of out){
        const k = x.code + "|" + x.title + "|" + (x.detail||"");
        if(seen.has(k)) continue;
        seen.add(k);
        uniq.push(x);
      }

      // Rank
      const rank = {CRITICAL:3,HIGH:2,MEDIUM:1,LOW:0};
      uniq.sort((a,b)=>(rank[b.sev]??0)-(rank[a.sev]??0));

      return { findings: uniq, suggestion: JSON.stringify(suggest, null, 2) };
    }

    let iamCache = { findings: [], suggestion: "" };

    $("iam-run").addEventListener("click", ()=>{
      $("iam-err").textContent = "";
      try{
        const raw = $("iam-raw").value || "";
        const policy = parseJsonSafe(raw);
        if(!policy){
          $("iam-err").textContent = "Could not parse JSON. Ensure the policy is valid JSON.";
          renderFindings("iam", []);
          $("iam-suggest").value = "";
          return;
        }
        const profile = $("iam-profile").value;
        const scope = $("iam-scope").value;
        const out = iamReview(policy, profile, scope);
        iamCache = out;
        renderFindings("iam", out.findings);
        $("iam-suggest").value = out.suggestion;
      } catch(e){
        $("iam-err").textContent = `Error: ${e.message}`;
      }
    });

    $("iam-demo").addEventListener("click", ()=>{
      $("iam-kind").value = "aws";
      $("iam-profile").value = "strict";
      $("iam-scope").value = "app";
      $("iam-raw").value = JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          { Effect: "Allow", Action: "s3:*", Resource: "*" },
          { Effect: "Allow", Action: ["kms:Decrypt", "secretsmanager:GetSecretValue"], Resource: "*" }
        ]
      }, null, 2);
      $("iam-run").click();
    });

    $("iam-export").addEventListener("click", ()=>{
      $("iam-err").textContent = "";
      try{
        if(!iamCache || (!iamCache.findings?.length && !iamCache.suggestion)){
          $("iam-err").textContent = "Nothing to export. Run review first.";
          return;
        }
        const blob = new Blob([JSON.stringify({generated_at: new Date().toISOString(), ...iamCache}, null, 2)], {type:"application/json;charset=utf-8"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = "iam_review.json";
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      } catch(e){
        $("iam-err").textContent = `Error: ${e.message}`;
      }
    });

    $("iam-clear").addEventListener("click", ()=>{
      $("iam-kind").value = "aws";
      $("iam-profile").value = "baseline";
      $("iam-scope").value = "app";
      $("iam-raw").value = "";
      $("iam-err").textContent = "";
      $("iam-last").textContent = "—";
      $("iam-count").textContent = "0";
      $("iam-kpi-high").textContent = "0";
      $("iam-kpi-med").textContent = "0";
      $("iam-kpi-low").textContent = "0";
      clearList($("iam-list"));
      $("iam-suggest").value = "";
      iamCache = { findings: [], suggestion: "" };
    });

    // ------------------------------
    // Demo placeholders
    // ------------------------------
    // Start with empty states.
    renderFindings("iac", []);
    renderFindings("sec", []);
    renderFindings("ci", []);
    renderFindings("iam", []);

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
