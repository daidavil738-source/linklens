'use strict';
const $=id=>document.getElementById(id);let data=[],busy=false;
function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
function message(s){$('status').textContent=s}
function render(item){
 const card=el('article',null,'result work-card');$('results').append(card);
 if(item.error){card.classList.add('work-error');card.append(el('h3','解析未完成'),el('p',item.error),el('p',item.url,'hint'));return}
 const work=MediaParser.normalize(item.response),head=el('div',null,'work-heading');
 const detected=LinkParser.parseLink(item.url).platform;
 const platform=detected==='其他网站'?new URL(item.url).hostname:detected;
 head.append(el('span',platform,'badge'),el('span','解析成功','work-state'));card.append(head);
 const title=el('h3',work.title||'解析出的作品','work-title');card.append(title);
 if(work.title.length>100){const expand=el('button','展开文案','text-btn caption-toggle');expand.onclick=()=>{const open=title.classList.toggle('expanded');expand.textContent=open?'收起文案':'展开文案'};card.append(expand)}
 if(work.author)card.append(el('p',String(work.author),'work-author'));
 const tools=el('div',null,'work-tools'),copyCaption=el('button','复制文案'),copyMedia=el('button','复制视频链接');
 async function copyValue(value,button){try{await navigator.clipboard.writeText(value);const old=button.textContent;button.textContent='已复制';setTimeout(()=>button.textContent=old,1400)}catch{message('复制失败，请检查浏览器剪贴板权限。')}}
 if(work.title){copyCaption.onclick=()=>copyValue(work.title,copyCaption);tools.append(copyCaption)}
 card.append(tools);
 const videos=work.media.filter(m=>m.type==='video'),others=work.media.filter(m=>m.type!=='video');
 function link(url,text,cls){
  const a=el('a',text,cls);a.href=url;a.rel='noopener noreferrer';
  if(cls==='download-button'||cls==='image-download'){
   a.setAttribute('download','');
   // Navigate to the supplied URL only; no modal, proxy or blob fetch.
  }else a.target='_blank';
  return a;
 }
 function errorHint(player,block){player.addEventListener('error',()=>{if(!block.querySelector('.warning'))block.append(el('p','预览暂不可用，可点击下载入口打开媒体。','warning'))})}
 if(videos.length){
  const block=el('div',null,'video-block'),stage=el('div',null,'video-stage'),player=el('video');player.controls=true;player.preload='metadata';player.playsInline=true;if(work.cover)player.poster=work.cover;
  const actions=el('div',null,'download-bar'),download=link(videos[0].url,'下载视频','download-button');player.src=videos[0].url;stage.append(player);block.append(stage);errorHint(player,block);
  if(videos.length>1){const label=el('label','视频版本','version-field'),select=el('select');select.setAttribute('aria-label','选择视频版本');videos.forEach((v,i)=>{const option=el('option',v.label||`版本 ${i+1}`);option.value=String(i);select.append(option)});select.onchange=()=>{const v=videos[Number(select.value)];player.pause();player.src=v.url;download.href=v.url;block.querySelector('.warning')?.remove()};label.append(select);actions.append(label)}
  else actions.append(el('span',videos[0].label||'视频已就绪','media-caption'));
  copyMedia.onclick=()=>copyValue(download.href,copyMedia);tools.append(copyMedia);actions.append(download);block.append(actions);card.append(block);
 }
 const gallery=el('div',null,'image-gallery');
 others.forEach((m,i)=>{const block=el('div',null,'media-item');if(m.type==='image'){const img=el('img');img.src=m.url;img.alt=`作品图片 ${i+1}`;img.loading='lazy';img.referrerPolicy='no-referrer';block.append(img,link(m.url,'下载图片','image-download'));errorHint(img,block);gallery.append(block)}else{const audio=el('audio');audio.src=m.url;audio.controls=true;audio.preload='none';block.append(audio,link(m.url,'下载音频','image-download'));errorHint(audio,block);card.append(block)}});
 if(gallery.childNodes.length)card.append(gallery);
 if(!work.media.length){if(work.cover){const img=el('img',null,'work-cover');img.src=work.cover;img.alt='作品封面';card.append(img)}card.append(el('p','未找到可用媒体，请查看原作品或接口数据。','warning'))}
 const foot=el('div',null,'work-footer');foot.append(link(item.url,'查看原作品','original-link'));const details=el('details');details.append(el('summary','接口数据'),el('pre',JSON.stringify(item.response,null,2)));foot.append(details);card.append(foot);
}
async function run(){if(busy)return;const text=$('input').value;if(text.length>20000){message('文本过长，请减少到 20 KB 以内。');return}const links=LinkParser.extract(text);if(!links.length){message('请粘贴以 https:// 或 http:// 开头的分享链接。');return}if(links.length>3){message('每次最多解析 3 条链接（每个 IP 每天 3 次）。');return}busy=true;data=[];$('results').replaceChildren();$('count').textContent='0';for(const id of ['parse','clear','example','file','export'])$(id).disabled=true;
 try{for(const [i,url]of links.entries()){message(`正在解析 ${i+1} / ${links.length}，请稍候…`);let item;try{const r=await fetch('/api/parse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(30000)});let result;try{result=await r.json()}catch{throw Error('后端未返回 JSON，请确认 api/parse.mjs 已部署到 Vercel。')}if(!r.ok){const error=Error(result.error||`请求失败（${r.status}）`);error.quota=result.quota;error.quotaBlocked=r.status===429&&result.quota?.remaining===0;throw error;}item={url,response:result.data,quota:result.quota}}catch(e){item={url,error:e.name==='TimeoutError'?'解析超时，请重试。':e.message||'网络请求失败。',quotaBlocked:e.quotaBlocked,quota:e.quota}}data.push(item);render(item);$('count').textContent=data.length;if(item.quotaBlocked)break;}message(`处理完成：${data.filter(x=>!x.error).length} 条成功，${data.filter(x=>x.error).length} 条失败。${data.findLast(x=>x.quota)?.quota?' 今日剩余额度：'+data.findLast(x=>x.quota).quota.remaining+' / 3。':''}`)}finally{busy=false;for(const id of ['parse','clear','example','file'])$(id).disabled=false;$('export').disabled=!data.length}
}
$('parse').onclick=run;$('example').onclick=()=>{$('input').value='https://www.instagram.com/p/DbGFB9YE_LI/';message('已填入示例，点击“解析作品”会调用接口。')};$('clear').onclick=()=>{if(busy)return;$('input').value='';data=[];$('results').replaceChildren();$('count').textContent='0';$('export').disabled=true;message('已清空。')};$('input').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}});
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>20000)message('请选择 20 KB 以内的 TXT 文件。');else try{$('input').value=await f.text();message('已导入，点击“解析作品”开始。')}catch{message('文件读取失败。')}e.target.value=''};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='social-works.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};

$('paste').onclick=async()=>{try{$('input').value=await navigator.clipboard.readText();message('已粘贴，点击开始解析。')}catch{message('无法读取剪贴板，请手动粘贴链接。')}};
