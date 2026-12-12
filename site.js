"use strict";
const $ = id => document.getElementById(id);
const repo = 'leebo/prism-aquarium-releases';
const release = 'https://github.com/' + repo + '/releases/';
const routes = ['https://gh-proxy.com/', 'https://ghproxy.net/', ''];
const key = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAn/M4r3EBHrkQY62HWoZwBJfQnkFKqeXCN8abTf3hiUKo3/98/UvKMFPWq/20hBTPIppjXmK1z1io3X1+ZfG+Kb38lP7CNSo0Plt7/sseZ30TBYBagPc3K9YLnTi/JYIyoE+F9buMIhzVWbMJLTDxPaqY7IQxXfjVGo6eX7b/LcO+SSf7Al1E9S2XjWMwpBFZxCznrn34S+ObzUqyhP3v7FXwRMKkDCHzenokkf/Z7mOO3ELFlt/3rGH3+287j+5vgvoc2gN/zt9cEc1/CGa0yGcqLbuzFs1m0RzabqPVwqzoNgwZV0vCCkuaJj9xdqkJrse2VWMFNRm2MjOHdUzClwIDAQAB';
const scenes = [
  ['aquarium-shiny.gif', '', '小丑鱼与闪光鱼'],
  ['aquarium-scenes.gif', 'quad', '雨天鱼缸'],
  ['aquarium-christmas.gif', '', '圣诞雪景'],
  ['aquarium-scenes.gif', 'quad night', '海底星空']
];
document.querySelectorAll('[data-scene]').forEach(button => {
  button.onclick = () => {
    const [src, style, alt] = scenes[button.dataset.scene];
    const img = $('scene');
    img.src = src;
    img.className = style;
    img.alt = alt;
    document.querySelectorAll('[data-scene]').forEach(el => el.setAttribute('aria-pressed',String(el===button)));
  };
});
const warning = {
  '-app.bin': '适用于已有双分区的鱼缸。在 App 中选择 Wi-Fi 升级，上传前自动备份。',
  '.bin': '仅用于空板。完整镜像从 0x0 写入，会覆盖已有存档。保留旧数据请改选迁移包。',
  '-migration.zip': '仅用于本项目旧版单分区。请先备份 NVS，再按压缩包内说明用 USB 迁移。'
};
const decode = s => Uint8Array.from(atob(s), c=>c.charCodeAt(0));
let feed;
async function loadFeed(){
  const algo = {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
  const verifier = await crypto.subtle.importKey('spki',decode(key),algo,false,['verify']);
  const response = await fetch('./update.json',{cache:'no-store'});
  if(!response.ok)throw Error('manifest');
  const message = await response.json();
  const bytes = decode(message.payload);
  if(!await crypto.subtle.verify(algo,verifier,decode(message.signature),bytes))throw Error('signature');
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if(data.repo!==repo || data.app!=='cn.prism.aquarium' || !/^\d+\.\d+$/.test(data.version) || data.code<13)throw Error('release');
  feed = data;
  $('notes').textContent = feed.notes;
  $('version').textContent = 'v' + feed.version + ' · 稳定版';
  document.querySelector('.ver').textContent = 'v' + feed.version;
  $('trust').textContent = '✓ 已验证发布清单签名';
  $('trust').className = 'ok';
  render();
}
function link(id,filename){
  const file=feed.files[filename], a=$(id), panel=a.nextElementSibling;
  a.href=routes[$('route').value]+release+'download/v'+feed.version+'/'+filename;
  a.querySelector('small').textContent = (file.size/1048576).toFixed(2)+' MB';
  panel.querySelector('code').textContent = filename+'\nSHA-256\n'+file.sha256;
  const input=panel.querySelector('input'), output=panel.querySelector('output');
  input.value='';output.textContent='';
  input.onchange=async()=>{
    const selected=input.files[0];
    if(!selected)return;
    if(selected.size!==file.size){output.textContent='文件大小不符，请检查版本和板型。';return;}
    try{
      const hash=await crypto.subtle.digest('SHA-256',await selected.arrayBuffer());
      if(input.files[0]!==selected)return;
      const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
      output.textContent=hex===file.sha256?'✓ 校验通过，文件与发布版本一致。':'摘要不符，请勿安装。建议切换线路重新下载。';
    }catch{output.textContent='无法读取文件，请重新选择。';}
  };
}
function render(){
  const kind=$('kind').value;
  $('warning').textContent=warning[kind];
  $('warning').className=kind==='-app.bin'?'':'risk';
  $('firmware').querySelector('span').textContent=kind==='-app.bin'?'下载 OTA 固件':kind==='.bin'?'下载完整镜像':'下载迁移包';
  if(!feed)return;
  link('apk','prism-aquarium.apk');
  link('firmware','aquarium-s3-'+$('board').value+kind);
}
['route','board','kind'].forEach(id=>$(id).onchange=render);
render();
loadFeed().catch(()=>{
  feed=null;
  $('notes').textContent='无法验证清单，请前往 GitHub Releases 核对文件来源。';
  $('trust').textContent='清单未验证';
  for(const id of ['apk','firmware']){
    const a=$(id);
    a.href=release+'latest';
    a.textContent='前往 GitHub Releases ↗';
    a.nextElementSibling.hidden=true;
  }
  ['route','board','kind'].forEach(id=>$(id).disabled=true);
});
