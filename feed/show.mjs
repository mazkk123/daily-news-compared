// Prints a readable digest of out.json. Usage: node show.mjs out.json
import fs from 'node:fs';
const o=JSON.parse(fs.readFileSync(process.argv[2]));console.log('FAILED',o.failed);
for(const[k,v]of Object.entries(o.feeds)){console.log('## '+k+' '+v.items.length);v.items.slice(0,k.startsWith('Google')||k=='BBC'?14:9).forEach((i,n)=>console.log(n+'|'+i.t.slice(0,130)))}
console.log('SOCIAL');o.social.forEach((s,i)=>console.log(i,s.site,s.rank,s.posts||s.people||s.points,s.t?.slice(0,100),s.outlet||''));
