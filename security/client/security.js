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

