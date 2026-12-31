/**
 * Author: Mohammad Aminul Islam
 * File: main.js
 * Purpose: AutoCyber configuration or application behavior.
 */
/* --- [main/client/main.js] --- */
const ROUTE_META = {
  home: { asset: 'main/client/', title: 'AutoCyber Home', hash: '#home' },
  web: { asset: 'web/client/', title: 'Web Engineering', hash: '#web' },
  cloud: { asset: 'cloud/client/', title: 'Cloud Tools Workspace', hash: '#cloud' },
  'cloud-simulator': { asset: 'cloud/client/', title: 'Cloud Deployment Simulator', hash: '#cloud/simulator' },
  'cloud-planning': { asset: 'cloud/client/infrastructure-planning/', title: 'Local Infrastructure Planning', hash: '#cloud/local-planning' },
  security: { asset: 'security/client/', title: 'Zero-Trust Security', hash: '#security' },
  'security-modules': { asset: 'security/client/', title: 'Autonomous Defense Modules', hash: '#security/modules' },
  'security-whois-dns': { asset: 'security/client/', title: 'WHOIS & DNS Intelligence', hash: '#security/whois-dns' },
  marketing: { asset: 'marketing/client/', title: 'Growth & Marketing', hash: '#marketing' },
  'marketing-simulators': { asset: 'marketing/client/', title: 'Growth & ROI Simulators', hash: '#marketing/simulators' },
  about: { asset: 'main/client/', title: 'About AutoCyber', hash: '#about' }
};

function routeKeyFromHash(hash = window.location.hash) {
  const normalized = (hash || '').replace(/^#/, '').replace(/\/+$/, '');
  if (!normalized || normalized === 'home') return 'home';
  if (normalized === 'web') return 'web';
  if (normalized.startsWith('web/')) return null; // Web tool workspace is handled by web-tools.js.
  if (normalized === 'cloud' || normalized === 'cloud/tools' || normalized === 'cloud/tools/workspace') return 'cloud';
  if (normalized === 'cloud/simulator' || normalized === 'cloud-simulator') return 'cloud-simulator';
  if (normalized === 'cloud/local-planning' || normalized === 'cloud-planning') return 'cloud-planning';
  if (normalized === 'security') return 'security';
  if (normalized === 'security/modules' || normalized === 'security-modules') return 'security-modules';
  if (normalized === 'security/whois-dns' || normalized === 'security-whois-dns') return 'security-whois-dns';
  if (normalized === 'marketing') return 'marketing';
  if (normalized === 'marketing/simulators' || normalized === 'marketing-simulators') return 'marketing-simulators';
  if (normalized === 'about') return 'about';
  // Backward compatibility for previously shared Website Analyzer links.
  if (normalized.startsWith('web-tool/')) return null;
  return null;
}

function renderPrimaryRoute(route, closeMobile = false) {
  if (!ROUTE_META[route]) return;

  document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));
  const targetSec = document.getElementById(`page-${route}`);
  if (targetSec) targetSec.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.route === ((route === 'cloud-planning') ? 'cloud' : ((route === 'security-modules' || route === 'security-whois-dns') ? 'security' : route === 'marketing-simulators' ? 'marketing' : route)));
  });

  document.querySelectorAll('.top-pill').forEach(pill => {
    const isActive = pill.dataset.route === route ||
      ((route === 'cloud-planning' || route === 'cloud-simulator') && pill.dataset.route === 'cloud') ||
      ((route === 'security-modules' || route === 'security-whois-dns') && pill.dataset.route === 'security') ||
      (route === 'marketing-simulators' && pill.dataset.route === 'marketing');
    pill.className = isActive
      ? 'top-pill px-3.5 py-1.5 rounded-xl text-xs font-medium text-white bg-indigo-600/30 border border-cyan-400/30 transition'
      : 'top-pill px-3.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition';
  });

  const headerAsset = document.getElementById('header-active-asset');
  if (headerAsset) headerAsset.textContent = ROUTE_META[route].asset;

  if (closeMobile) toggleMobileNav(false);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigateTo(route, closeMobile = false) {
  if (!ROUTE_META[route]) return;

  // Do not clear or rewrite the URL here; the selected page owns its canonical hash.
  const targetHash = ROUTE_META[route].hash;
  if (window.location.hash !== targetHash) {
    if (targetHash) window.location.hash = targetHash;
    else history.pushState(null, '', window.location.pathname + window.location.search);
  }

  renderPrimaryRoute(route, closeMobile);
}

function syncPrimaryRouteFromHash() {
  const route = routeKeyFromHash();
  if (route) renderPrimaryRoute(route);
}

window.addEventListener('hashchange', syncPrimaryRouteFromHash);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', syncPrimaryRouteFromHash, { once: true });
} else {
  syncPrimaryRouteFromHash();
}

// Desktop Collapsible Sidebar Handler
const sidebarCollapseBtn = document.getElementById('sidebar-collapse-btn');
const desktopSidebar = document.getElementById('desktop-sidebar');

