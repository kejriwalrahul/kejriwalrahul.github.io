const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const root = path.join(__dirname, '..');

test('home, resume and project pages render their data', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-site-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const source = path.join(tmp, 'source');
  const destination = path.join(tmp, 'site');
  fs.mkdirSync(source);
  for (const entry of ['_config.yml', '_data', '_includes', '_layouts', 'index.html', '404.md', 'bio']) {
    fs.cpSync(path.join(root, entry), path.join(source, entry), { recursive: true });
  }
  for (const entry of ['AGENTS.md', 'README.md', 'Gemfile', 'Gemfile.lock']) {
    fs.writeFileSync(path.join(source, entry), 'Repository-only fixture');
  }
  fs.mkdirSync(path.join(source, 'test'));
  fs.writeFileSync(path.join(source, 'test/fixture.txt'), 'Repository-only fixture');
  for (const entry of ['node_modules', 'vendor/bundle', 'vendor/cache', 'vendor/gems', 'vendor/ruby']) {
    fs.mkdirSync(path.join(source, entry), { recursive: true });
    fs.writeFileSync(path.join(source, entry, 'fixture.txt'), 'Repository-only fixture');
  }
  const bioPath = path.join(source, '_data/bio.json');
  const bioData = JSON.parse(fs.readFileSync(bioPath, 'utf8'));
  bioData.basics.name = 'Test Owner';
  fs.writeFileSync(bioPath, JSON.stringify(bioData));
  fs.mkdirSync(path.join(source, 'projects'));
  fs.copyFileSync(path.join(root, 'projects/index.html'), path.join(source, 'projects/index.html'));
  fs.writeFileSync(path.join(source, 'projects/external.md'),
    '---\nlayout: project\ntype: project\ntitle: External project\nimage: static/assets/example.png\nprojecturl: https://example.com/project\ndate: 2020-01-02\n---\n');
  fs.writeFileSync(path.join(source, 'projects/internal.md'),
    '---\nlayout: project\ntype: project\ntitle: Internal project\ndate: 2020-01-01\n---\n');
  fs.writeFileSync(path.join(source, 'projects/draft.md'),
    '---\nlayout: project\ntype: project\ntitle: Hidden draft\ndraft: true\n---\n');
  fs.writeFileSync(path.join(source, 'projects/standalone.md'),
    '---\nlayout: project\ntitle: Standalone project\n---\n');

  const result = spawnSync('bundle', [
    'exec', 'jekyll', 'build', '--source', source, '--destination', destination
  ], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);

  const home = fs.readFileSync(path.join(destination, 'index.html'), 'utf8');
  const bio = fs.readFileSync(path.join(destination, 'bio/index.html'), 'utf8');
  const projects = fs.readFileSync(path.join(destination, 'projects/index.html'), 'utf8');
  const project = fs.readFileSync(path.join(destination, 'projects/internal.html'), 'utf8');
  const standalone = fs.readFileSync(path.join(destination, 'projects/standalone.html'), 'utf8');
  const missing = fs.readFileSync(path.join(destination, '404.html'), 'utf8');
  assert.match(home, /<h1 class="header">Test Owner<\/h1>/);
  assert.match(home, /alt="Portrait of Test Owner"/);
  assert.match(home, /src="\/static\/assets\/mypic2\.jpeg"/);
  assert.match(home, /<a class="ui basic button" href="\/projects\/">Projects<\/a>/);
  assert.match(home, /<main id="main-content">[\s\S]*id="links-container"[\s\S]*<\/main>/);
  for (const html of [home, bio, projects, project, missing]) {
    assert.match(html, /<html lang="en">/);
    assert.match(html, /href="#main-content">Skip to content<\/a>/);
    assert.match(html, /<main id="main-content"/);
    assert.doesNotMatch(html, /<a\b[^>]*>\s*<button\b/);
    assert.doesNotMatch(html, /jquery|semantic\.min\.js|\.embed\(\)/i);
  }
  for (const entry of ['_data', 'test', 'AGENTS.md', 'AGENTS.html', 'README.md', 'README.html',
    'Gemfile', 'Gemfile.lock', 'node_modules', 'vendor/bundle', 'vendor/cache', 'vendor/gems', 'vendor/ruby']) {
    assert.ok(!fs.existsSync(path.join(destination, entry)), `${entry} should not be published`);
  }
  assert.match(bio, />Education<\/h2>/);
  assert.match(bio, />Internships<\/h2>/);
  assert.match(bio, /<details class="resume-detail"/);
  assert.match(bio, /href="\/bio\/"[^>]*aria-current="page"/);
  assert.match(bio, /href="\/static\/assets\/Rahul_Kejriwal_v2\.1\.pdf"/);
  assert.match(projects, /href="\/projects\/"[^>]*aria-current="page"/);
  assert.match(projects, /background-image: url\('\/static\/assets\/example\.png'\)/);
  assert.doesNotMatch(project, /aria-current="page"/);
  for (const html of [project, standalone]) {
    assert.match(html, /href="\/projects\/" class="[^"]*\bactive\b/);
  }
  assert.match(projects, /href="https:\/\/example\.com\/project"/);
  assert.match(projects, /href="\/projects\/internal\.html"/);
  assert.match(projects, /External project/);
  assert.match(projects, /Internal project/);
  assert.doesNotMatch(projects, /Hidden draft/);
});
