(() => {
  const app = document.getElementById('app');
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
    const toggle = document.getElementById('sidebarToggle');
  toggle?.addEventListener('click', () => {
    const collapsed = app?.classList.toggle('sidebar-collapsed') ?? false;
    document.body.classList.toggle('suite-local-sidebar-collapsed', collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    toggle.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  });
})();

