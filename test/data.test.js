const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

test('portfolio data is valid JSON', () => {
  const bio = JSON.parse(fs.readFileSync(path.join(root, '_data/bio.json'), 'utf8'));
  assert.equal(typeof bio.basics.name, 'string');
  assert.ok(Array.isArray(bio.basics.profiles));
  assert.match(bio.basics.picture, /^\/static\/assets\//);
  assert.ok(fs.existsSync(path.join(root, bio.basics.picture.slice(1))), 'portrait asset is missing');
});

test('project data contains links and valid image paths', () => {
  const projects = JSON.parse(fs.readFileSync(path.join(root, '_data/projects.json'), 'utf8'));
  assert.ok(Array.isArray(projects));
  const config = fs.readFileSync(path.join(root, '_data/site.yml'), 'utf8');
  const areas = config.match(/^project-areas:\n((?: {2}- .*\n?)+)/m)[1]
    .trim().split('\n').map((line) => line.replace(/^\s*- /, ''));
  for (const project of projects) {
    // Projects with an unlisted area are silently left off the page.
    assert.ok(areas.includes(project.area), `${project.title} has an unknown area`);
    assert.ok(typeof project.title === 'string' && project.title.trim(), 'project title is missing');
    assert.ok(typeof project.projecturl === 'string' && project.projecturl.trim(), `${project.title} has no link`);
    assert.match(project.date, /^\d{4}-\d{2}-\d{2}$/, `${project.title} has an invalid date`);
    if ('draft' in project) assert.equal(typeof project.draft, 'boolean', `${project.title} has an invalid draft flag`);
    if (project.image) {
      assert.match(project.image, /^static\/assets\//, `${project.title} has an unexpected image path`);
      assert.ok(fs.existsSync(path.join(root, project.image)), `${project.title} references a missing image`);
    }
  }
});
