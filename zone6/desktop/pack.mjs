// builds the Windows folder in out/, then the single exe with makensis
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
const nm = process.env.NM || process.env.HOME + '/exe/node_modules';
const { packager } = await import(nm + '/@electron/packager/dist/index.js');
const v = JSON.parse(fs.readFileSync('app/package.json')).version;
const build = v + '-' + Date.now();
console.log('build id', build);
const [dir] = await packager({
  dir: 'app', out: 'out', overwrite: true, platform: 'win32', arch: 'x64', asar: false, prune: false,
  electronVersion: createRequire(import.meta.url)(nm + '/electron/package.json').version,
  icon: 'icon.ico', name: 'Zone 6 ATL Trenches',
  win32metadata: { ProductName: 'Zone 6: ATL Trenches', FileDescription: 'Zone 6: ATL Trenches', CompanyName: 'Zone 6' },
});
for (const f of fs.readdirSync(dir + '/locales')) if (f !== 'en-US.pak') fs.rmSync(dir + '/locales/' + f);
execFileSync('makensis', ['-V2', '-DSRC=' + process.cwd() + '/' + dir, '-DOUT=' + process.cwd() + '/out/Zone 6 ATL Trenches.exe', '-DVER=' + v, '-DBUILD=' + build, 'zone6.nsi'], { stdio: 'inherit' });
