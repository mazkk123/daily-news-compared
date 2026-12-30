// Merges Claude's writing with found links. Usage: node build.mjs editorial.json found.json YYYY-MM-DD > edition.json
import fs from 'node:fs';
const [e,f]=process.argv.slice(2,4).map(x=>JSON.parse(fs.readFileSync(x))),by=Object.fromEntries(f.map(x=>[x.id,x]));
const stories=e.stories.map(s=>{const g=by[s.id];if(!g||!g.sources.length)throw Error('no links for '+s.id);
 if(s.title.split(/\s+/).length>13||s.summary.split(/\s+/).length>48)console.error('long:',s.id);
 const drop=new RegExp(s.drop||'^$','i');delete s.drop;
 return {...s,global:!!s.global,outlets:g.outlets,mix:g.mix,sources:g.sources.filter(x=>!drop.test(x.outlet+' '+x.title)).map(({d,...x})=>x),social:g.social.score==null?{score:null,note:'Not in the Bluesky, Mastodon or Hacker News trend lists checked.',links:[]}:{score:g.social.score,note:g.social.raw.slice(0,3).join('. ')+'.',links:g.social.links}}});
console.log(JSON.stringify({date:process.argv[4],updatedAt:Date.now(),briefs:e.briefs,brief:e.briefs.world,stories}));
