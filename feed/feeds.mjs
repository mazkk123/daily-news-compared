// Collects headlines and social signals. Usage: NODE_USE_ENV_PROXY=1 node feeds.mjs > out.json
const G='https://news.google.com/rss/',L='hl=en-GB&gl=GB&ceid=GB:en';
const gs=(q,d=2)=>`${G}search?q=${encodeURIComponent(q+` when:${d}d`)}&${L}`;
const B='https://feeds.bbci.co.uk/news/';
const site=(o,d,t='alt')=>[o,t,gs('site:'+d,t==='alt'?7:2)];
export const feeds=[
['BBC','main',B+'rss.xml'],['BBC UK','main',B+'uk/rss.xml'],['BBC World','main',B+'world/rss.xml'],
...['england','scotland','wales','northern_ireland','england/london'].map(x=>['BBC '+x,'main',B+x+'/rss.xml']),
...['europe','us_and_canada','middle_east','asia','africa','latin_america'].map(x=>['BBC '+x,'main',B+'world/'+x+'/rss.xml']),
['Google UK','mixed',G+'?'+L],['Google World','mixed',G+'headlines/section/topic/WORLD?'+L],['Google Nation','mixed',G+'headlines/section/topic/NATION?'+L],
...['Scotland','Wales','Northern Ireland','Yorkshire','Manchester','Birmingham','Bristol','Newcastle'].map(x=>['Google '+x,'mixed',gs(x+' news')]),
site('Sky News','news.sky.com','main'),site('Reuters','reuters.com','main'),site('AP','apnews.com','main'),site('Guardian','theguardian.com','main'),site('Independent','independent.co.uk','main'),site('Daily Mail','dailymail.co.uk','main'),site('GB News','gbnews.com','main'),site('Telegraph','telegraph.co.uk','main'),
site('Al Jazeera','aljazeera.com','state'),site('DW','dw.com','state'),site('France 24','france24.com','state'),site('CGTN','cgtn.com','state'),
site('Novara Media','novaramedia.com'),site('The Canary','thecanary.co'),site('Byline Times','bylinetimes.com'),site('openDemocracy','opendemocracy.net'),site('Declassified UK','declassifieduk.org'),site('UnHerd','unherd.com'),site('spiked','spiked-online.com'),site('The Conversation','theconversation.com'),site('Middle East Eye','middleeasteye.net'),site('The Intercept','theintercept.com'),site('Democracy Now','democracynow.org'),site('Reason','reason.com'),site('Drop Site','dropsitenews.com'),site('Common Dreams','commondreams.org'),site('Jacobin','jacobin.com'),site('Nation.Cymru','nation.cymru'),site('The Ferret','theferret.scot'),
['Video','mixed',gs('site:youtube.com news')]];
const UA={'user-agent':'daily-news-page/1.0'};
const txt=s=>(s||'').replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(n)).replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const get=async u=>{const r=await fetch(u,{headers:UA,signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);return r.text()};
const tag=(x,t)=>txt(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1]);
const out={at:new Date().toISOString(),failed:[],feeds:{},social:[]};
const jobs=feeds.map(([n,type,u])=>async()=>{const x=await get(u);out.feeds[n]={type,items:[...x.matchAll(/<item[ >][\s\S]*?<\/item>/g)].map(m=>m[0]).map(i=>({t:tag(i,'title'),d:u.startsWith(G)?'':tag(i,'description').slice(0,260),u:tag(i,'link'),o:tag(i,'source')||undefined,at:tag(i,'pubDate')})).filter(i=>Date.now()-Date.parse(i.at)<1000*3600*(type==='alt'?168:48)).slice(0,type==='alt'?80:25)}});
jobs.push(async()=>{const j=JSON.parse(await get('https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends?limit=25'));j.trends.forEach((h,i)=>out.social.push({site:'Bluesky',rank:i+1,posts:h.postCount,t:h.displayName,topic:h.topic,cat:h.category,u:'https://bsky.app'+h.link}))});
jobs.push(async()=>{for(const o of[0,20]){const j=JSON.parse(await get('https://mastodon.social/api/v1/trends/links?limit=20&offset='+o));j.forEach((h,i)=>out.social.push({site:'Mastodon',rank:o+i+1,people:h.history.slice(0,2).reduce((a,x)=>a+ +x.accounts,0),t:h.title,outlet:h.provider_name,u:h.url}))}});
jobs.push(async()=>{const j=JSON.parse(await get('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=20'));j.hits.forEach((h,i)=>out.social.push({site:'Hacker News',rank:i+1,points:h.points,comments:h.num_comments,t:h.title,u:'https://news.ycombinator.com/item?id='+h.objectID}))});
const names=[...feeds.map(f=>f[0]),'Bluesky','Mastodon','Hacker News'];let i=0;
await Promise.all(Array.from({length:4},async()=>{while(i<jobs.length){const k=i++;try{await jobs[k]()}catch(e){out.failed.push(names[k]+': '+(e.cause?.message||e.message))}}}));
console.log(JSON.stringify(out,null,1));
