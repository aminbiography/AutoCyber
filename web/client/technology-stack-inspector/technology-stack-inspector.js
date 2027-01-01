/**
 * AutoCyber Website Technology Stack Inspector
 * Browser-first fingerprinting. Findings are evidence-based and never infer a server stack without evidence.
 */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const patterns = [
    {name:'WordPress', category:'CMS / Platform', tests:[/wp-content\//i,/wp-includes\//i,/wp-json\//i,/wp-emoji-release/i,/wordpress/i]},
    {name:'Shopify', category:'E-commerce platform', tests:[/cdn\.shopify\.com/i,/myshopify\.com/i,/Shopify\.theme/i,/shopify-section/i,/shopify-payment-button/i]},
    {name:'Blogger', category:'Publishing platform', tests:[/blogger\.com/i,/blogspot\.[a-z.]+/i,/blogger_template/i,/name=["']generator["'][^>]*blogger/i]},
    {name:'Wix', category:'Website platform', tests:[/static\.wixstatic\.com/i,/wixsite\.com/i,/wix-code-sdk/i,/wix\.com/i]},
    {name:'Squarespace', category:'Website platform', tests:[/static\.squarespace\.com/i,/squarespace-cdn\.com/i,/squarespace/i]},
    {name:'Webflow', category:'Website platform', tests:[/webflow\.js/i,/website-files\.com/i,/data-wf-page/i,/webflow\.com/i]},
    {name:'Drupal', category:'CMS', tests:[/sites\/default\/files/i,/drupalSettings/i,/drupal\.js/i,/content="Drupal/i]},
    {name:'Joomla', category:'CMS', tests:[/\/media\/system\/js\//i,/option=com_/i,/content="Joomla/i,/joomla/i]},
    {name:'Magento / Adobe Commerce', category:'E-commerce platform', tests:[/Magento_Ui/i,/static\/frontend\//i,/mage\/cookies/i,/Magento/i]},
    {name:'Ghost', category:'Publishing platform', tests:[/ghost\/api/i,/content\/themes\//i,/ghost\.org/i]},
    {name:'PrestaShop', category:'E-commerce platform', tests:[/prestashop/i,/\/themes\/[^"']+\/assets/i,/prestashop\.com/i]}
  ];
  const detect = (source, pageUrl, headers = {}) => {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    const evidenceText = [source, ...[...doc.scripts].map(x => x.src), ...[...doc.querySelectorAll('link[rel="stylesheet"]')].map(x => x.href), ...[...doc.querySelectorAll('[class],[id]')].slice(0,300).flatMap(x => [x.className, x.id])].join('\n');
    const found = [];
    const add = (name, category, evidence, confidence='High') => { if (!found.some(x=>x.name===name)) found.push({name,category,evidence,confidence}); };
    const generator = doc.querySelector('meta[name="generator" i]')?.content || '';
    if (generator) {
      const g = generator.toLowerCase();
      const match = patterns.find(p => g.includes(p.name.toLowerCase().split(' / ')[0]));
      if (match) add(match.name, match.category, `Generator metadata: ${generator}`, 'High');
    }
    patterns.forEach(p => { const matches=p.tests.filter(rx=>rx.test(evidenceText)); if(matches.length) add(p.name,p.category,`Matched ${matches.length} recognizable source fingerprint(s): ${matches.map(x=>x.source).join(', ')}`,'High'); });
    const scriptRefs = [...doc.scripts].map(x=>x.src).filter(Boolean);
    const cssRefs = [...doc.querySelectorAll('link[rel="stylesheet"]')].map(x=>x.href).filter(Boolean);
    const has = rx => rx.test(evidenceText);
    if (has(/\/_next\/static\//i) || doc.getElementById('__NEXT_DATA__')) add('Next.js','JavaScript framework','Detected Next.js asset path or __NEXT_DATA__ payload.');
    else if (has(/next\/dist|nextjs/i)) add('Next.js','JavaScript framework','Next.js-related script or source marker found.','Medium');
    if (has(/react-dom|react\.production|react\.development/i) || doc.querySelector('[data-reactroot], [data-reactid]')) add('React','JavaScript library','React runtime or DOM marker found.');
    if (has(/vue\.runtime|vue\.global|vue\.min\.js/i) || doc.querySelector('[data-v-app]') || window.__VUE__) add('Vue.js','JavaScript framework','Vue runtime or application marker found.');
    if (doc.querySelector('[ng-version]') || has(/angular(?:\.min)?\.js|@angular\/core/i)) add('Angular','JavaScript framework','Angular runtime or ng-version marker found.');
    if (has(/svelte/i) || doc.querySelector('[class*="svelte-"]')) add('Svelte','JavaScript framework','Svelte runtime or compiled component marker found.','Medium');
    if (has(/jquery(?:\.min)?\.js|jquery-core/i)) add('jQuery','JavaScript library','jQuery script reference found.');
    if (has(/bootstrap(?:\.bundle)?(?:\.min)?\.css|bootstrap\.min\.js/i)) add('Bootstrap','CSS / UI framework','Bootstrap stylesheet or script reference found.');
    if (has(/tailwindcss|tailwind\.css/i) || doc.querySelector('[class*="sm:"], [class*="md:"], [class*="lg:"]')) add('Tailwind CSS','CSS framework','Tailwind stylesheet/runtime or utility-class pattern found.','Medium');
    if (has(/bulma(?:\.min)?\.css/i)) add('Bulma','CSS framework','Bulma stylesheet reference found.');
    if (has(/foundation(?:\.min)?\.css/i)) add('Foundation','CSS framework','Foundation stylesheet reference found.');
    if (has(/material-ui|@mui\/|mui\.com/i)) add('Material UI / MUI','UI component library','MUI package or asset fingerprint found.');
    if (has(/\.scss(?:\?|$)|sass/i)) add('Sass-related assets','CSS tooling','Sass-related source or asset reference found.','Low');
    const platform = found.find(x => /CMS|platform|commerce|publishing/i.test(x.category));
    const platformNames = found.filter(x => /CMS|platform|commerce|publishing/i.test(x.category)).map(x=>x.name);
    const frameworkNames = found.filter(x => /framework|library|UI component/i.test(x.category)).map(x=>x.name);
    const serverEvidence = [];
    const xPowered = headers['x-powered-by'] || headers['X-Powered-By'];
    const server = headers.server || headers.Server;
    if (xPowered) serverEvidence.push(`X-Powered-By response header: ${xPowered}`);
    if (server) serverEvidence.push(`Server response header: ${server}`);
    if (/php/i.test(xPowered||'') || /\.php(?:\?|$)/i.test(evidenceText)) add('PHP','Server-side language',xPowered ? `Response header: ${xPowered}` : 'A public .php endpoint reference was found; this does not identify the PHP version or application framework.','Medium');
    if (/express/i.test(xPowered||'')) add('Express','Server framework',`Response header: ${xPowered}`,'High');
    const classification = platformNames.length ? platformNames.join(', ') : 'No recognizable platform fingerprint';
    const platformStatus = platformNames.length ? 'Platform fingerprint detected' : 'Platform not identified';
    const title = doc.title || new URL(pageUrl || 'https://source.local').hostname;
    return {title, pageUrl, platformStatus, classification, technologies:found, platformNames, frameworkNames, serverEvidence, scripts:scriptRefs, stylesheets:cssRefs, generator, sourceBytes:new Blob([source]).size, sourceKind:pageUrl?'Fetched page HTML':'User-supplied HTML source', note:platformNames.length ? 'Platform identification is based on visible fingerprints; hidden or customized implementations may not be exposed.' : 'No known CMS/platform fingerprint was found. This does not prove the website is custom-built; it may use an uncommon or hidden platform.'};
  };
  const render = (report, target) => {
    const badge = (label, color='cyan') => `<span class="inline-flex rounded-lg border px-2 py-1 text-[10px] font-mono border-${color}-400/20 bg-${color}-400/5 text-${color}-200">${esc(label)}</span>`;
    const techRows = report.technologies.length ? report.technologies.map(t=>`<div class="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3"><div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-sm text-white">${esc(t.name)}</strong>${badge(t.confidence+' confidence',t.confidence==='High'?'emerald':'amber')}</div><div class="text-[10px] text-cyan-300 mt-1">${esc(t.category)}</div><p class="text-xs text-slate-400 mt-2 break-words">${esc(t.evidence)}</p></div>`).join('') : '<p class="text-sm text-slate-400">No recognizable technology fingerprints were found in the supplied source.</p>';
    target.innerHTML = `<section class="space-y-4"><header class="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4"><div class="text-[10px] font-mono tracking-widest text-cyan-300">AUTOCYBER · TECHNOLOGY INTELLIGENCE</div><h4 class="text-xl font-bold text-white mt-1">Website Technology Stack Report</h4><p class="text-xs text-slate-400 mt-1 break-all">${esc(report.pageUrl || 'Pasted / uploaded HTML source')}</p><div class="mt-3 text-sm font-semibold text-white">${esc(report.platformStatus)}: ${esc(report.classification)}</div><p class="text-xs text-slate-400 mt-2">${esc(report.note)}</p></header><div class="grid grid-cols-1 sm:grid-cols-3 gap-2"><div class="rounded-xl bg-slate-900/70 border border-slate-700 p-3"><div class="text-[10px] text-slate-500">PLATFORM SIGNALS</div><div class="text-lg font-bold text-white">${report.platformNames.length}</div></div><div class="rounded-xl bg-slate-900/70 border border-slate-700 p-3"><div class="text-[10px] text-slate-500">TECHNOLOGIES</div><div class="text-lg font-bold text-white">${report.technologies.length}</div></div><div class="rounded-xl bg-slate-900/70 border border-slate-700 p-3"><div class="text-[10px] text-slate-500">SOURCE SIZE</div><div class="text-lg font-bold text-white">${(report.sourceBytes/1024).toFixed(1)} KB</div></div></div><div><h5 class="text-sm font-bold text-white mb-2">Detected technologies and evidence</h5><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${techRows}</div></div><div class="rounded-xl border border-slate-700 bg-slate-900/50 p-3"><h5 class="text-sm font-bold text-white">Inspection details</h5><p class="text-xs text-slate-400 mt-2">Page title: ${esc(report.title)}</p><p class="text-xs text-slate-400 mt-1">Generator metadata: ${esc(report.generator || 'Not exposed')}</p><p class="text-xs text-slate-400 mt-1">JavaScript files: ${report.scripts.length} · Stylesheets: ${report.stylesheets.length}</p><p class="text-xs text-slate-400 mt-1">Server-side evidence: ${esc(report.serverEvidence.join(' | ') || 'Not exposed to browser inspection')}</p></div><div class="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">Browser-only scope: this report identifies public fingerprints in accessible HTML and resource references. It cannot reliably reveal hidden server frameworks, exact server software versions, private dependencies, or prove that a site is custom-built. CORS-blocked pages require pasted or uploaded HTML.</div><div class="flex flex-wrap gap-2"><button type="button" class="web-tool-secondary ac-gradient-stroke-white-hover" data-tech-export="json"><i class="fa-solid fa-file-code mr-1.5"></i>Download JSON</button><button type="button" class="web-tool-secondary ac-gradient-stroke-white-hover" data-tech-export="txt"><i class="fa-solid fa-file-lines mr-1.5"></i>Download TXT</button></div></section>`;
    target.querySelectorAll('[data-tech-export]').forEach(button=>button.addEventListener('click',()=>{const kind=button.dataset.techExport;const body=kind==='json'?JSON.stringify(report,null,2):[`AutoCyber Website Technology Stack Report`,`URL: ${report.pageUrl||'Pasted HTML'}`,`Platform: ${report.classification}`,``,...report.technologies.map(t=>`${t.name} (${t.category}, ${t.confidence})\n${t.evidence}`),``,report.note].join('\n');const blob=new Blob([body],{type:kind==='json'?'application/json':'text/plain'});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`autocyber-technology-stack-report.${kind}`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);}));
  };
  const showError = (target, message) => { target.innerHTML=`<div class="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">${esc(message)}</div>`; };
  window.AutoCyberTechnologyStackInspector = {
    async run(input, button, target) {
      const raw=input.value.trim(); if(!raw){showError(target,'Enter a website URL first.');input.focus();return;}
      let url;try{url=new URL(raw);if(!['http:','https:'].includes(url.protocol))throw 0;}catch{showError(target,'Enter a valid HTTP or HTTPS URL.');input.focus();return;}
      const old=button.innerHTML;button.disabled=true;button.innerHTML='<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i>Inspecting…';target.innerHTML='<div class="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm text-cyan-200">Fetching public HTML and checking platform and technology fingerprints…</div>';
      try{const response=await fetch(url.href,{method:'GET',mode:'cors',credentials:'omit',redirect:'follow',cache:'no-store'});if(!response.ok)throw new Error(`The server returned HTTP ${response.status}.`);const type=response.headers.get('content-type')||'';if(type&&!/html|xhtml/i.test(type))throw new Error(`The URL returned ${type}, not an HTML document.`);const source=await response.text();if(!source.trim())throw new Error('The server returned an empty HTML response.');if(source.length>5*1024*1024)throw new Error('The HTML response exceeds the 5 MB inspection limit.');const headers={};['server','x-powered-by'].forEach(k=>{const v=response.headers.get(k);if(v)headers[k]=v;});const report=detect(source,response.url||url.href,headers);render(report,target);window.AutoCyberPromptContext={title:'Website Technology Stack Inspector',summary:`Website: ${report.pageUrl}\nPlatform: ${report.classification}\nDetected technologies:\n${report.technologies.map(t=>`- ${t.name} (${t.category}; ${t.confidence} confidence): ${t.evidence}`).join('\n')}\nLimitations: ${report.note}`};}
      catch(error){showError(target,`${error instanceof TypeError?'The browser could not read this page because CORS, authentication, network or server policy may block access. This is not proof the website is down. Open the source input below and paste or upload the page HTML.':error.message} Backend-assisted inspection can improve cross-origin coverage in a later stage.`);const fallback=document.getElementById('web-tool-source-fallback');if(fallback){fallback.classList.remove('hidden');fallback.open=true;}}
      finally{button.disabled=false;button.innerHTML=old;}
    },
    runSource(source,target){if(!source.trim()){showError(target,'Paste or upload HTML source before inspecting.');return;}try{const report=detect(source,'');render(report,target);window.AutoCyberPromptContext={title:'Website Technology Stack Inspector',summary:`Platform: ${report.classification}\n${report.technologies.map(t=>`- ${t.name}: ${t.evidence}`).join('\n')}\n${report.note}`};}catch(error){showError(target,`Inspection failed: ${error.message}`);}}
  };
})();


