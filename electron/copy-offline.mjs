import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const offlineDir = path.join(rootDir, 'offline-game');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Error: dist/index.html not found. Run "vite build" first.');
  process.exit(1);
}

fs.rmSync(offlineDir, { recursive: true, force: true });
fs.cpSync(distDir, offlineDir, {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(distDir, src).replace(/\\/g, '/');
    return rel !== 'assets/aistudio' && !rel.startsWith('assets/aistudio/');
  },
});

let fileCount = 0;
let totalBytes = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      fileCount += 1;
      totalBytes += fs.statSync(full).size;
    }
  }
}

walk(offlineDir);
const kb = (totalBytes / 1024).toFixed(1);
console.log(`Synced ${fileCount} files (${kb} KB) into offline-game/`);
