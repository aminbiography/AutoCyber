(() => {
  "use strict";
  const routeNames = new Set(["home","web","cloud","security","marketing","about"]);
  const titles = {home:"Home",web:"Web",cloud:"Cloud",security:"Security",marketing:"Marketing",about:"About"};
  const views = [...document.querySelectorAll(".page-view")];
  const links = [...document.querySelectorAll("#primary-navigation a[data-route]")];
  const menu = document.querySelector(".mobile-topbar .menu");
  const sidebar = document.querySelector("#site-sidebar");
  const overlay = document.querySelector(".nav-overlay");
  const collapse = document.querySelector(".sidebar-collapse");
  document.querySelector("#year").textContent = new Date().getFullYear();

  function mobileNav(open) {
    if (!menu || !sidebar || !overlay) return;
    sidebar.classList.toggle("mobile-open", open);
    document.body.classList.toggle("nav-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menu.innerHTML = `<i data-lucide="${open ? "x" : "menu"}" aria-hidden="true"></i>`;
    if (window.lucide) window.lucide.createIcons();
  }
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
  collapse?.addEventListener("click",() => {
    const isCollapsed = document.body.classList.toggle("sidebar-collapsed");
    collapse.setAttribute("aria-expanded",String(!isCollapsed));
    collapse.setAttribute("aria-label",isCollapsed?"Expand sidebar":"Collapse sidebar");
    collapse.title = isCollapsed?"Expand sidebar":"Collapse sidebar";
    collapse.innerHTML = `<i data-lucide="${isCollapsed?"panel-left-open":"panel-left-close"}" aria-hidden="true"></i>`;
    if(window.lucide) window.lucide.createIcons();
  });
  window.addEventListener("hashchange",() => render());
  render({scroll:false});

  // The browser-only analyzer validates URL syntax; it does not scan remote sites.
  const form = document.querySelector("#analyzerForm");
  const input = document.querySelector("#websiteUrl");
  const note = document.querySelector("#formNote");
  const results = document.querySelector("#analysisResults");
  const pdf = document.querySelector("#downloadReport");
  function validate(value) {
    const raw = value.trim();
    if(!raw) throw new Error("Please enter a website address.");
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let url;
    try { url = new URL(normalized); } catch { throw new Error("Please enter a valid website address, such as example.com."); }
    if(!["http:","https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS addresses are supported.");
    if(!url.hostname || !url.hostname.includes(".") || url.hostname.startsWith(".") || url.hostname.endsWith(".")) throw new Error("Please enter a valid website domain.");
    if(url.username || url.password) throw new Error("Website addresses must not contain login credentials.");
    return url;
  }
  form?.addEventListener("submit",e => {
    e.preventDefault();
    try {
      const url = validate(input.value);
      input.value = url.href;
      note.textContent = `URL validated: ${url.hostname}. Live website scanning is not connected yet.`;
      note.style.color = "#8ee5df";
      const put = (id,value) => {const el=document.getElementById(id);if(el)el.textContent=value;};
      put("analyzedWebsite",url.href);
      put("analysisStatus","Validation only");
      put("seoScore","Not scanned"); put("seoSummary","SEO checks require a scanning service.");
      put("performanceScore","Not scanned"); put("performanceSummary","Performance metrics require a measurement service.");
      put("securityScore","Not scanned"); put("securitySummary","Security checks require server-side inspection.");
      put("availabilityStatus","Not checked"); put("availabilitySummary","Availability checks require a remote request service.");
      const findings = document.getElementById("analysisFindings");
      if(findings) findings.innerHTML = "<ul><li>The URL format is valid and uses HTTP or HTTPS.</li><li>No live request or website scan was performed by this browser-only prototype.</li><li>SEO, performance, security and uptime results require a backend/API service.</li></ul>";
      if(results) results.hidden = false;
      if(pdf) pdf.disabled = false;
    } catch(err) {
      note.textContent = err.message || "Please enter a valid website address.";
      note.style.color = "#ff9baf";
      input.focus();
    }
  });
  pdf?.addEventListener("click",() => window.print());
  input?.addEventListener("input",() => {
    if(note) {note.textContent="Preview only. Live website scanning is not connected yet.";note.style.color="";}
  });
})();
