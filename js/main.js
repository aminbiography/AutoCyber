/*
 * AUTOCYBER | Main JavaScript
 * Author: Mohammad Aminul Islam (Amein) | @aminbiography
 * Purpose: Controls page routing, responsive navigation, website URL validation,
 * browser-based website inspection, report rendering and print/PDF output.
 */

(() => {
  "use strict";
  // 1. APPLICATION ROUTING & SHARED DOM REFERENCES
  const routeNames = new Set(["home","web","cloud","security","marketing","about"]);
  const titles = {home:"Home",web:"Web",cloud:"Cloud",security:"Security",marketing:"Marketing",about:"About"};
  const views = [...document.querySelectorAll(".page-view")];
  const links = [...document.querySelectorAll("#primary-navigation a[data-route]")];
  const menu = document.querySelector(".mobile-topbar .menu");
  const sidebar = document.querySelector("#site-sidebar");
  const overlay = document.querySelector(".nav-overlay");
  const collapse = document.querySelector(".sidebar-collapse");
  document.querySelector("#year").textContent = new Date().getFullYear();

  // 2. RESPONSIVE NAVIGATION: OPEN/CLOSE THE MOBILE DRAWER
  function mobileNav(open) {
    if (!menu || !sidebar || !overlay) return;
    sidebar.classList.toggle("mobile-open", open);
    document.body.classList.toggle("nav-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menu.innerHTML = `<i class="fa-solid ${open ? "fa-xmark" : "fa-bars"}" aria-hidden="true"></i>`;
  }
  // 3. ROUTE PARSING: RESOLVE THE CURRENT HASH INTO A PAGE VIEW
  function parseRoute() {
    const raw = decodeURIComponent(location.hash.slice(1) || "home");
    const parts = raw.split("/");
    let route = parts[0].toLowerCase(), anchor = parts.slice(1).join("/");
    if (!routeNames.has(route)) {
      if (route === "analyzer-form") return {route:"web",anchor:"analyzer-form"};
      return {route:"home",anchor:raw};
    }
    return {route,anchor};
  }
  function render({scroll=true}={}) {
    const {route,anchor} = parseRoute();
    views.forEach(v => v.hidden = v.dataset.page !== route);
    links.forEach(a => {
      const active = a.dataset.route === route;
      a.classList.toggle("active",active);
      if (active) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    document.title = `${titles[route]} | AutoCyber — Intelligent. Secure. Optimized.`;
    mobileNav(false);
    if (window.lucide) window.lucide.createIcons();
    if (scroll) requestAnimationFrame(() => {
      const target = anchor && document.getElementById(anchor);
      if (target) target.scrollIntoView({behavior:"smooth",block:"start"});
      else window.scrollTo({top:0,behavior:"smooth"});
    });
  }

  // Retarget original cross-page links to the new hash routes.
  document.querySelectorAll('a[href$=".html"],a[href*=".html#"]').forEach(a => {
    const m = (a.getAttribute("href") || "").match(/^(index|web|cloud|security|marketing|about)\.html(?:#(.*))?$/i);
    if (!m) return;
    const route = m[1].toLowerCase() === "index" ? "home" : m[1].toLowerCase();
    a.setAttribute("href", `#${route}${m[2] ? "/" + m[2] : ""}`);
  });

  menu?.addEventListener("click",() => mobileNav(!sidebar.classList.contains("mobile-open")));
  overlay?.addEventListener("click",() => mobileNav(false));
  links.forEach(a => a.addEventListener("click",() => mobileNav(false)));
  document.addEventListener("keydown",e => {if(e.key==="Escape") mobileNav(false);});
  window.addEventListener("resize",() => {if(window.innerWidth>900) mobileNav(false);});
  // DESKTOP SIDEBAR TOGGLE: Collapse to icon-only mode or restore the full sidebar.
  if (collapse && sidebar) {
    collapse.addEventListener("click", () => {
      const isCollapsed = document.body.classList.toggle("sidebar-collapsed");

      collapse.setAttribute("aria-expanded", String(!isCollapsed));
      collapse.setAttribute(
        "aria-label",
        isCollapsed ? "Expand sidebar" : "Collapse sidebar"
      );
      collapse.setAttribute(
        "title",
        isCollapsed ? "Expand sidebar" : "Collapse sidebar"
      );

      // Keep the same sidebar-layout symbol in both states, matching the supplied reference icon.
    });
  }
  window.addEventListener("hashchange",() => render());
  render({scroll:false});

  // Browser-only analyzer: fetches and inspects a target only when its server permits CORS.
  const form = document.querySelector("#analyzerForm");
  const input = document.querySelector("#websiteUrl");
  const note = document.querySelector("#formNote");
  const results = document.querySelector("#analysisResults");
  const pdf = document.querySelector("#downloadReport");
  const submitButton = form?.querySelector('button[type="submit"]');
  // 5. WEBSITE ANALYZER STATE & DOM UTILITIES
  let latestReport = null;
  let activeController = null;

  const setText = (id, value) => {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  };

  // 6. INPUT VALIDATION: NORMALIZE URLS AND BLOCK LOCAL/PRIVATE NETWORK TARGETS
  function validateWebsiteUrl(value) {
    const raw = value.trim();
    if (!raw) throw new Error("Please enter a website address.");
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let url;
    try { url = new URL(normalized); }
    catch { throw new Error("Please enter a valid website address, such as example.com."); }

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Only HTTP and HTTPS addresses are supported.");
    }
    if (!url.hostname || !url.hostname.includes(".") ||
        url.hostname.startsWith(".") || url.hostname.endsWith(".")) {
      throw new Error("Please enter a valid public website domain.");
    }
    if (url.username || url.password) {
      throw new Error("Website addresses must not contain login credentials.");
    }
    const host = url.hostname.toLowerCase();
    const localNames = ["localhost", "localhost.localdomain"];
    if (localNames.includes(host) || host.endsWith(".localhost") ||
        host.endsWith(".local") || host === "0.0.0.0" || host === "::1" ||
        /^127\./.test(host) || /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
      throw new Error("For safety, local and private-network addresses cannot be analyzed.");
    }
    return url;
  }

  // 7. REPORT COMPONENT BUILDERS: CREATE SAFE, TEXT-ONLY FINDING ELEMENTS
  function addFinding(container, kind, title, detail) {
    const item = document.createElement("div");
    item.className = `finding-item finding-${kind}`;
    const heading = document.createElement("strong");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = detail;
    item.append(heading, paragraph);
    container.append(item);
  }

  function addSection(container, title, entries) {
    const section = document.createElement("section");
    section.className = "finding-section";
    const heading = document.createElement("h4");
    heading.textContent = title;
    const list = document.createElement("div");
    list.className = "finding-list";
    entries.forEach(entry => addFinding(list, entry.kind, entry.title, entry.detail));
    section.append(heading, list);
    container.append(section);
  }

  // 8. RESPONSE READER: STREAM HTML WITH A FIXED INSPECTION SIZE LIMIT
  async function readResponseText(response, maxBytes = 1800000) {
    if (!response.body || !response.body.getReader) {
      const text = await response.text();
      return { text: text.slice(0, maxBytes), truncated: text.length > maxBytes };
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let received = 0;
    let text = "";
    let truncated = false;
    try {
      while (received < maxBytes) {
        const { done, value } = await reader.read();
        if (done) break;
        const remaining = maxBytes - received;
        const chunk = value.byteLength > remaining ? value.subarray(0, remaining) : value;
        received += chunk.byteLength;
        text += decoder.decode(chunk, { stream: true });
        if (chunk.byteLength < value.byteLength) {
          truncated = true;
          await reader.cancel();
          break;
        }
      }
      text += decoder.decode();
      if (received >= maxBytes) {
        truncated = true;
        await reader.cancel();
      }
    } finally {
      try { reader.releaseLock(); } catch (_) {}
    }
    return { text, truncated };
  }

  // 9. HTML INSPECTION: EXTRACT BASIC SEO AND DOCUMENT-STRUCTURE SIGNALS
  function inspectHtml(html, finalUrl, truncated) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const checks = [];
    const title = (doc.querySelector("title")?.textContent || "").trim();
    const description = (doc.querySelector('meta[name="description" i]')?.content || "").trim();
    const canonical = doc.querySelector('link[rel~="canonical" i]')?.getAttribute("href") || "";
    const viewport = doc.querySelector('meta[name="viewport" i]')?.content || "";
    const robots = doc.querySelector('meta[name="robots" i],meta[name="googlebot" i]')?.content || "";
    const headings = [1,2,3,4,5,6].map(level => doc.querySelectorAll(`h${level}`).length);
    const h1Count = headings[0];
    const images = [...doc.images];
    const missingAlt = images.filter(image => !image.hasAttribute("alt")).length;
    const emptyAlt = images.filter(image => image.hasAttribute("alt") && !image.getAttribute("alt").trim()).length;
    const links = [...doc.querySelectorAll("a[href]")].length;

    checks.push({
      kind: title ? "good" : "warn",
      title: title ? "Page title found" : "Page title missing",
      detail: title ? `${title.slice(0, 180)}${title.length > 180 ? "…" : ""} (${title.length} characters)` : "Add a descriptive <title> element."
    });
    checks.push({
      kind: description ? "good" : "warn",
      title: description ? "Meta description found" : "Meta description missing",
      detail: description ? `${description.slice(0, 220)}${description.length > 220 ? "…" : ""} (${description.length} characters)` : "Add a concise meta description that describes the page."
    });
    checks.push({
      kind: h1Count === 1 ? "good" : "warn",
      title: h1Count === 1 ? "One H1 heading found" : `Found ${h1Count} H1 headings`,
      detail: "A single clear primary heading is generally easier to interpret. This is a structural observation, not a ranking score."
    });
    checks.push({
      kind: viewport ? "good" : "warn",
      title: viewport ? "Viewport meta tag found" : "Viewport meta tag missing",
      detail: viewport ? `Content: ${viewport}` : "Add a responsive viewport meta tag for mobile layouts."
    });
    checks.push({
      kind: canonical ? "good" : "info",
      title: canonical ? "Canonical link found" : "Canonical link not found",
      detail: canonical ? `Declared canonical URL: ${canonical}` : "No canonical URL was detected in the fetched HTML. It may be intentional."
    });
    checks.push({
      kind: robots.toLowerCase().includes("noindex") ? "warn" : "info",
      title: robots ? `Robots directive: ${robots}` : "No robots meta directive found",
      detail: robots.toLowerCase().includes("noindex")
        ? "The page-level robots directive includes noindex. Confirm that this is intentional."
        : "This only checks robots meta tags in the fetched HTML; robots.txt and HTTP X-Robots-Tag are not fully assessed."
    });
    checks.push({
      kind: missingAlt ? "warn" : "good",
      title: missingAlt ? `${missingAlt} image(s) missing alt attributes` : "All detected images have alt attributes",
      detail: `${images.length} image element(s) found; ${emptyAlt} use an empty alt value (which can be appropriate for decorative images).`
    });
    if (truncated) {
      checks.push({
        kind: "info",
        title: "HTML inspection was limited",
        detail: "The response exceeded the 1.8 MB inspection limit. Elements after the inspected portion may not be included."
      });
    }
    return {
      title: title || "Untitled page",
      description,
      canonical,
      viewport,
      robots,
      h1Count,
      imageCount: images.length,
      missingAlt,
      linkCount: links,
      checks
    };
  }

  // 10. RESPONSE HEADER ACCESS: RESPECT BROWSER CORS EXPOSURE RULES
  function exposedHeader(response, name) {
    // Non-safelisted response headers are readable only when exposed by the target's CORS policy.
    try { return response.headers.get(name); } catch (_) { return null; }
  }

  // 11. REPORT RENDERING: POPULATE METRICS, FINDINGS AND RECOMMENDATIONS
  function renderReport(report) {
    setText("analyzedWebsite", report.finalUrl || report.requestedUrl);
    setText("analysisStatus", report.statusLabel);
    setText("seoScore", report.seo ? `${report.seo.checks.length} checks` : "Unavailable");
    setText("seoSummary", report.seo
      ? `${report.seo.title}. ${report.seo.h1Count} H1, ${report.seo.imageCount} images, ${report.seo.linkCount} links inspected.`
      : "The page HTML could not be read because the request was blocked or failed.");
    setText("performanceScore", report.durationMs != null ? `${report.durationMs} ms` : "Unavailable");
    setText("performanceSummary", report.durationMs != null
      ? `Browser fetch duration${report.transferBytes != null ? `; ${Math.round(report.transferBytes / 1024)} KB read` : ""}. Not a Core Web Vitals score.`
      : "No readable response timing was available.");
    setText("securityScore", report.security.https ? "HTTPS" : "HTTP");
    setText("securitySummary", report.security.headerSummary);
    setText("availabilityStatus", report.httpStatus != null ? `HTTP ${report.httpStatus}` : "Unverified");
    setText("availabilitySummary", report.availabilitySummary);

    const findings = document.getElementById("analysisFindings");
    if (!findings) return;
    findings.replaceChildren();

    const summary = document.createElement("p");
    summary.className = "findings-intro";
    summary.textContent = report.summary;
    findings.append(summary);

    if (report.seo) {
      addSection(findings, "SEO & page structure", report.seo.checks);
    } else {
      addSection(findings, "SEO & page structure", [{
        kind: "unavailable",
        title: "HTML content unavailable",
        detail: "The target did not provide a browser-readable CORS response. SEO elements cannot be inspected from this page."
      }]);
    }

    const performanceEntries = [{
      kind: report.durationMs != null ? "info" : "unavailable",
      title: report.durationMs != null ? "Browser request duration" : "Request timing unavailable",
      detail: report.durationMs != null
        ? `${report.durationMs} ms measured from this browser. This is a single fetch measurement and is not a lab performance score or Core Web Vitals.`
        : "No completed readable fetch was available to measure."
    }];
    addSection(findings, "Performance", performanceEntries);

    addSection(findings, "Security signals", [
      {
        kind: report.security.https ? "good" : "warn",
        title: report.security.https ? "HTTPS URL" : "HTTP URL",
        detail: report.security.https
          ? "The submitted URL uses HTTPS. This does not independently validate certificate quality or the site's overall security."
          : "The submitted URL uses unencrypted HTTP. Prefer HTTPS."
      },
      ...report.security.headers.map(header => ({
        kind: header.readable ? (header.present ? "good" : "info") : "unavailable",
        title: header.readable ? `${header.name}: ${header.present ? "visible" : "not present in readable headers"}` : `${header.name}: not readable`,
        detail: header.readable
          ? (header.present ? `Browser exposed value: ${header.value}` : "The header was not present in the readable response headers.")
          : "This header is not CORS-safelisted. The target must expose it with Access-Control-Expose-Headers before browser JavaScript can inspect it."
      }))
    ]);

    addSection(findings, "Availability", [{
      kind: report.httpStatus != null && report.httpStatus >= 200 && report.httpStatus < 400 ? "good" : (report.httpStatus != null ? "warn" : "unavailable"),
      title: report.httpStatus != null ? `Fetch completed with HTTP ${report.httpStatus}` : "Availability could not be verified",
      detail: report.availabilitySummary
    }]);

    if (report.limitations.length) {
      addSection(findings, "Unavailable / limited checks", report.limitations.map(text => ({
        kind: "unavailable", title: "Browser limitation", detail: text
      })));
    }

    const recommendationEntries = [];
    if (!report.security.https) recommendationEntries.push({kind:"warn",title:"Enable HTTPS",detail:"Serve the website over HTTPS and redirect HTTP traffic."});
    if (report.seo && !report.seo.title) recommendationEntries.push({kind:"warn",title:"Add a page title",detail:"Provide a unique, descriptive title for the page."});
    if (report.seo && !report.seo.description) recommendationEntries.push({kind:"warn",title:"Add a meta description",detail:"Write a useful summary for search result snippets."});
    if (report.seo && report.seo.h1Count !== 1) recommendationEntries.push({kind:"info",title:"Review primary heading structure",detail:"Use a clear primary H1 heading where appropriate."});
    if (report.seo && report.seo.missingAlt) recommendationEntries.push({kind:"warn",title:"Review image alternative text",detail:"Add meaningful alt text to informative images; use empty alt for decorative images."});
    if (!report.seo) recommendationEntries.push({kind:"info",title:"Allow trusted cross-origin inspection",detail:"To enable browser-side HTML inspection, configure an appropriate Access-Control-Allow-Origin response header."});
    if (!recommendationEntries.length) recommendationEntries.push({kind:"good",title:"No basic recommendations from available checks",detail:"This limited browser review did not identify the listed common issues. It is not a comprehensive audit."});
    addSection(findings, "Recommendations", recommendationEntries);
  }

  // 12. ANALYSIS ENGINE: FETCH THE TARGET AND ASSESS AVAILABLE BROWSER SIGNALS
  async function analyzeWebsite(url) {
    if (activeController) activeController.abort();
    const controller = new AbortController();
    activeController = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    const started = performance.now();
    const report = {
      requestedUrl: url.href,
      finalUrl: url.href,
      statusLabel: "Analyzing",
      httpStatus: null,
      durationMs: null,
      transferBytes: null,
      seo: null,
      security: {
        https: url.protocol === "https:",
        headers: [],
        headerSummary: "Security headers are not yet readable."
      },
      availabilitySummary: "Checking browser-accessible response…",
      limitations: [],
      summary: ""
    };

    try {
      const response = await fetch(url.href, {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        redirect: "follow",
        cache: "no-store",
        signal: controller.signal,
        headers: { "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5" }
      });
      report.durationMs = Math.round(performance.now() - started);
      report.httpStatus = response.status;
      report.finalUrl = response.url || url.href;
      report.availabilitySummary = response.ok
        ? `Browser received an HTTP ${response.status} response in ${report.durationMs} ms.`
        : `Browser received HTTP ${response.status}. The server responded, but the status is not successful.`;

      const contentType = response.headers.get("content-type") || "";
      const contentLength = response.headers.get("content-length");
      if (contentLength && /^\d+$/.test(contentLength)) report.transferBytes = Number(contentLength);

      const securityHeaders = [
        ["Strict-Transport-Security", "strict-transport-security"],
        ["Content-Security-Policy", "content-security-policy"],
        ["X-Content-Type-Options", "x-content-type-options"],
        ["X-Frame-Options", "x-frame-options"],
        ["Referrer-Policy", "referrer-policy"],
        ["Permissions-Policy", "permissions-policy"]
      ];
      report.security.headers = securityHeaders.map(([name, key]) => {
        const value = exposedHeader(response, key);
        return {name, readable: value !== null, present: value !== null && value.trim() !== "", value: value || ""};
      });
      const readableCount = report.security.headers.filter(h => h.readable).length;
      report.security.headerSummary = readableCount
        ? `${readableCount} of 6 security headers readable through CORS.`
        : "Security headers are not exposed to browser JavaScript by this response.";
      if (readableCount < securityHeaders.length) {
        report.limitations.push("Some security headers may exist but are hidden from JavaScript by the target site's CORS policy. 'Not readable' does not mean the header is missing.");
      }

      if (/\bhtml\b|xhtml/i.test(contentType)) {
        const body = await readResponseText(response);
        report.transferBytes = report.transferBytes || new TextEncoder().encode(body.text).length;
        report.seo = inspectHtml(body.text, report.finalUrl, body.truncated);
      } else {
        report.limitations.push(`The response content type was "${contentType || "not provided"}", not recognizable as HTML. SEO markup checks were skipped.`);
      }
      if (response.type === "opaque") {
        report.limitations.push("The response was opaque; status, headers and body are not readable.");
      }
      report.statusLabel = response.ok ? "Analysis complete" : "Server responded";
      report.summary = `A browser-readable response was received from ${report.finalUrl}. The report contains only signals exposed to this browser.`;
    } catch (error) {
      report.durationMs = Math.round(performance.now() - started);
      if (error.name === "AbortError") {
        report.availabilitySummary = "The request timed out or was cancelled after 15 seconds.";
        report.statusLabel = "Timed out";
        report.limitations.push("The browser did not complete the request within 15 seconds. The site may be slow, offline, blocked, or may not permit cross-origin requests.");
      } else {
        report.availabilitySummary = "The browser could not read a response. This does not prove that the website is offline.";
        report.statusLabel = "Access restricted";
        report.limitations.push("The request failed or was blocked by CORS, DNS, TLS, network policy, an extension, or the target server. Browser JavaScript cannot reliably distinguish these causes.");
      }
      report.limitations.push("When a website does not allow cross-origin access, its HTML, HTTP status and response headers cannot be inspected from this frontend.");
      report.summary = "The URL passed local validation, but the browser could not obtain a readable response. Treat availability as unverified, not offline.";
      report.security.headerSummary = "Security headers could not be inspected.";
    } finally {
      window.clearTimeout(timeout);
      if (activeController === controller) activeController = null;
    }

    if (!report.summary) report.summary = "The browser analysis finished with the data available to this page.";
    latestReport = report;
    renderReport(report);
    if (results) results.hidden = false;
    if (pdf) pdf.disabled = false;
    return report;
  }

  // 13. FORM SUBMISSION: VALIDATE INPUT, RUN ANALYSIS AND RESTORE THE BUTTON
  form?.addEventListener("submit", async event => {
    event.preventDefault();
    let url;
    try {
      url = validateWebsiteUrl(input.value);
    } catch (error) {
      note.textContent = error.message || "Please enter a valid website address.";
      note.style.color = "#ff9baf";
      input.focus();
      return;
    }

    input.value = url.href;
    // Keep the scanner input area clean; detailed status and limitations appear in the report.
    note.textContent = "";
    note.style.color = "";
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.setAttribute("aria-label", "Analysis in progress");
      submitButton.textContent = "…";
    }
    if (results) results.hidden = false;
    setText("analysisStatus", "Analyzing");
    setText("analyzedWebsite", url.href);
    if (pdf) pdf.disabled = true;

    try {
      await analyzeWebsite(url);
      // Do not show a completion/CORS notice beneath the input. The report itself
      // already explains which checks were available and which were blocked.
      note.textContent = "";
      note.style.color = "";
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.setAttribute("aria-label", "Analyze website");
        submitButton.textContent = "→";
      }
    }
  });

  // 14. REPORT OUTPUT: OPEN THE BROWSER PRINT DIALOG FOR PDF EXPORT
  pdf?.addEventListener("click", () => {
    if (!latestReport) return;
    window.print();
  });

  // 15. INPUT FEEDBACK: CLEAR VALIDATION MESSAGES WHEN THE USER EDITS THE URL
  input?.addEventListener("input", () => {
    if (note) {
      note.textContent = "";
      note.style.color = "";
    }
  });

}  // 16. INITIALIZATION: CLOSE THE APPLICATION SCOPE
)();
