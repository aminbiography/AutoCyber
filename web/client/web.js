/**
 * Author: Mohammad Aminul Islam
 * File: web.js
 * Purpose: AutoCyber configuration or application behavior.
 */
/* AutoCyber Web Engineering interactions and local deployment simulation. */

const deploymentBlueprints = {
  'Full-Stack Autonomous Mesh': {
    description: 'A resilient application mesh with distributed edge delivery, service routing, and automated recovery.',
    topology: 'Mesh', regions: '3 regions', nodes: '42 PoPs', security: 'Advanced Defense', latency: '11.4 ms'
  },
  'Zero-Trust Cloud Enclave': {
    description: 'A segmented cloud environment with identity-aware access, encrypted service paths, and policy enforcement.',
    topology: 'Enclave', regions: '2 regions', nodes: '18 PoPs', security: 'Strict policy', latency: '14.2 ms'
  },
  'High-Conversion Edge Store': {
    description: 'An edge-optimized storefront blueprint with cached assets, resilient checkout routing, and regional delivery.',
    topology: 'Edge-first', regions: '4 regions', nodes: '42 PoPs', security: 'WAF + TLS', latency: '9.8 ms'
  },
  'Cloud-Native Kubernetes Fabric': {
    description: 'A container platform blueprint with orchestrated workloads, service discovery, and multi-region failover.',
    topology: 'Kubernetes', regions: '3 regions', nodes: '24 PoPs', security: 'RBAC + TLS', latency: '12.6 ms'
  }
};

function updateDeploymentBlueprint() {
  const select = document.getElementById('deploy-stack-select');
  if (!select) return;
  const blueprint = deploymentBlueprints[select.value] || deploymentBlueprints['Full-Stack Autonomous Mesh'];
  const setText = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = value; };
  setText('deploy-blueprint-description', blueprint.description);
  setText('deploy-spec-topology', blueprint.topology);
  setText('deploy-spec-regions', blueprint.regions);
  setText('deploy-spec-nodes', blueprint.nodes);
  setText('deploy-spec-security', blueprint.security);
  setText('deploy-metric-regions', blueprint.regions.split(' ')[0].padStart(2, '0'));
  setText('deploy-metric-nodes', blueprint.nodes.split(' ')[0]);
  setText('deploy-blueprint-status', 'READY TO CONFIGURE');
}

function appendDeploymentLog(terminal, message, color = 'text-slate-300') {
  if (!terminal) return;
  const line = document.createElement('div');
  line.className = color;
  const time = new Date().toLocaleTimeString([], { hour12: false });
  line.textContent = `[${time}] ${message}`;
  terminal.appendChild(line);
  // Keep a bounded session history so continuous monitoring does not grow without limit.
  while (terminal.children.length > 250) terminal.removeChild(terminal.firstElementChild);
  terminal.scrollTop = terminal.scrollHeight;
}

function clearDeploymentOutput() {
  const terminal = document.getElementById('deploy-terminal');
  if (!terminal) return;
  terminal.innerHTML = '';
  appendDeploymentLog(terminal, '// Build output cleared by user.', 'text-slate-500');
}

function resetDeploymentBuild(showNotification = true) {
  const runButton = document.getElementById('run-deploy-btn');
  if (!runButton || runButton.disabled) return; // Do not interrupt an active simulation.
  const select = document.getElementById('deploy-stack-select');
  const progress = document.getElementById('deploy-progress-bar');
  const progressLabel = document.getElementById('deploy-progress-label');
  const terminalStatus = document.getElementById('deploy-terminal-status');
  const topologyState = document.getElementById('deploy-topology-state');
  const health = document.getElementById('deploy-metric-health');
  const resultTitle = document.getElementById('deploy-result-title');
  const resultCopy = document.getElementById('deploy-result-copy');
  const blueprintStatus = document.getElementById('deploy-blueprint-status');
  const stages = Array.from(document.querySelectorAll('#deploy-stage-list .deploy-stage'));

  if (select) select.disabled = false;
  if (progress) progress.style.width = '0%';
  if (progressLabel) progressLabel.textContent = '0%';
  if (terminalStatus) terminalStatus.textContent = 'READY FOR NEW BUILD';
  if (topologyState) topologyState.textContent = 'IDLE';
  if (health) health.textContent = '—';
  if (resultTitle) resultTitle.textContent = 'Awaiting build';
  if (resultCopy) resultCopy.textContent = 'Your simulated deployment report will appear here after execution.';
  if (blueprintStatus) blueprintStatus.textContent = 'READY TO CONFIGURE';
  stages.forEach((stage, index) => {
    stage.classList.toggle('is-current', index === 0);
    stage.classList.remove('is-complete');
  });
  runButton.innerHTML = '<i class="fa-solid fa-play"></i><span>Execute Build</span>';
  runButton.disabled = false;
  runButton.classList.remove('opacity-60', 'cursor-wait');
  appendDeploymentLog(document.getElementById('deploy-terminal'), '========== NEW BUILD SESSION · READY ==========','text-cyan-300');
  if (showNotification && typeof showToast === 'function') showToast('Build reset', 'Ready to configure a new simulated build. Previous output was preserved.', 'cyan');
}

