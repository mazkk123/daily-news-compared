// Copies the page and the newest editions here without photographs, which belong to the outlets. YouTube previews are linked, not copied.
// Usage: node feed/public.mjs /path/to/working/folder
import fs from 'node:fs';
const from=process.argv[2],to=new URL('../data/',import.meta.url).pathname,days=JSON.parse(fs.readFileSync(from+'/data/index.json')).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d));
const yt=u=>u?.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)?.[1];
for(const d of days){const e=JSON.parse(fs.readFileSync(`${from}/data/${d}.json`));
 for(const s of e.stories){delete s.image;for(const x of s.sources){delete x.thumb;delete x.yt;const v=yt(x.url);if(v){x.thumb=`https://i.ytimg.com/vi/${v}/mqdefault.jpg`;s.image??={src:x.thumb,credit:x.outlet+' on YouTube',of:x.title}}}}
 fs.writeFileSync(`${to}${d}.json`,JSON.stringify(e))}
for(const f of fs.readdirSync(to))if(/^\d{4}-\d\d-\d\d\.json$/.test(f)&&!days.includes(f.slice(0,10)))fs.unlinkSync(to+f);
fs.writeFileSync(to+'index.json',JSON.stringify(days));
fs.writeFileSync(to+'picks.json',JSON.stringify({date:days[0],picks:JSON.parse(fs.readFileSync(from+'/picks.json')).map(({id,m,s,x})=>({id,m,s,x}))}));
for(const f of['picks','editorial'])fs.copyFileSync(`${from}/${f}.json`,new URL(f+'.json',import.meta.url));
fs.copyFileSync(from+'/index.html',new URL('../index.html',import.meta.url));
console.log('editions',days.join(', '));
