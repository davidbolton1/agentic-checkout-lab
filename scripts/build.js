'use strict';
const { createHash } = require('node:crypto');
const { copyFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

// The offline files still work on their own. Ship the engine and UI as one
// script so a returning visitor cannot load different versions of the two.
function build(output = join(__dirname, '..', '.worker-assets')) {
  const source = join(__dirname, '..', 'dist');
  const read = (name) => readFileSync(join(source, name), 'utf8');
  const save = (name, body) => writeFileSync(join(output, name), body);
  function asset(name, ext, body) {
    const version = createHash('sha256').update(body).digest('hex').slice(0, 16);
    const file = name + '.' + version + '.' + ext;
    save(file, body);
    return file;
  }
  mkdirSync(output, { recursive: true });
  // Keep the original paths available to pages cached before the first bundled release.
  const files = [
    '_headers', 'mark.svg', 'alpine.webp', 'trail.webp', 'item.webp', 'preview.jpg',
    'checkout.js', 'app.js', 'style.css',
  ];
  for (const file of files) copyFileSync(join(source, file), join(output, file));
  const script = asset('checkout', 'js', read('checkout.js') + '\n;\n' + read('app.js'));
  const style = asset('style', 'css', read('style.css'));
  const page = read('index.html')
    .replace('href="style.css"', 'href="' + style + '"')
    .replace(
      /<script defer src="checkout\.js"><\/script>\s*<script defer src="app\.js"><\/script>/,
      '<script defer src="' + script + '"></script>',
    );
  if (!page.includes(script) || !page.includes(style))
    throw Error('Check the asset tags in dist/index.html');
  save('index.html', page);
}

if (require.main === module) build();
module.exports = build;
