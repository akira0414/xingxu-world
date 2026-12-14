(() => {
  const preferences = window.xingxuPreferences;
  const english = window.xingxuEnglish;
  const translated = [];
  window.t = source => preferences.language === 'en' && Object.hasOwn(english, source) ? english[source] : source;

  // Static markup uses Traditional Chinese as its default. Keep the source
  // so changing language does not reload the page or reset an open form.
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const source = node.data.trim();
    if (!Object.hasOwn(english, source) || node.parentElement.closest('script, style, svg')) continue;
    if (node.parentElement.matches('option[value="zh-Hant-TW"], option[value="en"]')) continue;
    const before = node.data.match(/^\s*/)[0];
    const after = node.data.match(/\s*$/)[0];
    translated.push(() => {
      if (node.isConnected) node.data = before + t(source) + after;
    });
  }

  for (const name of ['aria-label', 'alt', 'placeholder', 'title', 'content']) {
    for (const element of document.querySelectorAll('[' + name + ']')) {
      const source = element.getAttribute(name);
      if (Object.hasOwn(english, source)) translated.push(() => element.setAttribute(name, t(source)));
    }
  }
  function render() {
    translated.forEach(update => update());
    document.querySelectorAll('a[target="_blank"]').forEach(link => link.title = t('在新分頁開啟'));
  }
  render();
  document.addEventListener('xingxu-preference', event => {
    if (event.detail === 'language') render();
  });

  const toggle = document.querySelector('.settings-toggle');
  const panel = document.querySelector('.preferences-panel');
  if (!toggle || !panel) return;
  const language = document.getElementById('site-language');
  const theme = document.getElementById('site-theme');
  language.value = preferences.language;
  language.addEventListener('change', () => preferences.set('language', language.value));
  if (theme) {
    theme.value = preferences.theme;
    theme.addEventListener('change', () => preferences.set('theme', theme.value));
  }

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('click', event => {
    if (!event.target.closest('.site-settings')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.stopImmediatePropagation();
    setOpen(false);
    toggle.focus();
  });
})();
