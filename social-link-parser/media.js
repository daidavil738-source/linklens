(function(root){
 function safeUrl(v){try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}}
 function normalize(payload){const media=[],seen=new Set();let title='',author='',cover='';
 function add(url,type,label=''){
  url=safeUrl(url);if(!url)return;
  const keyUrl=new URL(url);
  // Signature and tracking changes do not make a new media file. Preserve content/quality selectors.
  for(const k of [...keyUrl.searchParams.keys()])if(/^(utm_.*|token|signature|sig|expires|expire|policy|key-pair-id|x-amz-.*)$/i.test(k))keyUrl.searchParams.delete(k);
  keyUrl.hash='';keyUrl.searchParams.sort();const key=type+':'+keyUrl.href;
  if(!seen.has(key)&&media.length<100){seen.add(key);media.push({url,type,label})}
 }
 function visit(v,context='',depth=0){if(!v||depth>10)return;
 if(typeof v==='string'){const url=safeUrl(v);if(!url)return;if(/thumbnail|cover|poster|avatar/i.test(context)){if(!cover&&!/avatar/i.test(context))cover=url;return}const type=/audio|music/i.test(context)?'audio':/video|mp4|play|download|\bhd\b|\bsd\b/i.test(context)?'video':/image|photo|picture/i.test(context)?'image':/\.(mp4|webm|mov)(\?|$)/i.test(url)?'video':/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url)?'image':/\.(mp3|m4a|wav)(\?|$)/i.test(url)?'audio':'';if(type)add(url,type);return}
 if(Array.isArray(v)){v.slice(0,100).forEach(x=>visit(x,context,depth+1));return}if(typeof v!=='object')return;
 if(!title)for(const k of ['title','caption','description','text'])if(typeof v[k]==='string'&&!safeUrl(v[k])){title=v[k];break}
 if(!author){const a=v.author??v.owner??v.uploader;author=typeof a==='string'?a:a?.name||a?.username||a?.unique_id||''}
 const hint=String(v.type??v.mime??v.mime_type??v.extension??context);
 for(const [k,x]of Object.entries(v)){if(['url','src','download_url','downloadUrl','link'].includes(k)&&typeof x==='string'){const type=/video|mp4/i.test(hint)?'video':/image|photo|jpg|png|webp/i.test(hint)?'image':/audio|mp3|m4a/i.test(hint)?'audio':'';if(type){add(x,type,String(v.quality??v.resolution??''));continue}}visit(x,context+' '+k,depth+1)}
 }
 visit(payload?.data??payload?.result??payload);return {title,author,cover,media};
 }
 const api={normalize,safeUrl};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MediaParser=api;
})(globalThis);
