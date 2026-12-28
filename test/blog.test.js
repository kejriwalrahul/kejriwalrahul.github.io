const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const root = path.join(__dirname, '..');

test('posts render at blog URLs while drafts remain unpublished', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-blog-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const source = path.join(tmp, 'source');
  const destination = path.join(tmp, 'site');
  fs.mkdirSync(source);
  for (const entry of ['_config.yml', '_data', '_includes', '_layouts', 'index.html']) {
    fs.cpSync(path.join(root, entry), path.join(source, entry), { recursive: true });
  }
  fs.mkdirSync(path.join(source, '_posts'));
  fs.mkdirSync(path.join(source, '_drafts'));
  fs.writeFileSync(path.join(source, '_posts', '2020-01-02-example.md'),
    '---\ntitle: Example & post\n---\n\nPost body.\n');
  fs.writeFileSync(path.join(source, '_drafts', 'draft.md'),
    '---\ntitle: Draft post\ndate: 2020-01-03\n---\n\nDraft body.\n');

  function build(...args) {
    const result = spawnSync('bundle', [
      'exec', 'jekyll', 'build', '--source', source, '--destination', destination, ...args
    ], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }

  const post = path.join(destination, 'blog/2020/01/02/example/index.html');
  const draft = path.join(destination, 'blog/2020/01/03/draft/index.html');
  build();
  const html = fs.readFileSync(post, 'utf8');
  assert.match(html, /<h1>Example &amp; post<\/h1>/);
  assert.match(html, /<time datetime="2020-01-02T/);
  assert.match(html, /<p>Post body\.<\/p>/);
  assert.ok(!fs.existsSync(draft));
  assert.doesNotMatch(fs.readFileSync(path.join(destination, 'index.html'), 'utf8'), /href="[^"]*\/blog\//);

  build('--drafts');
  assert.match(fs.readFileSync(draft, 'utf8'), /Draft body\./);
});
