/**
 * AutoCyber Broken Link Checker
 * Browser-native, evidence-based single-page link extraction and destination verification.
 * CORS/network failures are unverified, never confirmed broken.
 */
(() => {
  'use strict';
  const MAX_LINKS = 150, CONCURRENCY = 5, $ = id => document.getElementById(id);

  function targetUrl(raw) {
    let url;
    try { url = new URL(raw.trim()); } catch { throw new Error('Enter a complete URL beginning with https:// or http://.'); }
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only HTTP and HTTPS page URLs can be scanned.');
    url.hash = '';
    return url;
  }
  function extract(html, pageUrl) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const origin = new URL(pageUrl).origin, seen = new Set(), out = [];
    for (const a of doc.querySelectorAll('a[href],area[href]')) {
      const raw = (a.getAttribute('href') || '').trim();
      if (!raw || /^(javascript|mailto|tel|sms|data):/i.test(raw)) continue;
      let u;
      try { u = new URL(raw, pageUrl); } catch {
        out.push({url:raw,text:(a.textContent||'').trim(),source:pageUrl,kind:'invalid',status:'INVALID URL',result:'broken',reason:'Malformed link destination.'});
        continue;
      }
      if (!['http:','https:'].includes(u.protocol)) continue;
      u.hash = '';
      if (seen.has(u.href)) continue;
      seen.add(u.href);
      out.push({url:u.href,text:(a.textContent||a.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,180),source:pageUrl,kind:u.origin===origin?'internal':'external',status:'PENDING',result:'pending',reason:''});
      if (out.length >= MAX_LINKS) break;
    }
    return out;
  }
  async function request(url, signal) {
    try {
      let r = await fetch(url,{method:'HEAD',mode:'cors',credentials:'omit',redirect:'follow',cache:'no-store',signal});
      if (r.status===405 || r.status===501) r = await fetch(url,{method:'GET',mode:'cors',credentials:'omit',redirect:'follow',cache:'no-store',signal});
      return {status:r.status,statusText:r.statusText,finalUrl:r.url||url};
    } catch(e) {
      return {result:'unverified',status:e.name==='AbortError'?'TIMEOUT':'UNVERIFIED',reason:e.name==='AbortError'?'Request timed out.':'Browser could not read the response (CORS, network or server policy).'};
    }
  }
  async function verify(item) {
    if (item.result==='broken') return item;
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),12000);
    try {
      const r=await request(item.url,controller.signal);
      if (r.result==='unverified') return {...item,...r};
      const s=r.status, label=`${s} ${r.statusText}`.trim();
      if (s===401||s===403||s===429) return {...item,status:label,result:'unverified',reason:'Authentication, access policy or rate limiting prevents reliable classification.',finalUrl:r.finalUrl};
      if (s===404||s===410||(s>=400&&s<500)) return {...item,status:label,result:'broken',reason:'Destination returned an unsuccessful HTTP response.',finalUrl:r.finalUrl};
      if (s>=500) return {...item,status:label,result:'server-error',reason:'Destination returned a server error; review before treating it as permanently broken.',finalUrl:r.finalUrl};
      if (s>=200&&s<400) return {...item,status:label,result:'valid',reason:r.finalUrl!==item.url?`Redirected to ${r.finalUrl}`:'Successful HTTP response.',finalUrl:r.finalUrl};
      return {...item,status:label,result:'unverified',reason:'Response could not be classified confidently.'};
    } finally { clearTimeout(timer); }
  }
  async function limited(items, worker, progress) {
    let cursor=0,done=0; const results=new Array(items.length);
    async function loop(){while(true){const i=cursor++;if(i>=items.length)return;results[i]=await worker(items[i]);progress(++done,items.length);}}
    await Promise.all(Array.from({length:Math.min(CONCURRENCY,items.length)},loop)); return results;
  }
  function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function render(container,page,items,pageStatus) {
    container.replaceChildren();
    const count={total:items.length,valid:items.filter(x=>x.result==='valid').length,broken:items.filter(x=>x.result==='broken').length,unverified:items.filter(x=>x.result==='unverified').length,server:items.filter(x=>x.result==='server-error').length};
    const grid=node('div','grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4');
    [['Total links',count.total,'text-slate-100'],['Valid',count.valid,'text-emerald-300'],['Broken',count.broken,'text-rose-300'],['Unverified',count.unverified,'text-amber-300'],['Server errors',count.server,'text-orange-300']].forEach(([l,v,c])=>{const card=node('div','rounded-xl border border-indigo-500/15 bg-slate-900/65 p-3');card.append(node('div','text-[10px] text-slate-400',l),node('div',`text-2xl font-bold mt-1 ${c}`,String(v)));grid.append(card);});
    container.append(grid);
    const info=node('div','rounded-xl border border-indigo-500/15 bg-slate-900/50 p-3 mb-4 text-xs text-slate-300');
    info.append(node('div','font-semibold text-white mb-1','Scan scope: submitted page only'),node('div','break-all',`Page: ${page}`),node('div','mt-1',`Page response: ${pageStatus}. ${count.total} unique HTTP/HTTPS links extracted. This browser-only version does not crawl the entire website.`));
    container.append(info);
    const bar=node('div','flex flex-wrap gap-2 mb-3');
    const filter=node('select','rounded-lg border border-indigo-500/25 bg-slate-950 px-3 py-2 text-xs text-slate-200');
    [['all','All links'],['broken','Broken only'],['valid','Valid only'],['unverified','Unverified only'],['server-error','Server errors']].forEach(([v,t])=>{const o=node('option','',t);o.value=v;filter.append(o);});
    const copy=node('button','web-tool-secondary','Copy broken URLs');copy.type='button';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(items.filter(x=>x.result==='broken').map(x=>x.url).join('\n'));copy.textContent='Copied';}catch{copy.textContent='Copy unavailable';}});
    bar.append(filter,copy);container.append(bar);
    const list=node('div','space-y-2');container.append(list);
    function draw(){list.replaceChildren();const chosen=items.filter(x=>filter.value==='all'||x.result===filter.value);if(!chosen.length){list.append(node('div','rounded-lg border border-indigo-500/15 bg-slate-900/40 p-4 text-sm text-slate-400','No links in this category.'));return;}
      chosen.forEach(x=>{const tone=x.result==='broken'?'rose':x.result==='valid'?'emerald':x.result==='server-error'?'orange':'amber';const row=node('article',`rounded-lg border border-${tone}-500/25 bg-slate-950/60 p-3`);row.append(node('div','text-[10px] font-semibold uppercase tracking-wider text-'+(tone==='rose'?'rose':tone==='emerald'?'emerald':tone==='orange'?'orange':'amber')+'-300',x.result==='server-error'?'Server error · review':x.result));const a=node('a','block mt-2 text-xs text-cyan-300 break-all underline',x.url);a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';row.append(a,node('p','mt-1 text-[11px] text-slate-400',`HTTP: ${x.status} · ${x.kind}`),node('p','mt-1 text-[11px] text-slate-400',`Link text: ${x.text||'(no text label)'}`),node('p','mt-1 text-[11px] text-slate-500',`Found on: ${x.source}`),node('p','mt-1 text-[11px] text-slate-400',x.reason));if(x.finalUrl&&x.finalUrl!==x.url)row.append(node('p','mt-1 text-[11px] text-slate-500',`Final destination: ${x.finalUrl}`));list.append(row);});
    }
    filter.addEventListener('change',draw);draw();
  }
  async function run(input,button,container){
    let page;try{page=targetUrl(input.value);}catch(e){container.replaceChildren(node('div','rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200',e.message));input.focus();return;}
    const old=button.innerHTML;button.disabled=true;button.innerHTML='<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i>Scanning links…';
    container.replaceChildren(node('div','rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-sm text-cyan-200','Fetching page HTML and extracting links…'));
    try{
      const response=await fetch(page.href,{method:'GET',mode:'cors',credentials:'omit',redirect:'follow',cache:'no-store'});
      if(!response.ok)throw new Error(`Page returned HTTP ${response.status} ${response.statusText}.`);
      const type=response.headers.get('content-type')||'';if(type&&!/html|xhtml/i.test(type))throw new Error(`URL returned ${type}, not HTML.`);
      const html=await response.text();if(!html.trim())throw new Error('Page returned an empty response.');if(html.length>5*1024*1024)throw new Error('Page exceeds the 5 MB browser analysis limit.');
      const finalPage=response.url||page.href,links=extract(html,finalPage);
      if(!links.length){render(container,finalPage,[],`${response.status} ${response.statusText}`.trim());container.append(node('p','text-sm text-slate-400 mt-2','No HTTP/HTTPS anchor links were found in the accessible page HTML.'));return;}
      container.replaceChildren(node('div','rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 text-sm text-cyan-200',`Found ${links.length} unique links. Verifying destinations…`));
      const checked=await limited(links,verify,(done,total)=>{if(container.firstElementChild)container.firstElementChild.textContent=`Verifying destinations: ${done}/${total} completed…`;});
      render(container,finalPage,checked,`${response.status} ${response.statusText}`.trim());
      const broken = checked.filter(x=>x.result==='broken');
      const unverified = checked.filter(x=>x.result==='unverified');
      const serverErrors = checked.filter(x=>x.result==='server-error');
      const summary = [
        `Broken Link Checker findings for ${finalPage}`,
        `Links found: ${checked.length}`,
        `Confirmed broken: ${broken.length}`,
        `Valid: ${checked.filter(x=>x.result==='valid').length}`,
        `Unverified: ${unverified.length}`,
        `Server errors requiring review: ${serverErrors.length}`,
        'Confirmed broken URLs:',
        ...(broken.map(x=>`- ${x.url} | HTTP ${x.status} | Source: ${x.source} | Link text: ${x.text || '(no text label)'}`)),
        'Unverified URLs:',
        ...(unverified.map(x=>`- ${x.url} | ${x.status} | ${x.reason}`)),
        'Server errors:',
        ...(serverErrors.map(x=>`- ${x.url} | ${x.status} | ${x.reason}`)),
        'Scope: one submitted page only. Browser CORS restrictions can prevent verification.'
      ].join('\\n');
      window.AutoCyberPromptContext = { title: 'Broken Link Checker', summary };
    }catch(e){const msg=e instanceof TypeError?'Browser could not read the page. CORS, authentication, network or server policy may be responsible. This is not proof the website is down. A backend crawler will be needed for comprehensive cross-origin crawling.':e.message;container.replaceChildren(node('div','rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200',msg));}
    finally{button.disabled=false;button.innerHTML=old;}
  }
  window.AutoCyberBrokenLinkChecker={run};
})();
