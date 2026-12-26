/**
 * Author: Mohammad Aminul Islam
 * File: cloud.js
 * Purpose: AutoCyber configuration or application behavior.
 */
/* --- [cloud/client/cloud.js] --- */
let cloudClusters = [
  { id: 'us-east-1', name: 'US-East (N. Virginia)', nodes: 16, latency: '9ms', load: 44, status: 'Healthy' },
  { id: 'eu-central-1', name: 'EU-Central (Frankfurt)', nodes: 12, latency: '14ms', load: 38, status: 'Healthy' },
  { id: 'ap-southeast-1', name: 'AP-South (Singapore)', nodes: 10, latency: '18ms', load: 51, status: 'Healthy' },
  { id: 'me-central-1', name: 'ME-Central (Dubai)', nodes: 8, latency: '21ms', load: 29, status: 'Healthy' }
];
let autoScaleEnabled = true;

function renderCloudClusters() {
  const list = document.getElementById('cloud-cluster-list');
  if (!list) return;
  const totalVcpu = cloudClusters.reduce((acc, c) => acc + c.nodes * 4, 0);
  document.getElementById('cloud-vcpu-count').textContent = `${totalVcpu} vCPU`;

  list.innerHTML = cloudClusters.map(c => `
    <div class="cluster-node-card p-4 rounded-2xl flex items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span class="font-bold text-sm text-white">${c.name}</span>
        </div>
        <div class="text-xs font-mono text-slate-400 mt-1">
          ${c.id} • ${c.nodes} Worker Nodes • ${c.latency}
        </div>
      </div>
      <div class="text-right">
        <span class="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 font-mono text-xs">${c.load}% Load</span>
      </div>
    </div>
  `).join('');
}

function provisionCloudNode() {
  const target = cloudClusters[Math.floor(Math.random() * cloudClusters.length)];
  target.nodes += 2;
  target.load = Math.max(18, target.load - 4);
  renderCloudClusters();
  showToast('Worker Nodes Added', `Provisioned +2 nodes in ${target.name}.`, 'cyan');
}

function toggleAutoScale() {
  autoScaleEnabled = !autoScaleEnabled;
  const knob = document.getElementById('autoscale-knob');
  const statusText = document.getElementById('autoscale-status-text');
  knob.classList.toggle('translate-x-6', autoScaleEnabled);
  knob.classList.toggle('translate-x-0', !autoScaleEnabled);
  statusText.textContent = autoScaleEnabled ? 'ENABLED' : 'MANUAL';
  statusText.className = autoScaleEnabled ? 'text-lg font-bold text-emerald-400' : 'text-lg font-bold text-amber-400';
  showToast('Auto-Scaler Updated', `Cluster auto-scaling set to ${statusText.textContent}.`, 'cyan');
}

window.addEventListener('DOMContentLoaded', renderCloudClusters);
