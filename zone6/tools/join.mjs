import fs from 'fs';
let s=fs.readFileSync('src/game.js','utf8');
const mark='/* ===== county jail: extra wings';
const mods=fs.existsSync('src/mods')?fs.readdirSync('src/mods').filter(f=>f.endsWith('.js')).sort():[];
const m=mods.map(f=>fs.readFileSync('src/mods/'+f,'utf8')).join('\n');
if(s.split(mark).length!==2) throw Error('mark');
s=s.replace(mark,()=>m+'\n'+mark);
fs.mkdirSync('build',{recursive:true});
fs.writeFileSync('build/joined.js',s);
