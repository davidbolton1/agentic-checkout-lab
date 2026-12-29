const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const { Script } = require('node:vm');
const build = require('../scripts/build');

test('the deployed page loads one matching checkout script and versioned styles', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'checkout-build-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  build(dir);
  const read = (name) => readFileSync(join(dir, name), 'utf8');
  const page = read('index.html');
  const scripts = [...page.matchAll(/<script[^>]+src="([^"]+)"/g)];
  assert.equal(scripts.length, 1);
  const file = scripts[0][1];
  const script = read(file);
  const version = (body) => createHash('sha256').update(body).digest('hex').slice(0, 16);
  assert.equal(file, 'checkout.' + version(script) + '.js');
  assert.ok(script.startsWith(read('checkout.js')));
  assert.ok(script.endsWith(read('app.js')));
  new Script(script, { filename: file });
  const stylesheet = 'style.' + version(read('style.css')) + '.css';
  assert.ok(page.includes('href="' + stylesheet + '"'));
  assert.equal(read(stylesheet), read('style.css'));
});
