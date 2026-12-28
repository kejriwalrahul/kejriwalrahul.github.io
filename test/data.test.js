const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('portfolio data is valid JSON', () => {
  const bio = JSON.parse(fs.readFileSync(path.join(__dirname, '../_data/bio.json'), 'utf8'));
  assert.equal(typeof bio.basics.name, 'string');
  assert.ok(Array.isArray(bio.basics.profiles));
});
