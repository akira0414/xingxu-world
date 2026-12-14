(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const languages = ['zh-Hant-TW', 'en'];
  const themes = ['system', 'light', 'dark'];

  function read(key, options) {
    try {
      const stored = localStorage.getItem('xingxu-' + key);
      if (options.includes(stored)) return stored;
    } catch {}
    return options[0];
  }

  const preferences = {
    language: read('language', languages),
    theme: read('theme', themes),
    set(key, value) {
      const options = key === 'language' ? languages : themes;
      if (!options.includes(value)) return;
      preferences[key] = value;
      try { localStorage.setItem('xingxu-' + key, value); } catch {}
      apply();
      document.dispatchEvent(new CustomEvent('xingxu-preference', { detail: key }));
    }
  };

  function apply() {
    root.lang = preferences.language;
    if (root.hasAttribute('data-fixed-appearance')) return;
    root.dataset.theme = preferences.theme === 'system'
      ? (system.matches ? 'dark' : 'light')
      : preferences.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', root.dataset.theme === 'dark' ? '#101d28' : '#f5f8fc');
  }

  window.xingxuPreferences = preferences;
  system.addEventListener('change', apply);
  apply();
  document.addEventListener('DOMContentLoaded', apply, { once: true });
})();
