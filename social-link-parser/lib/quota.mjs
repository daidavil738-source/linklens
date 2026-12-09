import {createHmac,randomUUID} from 'node:crypto';
import {isIP} from 'node:net';
const RESERVE=`redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',ARGV[1]); local n=redis.call('ZCARD',KEYS[1]); if n>=3 then return -1 end; redis.call('ZADD',KEYS[1],ARGV[2],ARGV[3]); redis.call('EXPIREAT',KEYS[1],ARGV[4]); return 2-n`;
const COMMIT=`if not redis.call('ZSCORE',KEYS[1],ARGV[1]) then return -1 end; redis.call('ZADD',KEYS[1],'XX',ARGV[2],ARGV[1]); return 3-redis.call('ZCARD',KEYS[1])`;
const RELEASE=`return redis.call('ZREM',KEYS[1],ARGV[1])`;
export function dailyWindow(now=Date.now()){
 const date=new Date(now+8*3600000).toISOString().slice(0,10);
 const reset=Math.floor((Date.parse(date+'T00:00:00+08:00')+86400000)/1000);
 return {date,reset};
}
export function clientIp(req){
 // Trust forwarding headers only when running behind Vercel's edge.
 const forwarded=process.env.VERCEL==='1'?req.headers['x-forwarded-for']:req.socket?.remoteAddress;
 let ip=String(Array.isArray(forwarded)?forwarded[0]:forwarded||'').split(',')[0].trim();
 if(ip.startsWith('::ffff:')&&isIP(ip.slice(7))===4)ip=ip.slice(7);
 if(!isIP(ip))throw Error('IP_UNAVAILABLE');
 if(isIP(ip)===6)ip=new URL('http://['+ip+']/').hostname.slice(1,-1);
 return ip;
}
async function evalRedis(script,key,args){
 const endpoint=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(!endpoint||!token||!process.env.IP_HASH_SALT)throw Error('QUOTA_CONFIG');
 const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',script,'1',key,...args.map(String)]),signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error('QUOTA_STORAGE');const result=await r.json();if(result.error||!Number.isInteger(result.result))throw Error('QUOTA_STORAGE');return result.result;
}
export async function reserveQuota(req){
 if(!process.env.IP_HASH_SALT)throw Error('QUOTA_CONFIG');
 const ip=clientIp(req),now=Math.floor(Date.now()/1000),{date,reset}=dailyWindow();
 const hash=createHmac('sha256',process.env.IP_HASH_SALT).update(ip).digest('hex');
 const key='linklens:daily:v1:'+date+':'+hash,ticket=randomUUID();
 const remaining=await evalRedis(RESERVE,key,[now,now+90,ticket,reset+86400]);
 return {allowed:remaining>=0,remaining:Math.max(0,remaining),reset,
 async commit(){const left=await evalRedis(COMMIT,key,[ticket,reset]);if(left<0)throw Error('QUOTA_EXPIRED');return left},
 async release(){await evalRedis(RELEASE,key,[ticket])}};
}
