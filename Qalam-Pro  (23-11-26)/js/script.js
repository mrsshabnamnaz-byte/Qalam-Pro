// script.js – Phase 1: startup screen, menus, ribbon tabs, theme, modals
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const settings = Settings.load();
  Settings.apply(settings);

  // ---- Startup screen ----
  const splash = $('#splash'), app = $('#app');
  function makeParticles() {
    const box = $('#particles');
    for (let i = 0; i < 28; i++) {
      const p = document.createElement('span'), size = 2 + Math.random() * 4;
      p.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;` +
        `animation-duration:${6 + Math.random() * 8}s;animation-delay:${Math.random() * 6}s`;
      box.appendChild(p);
    }
  }
  let entered = false;
  function enterApp() {
    if (entered) return; entered = true;
    app.hidden = false;
    splash.classList.add('hide');
    setTimeout(() => splash.remove(), settings.reduceMotion ? 0 : 1000);
  }
  if (settings.showSplash) {
    makeParticles();
    setTimeout(enterApp, settings.reduceMotion ? 800 : 5200);
    splash.addEventListener('click', enterApp);
    document.addEventListener('keydown', enterApp, { once: true });
  } else { splash.remove(); entered = true; app.hidden = false; }

  // ---- Toast message ----
  const toast = $('#toast'); let tt;
  function say(msg) { toast.textContent = msg; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2400); }

  window.QalamUI = { say };

  // Items not built yet say so honestly instead of pretending to work
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-phase]');
    if (el && !el.disabled) say(`${el.textContent.trim()} is not built yet (planned for Phase ${el.dataset.phase})`);
  });

  // ---- Menus ----
  const menus = $$('.menu');
  const closeMenus = () => menus.forEach(m => m.classList.remove('open'));
  menus.forEach(m => {
    $('button', m).addEventListener('click', e => { e.stopPropagation(); const was = m.classList.contains('open'); closeMenus(); if (!was) m.classList.add('open'); });
    m.addEventListener('mouseenter', () => { if (window.matchMedia && !matchMedia('(hover:hover)').matches) return; if (menus.some(x => x.classList.contains('open'))) { closeMenus(); m.classList.add('open'); } });
  });
  document.addEventListener('click', closeMenus);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenus(); $$('.modal').forEach(m => m.hidden = true); } });

  // ---- Ribbon tabs ----
  $$('#ribbonTabs button').forEach(b => b.addEventListener('click', () => {
    $$('#ribbonTabs button').forEach(x => x.classList.toggle('active', x === b));
    $$('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + b.dataset.tab));
  }));

  // ---- Pages panel show/hide ----
  const togglePanel = () => $('#pagesPanel').classList.toggle('hidden');
  $('#viewPages').addEventListener('click', togglePanel);
  $('#viewPages2').addEventListener('click', togglePanel);

  // ---- Modals (About, Settings) ----
  $$('[data-open]').forEach(b => b.addEventListener('click', () => { $('#' + b.dataset.open).hidden = false; }));
  $$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('.modal').hidden = true));
  $$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.hidden = true; }));

  // ---- Settings controls ----
  const dark = $('#setDark'), reduce = $('#setReduce'), spl = $('#setSplash');
  dark.checked = settings.dark; reduce.checked = settings.reduceMotion; spl.checked = settings.showSplash;
  const commit = () => { Settings.save(settings); Settings.apply(settings); dark.checked = settings.dark; };
  dark.onchange = () => { settings.dark = dark.checked; commit(); };
  reduce.onchange = () => { settings.reduceMotion = reduce.checked; commit(); };
  spl.onchange = () => { settings.showSplash = spl.checked; commit(); };
  $('#themeBtn').addEventListener('click', () => { settings.dark = !settings.dark; commit(); });
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['script.js'] = 2; }   // lets selfcheck.js know this file loaded without errors
