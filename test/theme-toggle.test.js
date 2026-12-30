const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const head = fs.readFileSync(path.join(root, '_includes/head.html'), 'utf8');
const initialScript = head.match(/<script>([\s\S]*?)<\/script>/)[1];
const toggleScript = fs.readFileSync(path.join(root, 'static/js/theme-toggle.js'), 'utf8');

function setupTheme(initialTheme, storageBlocked = false) {
  const attributes = {};
  const warnings = [];
  let savedTheme = initialTheme;
  let click;
  const button = {
    setAttribute(name, value) { attributes[name] = value; },
    addEventListener(name, handler) { if (name === 'click') click = handler; }
  };
  const storageError = Object.assign(new Error('Storage blocked'), { name: 'SecurityError' });
  const context = vm.createContext({
    document: {
      documentElement: { dataset: {} },
      querySelector() { return button; }
    },
    localStorage: {
      getItem() { if (storageBlocked) throw storageError; return savedTheme; },
      setItem(key, value) { if (storageBlocked) throw storageError; savedTheme = value; }
    },
    console: { warn(...args) { warnings.push(args); } }
  });
  vm.runInContext(initialScript, context);
  vm.runInContext(toggleScript, context);
  return { context, attributes, button, warnings, click: () => click(), saved: () => savedTheme };
}

test('restores, toggles and saves the theme', () => {
  const theme = setupTheme('dark');
  assert.equal(theme.context.document.documentElement.dataset.theme, 'dark');
  assert.equal(theme.attributes['aria-pressed'], 'true');
  assert.equal(theme.button.title, 'Switch to light mode');
  theme.click();
  assert.equal(theme.context.document.documentElement.dataset.theme, 'light');
  assert.equal(theme.attributes['aria-pressed'], 'false');
  assert.equal(theme.saved(), 'light');
  theme.click();
  assert.equal(theme.context.document.documentElement.dataset.theme, 'dark');
  assert.equal(theme.saved(), 'dark');
});

test('continues switching when browser storage is blocked', () => {
  const theme = setupTheme(null, true);
  theme.click();
  assert.equal(theme.context.document.documentElement.dataset.theme, 'dark');
  assert.equal(theme.attributes['aria-pressed'], 'true');
  assert.equal(theme.button.title, 'Switch to light mode');
  assert.equal(theme.warnings.length, 2);
});
