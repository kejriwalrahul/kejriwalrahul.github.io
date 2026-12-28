const themeToggle = document.querySelector('[data-theme-toggle]');

if (themeToggle) {
  const themeToggleLabel = themeToggle.querySelector('.theme-toggle-label');

  function updateThemeToggle() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`);
    themeToggleLabel.textContent = isDark ? 'Light mode' : 'Dark mode';
    themeToggle.querySelector('.icon').className = `${isDark ? 'sun' : 'moon'} icon`;
  }

  themeToggle.addEventListener('click', function () {
    const isDark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    updateThemeToggle();
  });

  updateThemeToggle();
}
