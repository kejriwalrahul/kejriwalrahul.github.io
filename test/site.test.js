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
  for (const entry of ['_config.yml', '_data', '_includes', '_layouts', 'pages']) {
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
  const projectPath = path.join(source, '_data/projects.json');
  const fixtures = [
    { title: 'Internal project', area: 'Systems & Hardware', projecturl: '/projects/internal.html',
      date: '2020-01-01' },
    { title: 'External project', area: 'Systems & Hardware', image: 'static/assets/example.png',
      projecturl: 'https://example.com/project', date: '2020-01-02', demo: true, labels: ['Example'],
      summary: 'A **highlighted** project & example' },
    { title: 'Hidden draft', area: 'Web & Visualization', projecturl: 'https://example.com/draft',
      date: '2020-01-03', draft: true },
    { title: 'Later section project', area: 'Networks', image: 'static/assets/later.png',
      projecturl: 'https://example.com/later', date: '2020-01-04' }
  ];
  fs.writeFileSync(projectPath, JSON.stringify(fixtures));
  fs.mkdirSync(path.join(source, 'projects'));
  fs.writeFileSync(path.join(source, 'projects/internal.md'),
    '---\nlayout: section\nnavigation: projects\ntitle: Internal project\n---\nProject detail.\n');

  function build(...args) {
    const result = spawnSync('bundle', [
      'exec', 'jekyll', 'build', '--source', source, '--destination', destination, ...args
    ], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }
  build();

  const home = fs.readFileSync(path.join(destination, 'index.html'), 'utf8');
  const bio = fs.readFileSync(path.join(destination, 'bio/index.html'), 'utf8');
  const resumePreview = fs.readFileSync(path.join(destination, 'bio/preview/index.html'), 'utf8');
  const projects = fs.readFileSync(path.join(destination, 'projects/index.html'), 'utf8');
  const project = fs.readFileSync(path.join(destination, 'projects/internal.html'), 'utf8');
  const missing = fs.readFileSync(path.join(destination, '404.html'), 'utf8');
  assert.match(missing, /<h1># Error 404<\/h1>/);
  assert.match(missing, /href="\/">home<\/a>/);
  assert.equal((missing.match(/<main\b/g) || []).length, 1);
  assert.ok(!fs.existsSync(path.join(destination, 'pages')));
  assert.match(home, /<h1 class="header">Test Owner<\/h1>/);
  assert.match(home, /alt="Portrait of Test Owner"/);
  assert.match(home, /src="\/static\/assets\/mypic2\.jpeg"/);
  assert.match(home, /<a class="ui basic button" href="\/projects\/">Projects<\/a>/);
  assert.match(home, /<main id="main-content">[\s\S]*id="links-container"[\s\S]*<\/main>/);
  assert.doesNotMatch(home, /data-theme-toggle/);
  for (const html of [bio, projects, project, missing]) {
    assert.match(html, /<nav\b[\s\S]*data-theme-toggle[\s\S]*<\/nav>/);
    assert.match(html, /<a href="\/artifacts\/" class="item">Artifacts<\/a>/);
  }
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
  assert.match(resumePreview, /<meta name="robots" content="noindex">/);
  assert.match(resumePreview, /<h1>Test Owner<\/h1>[\s\S]*<h2 id="resume-experience">Experience<\/h2>[\s\S]*<h2 id="resume-education">Education<\/h2>/);
  assert.match(resumePreview, /Scientist II<\/h3>[\s\S]*Started Sep 2020[\s\S]*Jul 2018 – Aug 2020/);
  assert.match(resumePreview, /<details class="resume-preview-earlier">\s*<summary>Earlier highlights<\/summary>/);
  assert.doesNotMatch(resumePreview, /Available upon request/);
  assert.match(projects, /href="\/projects\/"[^>]*aria-current="page"/);
  assert.match(projects, /<img class="project-art" src="\/static\/assets\/example\.png" alt=""\s+fetchpriority="high" decoding="async">/);
  assert.match(projects, /<img class="project-art" src="\/static\/assets\/later\.png" alt=""\s+loading="lazy" decoding="async">/);
  assert.equal((projects.match(/class="project-art"/g) || []).length, 2);
  assert.doesNotMatch(projects, /background-image/);
  assert.doesNotMatch(project, /aria-current="page"/);
  assert.match(project, /href="\/projects\/" class="[^"]*\bactive\b/);
  assert.match(projects, /href="https:\/\/example\.com\/project"/);
  assert.match(projects, /href="\/projects\/internal\.html"/);
  assert.match(projects, /External project/);
  assert.match(projects, /Internal project/);
  assert.doesNotMatch(projects, /Hidden draft/);
  assert.ok(!fs.existsSync(path.join(destination, 'projects/external.html')));
  assert.ok(projects.indexOf('External project') < projects.indexOf('Internal project'));
  assert.match(projects, /Live-Demo/);
  assert.match(projects, /A <strong>highlighted<\/strong> project &amp; example/);
  assert.match(projects, />Example<\/div>/);
  assert.match(projects, /<div class="project-areas-bar" data-area-nav>\s*<nav class="project-areas" aria-label="Project areas">/);
  assert.match(projects, /<a href="#systems-hardware">Systems &amp; Hardware<\/a>/);
  assert.match(projects, /<section class="project-area" id="systems-hardware"/);
  assert.match(projects, /class="project-count">\(2 projects\)/);
  assert.equal((projects.match(/opens in a new tab/g) || []).length, 3);
  assert.doesNotMatch(projects, /web-visualization/);

  build('--baseurl', '/portfolio');
  const prefixedProjects = fs.readFileSync(path.join(destination, 'projects/index.html'), 'utf8');
  assert.match(prefixedProjects, /href="\/portfolio\/projects\/internal\.html"/);
  assert.match(prefixedProjects, /href="https:\/\/example\.com\/project"/);
  assert.match(prefixedProjects, /<script src="\/portfolio\/static\/js\/project-areas\.js" defer><\/script>/);
  assert.match(prefixedProjects, /href="\/artifacts\/" class="item">Artifacts<\/a>/);
  const prefixedMissing = fs.readFileSync(path.join(destination, '404.html'), 'utf8');
  assert.match(prefixedMissing, /href="\/portfolio\/">home<\/a>/);

  fs.writeFileSync(projectPath, JSON.stringify([fixtures[2]]));
  build();
  const noProjects = fs.readFileSync(path.join(destination, 'bio/index.html'), 'utf8');
  assert.doesNotMatch(noProjects, /href="\/projects\/"/);
});
