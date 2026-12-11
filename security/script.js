(() => {
  const app = document.getElementById('app');
  (()=>{const b=document.getElementById('suiteMenuButton'),d=document.getElementById('suiteMainDrawer'),o=document.getElementById('suiteDrawerBackdrop'),c=document.getElementById('suiteDrawerClose');if(!b||!d||!o)return;const close=()=>{d.classList.remove('is-open');document.body.classList.remove('suite-menu-open');b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Open main menu');b.innerHTML='<i class="fa-solid fa-bars" aria-hidden="true"></i>';};b.setAttribute('aria-controls','suiteMainDrawer');b.addEventListener('click',()=>{const open=!d.classList.contains('is-open');d.classList.toggle('is-open',open);document.body.classList.toggle('suite-menu-open',open);b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Close main menu':'Open main menu');b.innerHTML=`<i class="fa-solid ${open?'fa-xmark':'fa-bars'}" aria-hidden="true"></i>`;});o.addEventListener('click',close);c?.addEventListener('click',close);d.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});})();
    const toggle = document.getElementById('sidebarToggle');
  toggle.addEventListener('click', () => {
    const collapsed = app.classList.toggle('sidebar-collapsed');
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    toggle.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  });
})();

/* ==========================================================
   AutoCyber responsive navigation interaction
   ========================================================== */
/* AutoCyber global responsive menu bridge:
   The global header button delegates to the existing page drawer controller. */
document.addEventListener('DOMContentLoaded', function () {
  const globalMenu = document.getElementById('acGlobalMenu');
  if (!globalMenu) return;
  globalMenu.addEventListener('click', function () {
    const legacyMenu = document.getElementById('suiteMenuButton') || document.getElementById('acMobileMenu');
    if (legacyMenu) legacyMenu.click();
  });
});
