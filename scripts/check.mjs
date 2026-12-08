import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { Script } from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
async function walk(dir) {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.vercel', '.wrangler', 'dist', 'test-results', 'playwright-report'].includes(item.name)) continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) files.push(...await walk(full)); else files.push(full);
  }
  return files;
}
const files = await walk(root);
let checked = 0;
for (const file of files.filter(file => file.endsWith('.gs'))) {
  new Script(await readFile(file, 'utf8'), { filename: file });
  checked++;
}
for (const file of files.filter(file => /\.(mjs|js)$/.test(file))) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) throw new Error(result.stderr || result.error?.message);
  checked++;
}
const known = new Set(files.map(file => path.relative(root, file).replaceAll('\\', '/')));
let links = 0;
for (const file of files.filter(file => file.endsWith('.html'))) {
  const html = await readFile(file, 'utf8');
  for (const match of html.matchAll(/(?:src|href)="(\/(?!\/)[^"?#]*)(?:[?#][^"]*)?"/g)) {
    const relative = match[1].slice(1);
    if (!known.has(relative) && !known.has(relative.replace(/\/$/, '') + '/index.html') && relative !== '') {
      throw new Error(`Missing local reference ${match[1]} in ${path.relative(root, file)}`);
    }
    links++;
  }
}
console.log(`Checked ${checked} JavaScript files and ${links} local page references.`);
