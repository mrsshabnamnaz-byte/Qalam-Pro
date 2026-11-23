// settings.js – Phase 1 settings (localStorage for now; IndexedDB arrives in Phase 7)
const Settings = {
  defaults: { dark: true, reduceMotion: false, showSplash: true },
  load() {
    try { return { ...this.defaults, ...JSON.parse(localStorage.getItem('qalam-settings') || '{}') }; }
    catch (e) { return { ...this.defaults }; }
  },
  save(s) { try { localStorage.setItem('qalam-settings', JSON.stringify(s)); } catch (e) {} },
  // Apply theme and animation preference to the page
  apply(s) {
    document.documentElement.dataset.theme = s.dark ? 'dark' : 'light';
    document.documentElement.classList.toggle('reduce-motion', s.reduceMotion);
  }
};
;if (typeof window !== 'undefined') { (window.QALAM_FILES = window.QALAM_FILES || {})['settings.js'] = 1; }   // lets selfcheck.js know this file loaded without errors