if (sidebarCollapseBtn && desktopSidebar) {
  sidebarCollapseBtn.addEventListener('click', () => {
    const collapsed = desktopSidebar.classList.toggle('is-collapsed');
    sidebarCollapseBtn.setAttribute('aria-expanded', String(!collapsed));
    sidebarCollapseBtn.setAttribute('title', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    sidebarCollapseBtn.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
  });
}

// Mobile Hamburger to Navigation Drawer Handler
function toggleMobileNav(forceState) {
  const hamBtn = document.getElementById('mobile-ham-button');
  const overlay = document.getElementById('mobile-nav-overlay');
  const drawer = document.getElementById('mobile-nav-drawer');
  const isOpen = typeof forceState === 'boolean'
    ? forceState
    : !drawer.classList.contains('is-open');

  hamBtn.classList.toggle('is-open', isOpen);
  hamBtn.setAttribute('aria-expanded', String(isOpen));
  overlay.classList.toggle('is-open', isOpen);
  drawer.classList.toggle('is-open', isOpen);
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

// Toast Notification Utility
function showToast(title, message, accent = 'cyan') {
  const container = document.getElementById('toast-container');
  const colors = {
    cyan: 'border-cyan-400/40 text-cyan-300',
    fuchsia: 'border-fuchsia-400/40 text-fuchsia-300',
    emerald: 'border-emerald-400/40 text-emerald-300',
    orange: 'border-orange-400/40 text-orange-300'
  };
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto bg-[#0b1122]/95 backdrop-blur-md border ${colors[accent] || colors.cyan} rounded-2xl p-3.5 shadow-2xl transition-all duration-300`;
  toast.innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="text-xs font-bold text-white">${title}</div>
        <div class="text-[11px] text-slate-300 mt-0.5">${message}</div>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" class="text-slate-400 hover:text-white text-xs">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
}

// About Page Form Handler
function handleConsultationSubmit(e) {
  e.preventDefault();
  showToast('Briefing Scheduled', 'An AutoCyber Solutions Architect will reach out shortly.', 'emerald');
  e.target.reset();
}

// Repository Directory Tree & File Inspector
const REPO_FILES = {
  'README.md': `# AutoCyber Enterprise Architecture

Unified modular codebase for Web, Cloud, Security, Marketing, and Enterprise Integration.

## Directory Structure
AutoCyber/
├── web/client/
│   ├── web.css
│   ├── web.js
│   └── web-images/
├── cloud/client/
│   ├── cloud.css
│   ├── cloud.js
│   └── cloud-images/
├── security/client/
│   ├── security.css
│   ├── security.js
│   └── security-images/
├── marketing/client/
│   ├── marketing.css
│   ├── marketing.js
│   └── marketing-images/
├── main/client/
│   ├── main.css
│   ├── main.js
│   └── autocyber-images/
│       ├── autocyber-collaboration-onsite-remote.png
│       └── autocyber-readme-main-banner.png
├── README.md
└── index.html`,
  'index.html': `<!-- Root Entrypoint: AutoCyber/index.html -->
<!-- Links external CSS & JS files from web-assets, cloud-assets, security-assets, marketing-assets, and main-assets. -->`,
  'web/client/web.css': `/* AutoCyber/web/client/web.css */
/* Web Engineering workspace styles */
@keyframes slowSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.logo-halo {
  animation: slowSpin 36s linear infinite;
}`,
  'web/client/web.js': `/* AutoCyber/web/client/web.js */
// Website Analyzer demo and Edge Pipeline Simulator for Web Deployment`,
  'cloud/client/cloud.css': `/* AutoCyber/cloud/client/cloud.css */
.cluster-node-card {
  border: 1px solid rgba(99, 102, 241, 0.28);
  background: rgba(10, 15, 29, 0.9);
}`,
  'cloud/client/cloud.js': `/* AutoCyber/cloud/client/cloud.js */
// Multi-Region Kubernetes Cluster Orchestrator & Auto-Scaler`,
  'security/client/security.css': `/* AutoCyber/security/client/security.css */
@keyframes radarSweep {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
.radar-sweep {
  animation: radarSweep 4s linear infinite;
}`,
  'security/client/security.js': `/* AutoCyber/security/client/security.js */
// Zero-Trust SOC Radar, Threat Feed & Policy Controls`,
  'marketing/client/marketing.css': `/* AutoCyber/marketing/client/marketing.css */
input[type="range"].cyber-slider::-webkit-slider-thumb {
  background: linear-gradient(45deg, #00D9FF 0%, #00D9FF 16.665%, #00FF00 49.995%, #C83BFF 83.325%, #C83BFF 100%);
}`,
  'marketing/client/marketing.js': `/* AutoCyber/marketing/client/marketing.js */
// Predictive Growth & ROI Simulator`,
  'main/client/main.css': `/* AutoCyber/main/client/main.css */
// Global Design Tokens, Collapsible Sidebar & Mobile Drawer Styles`,
  'main/client/main.js': `/* AutoCyber/main/client/main.js */
// Core SPA Router, Sidebar Collapse, Mobile Nav, Toasts & Repo Explorer`
};

function openCodeExplorer(filePath = 'README.md') {
  const modal = document.getElementById('code-explorer-modal');
  const treeList = document.getElementById('repo-file-tree-list');

  treeList.innerHTML = Object.keys(REPO_FILES).map(path => `
    <button onclick="selectRepoFile('${path}')" class="repo-tree-btn w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 transition ${path === filePath ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-white hover:bg-slate-900'}">
      <i class="fa-regular fa-file-code text-indigo-400"></i>
      <span class="truncate">${path}</span>
    </button>
  `).join('');

  selectRepoFile(filePath);
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function selectRepoFile(path) {
  document.getElementById('active-file-path').textContent = path;
  document.getElementById('active-file-content').textContent = REPO_FILES[path] || '';
  document.querySelectorAll('.repo-tree-btn').forEach(btn => {
    const isMatch = btn.textContent.trim() === path;
    btn.className = `repo-tree-btn w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 transition ${isMatch ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`;
  });
}

function closeCodeExplorer() {
  const modal = document.getElementById('code-explorer-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function copyActiveFileCode() {
  const text = document.getElementById('active-file-content').textContent;
  const temp = document.createElement('textarea');
  temp.value = text;
  document.body.appendChild(temp);
  temp.select();
  document.execCommand('copy');
  document.body.removeChild(temp);
  showToast('Copied to Clipboard', `${document.getElementById('active-file-path').textContent} copied.`, 'cyan');
}
