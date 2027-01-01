/**
 * AutoCyber Website Heatmap Analyzer · Stage 1
 * Browser-side event capture, local session storage and Canvas visualization.
 * Actual events require this generated snippet to run on the target website.
 */
(() => {
  'use strict';
  const STORE_KEY = 'autocyber.heatmap.stage1.events.v1';
  const MAX_EVENTS = 2500;
  const $ = (id) => document.getElementById(id);
  let events = loadEvents();
  let frameOrigin = '';
  let pointerTimer = 0;
  let lastPointer = 0;
  let sessionStarted = Date.now();
  let activeSeconds = 0;
  let activeSince = document.visibilityState === 'visible' ? Date.now() : 0;

  function loadEvents() {
    try {
      const value = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(value) ? value.slice(-MAX_EVENTS) : [];
    } catch { return []; }
  }
  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(events.slice(-MAX_EVENTS))); }
    catch { setStatus('LOCAL STORAGE FULL', 'The browser could not save more events. Export the session and clear older data.'); }
  }
  function setStatus(label, detail) {
    const status = $('ac-hm-status');
    const note = $('ac-hm-status-note');
    if (status) status.textContent = label;
    if (note && detail) note.textContent = detail;
  }
  function safeTargetUrl() {
    const input = $('ac-hm-url');
    try {
      const url = new URL(input.value.trim());
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      return url;
    } catch { throw new Error('Enter a complete website URL beginning with https:// or http://.'); }
  }
  function record(event) {
    if (!event || !['click', 'pointer', 'scroll', 'duration'].includes(event.type)) return;
    const item = {
      type: event.type,
      x: Math.max(0, Math.min(1, Number(event.x) || 0)),
      y: Math.max(0, Math.min(1, Number(event.y) || 0)),
      depth: Math.max(0, Math.min(1, Number(event.depth) || 0)),
      seconds: Math.max(0, Number(event.seconds) || 0),
      page: String(event.page || ''),
      ts: Number(event.ts) || Date.now()
    };
    events.push(item);
    if (events.length > MAX_EVENTS) events = events.slice(-MAX_EVENTS);
    persist();
    render();
  }
  function onMessage(event) {
    const iframe = $('ac-hm-frame');
    if (!iframe || event.source !== iframe.contentWindow || !frameOrigin || event.origin !== frameOrigin) return;
    const payload = event.data;
    if (!payload || payload.channel !== 'AUTOCYBER_HEATMAP_STAGE1' || payload.version !== 1 || !payload.event) return;
    record(payload.event);
    setStatus('TRACKING · EVENTS RECEIVED', `Receiving events from ${event.origin}. Data is stored in this browser only.`);
  }
  function createSnippet(targetOrigin) {
    return `<script>\n(() => {\n  const KEY = 'autocyber.heatmap.stage1.events.v1';\n  const parentOrigin = ${JSON.stringify(location.origin)};\n  const started = Date.now(); let lastPointer = 0; let active = document.visibilityState === 'visible' ? Date.now() : 0; let activeMs = 0;\n  const send = (event) => {\n    const payload = { channel: 'AUTOCYBER_HEATMAP_STAGE1', version: 1, event: { ...event, page: location.pathname, ts: Date.now() } };\n    try { const old = JSON.parse(localStorage.getItem(KEY) || '[]'); old.push(payload.event); localStorage.setItem(KEY, JSON.stringify(old.slice(-2500))); } catch (_) {}\n    if (window.parent !== window) window.parent.postMessage(payload, parentOrigin);\n  };\n  const point = (e) => ({ x: Math.max(0, Math.min(1, e.clientX / Math.max(1, innerWidth))), y: Math.max(0, Math.min(1, e.clientY / Math.max(1, innerHeight))) });\n  document.addEventListener('click', e => { const p = point(e); send({ type: 'click', ...p }); }, true);\n  document.addEventListener('pointermove', e => { const now = Date.now(); if (now - lastPointer < 180) return; lastPointer = now; const p = point(e); send({ type: 'pointer', ...p }); }, { passive: true, capture: true });\n  let scrollTimer; const scroll = () => { clearTimeout(scrollTimer); scrollTimer = setTimeout(() => send({ type: 'scroll', depth: Math.max(0, Math.min(1, (scrollY + innerHeight) / Math.max(1, document.documentElement.scrollHeight))) }), 180); };\n  addEventListener('scroll', scroll, { passive: true });\n  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') active = Date.now(); else if (active) { activeMs += Date.now() - active; active = 0; send({ type: 'duration', seconds: Math.round(activeMs / 1000) }); } });\n  addEventListener('pagehide', () => { if (active) activeMs += Date.now() - active; send({ type: 'duration', seconds: Math.round(activeMs / 1000) }); });\n  send({ type: 'duration', seconds: 0 });\n})();\n</script>`;
  }
  function heatColor(ctx, x, y, radius, alpha) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(255, 35, 35, ${alpha})`);
    gradient.addColorStop(.28, `rgba(255, 145, 0, ${alpha * .82})`);
    gradient.addColorStop(.58, `rgba(255, 230, 35, ${alpha * .48})`);
    gradient.addColorStop(1, 'rgba(20, 120, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function drawHeatmap() {
    const canvas = $('ac-hm-canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    if (activeLayer === 'elements' && screenshotImage) {
      const imageRatio = screenshotImage.width / screenshotImage.height;
      const canvasRatio = rect.width / Math.max(1, rect.height);
      let drawWidth = rect.width, drawHeight = rect.height, offsetX = 0, offsetY = 0;
      if (imageRatio > canvasRatio) { drawHeight = rect.width / imageRatio; offsetY = (rect.height - drawHeight) / 2; }
      else { drawWidth = rect.height * imageRatio; offsetX = (rect.width - drawWidth) / 2; }
      ctx.drawImage(screenshotImage, offsetX, offsetY, drawWidth, drawHeight);
      screenshotMarks.forEach(mark => heatColor(ctx, offsetX + mark.x * drawWidth, offsetY + mark.y * drawHeight, 34, .76));
      if (!screenshotMarks.length) {
        ctx.fillStyle = 'rgba(15,23,42,.82)'; ctx.fillRect(8, 8, Math.min(rect.width - 16, 290), 28);
        ctx.fillStyle = '#fff'; ctx.font = '11px system-ui'; ctx.textAlign = 'left';
        ctx.fillText('Select visible interactive areas on the screenshot', 16, 27);
      }
      return;
    }
    const clicks = events.filter(e => e.type === 'click');
    const pointers = events.filter(e => e.type === 'pointer');
    const data = activeLayer === 'pointer' ? pointers : clicks;
    if (activeLayer === 'elements') {
      interactiveElements.forEach(item => {
        const radius = Math.max(15, Math.min(38, 12 + Math.sqrt(item.width * item.height) * 70));
        heatColor(ctx, item.x * rect.width, item.y * rect.height, radius, .68);
      });
    } else {
      data.forEach(e => heatColor(ctx, e.x * rect.width, e.y * rect.height, activeLayer === 'pointer' ? 30 : 42, .72));
    }
    if (!(activeLayer === 'elements' ? interactiveElements.length : data.length)) {
      ctx.fillStyle = 'rgba(148,163,184,.8)';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(activeLayer === 'elements' ? 'No accessible interactive elements found' : 'No measured interaction events yet', rect.width / 2, rect.height / 2);
    }
  }
  let activeLayer = 'elements';
  let interactiveElements = [];
  let screenshotImage = null;
  let screenshotMarks = [];
  function collectInteractiveElements() {
    const frame = $('ac-hm-frame');
    if (!frame) return;
    try {
      const doc = frame.contentDocument;
      const win = frame.contentWindow;
      if (!doc || !win) throw new Error('The browser did not expose the preview document.');
      const selectors = 'a[href],button,input,select,textarea,[role="button"],[role="link"],summary,[onclick]';
      interactiveElements = Array.from(doc.querySelectorAll(selectors)).flatMap(element => {
        const rect = element.getBoundingClientRect();
        const style = win.getComputedStyle(element);
        if (!rect.width || !rect.height || style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return [];
        if (rect.bottom < 0 || rect.right < 0 || rect.top > win.innerHeight || rect.left > win.innerWidth) return [];
        return [{
          x: Math.max(0, Math.min(1, (rect.left + rect.width / 2) / Math.max(1, win.innerWidth))),
          y: Math.max(0, Math.min(1, (rect.top + rect.height / 2) / Math.max(1, win.innerHeight))),
          width: rect.width / Math.max(1, win.innerWidth),
          height: rect.height / Math.max(1, win.innerHeight),
          tag: element.tagName.toLowerCase()
        }];
      });
      setStatus('INTERACTIVE ELEMENTS ANALYZED', `${interactiveElements.length} visible interactive elements found in the accessible page DOM. This is structural analysis, not visitor click data.`);
      render();
    } catch (error) {
      interactiveElements = [];
      setStatus('DOM ACCESS RESTRICTED', 'The browser cannot inspect this cross-origin page. Upload a screenshot below to manually mark visible interactive areas. Visitor tracking still requires instrumentation.');
      render();
    }
  }
  function updateMarkCount() {
    const node = $('ac-hm-mark-count');
    if (node) node.textContent = `${screenshotMarks.length} area${screenshotMarks.length === 1 ? '' : 's'} marked`;
  }
  async function loadScreenshot() {
    const file = $('ac-hm-screenshot-file').files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setStatus('UNSUPPORTED IMAGE', 'Upload a PNG, JPEG or WebP screenshot.'); return; }
    try {
      const image = new Image();
      const objectUrl = URL.createObjectURL(file);
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = objectUrl; });
      screenshotImage = image;
      screenshotMarks = [];
      URL.revokeObjectURL(objectUrl);
      activeLayer = 'elements';
      document.querySelectorAll('[data-hm-layer]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.hmLayer === 'elements')));
      const note = $('ac-hm-layer-note');
      if (note) note.textContent = 'Screenshot fallback: click the centers of visible interactive elements to mark their approximate positions. Marks are manual, not automatically detected.';
      updateMarkCount();
      setStatus('SCREENSHOT LOADED', 'Click the screenshot at the center of each visible button, link, navigation item or form control.');
      render();
    } catch { setStatus('SCREENSHOT FAILED', 'The selected image could not be opened. Try another PNG, JPEG or WebP screenshot.'); }
    $('ac-hm-screenshot-file').value = '';
  }

  async function captureWebsiteScreenshot() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      setStatus('SCREEN CAPTURE UNAVAILABLE', 'This browser or context does not support screen capture. Use the screenshot upload fallback instead.');
      return;
    }
    let stream;
    try {
      setStatus('SCREEN CAPTURE PERMISSION', 'Choose the browser tab or window showing the target website. AutoCyber only captures after you approve the browser permission prompt.');
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 1, max: 5 } },
        audio: false
      });
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = reject;
      });
      await video.play();
      // Wait briefly for a drawable frame from the selected tab/window.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const width = video.videoWidth;
      const height = video.videoHeight;
      if (!width || !height) throw new Error('The selected screen source did not provide a usable video frame.');
      const captureCanvas = document.createElement('canvas');
      captureCanvas.width = width;
      captureCanvas.height = height;
      captureCanvas.getContext('2d').drawImage(video, 0, 0, width, height);
      const image = new Image();
      image.src = captureCanvas.toDataURL('image/png');
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
      screenshotImage = image;
      screenshotMarks = [];
      activeLayer = 'elements';
      document.querySelectorAll('[data-hm-layer]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.hmLayer === 'elements')));
      const note = $('ac-hm-layer-note');
      if (note) note.textContent = 'Captured screenshot: click the centers of visible interactive elements to mark their approximate positions. Marks are manual, not automatically detected.';
      updateMarkCount();
      setStatus('SCREENSHOT CAPTURED', `Captured ${width} × ${height} pixels from the screen source you selected. Click visible interactive areas on the heatmap to mark them.`);
      render();
    } catch (error) {
      if (error && error.name === 'NotAllowedError') {
        setStatus('SCREEN CAPTURE CANCELLED', 'Screen capture was not approved. Choose a tab or window and allow sharing, or use the screenshot upload fallback.');
      } else {
        setStatus('SCREEN CAPTURE FAILED', error?.message || 'The selected screen source could not be captured. Try again or use screenshot upload.');
      }
    } finally {
      if (stream) stream.getTracks().forEach(track => track.stop());
    }
  }

  function markScreenshotArea(event) {
    if (activeLayer !== 'elements' || !screenshotImage) return;
    const canvas = $('ac-hm-canvas');
    const rect = canvas.getBoundingClientRect();
    const imageRatio = screenshotImage.width / screenshotImage.height;
    const canvasRatio = rect.width / Math.max(1, rect.height);
    let drawWidth = rect.width, drawHeight = rect.height, offsetX = 0, offsetY = 0;
    if (imageRatio > canvasRatio) { drawHeight = rect.width / imageRatio; offsetY = (rect.height - drawHeight) / 2; }
    else { drawWidth = rect.height * imageRatio; offsetX = (rect.width - drawWidth) / 2; }
    const x = event.clientX - rect.left - offsetX;
    const y = event.clientY - rect.top - offsetY;
    if (x < 0 || y < 0 || x > drawWidth || y > drawHeight) return;
    screenshotMarks.push({ x: x / drawWidth, y: y / drawHeight });
    updateMarkCount();
    render();
  }
  function render() {
    const clicks = events.filter(e => e.type === 'click').length;
    const pointers = events.filter(e => e.type === 'pointer').length;
    const scrolls = events.filter(e => e.type === 'scroll');
    const duration = events.filter(e => e.type === 'duration').reduce((max, e) => Math.max(max, e.seconds), 0);
    const elementStat = $('ac-hm-elements');
    if (elementStat) elementStat.textContent = interactiveElements.length.toLocaleString();
    const depth = scrolls.reduce((max, e) => Math.max(max, e.depth), 0);
    if ($('ac-hm-clicks')) $('ac-hm-clicks').textContent = clicks.toLocaleString();
    if ($('ac-hm-pointers')) $('ac-hm-pointers').textContent = pointers.toLocaleString();
    if ($('ac-hm-scroll')) $('ac-hm-scroll').textContent = `${Math.round(depth * 100)}%`;
    if ($('ac-hm-duration')) $('ac-hm-duration').textContent = `${duration}s`;
    if ($('ac-hm-events')) $('ac-hm-events').textContent = events.length.toLocaleString();
    drawHeatmap();
  }
  function mount() {
    const workspace = $('web-tool-workspace');
    if (!workspace || $('ac-heatmap-panel')) return;
    const panel = document.createElement('section');
    panel.id = 'ac-heatmap-panel';
    panel.className = 'space-y-4 mt-5';
    panel.innerHTML = `
      <div class="rounded-xl border border-cyan-500/20 bg-slate-900/55 p-4">
        <label for="ac-hm-url" class="block text-xs font-semibold text-slate-200 mb-2">Target website URL</label>
        <div class="flex flex-col sm:flex-row gap-2">
          <input id="ac-hm-url" type="url" class="web-tool-url min-w-0 flex-1 rounded-xl border border-indigo-500/25 bg-[#050811] px-3 py-3 text-sm text-slate-100" placeholder="https://example.com" />
          <button id="ac-hm-load" type="button" class="web-tool-primary">Load website</button>
          <button id="ac-hm-clear" type="button" class="web-tool-secondary">Clear session</button>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2"><span id="ac-hm-status" class="text-[10px] font-mono rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-amber-200">WAITING FOR TARGET</span><span class="text-xs text-slate-400" id="ac-hm-status-note">Load a site, then install the generated snippet on that site to collect real interactions.</span></div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <div class="ac-hm-stat"><span>Interactive elements</span><strong id="ac-hm-elements">0</strong></div>
        <div class="ac-hm-stat"><span>Clicks</span><strong id="ac-hm-clicks">0</strong></div>
        <div class="ac-hm-stat"><span>Pointer samples</span><strong id="ac-hm-pointers">0</strong></div>
        <div class="ac-hm-stat"><span>Maximum scroll</span><strong id="ac-hm-scroll">0%</strong></div>
        <div class="ac-hm-stat"><span>Engagement time</span><strong id="ac-hm-duration">0s</strong></div>
        <div class="ac-hm-stat"><span>Recorded events</span><strong id="ac-hm-events">0</strong></div>
      </div>
      <div class="rounded-xl border border-indigo-500/20 bg-slate-950/60 p-4 space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"><div><h4 class="text-sm font-bold text-white">Interaction heatmap</h4><p id="ac-hm-layer-note" class="text-xs text-slate-400">DOM analysis is preferred when accessible. If blocked, upload a screenshot and mark visible interactive areas manually.</p></div><div class="flex flex-wrap gap-2"><button type="button" class="web-tool-secondary" data-hm-layer="elements" aria-pressed="true">Interactive Elements</button><button type="button" class="web-tool-secondary" data-hm-layer="click" aria-pressed="false">Check Clicks</button><button type="button" class="web-tool-secondary" data-hm-layer="pointer" aria-pressed="false">Check Pointer</button></div></div>
        <div id="ac-hm-screenshot-tools" class="flex flex-wrap items-center gap-2"><button id="ac-hm-capture" type="button" class="web-tool-primary">Capture Screenshot</button><label for="ac-hm-screenshot-file" class="web-tool-secondary cursor-pointer">Upload screenshot instead</label><input id="ac-hm-screenshot-file" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" /><button id="ac-hm-clear-marks" type="button" class="web-tool-secondary">Clear marked areas</button><span id="ac-hm-mark-count" class="text-xs text-slate-400">0 areas marked</span></div>
        <p class="text-[11px] text-slate-400">Capture opens your browser's screen-sharing permission prompt. Select the tab or window displaying the target website and approve sharing. AutoCyber captures one still frame and immediately stops the screen stream. Then click the centers of visible interactive areas to mark them. This is manual visual annotation, not automatic detection or visitor activity.</p>
        <canvas id="ac-hm-canvas" class="ac-hm-canvas" aria-label="Interactive element and measured interaction heatmap"></canvas>
        <div class="flex items-center gap-2 text-[10px] text-slate-400"><span>Lower activity</span><span class="ac-hm-legend"></span><span>Higher activity</span></div>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="rounded-xl border border-indigo-500/20 bg-slate-950/60 p-4 space-y-2">
          <h4 class="text-sm font-bold text-white">Website preview</h4>
          <p class="text-xs text-slate-400">The preview requires the target site to permit iframe embedding. Cross-origin events require the tracking snippet below.</p>
          <iframe id="ac-hm-frame" title="Target website preview" class="ac-hm-frame" referrerpolicy="strict-origin-when-cross-origin"></iframe>
        </div>
        <div class="rounded-xl border border-indigo-500/20 bg-slate-950/60 p-4 space-y-3">
          <h4 class="text-sm font-bold text-white">Install tracking snippet</h4>
          <p class="text-xs text-slate-400">For this Stage 1 build, install this snippet on a website you own or are authorized to instrument. It records clicks, pointer samples, scroll depth and visible-page duration. It does not collect form values, passwords or page text.</p>
          <pre id="ac-hm-snippet" class="ac-hm-snippet">Load a target website to generate its tracking snippet.</pre>
          <div class="flex flex-wrap gap-2"><button id="ac-hm-copy" type="button" class="web-tool-secondary">Copy snippet</button><button id="ac-hm-export" type="button" class="web-tool-secondary">Export session JSON</button><button id="ac-hm-import" type="button" class="web-tool-secondary">Import session JSON</button><input id="ac-hm-file" type="file" accept="application/json,.json" hidden /></div>
          <p class="text-[10px] text-amber-200">Local-only storage: events are saved in this browser's AutoCyber origin. Other visitors' events are not combined in this version.</p>
        </div>
      </div>`;
    workspace.append(panel);
    $('ac-hm-load').addEventListener('click', loadTarget);
    $('ac-hm-frame').addEventListener('load', collectInteractiveElements);
    $('ac-hm-screenshot-file').addEventListener('change', loadScreenshot);
    $('ac-hm-capture').addEventListener('click', captureWebsiteScreenshot);
    $('ac-hm-clear-marks').addEventListener('click', () => { screenshotMarks = []; updateMarkCount(); render(); });
    $('ac-hm-canvas').addEventListener('click', markScreenshotArea);
    $('ac-hm-clear').addEventListener('click', () => { events = []; persist(); render(); setStatus('SESSION CLEARED', 'Local heatmap session data has been cleared.'); });
    $('ac-hm-copy').addEventListener('click', async () => {
      const value = $('ac-hm-snippet').textContent;
      try { await navigator.clipboard.writeText(value); setStatus('SNIPPET COPIED', 'Paste it into the target website before its closing body tag.'); }
      catch { setStatus('COPY UNAVAILABLE', 'Select and copy the snippet manually.'); }
    });
    $('ac-hm-export').addEventListener('click', exportSession);
    $('ac-hm-import').addEventListener('click', () => $('ac-hm-file').click());
    $('ac-hm-file').addEventListener('change', importSession);
    document.querySelectorAll('[data-hm-layer]').forEach(button => button.addEventListener('click', () => {
      activeLayer = button.dataset.hmLayer;
      document.querySelectorAll('[data-hm-layer]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      const note = $('ac-hm-layer-note');
      const screenshotTools = $('ac-hm-screenshot-tools');
      if (screenshotTools) screenshotTools.hidden = activeLayer !== 'elements';
      if (note) note.textContent = activeLayer === 'elements'
        ? (screenshotImage ? 'Screenshot fallback: click the centers of visible interactive elements to mark their approximate positions. Marks are manual, not automatically detected.' : 'Interactive element distribution uses the page DOM when accessible. If blocked, upload a screenshot and manually mark visible interactive areas.')
        : activeLayer === 'click'
          ? 'Click density represents actual click events received from an instrumented page in this browser session.'
          : 'Pointer density represents actual pointer samples received from an instrumented page in this browser session.';
      render();
    }));
    window.addEventListener('message', onMessage);
    window.addEventListener('resize', drawHeatmap);
    render();
  }
  function loadTarget() {
    try {
      const url = safeTargetUrl();
      const frame = $('ac-hm-frame');
      frameOrigin = url.origin;
      interactiveElements = [];
      screenshotImage = null;
      screenshotMarks = [];
      updateMarkCount();
      frame.src = url.href;
      $('ac-hm-snippet').textContent = createSnippet(frameOrigin);
      setStatus('PREVIEW REQUESTED', 'If the site permits embedding and has the snippet installed, interaction events can arrive here.');
    } catch (error) { setStatus('URL REQUIRED', error.message); }
  }
  function exportSession() {
    const payload = { product: 'AutoCyber Website Heatmap Analyzer', version: 1, exportedAt: new Date().toISOString(), scope: 'This browser session only', events };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = `autocyber-heatmap-session-${new Date().toISOString().slice(0,10)}.json`;
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }
  async function importSession() {
    const file = $('ac-hm-file').files?.[0]; if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (!payload || payload.product !== 'AutoCyber Website Heatmap Analyzer' || !Array.isArray(payload.events)) throw new Error('This is not a compatible AutoCyber heatmap session file.');
      events = payload.events.filter(e => e && ['click','pointer','scroll','duration'].includes(e.type)).slice(-MAX_EVENTS);
      persist(); render(); setStatus('SESSION IMPORTED', `${events.length} validated events loaded into this browser.`);
    } catch (error) { setStatus('IMPORT FAILED', error.message); }
    $('ac-hm-file').value = '';
  }
  window.AutoCyberHeatmap = { loadTarget };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();



