/*
 * Text & SEO Toolkit
 * Client-side controller. Text processing stays in the browser.
 */
(() => {
  (() => {
    const drawer = document.getElementById('suiteMainDrawer');
    const backdrop = document.getElementById('suiteDrawerBackdrop');
    const closeButton = document.getElementById('suiteDrawerClose');
    const triggers = [
      document.getElementById('suiteMenuButton'),
      document.getElementById('acGlobalMenu')
    ].filter(Boolean);
    if (!drawer || !backdrop || !triggers.length) return;

    const setOpen = (open) => {
      drawer.classList.toggle('is-open', open);
      document.body.classList.toggle('suite-menu-open', open);
      triggers.forEach((trigger) => {
        trigger.setAttribute('aria-expanded', String(open));
        const label = open ? 'Close main sections' : 'Open main sections';
        trigger.setAttribute('aria-label', label);
        if (trigger.id === 'acGlobalMenu') {
          trigger.innerHTML = `<i class="fa-solid ${open ? 'fa-xmark' : 'fa-bars'}" aria-hidden="true"></i>`;
        }
      });
    };

    triggers.forEach((trigger) => trigger.addEventListener('click', () => {
      setOpen(!drawer.classList.contains('is-open'));
    }));
    backdrop.addEventListener('click', () => setOpen(false));
    closeButton?.addEventListener('click', () => setOpen(false));
    drawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });
  })();

  // Close the global section drawer after a navigation selection.
  function closeDrawer(){
    const drawer=document.getElementById('suiteMainDrawer');
    const triggers=[document.getElementById('suiteMenuButton'),document.getElementById('acGlobalMenu')].filter(Boolean);
    drawer?.classList.remove('is-open');
    document.body.classList.remove('suite-menu-open');
    triggers.forEach(trigger=>{
      trigger.setAttribute('aria-expanded','false');
      trigger.setAttribute('aria-label','Open main sections');
      if(trigger.id==='acGlobalMenu') trigger.innerHTML='<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });
  }

  // Tool registry: names, icons and headings used by both navigation menus.
  const tools = [
    {id:'characters',name:'Character Counter',icon:'fa-solid fa-arrow-down-a-z',subtitle:'Measure your text instantly, down to every space and line break.'},
    {id:'words',name:'Word Counter',icon:'fa-solid fa-file-lines',subtitle:'Understand the length and structure of your writing.'},
    {id:'case',name:'Text Case Converter',icon:'fa-solid fa-font',subtitle:'Switch between common capitalization styles in seconds.'},
    {id:'url',name:'URL Encoder / Decoder',icon:'fa-solid fa-link',subtitle:'Encode or decode text for safe use in URL components.'},
    {id:'meta',name:'Meta Tag Checker',icon:'fa-solid fa-magnifying-glass',subtitle:'Check the length of your SEO title and meta description.'},
    {id:'hashtags',name:'Hashtag Counter',icon:'fa-solid fa-hashtag',subtitle:'Extract, count and review hashtags in social content.'},
    {id:'formatter',name:'Text Formatter',icon:'fa-solid fa-align-left',subtitle:'Clean up spacing and line breaks in your text.'}
  ];
  // DOM helper: retrieve an element by its unique HTML id.
  const $ = id => document.getElementById(id);
  // Build matching navigation links for desktop and mobile layouts.
  function navMarkup(){return `<button class="nav-btn active" data-tool="overview"><i class="fa-solid fa-layer-group nav-icon" aria-hidden="true"></i><span>Overview</span></button>`+tools.map(t=>`<button class="nav-btn" data-tool="${t.id}"><i class="${t.icon} nav-icon" aria-hidden="true"></i><span>${t.name}</span></button>`).join('');}
  $('sideNav').innerHTML = navMarkup(); $('mobileNav').innerHTML = navMarkup();

  // SIDEBAR COLLAPSE: switch between the full navigation and compact icon rail.
  const sidebarToggle = $('sidebarToggle');
  sidebarToggle.addEventListener('click', () => {
    const collapsed = $('app').classList.toggle('sidebar-collapsed');
    sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
    sidebarToggle.setAttribute('aria-label', collapsed ? 'Expand navigation' : 'Collapse navigation');
    sidebarToggle.title = collapsed ? 'Expand navigation' : 'Collapse navigation';
    
  });
  // Activate one tool panel and synchronize the navigation state.
  function showTool(id){
    const valid = id === 'overview' || tools.some(t=>t.id===id);
    if(!valid) id='overview';
    document.querySelectorAll('.tool-panel').forEach(p=>p.classList.toggle('active',p.id===id));
    document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tool===id));
    const tool=tools.find(t=>t.id===id);
    $('pageTitle').textContent = tool ? tool.name : 'Text & SEO Toolkit';
    $('pageSubtitle').textContent = tool ? tool.subtitle : 'A collection of practical browser-based utilities for text analysis, content formatting, URL preparation, and essential on-page SEO checks.';
    if (history.replaceState) history.replaceState(null,'',id==='overview'?'#overview':'#'+id);
    window.scrollTo({top:0,behavior:'smooth'});
  }
  document.querySelectorAll('.nav-btn, .overview-tool-card').forEach(b=>b.addEventListener('click',()=>{showTool(b.dataset.tool);closeDrawer();}));
  showTool((location.hash||'').slice(1) || 'overview');
  // Shared helpers for Unicode character counts and live input listeners.
  const countChars = s => Array.from(s).length;
  const bindInput = (id,fn) => $(id).addEventListener('input',fn);
  // CHARACTER COUNTER: refresh character totals whenever the text changes.
  function updateChars(){
    const s=$('charText').value, chars=Array.from(s), nonspace=chars.filter(c=>!/\s/u.test(c));
    $('charAll').textContent=countChars(s).toLocaleString();
    $('charNoSpace').textContent=countChars(s.replace(/\s/gu,'')).toLocaleString();
    $('charLetters').textContent=countChars(s.replace(/[^\p{L}\p{N}]/gu,'')).toLocaleString();
    $('charSpaces').textContent=(chars.length-nonspace.length).toLocaleString();
  }
  // WORD COUNTER: estimate words, sentences, paragraphs and reading time.
  function updateWords(){
    const s=$('wordText').value, trimmed=s.trim();
    const words=trimmed?trimmed.split(/\s+/u).length:0;
    const sentences=(s.match(/[.!?]+(?=\s|$)/gu)||[]).length;
    const paragraphs=s.split(/\n\s*\n/u).filter(p=>p.trim()).length;
    $('wordCount').textContent=words.toLocaleString(); $('sentenceCount').textContent=sentences.toLocaleString();
    $('paragraphCount').textContent=paragraphs.toLocaleString(); $('readingTime').textContent=words?`${Math.max(1,Math.ceil(words/200))} min`:'0 min';
    $('wordChars').textContent=countChars(s).toLocaleString(); $('wordCharsNo').textContent=countChars(s.replace(/\s/gu,'')).toLocaleString();
  }
  // CASE CONVERTER: capitalization transformations used by the case buttons.
  function titleCase(s){return s.toLocaleLowerCase().replace(/(^|[\s"'([{—–-])([\p{L}\p{N}])/gu,(_,a,b)=>a+b.toLocaleUpperCase());}
  function sentenceCase(s){return s.toLocaleLowerCase().replace(/(^\s*|[.!?]\s+)([\p{L}])/gu,(_,a,b)=>a+b.toLocaleUpperCase());}
  // META TAG CHECKER: calculate lengths and refresh guidance messages.
  function updateMeta(){
    const t=$('metaTitle').value,d=$('metaDescription').value;
    $('titleLength').textContent=`${countChars(t)} characters`; $('descriptionLength').textContent=`${countChars(d)} characters`;
    status($('titleStatus'),countChars(t),30,60,'Suggested working range: 30–60 characters.');
    status($('descriptionStatus'),countChars(d),120,160,'Suggested working range: 120–160 characters.');
  }
  // Shared SEO status helper: compare a length with its suggested range.
  function status(el,n,min,max,base){
    if(!n){el.className='notice';el.textContent=base;}
    else if(n<min){el.className='notice warn';el.textContent=`A little short. ${base}`;}
    else if(n>max){el.className='notice warn';el.textContent=`Longer than the suggested range. ${base}`}
    else{el.className='notice good';el.textContent='Within the suggested working range.'}
  }
  // HASHTAG COUNTER: extract tags, count occurrences and list unique tags.
  function updateHashtags(){
    const s=$('hashtagText').value, matches=s.match(/#[\p{L}\p{N}_]+/gu)||[];
    const unique=[...new Set(matches.map(x=>x.toLocaleLowerCase()))];
    $('hashtagCount').textContent=unique.length.toLocaleString(); $('hashtagOccurrences').textContent=matches.length.toLocaleString(); $('hashtagUnique').textContent=unique.length.toLocaleString();
    $('hashtagList').innerHTML=unique.length?unique.map(x=>`<span class="tag">${escapeHtml(x)}</span>`).join(''):'<span class="hint">No hashtags detected yet.</span>';
    $('copyHashtags').disabled=!matches.length; $('copyHashtags').dataset.value=unique.join(' ');
  }
  // Escape extracted text before inserting it into the hashtag results area.
  function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  // LIVE INPUT EVENTS: refresh counters and SEO checks as users type.
  ['charText'].forEach(id=>bindInput(id,updateChars)); bindInput('wordText',updateWords);
  ['metaTitle','metaDescription'].forEach(id=>bindInput(id,updateMeta)); bindInput('hashtagText',updateHashtags);
  // TEXT CASE CONVERTER: apply the selected transformation to the input.
  // CASE CONVERTER EVENTS: apply the chosen capitalization transformation.
  document.querySelectorAll('[data-case]').forEach(b=>b.addEventListener('click',()=>{
    const el=$('caseText'),s=el.value; if(!s)return;
    const fn={upper:x=>x.toLocaleUpperCase(),lower:x=>x.toLocaleLowerCase(),title:titleCase,sentence:sentenceCase,capitalize:x=>x.toLocaleLowerCase().replace(/(^|[\s])([\p{L}])/gu,(_,a,b)=>a+b.toLocaleUpperCase())}[b.dataset.case];
    el.value=fn(s); $('caseNotice').textContent=`Applied ${b.textContent.toLowerCase()} conversion.`; el.dispatchEvent(new Event('input'));
  }));
  // URL ENCODER/DECODER: process URL components and report invalid input.
  // URL TOOL EVENTS: encode and decode URL component values.
  $('encodeBtn').addEventListener('click',()=>{try{$('urlOutput').textContent=encodeURIComponent($('urlInput').value);$('urlNotice').className='notice good';$('urlNotice').textContent='Text encoded successfully.'}catch(e){urlError(e)}});
  $('decodeBtn').addEventListener('click',()=>{try{$('urlOutput').textContent=decodeURIComponent($('urlInput').value);$('urlNotice').className='notice good';$('urlNotice').textContent='Text decoded successfully.'}catch(e){$('urlNotice').className='notice bad';$('urlNotice').textContent='Invalid encoded input. Check the percent-encoding and try again.'}});
  $('urlClear').addEventListener('click',()=>{$('urlInput').value='';$('urlOutput').textContent='Your result will appear here.';$('urlNotice').className='notice';$('urlNotice').textContent='Uses encodeURIComponent / decodeURIComponent for URL components.'});
  $('urlCopy').addEventListener('click',()=>copyText($('urlOutput').textContent));
  $('copyHashtags').addEventListener('click',()=>copyText($('copyHashtags').dataset.value||''));
  // TEXT FORMATTER: apply individual cleanup operations to the text area.
  // FORMATTER EVENTS: apply selected cleanup operations to the text area.
  $('trimLines').addEventListener('click',()=>format(s=>s.split(/\r?\n/u).map(x=>x.trim()).join('\n'),'Trimmed whitespace at the beginning and end of each line.'));
  $('removeExtra').addEventListener('click',()=>format(s=>s.replace(/[ \t]{2,}/gu,' ').trim(),'Removed repeated spaces and tabs.'));
  $('singleLines').addEventListener('click',()=>format(s=>s.replace(/\r\n?/gu,'\n').replace(/\n{3,}/gu,'\n\n'),'Normalized line endings and reduced 3+ consecutive line breaks to 2.'));
  $('removeBlank').addEventListener('click',()=>format(s=>s.split(/\r?\n/u).filter(x=>x.trim()).join('\n'),'Removed blank lines.'));
  $('formatCopy').addEventListener('click',()=>copyText($('formatText').value));
  // Shared formatter wrapper: update text and show a completion message.
  function format(fn,msg){$('formatText').value=fn($('formatText').value);$('formatNotice').className='notice good';$('formatNotice').textContent=msg;}
  // Clipboard helper with a fallback for browsers without Clipboard API access.
  async function copyText(text){
    try{await navigator.clipboard.writeText(text);announce('Copied to clipboard.');}
    catch(e){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');announce('Copied to clipboard.')}catch(_){announce('Copy was blocked by your browser. Select and copy the text manually.')}ta.remove();}
  }
  // Display short feedback messages for copy actions and interactions.
  function announce(msg){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';el.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#20283a;color:white;padding:10px 16px;border-radius:10px;font-size:12px;z-index:20;box-shadow:0 8px 25px #0002';document.body.appendChild(el)}el.textContent=msg;el.style.display='block';clearTimeout(window.__toastTimer);window.__toastTimer=setTimeout(()=>el.style.display='none',2200);}
  // SHARED ACTIONS: copy current text or clear a tool's input field.
  document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>copyText($(b.dataset.copy).value)));
  document.querySelectorAll('[data-clear]').forEach(b=>b.addEventListener('click',()=>{$(b.dataset.clear).value='';$(b.dataset.clear).dispatchEvent(new Event('input'));}));
  // Initialize live statistics when the page first loads.
  // INITIALIZATION: render the default statistics when the page loads.
  updateChars();updateWords();updateMeta();updateHashtags();
})();

/* Responsive Main Menu is controlled by the shared drawer handler above.
   Do not add a second click bridge: double toggles cancel the open state. */


/* V58 — Externalized page helper scripts previously embedded in index.html. */
/* V41 — Accessible collapsed-sidebar tooltips, shared across AutoCyber sections. */
(function(){
  const selectors = [
    '#site-sidebar .brand',
    '#site-sidebar .sidebar-collapse',
    '#site-sidebar .nav > a',
    '#site-sidebar .top-cta',
    '#toolkitSidebar .brand',
    '#toolkitSidebar .sidebar-collapse',
    '#toolkitSidebar .all-main-sections',
    '#toolkitSidebar .parent-nav-link',
    '#toolkitSidebar .nav-label',
    '#toolkitSidebar .nav .nav-btn',
    '#securitySidebar .brand',
    '#securitySidebar .sidebar-collapse',
    '#securitySidebar .all-main-sections',
    '#securitySidebar .nav-label',
    '#securitySidebar .nav .nav-btn',
    '#acSecuritySidebar .ac-brand',
    '#acSecuritySidebar .ac-sidebar-toggle',
    '#acSecuritySidebar .ac-sidebar-main-menu',
    '#acSecuritySidebar .ac-nav-label',
    '#acSecuritySidebar .ac-nav .ac-nav-link'
  ].join(',');
  const annotate = root => {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(selectors).forEach(el => {
      let label = (el.getAttribute('aria-label') || '').trim();
      if (!label) {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('i,svg,.nav-icon,.ac-nav-icon,.brand-icon,.ac-brand-mark').forEach(icon => icon.remove());
        label = (clone.textContent || '').replace(/\s+/g,' ').trim();
      }
      if (!label && (el.classList.contains('brand') || el.classList.contains('ac-brand'))) label = 'AutoCyber';
      if (el.classList.contains('sidebar-collapse') || el.classList.contains('ac-sidebar-toggle')) {
        label = el.getAttribute('aria-expanded') === 'false' ? 'Expand sidebar' : 'Collapse sidebar';
      }
      if (label) {
        el.setAttribute('data-tooltip', label);
        if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
      }
    });
  };
  const start = () => {
    annotate(document);
    ['#site-sidebar','#toolkitSidebar','#securitySidebar','#acSecuritySidebar'].forEach(sel => {
      const node=document.querySelector(sel);
      if(node) new MutationObserver(()=>annotate(node)).observe(node,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label','aria-expanded']});
    });
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();

/* V49 — Hover the AutoCyber cube itself to reveal its name. */
(function(){
  const cubeSelector = '.ac-global-mobile-header .ac-global-mark, .sidebar-brand-row .brand-icon';
  let tip = null;
  let activeCube = null;

  function getTip(){
    if(tip) return tip;
    tip=document.createElement('div');
    tip.className='ac-v49-logo-tooltip';
    tip.textContent='AutoCyber';
    tip.setAttribute('role','tooltip');
    tip.hidden=true;
    document.body.appendChild(tip);
    return tip;
  }
  function show(cube){
    if(!cube) return;
    const el=getTip();
    activeCube=cube;
    el.hidden=false;
    const r=cube.getBoundingClientRect();
    const tw=el.offsetWidth || 100;
    const left=Math.max(8,Math.min(r.left,window.innerWidth-tw-8));
    let top=r.bottom+8;
    if(top+el.offsetHeight>window.innerHeight-8) top=Math.max(8,r.top-el.offsetHeight-8);
    el.style.left=left+'px';
    el.style.top=top+'px';
  }
  function hide(){
    if(tip) tip.hidden=true;
    activeCube=null;
  }
  document.addEventListener('pointerover',function(e){
    const cube=e.target.closest(cubeSelector);
    if(cube && !cube.contains(e.relatedTarget)) show(cube);
  });
  document.addEventListener('pointerout',function(e){
    if(activeCube && activeCube.contains(e.target) && !activeCube.contains(e.relatedTarget)) hide();
  });
  document.addEventListener('focusin',function(e){
    const cube=e.target.closest(cubeSelector);
    if(cube) show(cube);
  });
  document.addEventListener('focusout',function(e){
    if(activeCube && activeCube.contains(e.target)) hide();
  });
  document.addEventListener('click',function(e){
    const cube=e.target.closest(cubeSelector);
    if(cube){ show(cube); }
    else if(activeCube) hide();
  });
  window.addEventListener('scroll',hide,true);
  window.addEventListener('resize',hide);
})();