import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import handler from './api/parse.mjs';
const require=createRequire(import.meta.url),{normalize,safeUrl}=require('./media.js');
assert.equal(safeUrl('javascript:alert(1)'),'');
const work=normalize({data:{title:'Example',author:{username:'alice'},thumbnail:'https://cdn.example/cover.jpg',medias:[{type:'video',url:'https://cdn.example/v.mp4',quality:'HD'},{type:'image',url:'https://cdn.example/image.jpg'}]}});
assert.equal(work.title,'Example');assert.equal(work.author,'alice');assert.equal(work.cover,'https://cdn.example/cover.jpg');assert.equal(work.media.length,2);assert.equal(work.media[1].type,'image');
assert.equal(normalize({result:{images:['https://cdn.example/a.jpg'],video:{url:'https://cdn.example/v'}}}).media.length,2);
let called=0;const oldFetch=globalThis.fetch,oldKey=process.env.RAPIDAPI_KEY;
function invoke(body,method='POST'){const res={headers:{},setHeader(k,v){this.headers[k]=v},status(s){this.code=s;return this},json(v){this.value=v;return this}};return handler({method,headers:{host:'example.vercel.app',origin:'https://example.vercel.app'},body},res).then(()=>res)}
try{
 delete process.env.RAPIDAPI_KEY;assert.equal((await invoke({url:'https://instagram.com/p/a'})).code,503);
 process.env.RAPIDAPI_KEY='test-only';globalThis.fetch=async (url,options)=>{called++;assert.equal(new URL(url).searchParams.get('url'),'https://www.instagram.com/p/a/?x=1&y=2');assert.equal(options.headers['x-rapidapi-key'],'test-only');return {ok:true,json:async()=>({title:'ok'})}};
 assert.equal((await invoke({url:'https://www.instagram.com/p/a/?x=1&y=2'})).value.data.title,'ok');
 assert.equal((await invoke({url:'https://instagram.com.evil.test/p/a'})).code,400);assert.equal(called,1);
 assert.equal((await invoke({},'GET')).code,405);
 globalThis.fetch=async()=>({ok:false,status:429});assert.equal((await invoke({url:'https://instagram.com/p/a'})).code,429);
 globalThis.fetch=async()=>{throw new DOMException('timeout','TimeoutError')};assert.equal((await invoke({url:'https://instagram.com/p/a'})).code,502);
 console.log('Media mapping and API handler checks passed (mocked upstream).');
}finally{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=oldKey}
