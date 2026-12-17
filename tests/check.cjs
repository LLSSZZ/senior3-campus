const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const dist = path.join(__dirname, '../docs');
const read = name => fs.readFileSync(path.join(dist, name), 'utf8');
const html = read('index.html');
const urls = [...html.matchAll(/(?:href|src)="\.\/([^"?]+)(?:\?[^"]*)?"/g)];
assert(urls.length >= 10);
for (const [,file] of urls) {
  assert(fs.statSync(path.join(dist, file)).size > 0, file);
  if (file.endsWith('.js')) new vm.Script(read(file), {filename: file});
}
for (const [,file] of read('gallery.js').matchAll(/\['[^']+','([a-z]+)','[^']+'\]/g)) {
  assert(fs.existsSync(path.join(dist, file + '-4k.webp')), file);
}
assert.equal(fs.readdirSync(dist).filter(n => n.endsWith('-4k.webp')).length, 13);
assert(html.includes('id="jump"'));
require('./site_check.cjs');
require('./flags_check.cjs');
require('./jump_check.cjs');
if (process.argv.includes('--offline')) require('./package_check.cjs');
