// Adds pictures and direct video links to an edition. Usage: NODE_USE_ENV_PROXY=1 node media.mjs data/YYYY-MM-DD.json picks.json
// An optional x in a pick is a regex of titles whose picture or video must not be used.
// Saves images in img/ and rewrites the edition in place.
import fs from 'node:fs';
const [file,pk]=process.argv.slice(2,4),ed=JSON.parse(fs.readFileSync(file)),picks=Object.fromEntries(JSON.parse(fs.readFileSync(pk)).map(p=>[p.id,p]));
const CH=[['BBC','main','UC16niRr50-MSBwiO3YDb3RA'],['Sky News','main','UCoMdktPbSTixAyNGwb-UYkQ'],['Channel 4 News','main','UCTrQ7HXWRRxr7OsOtodr2_w'],['Guardian','main','UCIRYBXDze5krPDzAEOxFGVA'],['Reuters','main','UChqUTb7kYRX8-EiaN3XFrSQ'],['AP News','main','UC52X5wxOL_s5yw0dQk7NtgA'],['CNN','main','UCupvZG-5ko_eiXAupbDfxWw'],['GB News','main','UC0vn8ISa4LKMunLbzaXLnOQ'],['Al Jazeera','state','UCNye-wNBqNL5ZzHSJj3l8Bg'],['DW','state','UCknLrEdhRCp1aegoMqRaCZg'],['France 24','state','UCQfwfsi5VrQ8yKZ-UWmAEFg'],['CGTN','state','UCgrNz-aDmcr2uuto8_DL2jg'],['Novara Media','alt','UCOzMAa6IhV6uwYQATYG_2kg'],['Democracy Now!','alt','UCzuqE7-t13O4NIDYJfakrhw'],['Middle East Eye','alt','UCR0fZh5SBxxMNYdg0VzRFkg']];
const FE=['','uk/','world/','england/','scotland/','wales/','northern_ireland/','england/london/','world/europe/','world/us_and_canada/','world/middle_east/','world/asia/','world/africa/','world/latin_america/'];
const get=u=>fetch(u,{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r});
const un=s=>(s||'').replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').trim();
const one=(x,r)=>un(x.match(r)?.[1]),bad=[],bbc=[],vids=[],key=u=>u.split(/[?#]/)[0];
const pool=async(jobs,n=6)=>{let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<jobs.length){const j=jobs[i++];try{await j()}catch(e){bad.push(e.message)}}}))};
await pool([...FE.map(f=>async()=>{const x=await (await get(`https://feeds.bbci.co.uk/news/${f}rss.xml`)).text();for(const [i] of x.matchAll(/<item>[\s\S]*?<\/item>/g))bbc.push({t:one(i,/<title>([\s\S]*?)<\/title>/),d:one(i,/<description>([\s\S]*?)<\/description>/),u:key(one(i,/<link>([\s\S]*?)<\/link>/)),img:one(i,/<media:thumbnail[^>]*url="([^"]+)"/)})}),
 ...CH.map(([o,type,id])=>async()=>{const x=await (await get('https://www.youtube.com/feeds/videos.xml?channel_id='+id)).text();for(const [i] of x.matchAll(/<entry>[\s\S]*?<\/entry>/g)){const v=one(i,/<yt:videoId>([\w-]+)</),at=Date.parse(one(i,/<published>([^<]+)/));if(v&&Date.now()-at<864e5*4)vids.push({outlet:o,type,v,t:one(i,/<title>([\s\S]*?)<\/title>/)})}})]);
fs.mkdirSync('img',{recursive:true});
const save=async(u,name)=>{for(const e of['jpg','png','webp'])if(fs.existsSync(`img/${name}.${e}`))return `img/${name}.${e}`;const r=await get(u),e={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[(r.headers.get('content-type')||'').split(';')[0]];if(!e)throw Error('not a picture: '+u);const f=`img/${name}.${e}`;fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()));return f};
await pool(ed.stories.map(s=>async()=>{
 delete s.image;const p=picks[s.id],rx=p&&new RegExp(p.m,'i'),no=p?.x&&new RegExp(p.x,'i'),m=rx&&{test:t=>rx.test(t)&&!no?.test(t)};s.sources=s.sources.filter(x=>!x.yt);
 const mine=new Set(s.sources.map(x=>key(x.url)));
 for(const x of s.sources){const b=bbc.find(b=>b.img&&b.u===key(x.url));if(b)x.pic=b.img}
 const b=bbc.find(b=>b.img&&mine.has(b.u))||(m&&bbc.find(b=>b.img&&m.test(b.t)));
 if(b)s.image={src:await save(b.img.replace(/\/standard\/\d+\//,'/standard/640/'),`${ed.date}-${s.id}`),credit:'BBC',of:b.t};
 const seen={},hit=m?vids.filter(v=>m.test(v.t)).sort((a,b)=>/\blive\b|#shorts/i.test(a.t)-/\blive\b|#shorts/i.test(b.t)).filter(v=>!seen[v.outlet]&&(seen[v.outlet]=1)):[];
 const by={alt:[],state:[],main:[]};hit.forEach(v=>by[v.type].push(v));const sel=[];while(sel.length<4&&hit.length>sel.length)for(const k of['main','alt','state'])if(by[k].length&&sel.length<4)sel.push(by[k].shift());
 for(const v of sel)try{const thumb=await save(`https://i.ytimg.com/vi/${v.v}/mqdefault.jpg`,`${ed.date}-yt-${v.v}`);s.sources.push({outlet:v.outlet,type:v.type,kind:'video',title:v.t.replace(/\s*[|•]\s*(BBC News|DW News|FRANCE 24 English|AJ #shorts)\s*$/,''),url:'https://www.youtube.com/watch?v='+v.v,thumb,yt:1})}catch(e){bad.push(s.id+' video: '+e.message)}
 for(const x of s.sources){if(x.pic&&x.kind==='video')x.thumb=await save(x.pic.replace(/\/standard\/\d+\//,'/standard/480/'),`${ed.date}-${s.id}-v`);delete x.pic}
 if(!s.image){const t=s.sources.find(x=>x.thumb);if(t)s.image={src:t.thumb,credit:t.outlet,of:t.title}}
 s.outlets=Math.max(s.outlets||0,new Set(s.sources.map(x=>x.outlet)).size)}));
fs.writeFileSync(file,JSON.stringify(ed));
const used=new Set(ed.stories.flatMap(s=>[s.image?.src,...s.sources.map(x=>x.thumb)]).filter(Boolean));
fs.writeFileSync('img/list.txt',[...used].join('\n'));
console.log(`${ed.stories.filter(s=>s.image).length} of ${ed.stories.length} stories have a picture, ${ed.stories.filter(s=>s.sources.some(x=>x.thumb)).length} have a video preview, ${used.size} files`);if(bad.length)console.log('FAILED',bad);
for(const s of ed.stories)console.log(s.id,'|',s.image?.of||'-','|',s.sources.filter(x=>x.thumb).map(x=>x.outlet+': '+x.title.slice(0,70)).join(' ; '));
