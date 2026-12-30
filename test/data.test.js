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

test('project image paths refer to existing assets', () => {
  const projects = path.join(root, 'projects');
  for (const file of fs.readdirSync(projects).filter((entry) => entry.endsWith('.md'))) {
    const content = fs.readFileSync(path.join(projects, file), 'utf8');
    const image = content.match(/^image:\s*(\S+)\s*$/m);
    if (!image) continue;
    assert.match(image[1], /^static\/assets\//, `${file} has an unexpected image path`);
    assert.ok(fs.existsSync(path.join(root, image[1])), `${file} references a missing image`);
  }
});