function resetDeploymentSimulator() {
  const runButton = document.getElementById('run-deploy-btn');
  if (!runButton || runButton.disabled) return; // Never interrupt an active simulation.

  const select = document.getElementById('deploy-stack-select');
  if (select) {
    select.selectedIndex = 0;
    select.disabled = false;
  }

  resetDeploymentBuild(false);
  updateDeploymentBlueprint();

  const terminal = document.getElementById('deploy-terminal');
  if (terminal) {
    terminal.innerHTML = '';
    appendDeploymentLog(terminal, '// Simulator reset. Select a blueprint to begin.', 'text-slate-500');
  }
  if (typeof showToast === 'function') showToast('Simulator reset', 'The blueprint selection and build results have been restored to their initial state.', 'cyan');
}

function simulateWebDeployment() {
  const select = document.getElementById('deploy-stack-select');
  const terminal = document.getElementById('deploy-terminal');
  const btn = document.getElementById('run-deploy-btn');
  if (!select || !terminal || !btn || btn.disabled) return;

  const stack = select.value;
  const blueprint = deploymentBlueprints[stack] || deploymentBlueprints['Full-Stack Autonomous Mesh'];
  const progress = document.getElementById('deploy-progress-bar');
  const progressLabel = document.getElementById('deploy-progress-label');
  const terminalStatus = document.getElementById('deploy-terminal-status');
  const topologyState = document.getElementById('deploy-topology-state');
  const health = document.getElementById('deploy-metric-health');
  const resultTitle = document.getElementById('deploy-result-title');
  const resultCopy = document.getElementById('deploy-result-copy');
  const blueprintStatus = document.getElementById('deploy-blueprint-status');
  const stages = Array.from(document.querySelectorAll('#deploy-stage-list .deploy-stage'));

  btn.disabled = true;
  btn.classList.add('opacity-60', 'cursor-wait');
  btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i><span>Building…</span>';
  select.disabled = true;
  appendDeploymentLog(terminal, `========== BUILD START · ${stack} ==========`, 'text-cyan-300');
  terminalStatus.textContent = 'BUILD IN PROGRESS';
  topologyState.textContent = 'PROVISIONING';
  blueprintStatus.textContent = 'BUILD IN PROGRESS';
  resultTitle.textContent = 'Provisioning in progress';
  resultCopy.textContent = 'The simulator is processing the selected blueprint.';
  if (health) health.textContent = '…';
  if (progress) progress.style.width = '0%';
  if (progressLabel) progressLabel.textContent = '0%';
  stages.forEach((stage, index) => stage.classList.toggle('is-current', index === 0));

  const steps = [
    { pct: 18, stage: 0, color: 'text-slate-300', text: `> Initializing ${stack} blueprint and validating configuration…` },
    { pct: 42, stage: 1, color: 'text-indigo-300', text: '> Packaging application services and runtime assets…' },
    { pct: 68, stage: 2, color: 'text-fuchsia-300', text: '> Applying identity policies, TLS profile, and security controls…' },
    { pct: 91, stage: 3, color: 'text-cyan-300', text: `> Distributing workload configuration to ${blueprint.nodes}…` },
    { pct: 100, stage: 3, color: 'text-emerald-400', text: `✓ [complete] Preview rollout healthy · estimated edge latency ${blueprint.latency}` }
  ];

  steps.forEach((step, index) => {
    window.setTimeout(() => {
      appendDeploymentLog(terminal, step.text, step.color);
      if (progress) progress.style.width = `${step.pct}%`;
      if (progressLabel) progressLabel.textContent = `${step.pct}%`;
      stages.forEach((stage, stageIndex) => {
        stage.classList.toggle('is-complete', stageIndex < step.stage || (index === steps.length - 1 && stageIndex <= step.stage));
        stage.classList.toggle('is-current', stageIndex === step.stage && index !== steps.length - 1);
      });
      if (index === steps.length - 1) {
        terminalStatus.textContent = 'PREVIEW COMPLETE';
        topologyState.textContent = 'HEALTHY · SIMULATED';
        blueprintStatus.textContent = 'BUILD COMPLETE';
        if (health) health.textContent = '100%';
        resultTitle.textContent = 'Deployment preview complete';
        resultCopy.textContent = `${stack} passed the local rollout sequence. Estimated edge latency: ${blueprint.latency}. No live resources were provisioned.`;
        btn.disabled = false;
        btn.classList.remove('opacity-60', 'cursor-wait');
        btn.innerHTML = '<i class="fa-solid fa-rotate-right"></i><span>Run Again</span>';
        select.disabled = false;
        if (typeof showToast === 'function') showToast('Preview Completed', `${stack} passed the deployment preview sequence.`, 'cyan');
      }
    }, 450 + index * 650);
  });
}
