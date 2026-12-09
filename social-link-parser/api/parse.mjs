import {reserveQuota} from '../lib/quota.mjs';
const HOST='tiktok-instagram-facebook-snapchat-reddit-download.p.rapidapi.com';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'请使用 POST 请求。'})}
 if(req.headers.origin){try{if(new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({error:'不允许跨站请求。'})}catch{return res.status(403).json({error:'来源无效。'})}}
 if(!process.env.RAPIDAPI_KEY)return res.status(503).json({error:'请在 Vercel 配置 RAPIDAPI_KEY 环境变量并重新部署。'});
 let u;try{let b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(typeof b?.url!=='string'||b.url.length>4096)throw Error();u=new URL(b.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!u.hostname.includes('.')||u.hostname.endsWith('.local')||u.hostname.endsWith('.localhost')||u.hostname.endsWith('.internal')||/^[\d.]+$/.test(u.hostname)||u.hostname.includes(':'))throw Error()}catch{return res.status(400).json({error:'请输入有效的平台公开分享链接（HTTP 或 HTTPS）。'})}
 let quota;
 try{quota=await reserveQuota(req)}catch(e){return res.status(503).json({error:e.message==='QUOTA_CONFIG'?'请在 Vercel 配置 Redis 和 IP_HASH_SALT 环境变量后重新部署。':'额度服务暂时不可用，请稍后重试。'})}
 if(!quota.allowed)return res.status(429).json({error:'该 IP 今天的 3 次免费解析额度已用完，请北京时间明天 00:00 后再试。',quota:{limit:3,remaining:0,reset:quota.reset}});
 let committed=false;
 try{const endpoint=new URL(`https://${HOST}/fetch`);endpoint.searchParams.set('url',u.href);const r=await fetch(endpoint,{headers:{'x-rapidapi-host':HOST,'x-rapidapi-key':process.env.RAPIDAPI_KEY},signal:AbortSignal.timeout(25000)});
 if(!r.ok)return res.status(r.status===429?429:502).json({error:({401:'密钥无效，请检查 Vercel 环境变量。',403:'接口未订阅或没有权限，请检查 RapidAPI 订阅。',429:'接口额度已用尽或请求过于频繁。'})[r.status]||`接口请求失败（${r.status}）。`});
 const data=await r.json();if(data?.success===false||data?.status==='error'||data?.error)return res.status(422).json({error:'接口无法解析此作品，请确认作品公开且链接有效。'});const remaining=await quota.commit();committed=true;return res.status(200).json({data,quota:{limit:3,remaining,reset:quota.reset}});
 }catch(e){return res.status(502).json({error:e.name==='TimeoutError'?'解析超时，请重试。':'接口无法访问或返回数据无效。'})}finally{if(!committed){try{await quota.release()}catch{console.error('Quota release failed; temporary reservation expires automatically.')}}}
}
