// Looks up each story across outlets. Usage: NODE_USE_ENV_PROXY=1 node gather.mjs out.json picks.json > found.json
// picks.json: [{id,q:"google news query",m:"regex every title must match",s:"regex for social items"}]
import fs from 'node:fs';
const [o,picks]=process.argv.slice(2,4).map(f=>JSON.parse(fs.readFileSync(f)));
const STATE=/al jazeera|^dw|deutsche welle|france 24|cgtn|xinhua|global times|^rt$|tass|sputnik|voice of america|^voa|trt|press tv|anadolu|china daily|ukrinform|radio free/i;
const ALT=/novara|canary|byline|opendemocracy|declassified|unherd|spiked|the conversation|middle east eye|intercept|democracy now|reason|drop site|zeteo|common dreams|jacobin|bellingcat|nation\.cymru|the ferret|bella caledonia|404 media|electronic intifada|truthout|breitbart|the national scot|mondoweiss/i;
const type=n=>STATE.test(n)?'state':ALT.test(n)?'alt':'main';
const dec=s=>(s||'').replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const tag=(x,t)=>dec(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1]);
const bad=[];let next=0; // one request every 0.65 s: Google News rate-limits bursts
const JUNK=/around prague|mcgoo|diplomacy and law|warhammer|daily dazzling|dukagjini|cwibc|facebook|newswav|nacionale|newscord|voco news|clashreport|modern ghana|somoy|fish4news|bet365|ink\.com|^https?:|immigration-analytics|law commentary/i;
const KNOWN=/BBC|Sky News|ITV|DW News|FRANCE ?24|Al Jazeera|Reuters|Associated Press|GB News|Channel 4|Channel 5|Guardian|CNN|NBC|CBS|ABC News|PBS|WION|CNBC|7NEWS|Euronews|Dawn News|Novara|Democracy Now|Double Down/i;
const search=async(q,d=3)=>{for(let n=0;n<2;n++)try{const w=Math.max(0,next-Date.now());next=Math.max(next,Date.now())+650;await new Promise(r=>setTimeout(r,w));const r=await fetch('https://news.google.com/rss/search?hl=en-GB&gl=GB&ceid=GB:en&q='+encodeURIComponent(q+` when:${d}d`),{signal:AbortSignal.timeout(20000)});if(r.status===429)next=Date.now()+20000;if(!r.ok)throw Error('HTTP '+r.status);return [...(await r.text()).matchAll(/<item>[\s\S]*?<\/item>/g)].map(m=>({t:tag(m[0],'title'),u:tag(m[0],'link'),o:tag(m[0],'source'),at:Date.parse(tag(m[0],'pubDate'))})).filter(i=>Date.now()-i.at<864e5*d&&!JUNK.test(i.o))}catch(e){if(n)bad.push(q+': '+e.message)}return[]};
const all=Object.entries(o.feeds).flatMap(([n,f])=>f.items.map(i=>({...i,o:i.o||(n.startsWith('BBC')?'BBC':n)})));
const out=[];let k=0;
await Promise.all(Array.from({length:6},async()=>{while(k<picks.length){const i=k++,p=picks[i],m=new RegExp(p.m,'i'),s=new RegExp(p.s||p.m,'i');
 const r=(await Promise.all([search(p.q),search(p.q+' site:youtube.com')])).flat();
 const seen={},src=[];
 for(const x of [...all,...r]){if(JUNK.test(x.o)||!/^https:/.test(x.u)||!m.test(x.t+' '+(x.d||'')))continue;
  let t=x.t.replace(new RegExp(' - '+x.o.replace(/[^\w ]/g,'.')+'$'),''),n=x.o,v=/youtube/i.test(n)||/\/videos\//.test(x.u);
  if(/youtube/i.test(n)){if(!KNOWN.test(t))continue;const c=t.match(/^(.*?)\s*[|]\s*([^|]*News[^|]*|[^|]*TV[^|]*)$/i);n=c?c[2].trim():t.match(KNOWN)[0].replace('BBC','BBC');t=c?c[1]:t;if(!m.test(t))continue}
  n=n.replace(/ [-–|] Breaking.*$/,'').replace(/^BBC( News)?$/,'BBC').replace(/^DW\.com$|^DW News$/,'DW').replace(/^The Guardian$/,'Guardian');
  const key=n+(v?'v':'');if(seen[key])continue;seen[key]=1;src.push({outlet:n,type:type(n),kind:v?'video':'article',title:t,url:x.u,d:x.d||undefined})}
 const pr=x=>x.kind==='video'?0:x.type==='alt'?1:x.type==='state'?2:/^(BBC|Guardian|Reuters|AP News|Sky News|The Telegraph|The Independent|Financial Times|ITVX|GB News|The New York Times|CNN|Politico|The Times)$/i.test(x.outlet)?3:4;
 const c={};const pick=src.sort((a,b)=>pr(a)-pr(b)).filter(x=>{const g=pr(x);c[g]=(c[g]||0)+1;return c[g]<=[2,3,3,6,3][g]}).sort((a,b)=>pr(b)<4&&pr(a)<4?pr(b)-pr(a):pr(a)-pr(b));
 const soc=o.social.filter(x=>s.test(x.t||''));let score=null;
 for(const x of soc){const v=x.site==='Bluesky'?24.5*Math.log10(x.posts||1):x.site==='Mastodon'?40*Math.log10(x.people||1):x.points/8;score=Math.max(score??0,Math.min(100,Math.round(v)))}
 out[i]={id:p.id,outlets:new Set(src.map(x=>x.outlet)).size,mix:Object.fromEntries(['main','state','alt'].map(t=>[t,new Set(src.filter(x=>x.type===t).map(x=>x.outlet)).size])),sources:pick,social:{score,links:soc.filter(x=>x.site!=='Mastodon').map(x=>({site:x.site,title:x.t,url:x.u})),raw:soc.map(x=>`${x.site} #${x.rank} "${x.t}" ${x.posts?x.posts+' posts':x.people?x.people+' people sharing':x.points+' points'}`)}}}}));
if(bad.length)console.error('FAILED',bad);
console.log(JSON.stringify(out,null,1));
