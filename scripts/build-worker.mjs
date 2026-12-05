import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const staticRoot = '.next/static';
const files = (await readdir(staticRoot, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && !entry.name.endsWith('.map'))
  .map(entry => `/_next/static${entry.parentPath.slice(staticRoot.length)}/${entry.name}`)
  .sort();
const template = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8');
const id = createHash('sha256').update(template + JSON.stringify(files)).digest('hex').slice(0, 16);
await mkdir('public', { recursive: true });
await writeFile('public/sw.js', template.replace('BUILD_VERSION', id).replace('/* BUILD_ASSETS */ []', JSON.stringify(files)));
