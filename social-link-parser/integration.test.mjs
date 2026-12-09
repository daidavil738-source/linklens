import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import handler from './api/parse.mjs';
import {dailyWindow,clientIp} from './lib/quota.mjs';
const require=createRequire(import.meta.url),{normalize,safeUrl}=require('./media.js');
assert.equal(safeUrl('javascript:alert(1)'),'');
assert.equal(normalize({data:{medias:[{type:'video',url:'https://cdn.example/v.mp4'},{type:'image',url:'https://cdn.example/a.jpg'}]}}).media.length,2);
assert.equal(dailyWindow(Date.parse('2026-12-09T15:59:59Z')).date,'2026-12-09');
assert.equal(dailyWindow(Date.parse('2026-12-09T16:00:00Z')).date,'2026-12-10');
const savedFetch=globalThis.fetch,savedEnv={...process.env};
Object.assign(process.env,{VERCEL:'1',RAPIDAPI_KEY:'test-only',UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'test-only',IP_HASH_SALT:'test-salt'});
assert.equal(clientIp({headers:{'x-forwarded-for':'::ffff:192.0.2.1'}}),'192.0.2.1');
const store=new Map();let calls=0,fail=false,redisFailure=false;
globalThis.fetch=async (url,options)=>{
 if(String(url)==='https://redis.example'){
  if(redisFailure)throw Error('offline');
  const [,script,,key,...a]=JSON.parse(options.body);let set=store.get(key);if(!set){set=new Map();store.set(key,set)}let result;
  if(script.includes('ZREMRANGEBYSCORE')){for(const [ticket,score]of set)if(score<=Number(a[0]))set.delete(ticket);if(set.size>=3)result=-1;else{set.set(a[2],Number(a[1]));result=3-set.size}}
  else if(script.includes('ZSCORE')){if(!set.has(a[0]))result=-1;else{set.set(a[0],Number(a[1]));result=3-set.size}}
  else result=set.delete(a[0])?1:0;
  return {ok:true,json:async()=>({result})};
 }
 calls++;assert.equal(new URL(url).hostname,'tiktok-instagram-facebook-snapchat-reddit-download.p.rapidapi.com');assert.equal(options.headers['x-rapidapi-key'],'test-only');
 return fail?{ok:false,status:403}:{ok:true,json:async()=>({title:'Example',medias:[{type:'video',url:'https://cdn.example/a.mp4'}]})};
};
function invoke(ip='192.0.2.1',url='https://instagram.com/p/a',method='POST'){
 const res={setHeader(){},status(s){this.code=s;return this},json(v){this.value=v;return this}};
 return handler({method,headers:{host:'example.vercel.app',origin:'https://example.vercel.app','x-forwarded-for':ip},body:{url}},res).then(()=>res);
}
try{
 const results=await Promise.all([invoke(),invoke(),invoke(),invoke()]);assert.equal(results.filter(r=>r.code===200).length,3);assert.equal(results.filter(r=>r.code===429).length,1);assert.equal(calls,3);
 assert.equal((await invoke()).code,429);assert.equal(calls,3);
 assert.equal((await invoke('192.0.2.2')).code,200);
 fail=true;assert.equal((await invoke('192.0.2.3')).code,502);fail=false;
 for(let i=0;i<3;i++)assert.equal((await invoke('192.0.2.3')).code,200);
 assert.equal((await invoke('192.0.2.3')).code,429);
 const before=calls;assert.equal((await invoke('192.0.2.4','http://127.0.0.1')).code,400);assert.equal(calls,before);
 redisFailure=true;assert.equal((await invoke('192.0.2.4')).code,503);assert.equal(calls,before);redisFailure=false;
 assert.equal((await invoke('192.0.2.4',undefined,'GET')).code,405);
 console.log('Passed: 3 concurrent successes max; IP separation; failure refund; storage fail-closed; Shanghai midnight; media mapping. Redis/upstream mocked.');
}finally{globalThis.fetch=savedFetch;for(const k of Object.keys(process.env))if(!(k in savedEnv))delete process.env[k];Object.assign(process.env,savedEnv)}
