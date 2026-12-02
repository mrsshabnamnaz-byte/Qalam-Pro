// mobile.js – Phase 10d: phone & tablet behaviour (menu button, pages drawer, folding ribbon, fit page to screen)
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const mq = q => (window.matchMedia ? matchMedia(q).matches : false), small = () => mq('(max-width:900px)'), coarse = () => mq('(pointer:coarse)');
  const menubar = $('#menubar'), panel = $('#pagesPanel'), ribbon = $('.ribbon'), canvas = $('#canvas'), kb = $('#vkb'), page = $('#page1');

  // ☰ opens the menu list; choosing an item closes it
  $('#menuToggle').addEventListener('click', e => { e.stopPropagation(); menubar.classList.toggle('mshow'); });
  menubar.addEventListener('click', e => { if (e.target.closest('.drop a') && small()) menubar.classList.remove('mshow'); });

  // ▤ opens the Pages drawer (also the View menu items). Tapping the page or a thumbnail closes it.
  const drawer = () => panel.classList.toggle('mopen');
  $('#pagesToggle').addEventListener('click', drawer);
  ['viewPages', 'viewPages2'].forEach(id => $('#' + id).addEventListener('click', () => { if (small()) drawer(); }));
  canvas.addEventListener('pointerdown', () => panel.classList.remove('mopen'));
  panel.addEventListener('click', e => { if (small() && e.target.closest('.thumb')) panel.classList.remove('mopen'); });

  // Tap the active ribbon tab again to fold the ribbon away (more room to write)
  $('#ribbonTabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !small()) return;
    ribbon.classList.toggle('collapsed', b.classList.contains('active') && !ribbon.classList.contains('collapsed'));
  }, true);

  // Phones (also sideways) start with the ribbon folded (only the tab names show): tap a tab to open its tools. On any screen: double-click a tab to fold/unfold.
  if (mq('(max-width:600px)') || mq('(max-height:500px)')) ribbon.classList.add('collapsed');       // phones, also when held sideways
  $('#ribbonTabs').addEventListener('dblclick', () => { if (!small()) ribbon.classList.toggle('collapsed'); });   // (on small screens a single tap already does this; two taps must not undo it)

  // Fit the page to the screen width on small screens, unless you chose a zoom yourself
  let manual = false, t = null;
  $('#zoomSel').addEventListener('change', () => { manual = true; });
  document.addEventListener('click', e => { const b = e.target.closest('[data-pl="single"],[data-pl="multi"],[data-pl="fitwidth"]'); if (b) manual = b.dataset.pl !== 'fitwidth'; });
  const autoFit = () => { if (small() && !manual && window.QalamPage && QalamPage.fitWidth) QalamPage.fitWidth(); };
  const later = () => { clearTimeout(t); t = setTimeout(autoFit, 250); };
  addEventListener('resize', later); addEventListener('orientationchange', later);
  const iv = setInterval(() => { if (!$('#app').hidden) { clearInterval(iv); setTimeout(autoFit, 500); } }, 300);

  // On touch screens, keep the phone's own keyboard hidden while Qalam Pro's keyboard is open
  if (kb) new MutationObserver(() => { if (!coarse()) return; kb.hidden ? page.removeAttribute('inputmode') : page.setAttribute('inputmode', 'none'); }).observe(kb, { attributes: true, attributeFilter: ['hidden'] });
})();
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['mobile.js'] = 3; }   // lets selfcheck.js know this file loaded without errors
