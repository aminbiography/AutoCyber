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


/* Client-side Infrastructure Planning Lab controller. No cloud APIs or credentials are used. */
function initInfrastructurePlanningLab(){
 const get=id=>document.getElementById(id); if(!get('infra-blueprint')) return;
 const config=()=>window.AutoCyberInfraConfig.read();
 function calculate(){const c=config(),r=AutoCyberResourcePlanner.calculate(c),cost=AutoCyberCostEstimator.estimate(c,r);get('infra-total-vcpu').textContent=r.vcpu.toLocaleString();get('infra-total-memory').textContent=`${r.memory.toLocaleString()} GB`;get('infra-total-storage').textContent=`${r.storage.toLocaleString()} GB`;get('infra-total-zones').textContent=r.zones.toLocaleString();get('infra-cost-estimate').textContent=`$${Math.round(cost).toLocaleString()} / month`;get('infra-architecture-view').textContent=AutoCyberArchitectureVisualizer.describe(c);get('infra-plan-status').textContent='PLAN CALCULATED';get('infra-validation-output').textContent='Estimate calculated from illustrative local assumptions. Review provider pricing and architecture requirements before relying on it.';return {c,r,cost};}
 function validate(){const {c}=calculate(),items=AutoCyberSecurityValidator.validate(c);get('infra-validation-output').innerHTML=items.map(x=>`<div class="mb-1">• ${x}</div>`).join('');get('infra-plan-status').textContent=items.some(x=>x.includes('selected')||x.includes('Only')||x.includes('low'))?'REVIEW WARNINGS':'BASIC CHECK COMPLETE';}
 function download(kind){const {c,r,cost}=calculate();let name,body,type='text/plain';if(kind==='json'){name='autocyber-infrastructure-plan.json';body=JSON.stringify({product:'AutoCyber Infrastructure Planning Lab',mode:'planning-only',configuration:c,resources:r,illustrativeMonthlyCostUSD:Math.round(cost),pricingNote:'Illustrative estimate, not a live provider quote.'},null,2);type='application/json';}else if(kind==='terraform'){name='main.tf';body=`# AutoCyber starter template — review before use\nterraform { required_version = \">= 1.5.0\" }\nvariable \\"region\\" { type = string; default = \\"REPLACE_WITH_PROVIDER_REGION\\" }\n# Planned instances: ${r.instances}; total vCPU: ${r.vcpu}; storage: ${r.storage} GB\n# Add provider-specific resources and security controls before execution.\n`; }else if(kind==='docker'){name='Dockerfile';body=`# AutoCyber starter container template\nFROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nENV NODE_ENV=production\nEXPOSE 3000\nCMD [\"npm\",\"start\"]\n`;}else{name='kubernetes-deployment.yaml';body=`apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: autocyber-app\nspec:\n  replicas: ${Math.max(1,c.compute)}\n  selector:\n    matchLabels:\n      app: autocyber-app\n  template:\n    metadata:\n      labels:\n        app: autocyber-app\n    spec:\n      containers:\n        - name: app\n          image: REPLACE_WITH_YOUR_IMAGE\n          ports:\n            - containerPort: 3000\n          resources:\n            requests:\n              cpu: \\"${c.vcpu*1000}m\\"\n              memory: \\"${c.memory}Gi\\"\n`;}AutoCyberBlueprintGenerator.download(name,body,type);}
 get('infra-calculate').addEventListener('click',calculate);get('infra-validate').addEventListener('click',validate);get('infra-reset').addEventListener('click',()=>{get('infra-blueprint').value='multi';get('infra-provider').value='AWS';get('infra-regions').value='3';get('infra-zones').value='2';get('infra-compute').value='3';get('infra-vcpu').value='4';get('infra-memory').value='8';get('infra-storage').value='250';get('infra-transfer').value='1000';get('infra-security').value='hardened';get('infra-plan-status').textContent='AWAITING INPUT';get('infra-validation-output').textContent='Configuration reset. Calculate the plan to review estimates.';['infra-total-vcpu','infra-total-memory','infra-total-storage','infra-total-zones','infra-cost-estimate'].forEach(id=>get(id).textContent='—');});document.querySelectorAll('[data-infra-export]').forEach(b=>b.addEventListener('click',()=>download(b.dataset.infraExport)));calculate();
}
window.addEventListener('DOMContentLoaded',initInfrastructurePlanningLab);
