// Turns collected feeds into the live headline list the page reads. Usage: node live.mjs out.json > live.json
import fs from 'node:fs';
const o=JSON.parse(fs.readFileSync(process.argv[2]));
const STATE=/al jazeera|^dw\b|deutsche welle|france 24|cgtn|xinhua|global times|^rt$|tass|sputnik|voice of america|^voa|\btrt\b|press ?tv|anadolu|china daily|ukrinform|radio free/i;
const ALT=/novara|canary|byline|opendemocracy|declassified|unherd|spiked|the conversation|middle east eye|intercept|democracy now|^reason|drop site|zeteo|common dreams|jacobin|bellingcat|nation\.cymru|the ferret|bella caledonia|404 media|truthout|breitbart|the national scot|mondoweiss/i;
const SKIP=/\bsports?\b|football|facebook|privacy notice|^subscribe|player ratings|\bodds\b|prediction|v(s)?\.? .*(premier league|preview)|quiz|fixtures|horoscope|crossword/i;
const FEED={'BBC UK':'uk','Google UK':'uk','Google Nation':'uk','BBC World':'world','Google World':'world','BBC europe':'europe','BBC us_and_canada':'us','BBC middle_east':'mideast','BBC asia':'asia','BBC africa':'africa','BBC latin_america':'americas'};
const WORDS=[['mideast',/\b(gaza|israeli?|iran(ian)?|iraqi?|syria|lebanon|beirut|yemen|houthis?|saudi|hormuz|hezbollah|hamas|netanyahu|west bank)\b/i],['africa',/\b(africa|nigeria|sudan|congo|ebola|kenya|ethiopia|somalia|mozambique|ghana|uganda)\b/i],['asia',/\b(china|chinese|japan|taiwan|india|pakistan|bangladesh|korea|philippin\w+|indonesia|mongolia|kashmir|australia|singapore|myanmar)\b/i],['americas',/\b(cuban?|havana|venezuela|brazil|mexico|colombia|argentina|canada|peru|ecuador|haiti|chile)\b/i],['europe',/\b(ukrain\w+|kyiv|russian?|putin|finland|german\w*|france|french|spain|italy|poland|serbia|\bEU\b|vatican)\b/i],['uk',/\b(UK|britain|british|england|scotland|scottish|wales|welsh|northern ireland|burnham|NHS|london|labour)\b/i],['us',/\b(US|U\.S\.|trump|congress|california|texas|white house|democrats?|republicans?|new york|washington)\b/]];
const seen=new Set,items=[],norm=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
for(const [n,f] of Object.entries(o.feeds))for(const i of f.items){
 const at=Date.parse(i.at);if(!(Date.now()-at<864e5)||at>Date.now()+6e5||!/^https:\/\//.test(i.u))continue;
 const out=n.startsWith('BBC')?'BBC':(i.o||n).replace(/^BBC News$/,'BBC').replace(/^DW\.com$/,'DW'),t=i.t.replace(new RegExp('\\s+[-|]\\s+'+(i.o||n).replace(/[^\w ]/g,'.')+'$','i'),'');
 if(t.length<18||SKIP.test(t)||SKIP.test(out)||/\/sport\//.test(i.u))continue;const k=norm(out+' '+t);if(seen.has(k))continue;seen.add(k);
 const hit=WORDS.find(([,x])=>x.test(t))?.[0],local=/^(BBC (england|scotland|wales|northern_ireland)|Google (Scotland|Wales|Northern|Yorkshire|Manchester|Birmingham|Bristol|Newcastle))/.test(n);
 const base=local?'uk':FEED[n];
 items.push({t,u:i.u,o:out,k:STATE.test(out)?'state':ALT.test(out)?'alt':'main',v:/youtube/i.test(out)?1:undefined,r:base&&base!=='world'?base:hit||'world',at})}
items.sort((a,b)=>b.at-a.at);
if(items.length<60){console.error(`Only ${items.length} headlines, keeping the last good file`,o.failed);process.exit(1)}
console.error(items.length,'headlines; failed:',o.failed);
console.log(JSON.stringify({at:Date.now(),failed:o.failed.map(x=>x.split(':')[0]),items:items.slice(0,500)}));
