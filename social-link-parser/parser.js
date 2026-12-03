(function(root){
  'use strict';
  const isHost=(h,d)=>h===d||h.endsWith('.'+d);
  function parseLink(raw){
    let u;try{u=new URL(raw)}catch{return {original:raw,error:'链接格式无效'}}
    if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return {original:raw,error:'仅支持不含登录凭据的 HTTP/HTTPS 链接'};
    const h=u.hostname.toLowerCase(),p=u.pathname.split('/').filter(Boolean);
    let platform='其他网站',type='链接',id='',account='',short=false;
    const host=d=>isHost(h,d);
    if(host('douyin.com')||host('iesdouyin.com')){platform='抖音';short=h==='v.douyin.com';if(['video','note'].includes(p[0])){type=p[0]==='video'?'视频':'图文';id=p[1]||''}if(p[0]==='user'){type='主页';account=p[1]||''}}
    else if(host('kuaishou.com')||host('gifshow.com')){platform='快手';short=['v.kuaishou.com','v.gifshow.com'].includes(h);if(['short-video','photo'].includes(p[0])){type='视频';id=p[1]||''}if(p[0]==='profile'){type='主页';account=p[1]||''}}
    else if(host('xiaohongshu.com')||host('xhslink.com')){platform='小红书';short=host('xhslink.com');if(p[0]==='explore'||(p[0]==='discovery'&&p[1]==='item')){type='笔记';id=p.at(-1)||''}if(p[0]==='user'&&p[1]==='profile'){type='主页';account=p[2]||''}}
    else if(host('bilibili.com')||host('b23.tv')){platform='Bilibili';short=host('b23.tv');if(p[0]==='video'){type='视频';id=p[1]||''}if(h==='space.bilibili.com'){type='主页';account=p[0]||''}}
    else if(host('youtube.com')||host('youtu.be')){platform='YouTube';if(host('youtu.be')){id=p[0]||'';type='视频'}else if(p[0]==='watch'){id=u.searchParams.get('v')||'';type='视频'}else if(['shorts','live'].includes(p[0])){type=p[0]==='shorts'?'短视频':'直播';id=p[1]||''}else if((p[0]||'').startsWith('@')){account=p[0];type='主页'}else if(p[0]==='channel'){account=p[1]||'';type='频道'}}
    else if(host('tiktok.com')){platform='TikTok';short=['vm.tiktok.com','vt.tiktok.com'].includes(h)||p[0]==='t';if((p[0]||'').startsWith('@')){account=p[0];type='主页';if(['video','photo'].includes(p[1])){id=p[2]||'';type=p[1]==='video'?'视频':'图文'}}}
    else if(host('instagram.com')){platform='Instagram';if(['p','reel','reels','tv'].includes(p[0])){id=p[1]||'';type=p[0]==='p'?'帖子':'视频'}else if(p[0]==='stories'){account=p[1]||'';id=p[2]||'';type='限时动态'}else if(p[0]&&!['share','accounts','explore','direct'].includes(p[0])){account=p[0];type='主页'}if(p[0]==='share')short=true}
    else if(host('x.com')||host('twitter.com')||host('t.co')){platform='X / Twitter';short=host('t.co');if(p[1]==='status'){account=p[0]==='i'?'':p[0];id=p[2]||'';type='帖子'}else if(p[0]&&!['home','search','intent','i','share'].includes(p[0])&&!short){account=p[0];type='主页'}}
    else if(host('weibo.com')||host('weibo.cn')){platform='微博';if(p[0]==='detail'||p[0]==='status'){id=p[1]||'';type='帖子'}else if(p[0]==='u'){account=p[1]||'';type='主页'}else if(p.length===2){account=p[0];id=p[1];type='帖子'}}
    else if(host('facebook.com')||host('fb.watch')){platform='Facebook';short=host('fb.watch')||p[0]==='share';if(p[0]==='reel'){id=p[1]||'';type='视频'}else if(u.searchParams.has('v')){id=u.searchParams.get('v');type='视频'}else if(p.includes('posts')){id=p[p.indexOf('posts')+1]||'';account=p[0];type='帖子'}else if(p[0]==='profile.php'){account=u.searchParams.get('id')||'';type='主页'}else if(u.searchParams.has('story_fbid')){id=u.searchParams.get('story_fbid');type='帖子'}}
    // Remove only known marketing fields. Preserve access tokens, timestamps and content selectors.
    const clean=new URL(u.href);for(const k of [...clean.searchParams.keys()])if(/^utm_/i.test(k)||['fbclid','gclid','igshid','igsh','si','spm_id_from','vd_source'].includes(k.toLowerCase()))clean.searchParams.delete(k);
    if(h==='twitter.com')clean.hostname='x.com';
    return {original:raw,platform,type:short?'短链接 / 分享跳转':type,id,account,url:clean.href,short,notice:short?'短链接需要在原平台跳转后，再复制完整地址解析。':platform==='其他网站'?'暂不支持该平台，仅整理链接。':''};
  }
  function extract(text){return [...new Set((text.match(/https?:\/\/[^\s<>"\u3000]+/gi)||[]).map(s=>s.replace(/[，。；！？、）】》」』,;!?)\]}]+$/g,'')))];}
  const api={parseLink,extract};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LinkParser=api;
})(globalThis);
