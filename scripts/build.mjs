import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output = path.join(root, 'dist');
// Only this fixed, generated directory is replaced.
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['assets', 'contact', 'defence', 'front-desk', 'quiz', 'services', 'x-talk', 'index.html', '404.html', 'favicon.svg', 'llms.txt', 'sitemap.xml', 'robots.txt', '_headers', '_redirects']) {
  await cp(path.join(root, name), path.join(output, name), { recursive: true });
}
await writeFile(path.join(output, '_routes.json'), JSON.stringify({ version: 1, include: ['/api/lead', '/score/api/lead'], exclude: [] }, null, 2) + '\n');
console.log('Built dist/. Only enquiry routes invoke Pages Functions.');
