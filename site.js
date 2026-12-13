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
  const first = document.querySelector('.timeline li');
  if(first.dataset.version!==feed.version){
    const item=document.createElement('li'), a=document.createElement('a'), desc=document.createElement('p');
    a.href=release+'tag/v'+feed.version;a.textContent='v'+feed.version+' ↗';
    desc.textContent=feed.notes;item.append(a,desc);first.before(item);
  }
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
  const board=$('board').value;
  const button=$('firmware');
  button.nextElementSibling.hidden=!board;
  if(!board){
    button.removeAttribute('href');
    button.setAttribute('aria-disabled','true');
    button.querySelector('span').textContent='先选择硬件版本';
    button.querySelector('small').textContent='';
    $('suggestion').textContent='查看模组丝印。已有设备做 OTA 时，请选择当前运行的固件类型。';
    return;
  }
  button.removeAttribute('aria-disabled');
  $('suggestion').textContent='推荐 · '+(board==='n8r8'?'N8R8 唤醒版':'ST7789 基础版')+' / v'+feed.version+' · '+(kind==='.bin'?'空板 USB':kind==='-app.bin'?'双分区 OTA':'保留存档迁移');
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
    a.removeAttribute('aria-disabled');a.href=release+'latest';
    a.textContent='前往 GitHub Releases ↗';
    a.nextElementSibling.hidden=true;
  }
  ['route','board','kind'].forEach(id=>$(id).disabled=true);
});

const guides=[
 '连接同一 Wi-Fi 并绑定设备。靠近后平放手机，提示就绪时倾斜撒粮。鱼缸确认收到后，手机会给出触感反馈。',
 '点「手绘造鱼」，画一条头朝右的鱼，长按色块可锁定颜色。可离线生成十款，也能配置 DeepSeek 补全。',
 '点卡片选鱼，勾选可保留喜欢的款式。换一批时只替换未勾选的鱼，传说和闪光鱼有专属登场效果。',
 '点「调整选中鱼」。改色、变异或输入名字，满意后点「制作并存入鱼库」。',
 '靠近鱼缸后点「放入鱼缸」。也可以先留在鱼库，以后再放养。缸内档案会记录它的体型和亲密度。',
 '进入设备页调节主题、棱镜、水声与闹钟，也可以备份鱼缸和检查更新。'
];
const tour=[...document.querySelectorAll('#tour button')];
let step=0;
function selectStep(i){
  step=i;
  tour.forEach((item,n)=>item.setAttribute('aria-pressed',String(n===step)));
  $('screen').src='./'+tour[i].dataset.step+'.png';
  $('screen').alt=tour[i].textContent+'操作画面';
  $('explain').textContent=guides[i];
  $('stepNext').textContent=i===tour.length-1?'从头演示 ↻':'下一步 →';
}
tour.forEach((btn,i)=>btn.onclick=()=>selectStep(i));
$('stepNext').onclick=()=>selectStep((step+1)%tour.length);
selectStep(0);

const modules=[
  ['ST7789',['SCL / SCK','SDA / MOSI','CS','DC / A0','RST / RES','BL 背光'],[12,11,10,9,8,-1]],
  ['INMP441',['SCK / BCLK','WS / LRCLK','SD','说话键'],[15,16,17,7]],
  ['MAX98357A',['BCLK','LRC / WS','DIN'],[4,5,6]]
];
const allowed=[1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,21,38,39,40,41,42,47,48];
let pins=modules.map(m=>m[2].slice()),active=0;
const moduleButtons=[...document.querySelectorAll('#modules button')];
function conflicts(){
  const used=new Map(), problems=[];
  pins.forEach((group,i)=>group.forEach((pin,j)=>{
    if(pin<0)return;
    const name=modules[i][0]+' '+modules[i][1][j];
    if(used.has(pin))problems.push('GPIO '+pin+' 被 '+used.get(pin)+' 和 '+name+' 同时使用');
    else used.set(pin,name);
  }));
  for(let i=1;i<3;i++){
    const off=pins[i].slice(0,3).filter(n=>n===-1).length;
    if(off && (off!==3 || (i===1 && pins[i][3]!==-1)))problems.push('禁用 '+modules[i][0]+' 时请将该组全部设为不接');
  }
  $('pinStatus').className=problems.length?'error':'';
  $('pinStatus').textContent=problems.join('。') || '✓ 编号无冲突。请再核对板载 RGB 灯等外设占用。';
}
function showModule(index){
  active=index;
  moduleButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  const [name,signals]=modules[index];
  $('part').textContent=name;
  $('pins').replaceChildren();
  signals.forEach((signal,i)=>{
    const row=document.createElement('label'), line=document.createElement('i'), select=document.createElement('select');
    const label=document.createElement('span');label.textContent=signal;
    select.setAttribute('aria-label',name+' '+signal);
    line.style.color=['#70efcf','#83befa','#ffb573','#e597bd','#dab0f7','#f8dc74'][i];
    if(index!==0 || [2,4,5].includes(i))select.add(new Option('不接 (-1)',-1));
    allowed.forEach(n=>select.add(new Option('GPIO '+n,n)));
    select.value=pins[index][i];
    const update=()=>{
      pins[index][i]=Number(select.value);row.classList.toggle('off',select.value==='-1');conflicts();
    };
    select.onchange=update;
    row.append(label,line,select);$('pins').append(row);update();
  });
}
moduleButtons.forEach((btn,i)=>btn.onclick=()=>showModule(i));
$('resetPins').onclick=()=>{pins=modules.map(m=>m[2].slice());showModule(active);};
showModule(0);
