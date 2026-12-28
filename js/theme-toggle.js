const themeToggle = document.querySelector('[data-theme-toggle]');

if (themeToggle) {
  function updateThemeToggle() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.title = `Switch to ${isDark ? 'light' : 'dark'} mode`;
  }

  themeToggle.addEventListener('click', function () {
    const isDark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    updateThemeToggle();
    try {
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    } catch (error) {
      if (error.name !== 'SecurityError' && error.name !== 'QuotaExceededError') throw error;
      console.warn('Theme preference could not be saved:', error);
    }
  });

  updateThemeToggle();
}
