[index.html](https://github.com/user-attachments/files/35906533/index.html)
<!DOCTYPE html>
<!--
小陽台島｜單一 HTML 檔（給朋友調整用）
================================================================
結構：一個檔案，純 HTML + CSS + JavaScript，沒有框架、沒有建置步驟。
  <style>   樣式（CSS 變數在 :root，夜間模式是 [data-theme="dark"]）
  <script>  全部邏輯：
    - 資料：全域物件 S = { plants:[], inv:[], logs:[], season:'s'|'w' }
    - 畫面：today() plants() gallery() inv() logs() 回傳 HTML 字串，render() 塞進 #app
    - 事件：檔案底部單一 click 監聽，依 data-act 分派（switch(a)）
    - 彈出視窗：sheet(html)；詳情 pView()、編輯 pSheet()、倉庫 iSheet()、快照 snapSheet()

資料格式
  plant: {id,name,cat,sun,ivS,ivW,tm,rain,soil,fam,season,temp,water,fert,tip,date,note,ai,dead}
         ivS/ivW=夏/冬澆水間隔(天)，tm=夏季每天次數(1|2)，rain=淋得到雨(0|1)
  inv:   {id,c,n,ph,lv}   c=類別，ph=酸鹼色標，lv=庫存 0足夠/1快沒了/2缺貨
  log:   {id,t,y,p,fert,note,ph,r,by,ow}
         y: w澆水 f施肥 p快照 d小天使 r今天下雨；t=毫秒時間；ph=照片(資產id或true)；
         r=1 代表雨水澆水；by=記錄者id；ow=1 代表管理者

這份檔案原本跑在 Claude Artifact 平台，下列地方依賴平台（window.claude）：
  claude.use('db')        雲端資料庫   → boot()、flush()、docs()、loadNames()
  claude.use('assets')    照片雲端儲存 → upPh()、case'sns'（AS.upload）、hyd()（/_blob/ 圖片網址）
  claude.use('sample')    智能填寫     → case'ai'（sm.json）
  claude.use('user')      登入者與權限 → boot()（isOwner、id、profiles）
  claude.use('downloads') 下載備份檔   → case'dl'
要換成自己的後端，主要改上面這幾個函式；畫面和功能邏輯不用動。
雲端資料庫的文件結構：app/plants {list,season}、app/inv {list}、logs/YYYY-MM {l:[log...]}。

單獨用瀏覽器開這個檔會怎樣？
  找不到 window.claude，會自動退回「本機模式」：資料存在這個瀏覽器的 localStorage，
  照片存在 IndexedDB。上方會出現黃色提示。智能填寫、下載備份、家人共用不能用。
  備份/還原可以用日記頁的文字框（複製/貼上）。
家人共用（Google 試算表雲端）
  在「日記 → ⚙️ 設定 → ☁️ 雲端同步」貼上 Apps Script 網址（後端程式見 Code.gs）後，改用 Google 試算表存資料：
  gget() 讀全部、gflush() 只上傳有變動的列（syn 記錄已同步內容）、pull() 每分鐘或回到 App 時抓最新。
  照片上傳到雲端硬碟，log.ph = 'g:'+檔案id。成員 S.members = [{id,name,av,ow}]，ME 存在 localStorage。
  plant.own = 主人的成員 id（空字串 = 大家的）。色系存在 localStorage 'isl-cs'。
已知限制：同一株植物兩人同時編輯，後存的覆蓋先存的（澆水等紀錄是一筆一列，不會互蓋）。
================================================================
-->
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#a9cba3">
<title>小陽台島</title>
<link href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&display=swap" rel="stylesheet">
<style>
:root{--bg:#a9cba3;--card:#fff;--ink:#2f3d2f;--sub:#6b7d66;--line:#e0eedb;--g:#2e8a67;--gd:#216b4e;--g2:#e3f1de;--b:#8ed6cb;--bd:#58b3a6;--bt:#0f4a44;--r:#d9604f;--y:#f6c443;--sh:#86ad82;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);color-scheme:light}
:root[data-theme="dark"]{--bg:#3a5a40;--card:#2f4233;--ink:#eef6e8;--sub:#b8cdb2;--line:#3f5a44;--g:#3a9c78;--gd:#2a7459;--g2:#3a5440;--b:#3d8a82;--bd:#2d6c66;--bt:#e8fffd;--sh:#243a29;color-scheme:dark}
*{box-sizing:border-box}
html{scroll-padding-top:env(safe-area-inset-top,0px)}
body{margin:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cpath d='M24 10c12 7 15 20 0 34-15-14-12-27 0-34z' fill='%23fff' fill-opacity='.16'/%3E%3Cpath d='M72 58c12 7 15 20 0 34-15-14-12-27 0-34z' fill='%23fff' fill-opacity='.16' transform='rotate(30 72 75)'/%3E%3C/svg%3E") 0 0/96px 96px var(--bg);color:var(--ink);font-family:'源泉圓體','GenSenRounded TW','GenSenRounded','Zen Maru Gothic','Noto Sans TC',system-ui,sans-serif;font-weight:500;line-height:1.45}
#app{max-width:560px;margin:0 auto;padding:12px 14px 104px}
h2{margin:0;font-size:22px;font-weight:900}h3{margin:0 0 10px;font-size:20px;font-weight:900}
small{color:var(--sub);font-size:12.5px;display:block}#app>small{color:var(--ink);margin:4px 2px}
.card{background:var(--card);border:3px solid var(--line);border-radius:24px;box-shadow:0 4px 0 var(--sh);padding:12px 14px;margin:12px 0}
.top{display:flex;justify-content:space-between;align-items:center;margin:6px 0 10px;gap:8px;background:var(--g2);border-radius:22px;padding:10px 14px;box-shadow:0 3px 0 var(--sh)}
.hero{display:flex;gap:10px;align-items:center;margin:4px 0 12px}
.av svg{width:100%;height:100%;display:block}.av{cursor:pointer;overflow:hidden;font-size:44px;width:68px;height:68px;border-radius:50%;background:var(--g2);border:3px solid var(--g);display:grid;place-items:center;flex:none}
.bub{position:relative;background:var(--card);border:3px solid var(--line);border-radius:22px;padding:8px 14px;flex:1}
.bub:before{content:"";position:absolute;left:-11px;top:24px;width:16px;height:16px;background:var(--card);border-left:3px solid var(--line);border-bottom:3px solid var(--line);transform:rotate(45deg)}
.bub b{font-weight:900}
.bar{height:16px;border-radius:99px;background:var(--line);overflow:hidden;margin:4px 0}.bar i{display:block;height:100%;background:var(--g);border-radius:99px;transition:width .3s}
.btn{border:0;border-radius:99px;background:var(--g);color:#fff;font:inherit;font-weight:900;padding:10px 18px;box-shadow:0 3px 0 var(--gd);cursor:pointer;display:inline-block;text-align:center}
.btn.s{padding:6px 13px;font-size:13px}.btn.alt{background:var(--b);color:var(--bt);box-shadow:0 3px 0 var(--bd)}.btn.red{background:var(--r);box-shadow:0 3px 0 #9d443b}
.btn:active,.chk:active{transform:translateY(2px);box-shadow:none}
.acts{display:flex;gap:10px;margin:10px 0}.acts .btn{flex:1}
.seg{display:flex;background:var(--line);border-radius:99px;padding:4px;gap:4px}.seg button{flex:1;border:0;border-radius:99px;background:none;font:inherit;font-weight:900;color:var(--sub);padding:8px}.seg .on{background:var(--card);color:var(--ink)}
.chips{display:flex;gap:8px;overflow-x:auto;padding:6px 2px 8px}.chip{flex:none;border:2px solid var(--line);background:var(--card);border-radius:99px;padding:6px 12px;font:inherit;font-weight:700;color:var(--ink)}.chip.on{background:var(--g);border-color:var(--g);color:#fff}
.gh{display:flex;justify-content:space-between;align-items:center;margin:16px 4px 4px;font-weight:900}
.row{display:flex;align-items:center;gap:10px;padding:7px 0}.row.sm{padding:4px 0}.gr{flex:1;min-width:0}.gr b{display:block}
.pl{background:var(--card);border:3px solid var(--line);border-radius:20px;padding:8px 10px;margin:8px 0}
.chk{width:40px;height:40px;border-radius:50%;border:3px solid var(--bd);background:var(--card);font-size:22px;color:#fff;font-weight:900;flex:none;cursor:pointer}.chk.on{background:var(--g);border-color:var(--gd)}
.ib{border:0;background:var(--g2);border-radius:50%;width:38px;height:38px;font-size:18px;flex:none;color:var(--ink)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.grid .card{margin:0}
.pc{text-align:center;cursor:pointer}.pc b{display:block;margin-top:6px}
.th{width:76px;height:76px;border-radius:50%;object-fit:cover;background:var(--g2);border:3px solid var(--g);display:grid;place-items:center;font-size:36px;margin:0 auto}
.pill{border:0;border-radius:99px;padding:6px 12px;font:inherit;font-weight:900;font-size:13px;background:var(--g2);color:var(--ink)}.l1{background:var(--y);color:#4a3600}.l2{background:var(--r);color:#fff}
.lg{display:flex;gap:10px;align-items:flex-start}.lg>span{font-size:24px}
.dh{font-weight:900;margin:16px 4px 0;color:var(--ink)}
.big{width:100%;max-width:170px;aspect-ratio:3/4;object-fit:cover;border-radius:3px;border:4px solid #fffdf7;box-shadow:0 2px 6px rgba(0,0,0,.25);margin-top:6px;display:block}
.shop{background:var(--g2)}details summary{font-weight:900;cursor:pointer}
.nav{position:fixed;left:0;right:0;bottom:0;display:flex;background:var(--card);border-top:3px solid var(--line);padding:6px 6px calc(6px + env(safe-area-inset-bottom,0px));z-index:20}
.nav button{flex:1;border:0;background:none;font:inherit;font-weight:900;font-size:12px;color:var(--sub);border-radius:18px;padding:6px 0}.nav button span{display:block;font-size:24px}.nav .on{background:var(--g2);color:var(--ink)}
.sh{position:fixed;inset:0;z-index:50;display:flex;align-items:flex-end}.sh[hidden]{display:none}
.bd{position:absolute;inset:0;background:rgba(40,30,20,.5)}
.pn{position:relative;width:100%;max-width:560px;margin:0 auto;max-height:90%;overflow:auto;background:var(--g2);border-radius:28px 28px 0 0;border:3px solid var(--line);padding:18px 16px calc(20px + env(safe-area-inset-bottom,0px))}
.x{position:absolute;right:12px;top:12px;border:0;background:var(--line);border-radius:50%;width:34px;height:34px;color:var(--ink);font-size:16px}
label{display:block;font-weight:700;font-size:13px;margin:8px 0}
input,select,textarea{width:100%;font:inherit;font-weight:500;color:var(--ink);background:var(--card);border:3px solid var(--line);border-radius:16px;padding:9px 12px;margin-top:3px}
textarea{min-height:70px}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.strip{display:flex;gap:8px;overflow-x:auto;margin:6px 0}.strip div{flex:none;font-size:11px;color:var(--sub);text-align:center}.strip img{width:72px;height:96px;object-fit:cover;border-radius:3px;border:3px solid #fffdf7;box-shadow:0 2px 5px rgba(0,0,0,.25);display:block}
.pv img{width:100%;border-radius:18px;margin:8px 0}
.gg{display:grid;grid-template-columns:1fr 1fr;gap:20px 14px;padding:8px 4px}.pol{position:relative;background:#fffdf7;color:#4a3d30;padding:8px 8px 10px;border-radius:4px;box-shadow:0 3px 8px rgba(40,60,40,.35);transform:rotate(var(--rot,0deg));cursor:pointer;text-align:center}.pol:before{content:"";position:absolute;top:-8px;left:50%;width:54px;height:16px;margin-left:-27px;background:rgba(246,196,67,.75);transform:rotate(-3deg)}.pol img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:2px;display:block;margin:0;background:#e8eadf}.pol b{display:block;margin-top:8px;font-size:14px;font-weight:900}.pol small{color:#8a7a68;font-size:12px}
.vh{display:flex;gap:12px;align-items:center;margin-bottom:8px}.vh .th{margin:0;flex:none}.blk summary{font-weight:900;cursor:pointer}.blk>div{margin-top:6px}.kv{padding:3px 0}.kv span{display:inline-block;min-width:78px;font-weight:700;color:var(--sub);margin-right:6px}.kv span.on{color:var(--ink);background:var(--g2);border-radius:99px;padding:0 10px}
#pq{margin:4px 0 0}.tag{display:inline-block;margin-top:4px;background:var(--g2);color:var(--ink);border-radius:99px;padding:2px 10px;font-size:12px;font-weight:700}
.mav{display:inline-block;width:18px;height:18px;vertical-align:-4px;margin-right:2px}.mav svg{width:100%;height:100%;display:block}.chip.on[style]{outline:3px solid var(--ink);outline-offset:2px}#avp svg{width:100%;display:block}
#ts{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:8px 16px;border-radius:99px;font-weight:900;z-index:99}#ts[hidden]{display:none}
</style>
</head>
<body>
<div id="app"></div>
<nav class="nav">
<button data-act="nv" data-t="today"><span>💧</span>今天</button>
<button data-act="nv" data-t="plants"><span>🌱</span>植物</button>
<button data-act="nv" data-t="gallery"><span>🖼️</span>相簿</button>
<button data-act="nv" data-t="inv"><span>🧺</span>倉庫</button>
<button data-act="nv" data-t="logs"><span>📖</span>日記</button>
</nav>
<div class="sh" id="sh" hidden><div class="bd" data-act="x"></div><div class="pn"><button class="x" data-act="x">✕</button><div id="sc"></div></div></div>
<div id="ts" hidden></div>
<script>
const $=s=>document.querySelector(s),D=864e5,KEY='isl1';
const CAT={仙人掌:'🌵',多肉塊根:'🪴',香草:'🌿',觀葉:'🍃',草花:'🌻',木本:'🌳',蕨類:'☘️',待確認:'❓'};
const PH=['','🔴','🟠','🟢','🔵','🟣'],PHN={'🔴':'酸性','🟠':'微酸','🟢':'中性','🔵':'微鹼','🟣':'鹼性'},LV=[['足夠','😊'],['快沒了','😟'],['缺貨','🛒']],IC=['土壤','肥料','裝飾','基底','工具'];
const SUN=[['☀️','全日照'],['☀️⛅','半日照'],['⛅','明亮散光'],['⛅☁️','耐陰']];
const P=[['發財樹','木本',7,'☀️','🔴','錦葵科'],['玉蝶','多肉塊根',21,'☀️','🔴','景天科'],['金盛丸','仙人掌',21,'☀️⛅','🔴','仙人掌科'],['白烏帽子','仙人掌',21,'☀️','🔴','仙人掌科'],['鬼瓦','多肉塊根',21,'☀️⛅','🔴','阿福花科'],['蝴蝶之舞錦','多肉塊根',21,'☀️','🔴','景天科'],['子持蓮華','多肉塊根',21,'☀️⛅','🔴','景天科'],['白海豚沙漠玫瑰','多肉塊根',10,'☀️','','夾竹桃科'],['九層塔','香草',2,'☀️','🔵','唇形科'],['薄荷','香草',1,'☀️','⚪','唇形科'],['青紫蘇','香草',3,'☀️','','唇形科'],['迷迭香','香草',7,'☀️⛅','','唇形科'],['艾草','香草',4,'☀️','','菊科'],['佛手香','香草',4,'⛅','','唇形科'],['青蘋果竹芋','觀葉',3,'⛅☁️','','竹芋科'],['銀葉菊','觀葉',3,'☀️','','菊科'],['大理花','草花',5,'☀️⛅','','菊科'],['向日葵','草花',3,'☀️','','菊科'],['芙蓉','木本',4,'☀️','','錦葵科'],['黑板樹','木本',5,'☀️','','夾竹桃科'],['高冠普哇鹿角蕨','蕨類',3,'⛅','','水龍骨科'],['銀脈鳳尾蕨','蕨類',3,'⛅','','鳳尾蕨科'],['未知種子','待確認',3,'⛅☁️','','']];
const DEAD='觀葉:華生觀音蓮,斜紋竹芋;木本:藍柏;多肉塊根:春峰,老樂,超武雄縞辦,紐倫堡珍珠,霜之朝,印地卡,紅旭鶴,雪蓮,黑兔耳,月兔耳,草玉露,紅寶石,黑王子,泗馬路,小和錦,蛛絲卷絹,赤兔,大和錦';
const INV='土壤|赤玉土|🟡|0,土壤|鹿沼土|🟡|0,土壤|綠沸石|🔴|0,土壤|椰纖土(細)|🔵|0,土壤|蛇木屑|🔵|0,土壤|黑火山石(中)|🟢|0,土壤|觀葉植物用土|🔴|0,土壤|白火山石(細小)||2,土壤|日本輕砂||2,肥料|咖啡渣(氮磷鉀/酸)||0,肥料|好康多1號(14-11-13)||0,肥料|百花肥肥(5.5-1.5-3)||0,肥料|大補帖3號開花專用(3-7-3)||0,肥料|花多利開花用肥(1.5-5.5-4.5)||0,肥料|發根粉||0,裝飾|發泡煉石(小)|🔴|0,裝飾|頁岩石(小)|🟢|0,裝飾|玫瑰石(小)|🟡|0,裝飾|發泡煉石(細)||2,基底|發泡煉石(中)|🟢|0,基底|白火山石(大)|🔴|0,工具|迷迭香盆||2';
let S,tab='today',gm='freq',showAll=0,fc='全部',pend=null,arm=null;
const uid=()=>Math.random().toString(36).slice(2,9),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const day=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()};
const pd=n=>String(n).padStart(2,'0'),fd=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()},ft=t=>{const d=new Date(t);return fd(t)+' '+pd(d.getHours())+':'+pd(d.getMinutes())},wk=t=>'日一二三四五六'[new Date(t).getDay()];
function seed(){const pl=P.map(r=>({id:uid(),name:r[0],cat:r[1],iv:r[2],sun:r[3],soil:r[4],fam:r[5],date:r[0]==='向日葵'?'2025-04-12':''}));
DEAD.split(';').forEach(g=>{const[c,n]=g.split(':');n.split(',').forEach(x=>pl.push({id:uid(),name:x,cat:c,iv:21,sun:'☀️',soil:'',fam:'',dead:1}))});
return{plants:pl,logs:[],inv:INV.split(',').map(s=>{const a=s.split('|');return{id:uid(),c:a[0],n:a[1],ph:a[2],lv:+a[3]}})}}
const SC={米邦塔仙人掌:'仙人掌',鸞鳳玉:'仙人掌',兜:'仙人掌',杜威丸:'仙人掌',肋骨牡丹:'仙人掌',藍寶貝尤加利:'木本',藍柏:'木本'},MI={土:'土壤',肥:'肥料',裝:'裝飾',基:'基底',工:'工具'};
P.forEach(r=>SC[r[0]]=r[1]);
function migrate(){S.plants.forEach(p=>{if(!CAT[p.cat])p.cat=SC[p.name]||'待確認';p.ivS=+p.ivS||+p.iv||3;p.ivW=+p.ivW||Math.round(p.ivS*1.6);p.tm=p.tm===2?2:1;p.rain=p.rain?1:0;delete p.iv;p.note=p.note||'';if(p.soil==='🟡')p.soil='🟠';if(p.soil==='⚪')p.soil=''});S.inv.forEach(i=>{if(!IC.includes(i.c))i.c=MI[(i.c||'')[0]]||'土壤';if(i.ph==='🟡')i.ph='🟠';if(i.ph==='⚪')i.ph=''});S.season=S.season||'s';S.members=S.members||[];S.plants.forEach(p=>{if(p.own&&!mem(p.own))p.own=''})}
let lf='全部',ME=null,US=null,NM={},OWN=false,aiOn=0,DB=null,AS=null,DL=null,syn={},busy=0,dirty=0,gf='全部',tm;
let GU=null,pulling=0,NEWOW=0,AV=null;
const lgS=k=>{try{return localStorage.getItem(k)}catch{return null}},lsS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
const lsave=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));if(GU)localStorage.setItem('isl-syn',JSON.stringify(syn))}catch{toast('手機儲存空間不足')}};
const gget=async()=>(await fetch(GU+'?a=all&_='+Date.now())).json();
const gpost=async o=>(await fetch(GU,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o)})).json();
const TB=['plants','inv','logs','members'];
function gdiff(){const put={},del={},pj={};let n=0;TB.forEach(t=>{const cur={};(S[t]||[]).forEach(o=>{const j=JSON.stringify(o);cur[o.id]=1;if(syn[t+':'+o.id]!==j){(put[t]=put[t]||[]).push(JSON.parse(j));pj[t+':'+o.id]=j;n++}});Object.keys(syn).forEach(k=>{const i=k.indexOf(':');if(i>0&&k.slice(0,i)===t&&!cur[k.slice(i+1)]){(del[t]=del[t]||[]).push(k.slice(i+1));n++}})});const m=JSON.stringify({season:S.season}),mc=syn.meta!==m;return{put,del,pj,meta:mc?{season:S.season}:null,m,n:n+(mc?1:0)}}
async function gflush(){lsave();if(busy){dirty=1;return}busy=1;try{const d=gdiff();if(d.n){const r=await gpost({a:'sync',put:d.put,del:d.del,meta:d.meta});if(!r||!r.ok)throw r;Object.assign(syn,d.pj);for(const t in d.del)d.del[t].forEach(id=>delete syn[t+':'+id]);syn.meta=d.m;lsave()}}catch(e){toast('雲端同步失敗，稍後會再試')}busy=0;if(dirty){dirty=0;return gflush()}}
function applyServer(r){S.plants=r.plants||[];S.inv=r.inv||[];S.logs=r.logs||[];S.members=r.members||[];if(r.meta&&r.meta.season)S.season=r.meta.season;syn={};TB.forEach(t=>S[t].forEach(o=>syn[t+':'+o.id]=JSON.stringify(o)));syn.meta=JSON.stringify({season:S.season});migrate();lsave()}
async function pull(){if(!GU||busy||pulling)return;pulling=1;try{await gflush();const r=await gget();if(r&&r.ok&&!busy&&!gdiff().n){applyServer(r);if($('#sh').hidden)render()}}catch{}pulling=0}
const me=()=>(S.members||[]).find(m=>m.id===ME),mem=id=>(S.members||[]).find(m=>m.id===id);
const mnm=id=>id===ME?'我':((mem(id)||{}).name||NM[id]||'家人');
// ---- 頭貼
const AP={sk:['#ffe3cc','#f6c9a0','#e0a878','#b97c50','#8a5a3a'],hs:['短髮','瀏海','丸子頭','長髮','刺刺頭'],hc:['#3a2a1a','#7a4a2a','#d9a441','#e46a4a','#6a8fd8','#8fcf7f','#f0f0f0'],ey:['圓圓','笑眼','閃亮','瞇瞇'],mo:['微笑','張嘴','貓嘴'],ac:['無','葉子','小花','眼鏡','草帽'],bg:['#e3f1de','#ffe3ea','#dff0ff','#fff3c9','#ece3ff']};
const APN={sk:'膚色',hs:'髮型',hc:'髮色',ey:'眼睛',mo:'嘴巴',ac:'配件',bg:'背景'};
function avSvg(a){a=a||{};const g=(k)=>AP[k][a[k]|0]||AP[k][0],sk=g('sk'),hc=g('hc'),hs=a.hs|0,ey=a.ey|0,mo=a.mo|0,ac=a.ac|0,ink='#3a2a1a';
const top={0:'M20 54Q20 22 50 22Q80 22 80 54Q72 36 50 36Q28 36 20 54Z',1:'M20 58Q18 20 50 20Q82 20 80 58L74 45L66 49L58 41L50 47L42 41L34 49L26 45Z',4:'M20 52L23 28L34 34L40 16L50 30L60 16L66 34L77 28L80 52Q66 38 50 38Q34 38 20 52Z'};
let h='';if(hs===3)h+=`<path d="M17 52Q17 17 50 17Q83 17 83 52L83 80Q50 93 17 80Z" fill="${hc}"/>`;
h+=`<circle cx="50" cy="57" r="30" fill="${sk}"/>`;
h+=`<path d="${top[hs]||top[0]}" fill="${hc}"/>`;if(hs===2)h+=`<circle cx="25" cy="27" r="10" fill="${hc}"/><circle cx="75" cy="27" r="10" fill="${hc}"/>`;
h+=[`<circle cx="40" cy="58" r="3.6" fill="${ink}"/><circle cx="60" cy="58" r="3.6" fill="${ink}"/>`,`<path d="M35 60Q40 53 45 60M55 60Q60 53 65 60" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`,`<circle cx="40" cy="58" r="5" fill="${ink}"/><circle cx="60" cy="58" r="5" fill="${ink}"/><circle cx="41.8" cy="56" r="1.8" fill="#fff"/><circle cx="61.8" cy="56" r="1.8" fill="#fff"/>`,`<path d="M35 58H45M55 58H65" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`][ey]||'';
h+=`<ellipse cx="32" cy="67" rx="5.5" ry="3.2" fill="#ff8f80" opacity=".5"/><ellipse cx="68" cy="67" rx="5.5" ry="3.2" fill="#ff8f80" opacity=".5"/>`;
h+=[`<path d="M44 70Q50 76 56 70" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`,`<path d="M44 69Q50 79 56 69Z" fill="#b5413a"/>`,`<path d="M43 70Q46.5 74 50 70Q53.5 74 57 70" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`][mo]||'';
h+=['',`<path d="M50 23Q58 6 73 9Q67 24 50 23Z" fill="#5fae5a"/><path d="M50 23Q60 15 70 11" stroke="#3d7d3a" stroke-width="1.6" fill="none"/>`,`<g fill="#ffb3c6"><circle cx="72" cy="24" r="5"/><circle cx="80" cy="29" r="5"/><circle cx="77" cy="37" r="5"/><circle cx="68" cy="37" r="5"/><circle cx="65" cy="29" r="5"/></g><circle cx="72" cy="31" r="4" fill="#ffd447"/>`,`<g stroke="#333" stroke-width="2.4" fill="rgba(255,255,255,.25)"><circle cx="40" cy="58" r="8.5"/><circle cx="60" cy="58" r="8.5"/></g><path d="M48.5 58H51.5" stroke="#333" stroke-width="2.4"/>`,`<ellipse cx="50" cy="31" rx="40" ry="8" fill="#e6bd6c"/><path d="M29 31Q29 8 50 8Q71 8 71 31Z" fill="#f2d48f"/><path d="M29.6 26H70.4V31H29.6Z" fill="#d9604f"/>`][ac]||'';
return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="50" fill="${g('bg')}"/>${h}</svg>`}
const mav=id=>{const m=mem(id);return m?`<span class="mav">${avSvg(m.av)}</span>`:''};
// ---- 色系
const THM=[['sage','🌿 鼠尾草綠',{}],['sakura','🌸 櫻花粉',{'--bg':'#f2c4cc','--g':'#d4697f','--gd':'#a94b60','--g2':'#fde9ed','--line':'#f7dce1','--sh':'#d49aa6','--b':'#f9c3cf','--bd':'#d9909f','--bt':'#5b1d2c'}],['sky','🫧 天空藍',{'--bg':'#a9cbe6','--g':'#3f7fc2','--gd':'#2c5f95','--g2':'#e2effa','--line':'#d7e7f5','--sh':'#86a9c8','--b':'#ffd98a','--bd':'#d9b25c','--bt':'#5a3e00'}],['milk','🧋 奶茶',{'--bg':'#d9c3a5','--g':'#9a6b45','--gd':'#75502f','--g2':'#f6ece0','--line':'#eee0cf','--sh':'#b89c7b','--b':'#f3c9a0','--bd':'#d1a57a','--bt':'#4a2e14'}],['lav','🪻 薰衣草',{'--bg':'#c5b8e6','--g':'#7d62c4','--gd':'#5c4598','--g2':'#eee8fb','--line':'#e3dcf5','--sh':'#a297c9','--b':'#b9e3d6','--bd':'#8cc4b2','--bt':'#1d4a3e'}]];
function applyCs(){const d=document.documentElement,t=THM.find(x=>x[0]===lgS('isl-cs'))||THM[0];['--bg','--g','--gd','--g2','--line','--sh','--b','--bd','--bt'].forEach(v=>d.style.removeProperty(v));if(d.dataset.theme!=='dark')for(const k in t[2])d.style.setProperty(k,t[2][k]);const m=document.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(d).getPropertyValue('--bg').trim()}
const U=n=>window.claude?window.claude.use(n).catch(()=>null):Promise.resolve(null);
const lget=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{}};
const mk=t=>{const d=new Date(t);return d.getFullYear()+'-'+pd(d.getMonth()+1)};
const d2b=u=>{const[h,b]=u.split(','),a=atob(b),n=new Uint8Array(a.length);for(let i=0;i<a.length;i++)n[i]=a.charCodeAt(i);return new Blob([n],{type:h.match(/:(.*?);/)[1]})};
const wl=p=>{const b=[...new Set(S.logs.filter(x=>x.y==='w'&&x.p===p.id&&day(x.t)===day(Date.now())&&x.by).map(x=>x.by))];return b.length&&(b.length>1||b[0]!==ME)?' · 💧 '+b.map(i=>(mav(i)||'👤')+esc(mnm(i))).join('、'):''};
const who=l=>l.by?(l.by===ME?'我':(mem(l.by)?mem(l.by).name:(l.ow?'管理者':(NM[l.by]||'家人')))):'';
async function loadNames(){if(!US)return;const ids=[...new Set(S.logs.map(l=>l.by).filter(x=>x&&x!==ME))];if(!ids.length)return;try{const r=await US.profiles(ids);for(const k in r)NM[k]=r[k].name||''}catch{}}
function docs(){const o={'app/plants':{list:S.plants,season:S.season},'app/inv':{list:S.inv}};S.logs.forEach(l=>{const k='logs/'+mk(l.t);(o[k]=o[k]||{l:[]}).l.push(l)});return o}
async function flush(){if(GU)return gflush();if(!DB){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast('儲存空間不足')}return}
if(busy){dirty=1;return}busy=1;try{const o=docs();for(const k in o){const j=JSON.stringify(o[k]);if(syn[k]!==j){await DB.doc(k).set(JSON.parse(j));syn[k]=j}}}catch(e){toast('雲端儲存失敗：'+(e.code||e.message||''))}busy=0;if(dirty){dirty=0;flush()}}
function save(){clearTimeout(tm);tm=setTimeout(flush,400)}
async function upPh(){if(GU){let c=0;for(const l of S.logs)if(l.ph===true)try{const v=await pdb('get',l.id);if(v){const r=await gpost({a:'photo',data:v.split(',')[1],name:l.id+'.jpg'});if(r&&r.ok){l.ph='g:'+r.id;c++}}}catch{}if(c)save();return}if(!AS)return;for(const l of S.logs)if(l.ph===true)try{const v=await pdb('get',l.id);if(v)l.ph=(await AS.upload(d2b(v))).id}catch{}}
async function boot(){try{if(localStorage.getItem('isl-th')==='d')document.documentElement.dataset.theme='dark'}catch{}
applyCs();const jn=location.hash.match(/^#join=(.+)$/);if(jn){lsS('isl-gu',decodeURIComponent(jn[1]));lsS(KEY,null);lsS('isl-syn',null);history.replaceState(null,'',location.pathname+location.search)}
GU=lgS('isl-gu');ME=lgS('isl-me');if(!ME){ME=uid();lsS('isl-me',ME)}
if(GU){S=lget()||{plants:[],inv:[],logs:[],members:[]};try{syn=JSON.parse(lgS('isl-syn'))||{}}catch{syn={}}migrate();render();if(!S.plants.length)$('#app').insertAdjacentHTML('afterbegin','<div class="card">☁️ 從雲端載入中…</div>');
try{await gflush();const r=await gget();if(!r||!r.ok)throw r;if(!gdiff().n)applyServer(r)}catch(e){toast('連不上雲端，先顯示手機裡的資料')}
render();if(!me())profSheet(),jn&&toast('歡迎加入小陽台島 🏝️');upPh();setInterval(()=>{if(document.visibilityState==='visible')pull()},60000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pull()});return}
S={plants:[],inv:[],logs:[]};$('#app').innerHTML='<div class="card">🌱 載入中…</div>';
[DB,AS,DL]=await Promise.all([U('db'),U('assets'),U('downloads')]);US=await U('user');OWN=!DB||!!(US&&await US.isOwner());ME=US?await US.id():ME;let d=null,fresh=0;
if(DB)try{const[a,b,c]=await Promise.all([DB.doc('app/plants').get(),DB.doc('app/inv').get(),DB.collection('logs').get()]);if(a.exists){d={plants:a.data().list||[],season:a.data().season,inv:b.exists?b.data().list||[]:[],logs:[]};c.docs.forEach(x=>(x.data().l||[]).forEach(l=>d.logs.push(l)))}else fresh=1}catch(e){toast('讀取雲端失敗：'+(e.code||e.message||''));DB=null}
if(!d)d=lget()||seed();S=JSON.parse(JSON.stringify(d));migrate();await loadNames();
if(DB){if(!fresh){const o=docs();for(const k in o)syn[k]=JSON.stringify(o[k])}await upPh();flush()}
render()}
const idb=new Promise(r=>{try{const q=indexedDB.open('isl',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const pdb=async(m,k,v)=>{const d=await idb;if(!d)return;return new Promise(r=>{try{const o=d.transaction('p',m==='get'?'readonly':'readwrite').objectStore('p'),q=m==='get'?o.get(k):m==='put'?o.put(v,k):o.delete(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()}catch{r()}})};
const MISS='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#eef3ea"/><text x="150" y="185" font-size="64" text-anchor="middle">📷</text><text x="150" y="250" font-size="26" text-anchor="middle" fill="#6b7d66">照片沒有帶過來</text><text x="150" y="288" font-size="26" text-anchor="middle" fill="#2e8a67">點我補上</text></svg>');
const miss=i=>{i.onerror=null;i.src=MISS;if(!i.classList.contains('th')){i.dataset.act='rph';i.dataset.id=i.dataset.ph}};
const hyd=()=>document.querySelectorAll('img[data-ph]').forEach(async i=>{const l=S.logs.find(x=>x.id===i.dataset.ph);if(l&&typeof l.ph==='string'){if(l.ph.startsWith('g:')){const g=l.ph.slice(2);i.onerror=()=>{i.onerror=()=>miss(i);i.src='https://lh3.googleusercontent.com/d/'+g};i.src='https://drive.google.com/thumbnail?id='+g+'&sz=w1000'}else if(AS){i.onerror=()=>miss(i);i.src='/_blob/'+l.ph}else miss(i);return}const v=await pdb('get',i.dataset.ph);if(v)i.src=v;else miss(i)});
async function putPh(l,d){if(GU)try{const r=await gpost({a:'photo',data:d.split(',')[1],name:l.id+'.jpg'});if(!r||!r.ok)throw r;l.ph='g:'+r.id;return}catch(e){toast('照片上傳失敗，先存在手機，之後會自動補傳')}else if(AS&&DB)try{l.ph=(await AS.upload(d2b(d))).id;return}catch(e){toast('雲端上傳失敗，改存在手機')}l.ph=true;await pdb('put',l.id,d)}
function rphSheet(id){const l=S.logs.find(x=>x.id===id);if(!l)return;const p=pl(l.p);pend=null;sheet(`<h3>📷 補上照片</h3><small>${p?esc(nm(p)):'（已刪除）'} · ${ft(l.t)}${l.note?' · '+esc(l.note):''}</small><small>日期會維持原本這筆紀錄的時間。</small><div class="acts"><label class="btn">📷 選照片<input hidden type="file" accept="image/*" data-f></label></div><div class="pv" id="pv"></div><button class="btn" style="width:100%" data-act="rps" data-id="${id}">儲存</button>`)}
function toast(m){const t=$('#ts');t.textContent=m;t.hidden=false;clearTimeout(t.k);t.k=setTimeout(()=>t.hidden=true,1800)}
const conf=k=>{if(arm===k){arm=null;return 1}arm=k;toast('再按一次確認');setTimeout(()=>arm=null,3000)};
const nm=p=>p.name+(p.note?'（'+p.note+'）':''),pl=id=>S.plants.find(p=>p.id===id),last=(id,y)=>S.logs.reduce((m,l)=>l.p===id&&l.y===y&&l.t>m?l.t:m,0)||null;
const lastPh=id=>{let b=null;S.logs.forEach(l=>{if(l.p===id&&l.y==='p'&&l.ph&&(!b||l.t>b.t))b=l});return b&&b.id};
const ago=t=>{const n=Math.round((day(Date.now())-day(t))/D);return n?n+' 天前':'今天'};
const cnt=p=>S.logs.filter(l=>l.y==='w'&&l.p===p.id&&day(l.t)===day(Date.now())).length,iv=p=>S.season==='w'?p.ivW:p.ivS,nd=p=>S.season!=='w'&&p.tm===2?2:1,rainOn=()=>S.logs.some(l=>l.y==='r'&&day(l.t)===day(Date.now()));
const due=p=>{const c=cnt(p);if(c)return c<nd(p);const l=last(p.id,'w');return l==null||day(Date.now())-day(l)>=iv(p)*D},wet=p=>cnt(p)>=nd(p);
const lt=p=>{const l=last(p.id,'w');return l==null?'還沒澆過':'上次 '+ago(l)};
function today(){const A=S.plants.filter(p=>!p.dead),L=A.filter(p=>showAll||due(p)||wet(p)),done=A.filter(wet).length,need=A.filter(p=>due(p)||wet(p)).length,left=A.filter(due).length,g={};
L.forEach(p=>{const k=gm==='freq'?iv(p):p.cat;(g[k]=g[k]||[]).push(p)});
const ks=Object.keys(g).sort((a,b)=>gm==='freq'?a-b:Object.keys(CAT).indexOf(a)-Object.keys(CAT).indexOf(b)),n=Date.now();
const row=p=>`<div class="row pl">${Array.from({length:nd(p)},(_,i)=>`<button class="chk ${i<cnt(p)?'on':''}" data-act="w" data-id="${p.id}">${i<cnt(p)?'✓':''}</button>`).join('')}<div class="gr" data-act="pe" data-id="${p.id}"><b>${p.own?mav(p.own):''}${CAT[p.cat]} ${esc(p.name)}</b><small>${p.note?'🏷 '+esc(p.note)+' · ':''}${lt(p)}${wl(p)} · 每 ${iv(p)} 天${nd(p)>1?' · 每天 2 次':''}${p.rain?' · ☔':''}</small></div><button class="ib" data-act="sn" data-id="${p.id}">📸</button></div>`;
return `<div class="hero"><div class="av" data-act="prof">${me()?avSvg(me().av):'🧑‍🌾'}</div><div class="bub"><small>${fd(n)}（${wk(n)}）</small><b>${left?`還有 ${left} 位島民口渴囉～`:'大家都喝飽啦！今天辛苦了 ✨'}</b></div></div>
<div class="bar"><i style="width:${need?Math.round(done/need*100):100}%"></i></div><small>今天已澆 ${done} / ${need}</small>
<div class="chips"><button class="chip" data-act="ss">${S.season==='w'?'❄️ 冬季模式':'☀️ 夏季模式'}</button><button class="chip ${rainOn()?'on':''}" data-act="rn">☔ ${rainOn()?'今天有下雨 ✓':'今天下雨'}</button></div>
<div class="acts"><button class="btn alt" data-act="sn">📸 快照</button><button class="btn alt" data-act="fe">🧪 施肥</button></div>
<div class="seg"><button class="${gm==='freq'?'on':''}" data-act="gm" data-k="freq">⏱ 依頻率</button><button class="${gm==='cat'?'on':''}" data-act="gm" data-k="cat">🌿 依種類</button></div>
${ks.map(k=>`<div class="gh"><span>${gm==='freq'?(k==1?'每天':'每 '+k+' 天'):CAT[k]+' '+k} · ${g[k].length}</span><button class="btn s" data-act="wg" data-ids="${g[k].map(p=>p.id).join(',')}">整組澆水</button></div>${g[k].map(row).join('')}`).join('')||'<div class="card">今天沒有要澆水的植物 🎉</div>'}
<div class="acts"><button class="chip ${showAll?'on':''}" data-act="sa">${showAll?'只看今天要澆的':'顯示全部植物'}</button></div>`}
let pq='',srt='due';
const od=p=>{const l=last(p.id,'w');return l==null?1e9:(day(Date.now())-day(l))/D-iv(p)};
const sz=t=>{t=String(t||'');return t.length>8?t.slice(0,8)+'…':t};
function pgrid(){const q=pq.trim().toLowerCase(),L=S.plants.filter(p=>!p.dead&&(fc==='全部'||(fc==='我的'?p.own===ME:p.cat===fc))&&(!q||(p.name+(p.note||'')+(p.fam||'')).toLowerCase().includes(q)));
L.sort(srt==='name'?(a,b)=>a.name.localeCompare(b.name,'zh-Hant-TW-u-co-stroke'):srt==='date'?(a,b)=>(b.date||'').localeCompare(a.date||''):(a,b)=>od(b)-od(a));
return L.map(p=>{const ph=lastPh(p.id);return `<div class="card pc" data-act="pe" data-id="${p.id}">${ph?`<img class="th" data-ph="${ph}">`:`<div class="th">${CAT[p.cat]}</div>`}<b>${esc(p.name)}</b>${p.note?`<small>🏷 ${esc(p.note)}</small>`:''}${p.own?`<small>${mav(p.own)}${esc(mnm(p.own))}的</small>`:''}<small>${p.cat} · 每 ${iv(p)} 天 ${p.soil}</small><small>💧 ${lt(p)}${due(p)&&!wet(p)?' · 該澆囉':''}</small>${p.season?`<span class="tag">🗓 ${esc(sz(p.season))}</span>`:''}</div>`}).join('')||'<div class="card" style="grid-column:1/-1">找不到符合的植物</div>'}
function plants(){const A=S.plants.filter(p=>!p.dead),Dd=S.plants.filter(p=>p.dead),cs=['全部',...(A.some(p=>p.own===ME)?['我的']:[]),...Object.keys(CAT).filter(c=>A.some(p=>p.cat===c))];
return `<div class="top"><h2>🌱 島民圖鑑 <small style="display:inline">${A.length} 株</small></h2><button class="btn" data-act="pe">＋ 新增</button></div>
<div class="chips">${cs.map(c=>`<button class="chip ${c===fc?'on':''}" data-act="fc" data-k="${c}">${CAT[c]||(c==='我的'?'🙋':'🏝️')} ${c}</button>`).join('')}</div>
<input id="pq" type="search" placeholder="🔍 搜尋名稱、備註、科屬" value="${esc(pq)}">
<div class="seg" style="margin:10px 0">${[['due','💧 最該澆水'],['name','🔤 名稱'],['date','🌱 種植日期']].map(x=>`<button class="${srt===x[0]?'on':''}" data-act="srt" data-k="${x[0]}">${x[1]}</button>`).join('')}</div>
<div class="grid" id="pg">${pgrid()}</div>
<details class="card"><summary>👼 小天使紀念區（${Dd.length}）</summary>${Dd.map(p=>`<div class="row sm" data-act="pe" data-id="${p.id}">${CAT[p.cat]} ${esc(nm(p))}</div>`).join('')||'<small>目前沒有</small>'}</details>`}
function inv(){const sh=S.inv.filter(i=>i.lv>0);
return `<div class="top"><h2>🧺 倉庫</h2><button class="btn" data-act="ie">＋ 新增</button></div>
${sh.length?`<div class="card shop"><b>🛒 待補充清單</b>${sh.map(i=>`<div class="row sm">${i.ph} ${esc(i.n)} <small>${i.c} · ${LV[i.lv][0]}</small></div>`).join('')}</div>`:''}
${IC.map(c=>`<div class="card"><b>${c}</b>${S.inv.filter(i=>i.c===c).map(i=>`<div class="row"><span class="gr" data-act="ie" data-id="${i.id}">${i.ph} ${esc(i.n)}</span><button class="pill l${i.lv}" data-act="lv" data-id="${i.id}">${LV[i.lv][1]} ${LV[i.lv][0]}</button></div>`).join('')||'<small>空空的</small>'}</div>`).join('')}
<small>色點是你的酸鹼標記。點名稱可編輯，點右側按鈕切換庫存狀態。</small>`}
function logs(){const L=S.logs.filter(l=>lf==='全部'||(l.by&&l.by!==ME)).sort((a,b)=>b.t-a.t).slice(0,120);let h='',cd='';
L.forEach(l=>{const d=fd(l.t);if(d!==cd){cd=d;h+=`<div class="dh">${d}（${wk(l.t)}）</div>`}const p=pl(l.p),n=p?esc(nm(p)):'（已刪除）';
const tx={w:(l.r?'雨水 · ':'澆水 · ')+n,r:'☔ 今天下雨',f:'施肥 · '+n+(l.fert?'（'+esc(l.fert)+'）':''),p:'快照 · '+n,d:n+' 變成小天使'}[l.y];
h+=`<div class="card lg"><span>${{w:'💧',r:'☔',f:'🧪',p:'📸',d:'👼'}[l.y]}</span><div class="gr"><b>${tx}</b><small>${ft(l.t)}${who(l)?' · '+(mav(l.by)||'👤 ')+esc(who(l)):''}${l.note?' · '+esc(l.note):''}</small>${l.ph?`<img class="big" data-ph="${l.id}">`:''}</div><button class="ib" data-act="ld" data-id="${l.id}">✕</button></div>`});
return `<div class="top"><h2>📖 島民日記</h2><button class="btn" data-act="set">⚙️ 設定</button></div><div class="chips"><button class="chip ${lf==='全部'?'on':''}" data-act="lf" data-k="全部">全部</button><button class="chip ${lf==='家人'?'on':''}" data-act="lf" data-k="家人">👤 只看其他人記的</button></div>${h||'<div class="card">還沒有紀錄。到「今天」勾選第一次澆水吧！</div>'}`}
function gallery(){const L=S.logs.filter(l=>l.y==='p'&&l.ph).sort((a,b)=>b.t-a.t),ids=[...new Set(L.map(l=>l.p))].filter(i=>pl(i)),V=L.filter(l=>gf==='全部'||l.p===gf);
return `<div class="top"><h2>🖼️ 植物相簿 <small style="display:inline">${L.length} 張</small></h2><button class="btn" data-act="sn">📷 上傳</button></div>
<div class="chips"><button class="chip ${gf==='全部'?'on':''}" data-act="gf" data-k="全部">全部</button>${ids.map(i=>`<button class="chip ${gf===i?'on':''}" data-act="gf" data-k="${i}">${esc(nm(pl(i)))}</button>`).join('')}</div>
<div class="gg">${V.map((l,i)=>`<div class="pol" style="--rot:${i%2?1.5:-1.5}deg" data-act="vp" data-id="${l.id}"><img data-ph="${l.id}"><b>${esc(nm(pl(l.p)))}</b><small>${fd(l.t)}${l.note?' · '+esc(l.note):''}</small></div>`).join('')||'<div class="card" style="grid-column:1/-1">還沒有照片，按「＋ 快照」拍第一張吧！</div>'}</div>`}
function render(){if(GU)OWN=!!(me()&&me().ow);$('#app').innerHTML=(GU||DB||tab!=='today'?'':'<div class="card" style="background:var(--y);color:#3a2c00" data-act="set">⚠️ 資料目前只存在這支手機。點這裡（或「📖 日記 → ⚙️ 設定」）設定雲端同步，家人就能一起用。</div>')+{today,plants,gallery,inv,logs}[tab]();document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));hyd()}
const sheet=h=>{$('#sc').innerHTML=h;$('#sh').hidden=false;$('.pn').scrollTop=0};
const opt=(a,sel)=>a.map(x=>{const v=Array.isArray(x)?x[0]:x,l=Array.isArray(x)?x[1]:x;return `<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(l)}</option>`}).join('');
const alive=()=>S.plants.filter(p=>!p.dead);
function snapSheet(pid){pend=null;sheet(`<h3>📸 植物快照</h3><label>哪一株<select id="sp">${opt(alive().map(p=>[p.id,nm(p)]),pid)}</select></label>
<div class="acts"><label class="btn">📷 上傳照片<input hidden type="file" accept="image/*" data-f></label></div><div class="pv" id="pv"></div>
<label>備註（選填）<textarea id="sn" placeholder="新葉、開花、長蟲…"></textarea></label><button class="btn" style="width:100%" data-act="sns">儲存快照</button>`)}
async function pick(f){try{const u=URL.createObjectURL(f),im=new Image();im.src=u;await im.decode();const w=im.width/im.height>.75,cw=w?im.height*.75:im.width,ch=w?im.height:im.width/.75,c=document.createElement('canvas');c.width=540;c.height=720;c.getContext('2d').drawImage(im,(im.width-cw)/2,(im.height-ch)/2,cw,ch,0,0,540,720);pend={d:c.toDataURL('image/jpeg',.75),t:f.lastModified||Date.now()};$('#pv').innerHTML=`<div class="pol" style="max-width:220px;margin:10px auto"><img src="${pend.d}"><small>照片時間 ${ft(pend.t)}</small></div>`;URL.revokeObjectURL(u)}catch{toast('這張照片讀不了')}}
function fertSheet(ids=[]){const F=S.inv.filter(i=>i.c==='肥料');sheet(`<h3>🧪 記錄施肥</h3><label>哪款肥料<select id="ff">${opt(F.map(i=>i.n))}<option>其他</option></select></label><b style="font-size:13px">施給誰（可多選）</b><div class="chips" style="flex-wrap:wrap">${alive().map(p=>`<button class="chip ${ids.includes(p.id)?'on':''}" data-act="tg" data-id="${p.id}">${esc(nm(p))}</button>`).join('')}</div><label>備註（選填）<input id="fn" placeholder="濃度、用量…"></label><button class="btn" style="width:100%" data-act="fes">儲存施肥</button>`)}
const pdt=p=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(p.date||'');if(!m)return '';const t=new Date(+m[1],+m[2]-1,+m[3]).getTime(),n=Math.floor((day(Date.now())-t)/D)+1;return `<small>🌱 ${m[1]}/${+m[2]}/${+m[3]} 種下${n>0?' · 第 '+n+' 天':''}</small>`};
function pView(id){const p=pl(id);if(!p)return;const ph=S.logs.filter(l=>l.p===id&&l.y==='p'&&l.ph).sort((a,b)=>b.t-a.t),lp=ph[0],lf=S.logs.filter(l=>l.p===id&&l.y==='f').sort((a,b)=>b.t-a.t)[0],sn=(SUN.find(s=>s[0]===p.sun)||['',''])[1],w=S.season==='w';
const B=(h,b)=>b?`<details class="card blk" open><summary>${h}</summary><div>${b}</div></details>`:'';
sheet(`<div class="vh">${lp?`<img class="th" data-ph="${lp.id}">`:`<div class="th">${CAT[p.cat]}</div>`}<div><h3 style="margin:0">${esc(p.name)}</h3>${p.note?`<small>🏷 ${esc(p.note)}</small>`:''}<small>${p.cat}${p.fam?' · '+esc(p.fam):''}${p.dead?' · 👼 小天使':''}</small>${p.own?`<small>主人：${mav(p.own)}${esc(mnm(p.own))}</small>`:''}${pdt(p)}</div></div>
${p.ai?'<small>✨ 部分資料為 AI 建議，請自行確認</small>':''}
${B('💧 澆水',`<div class="kv"><span class="${w?'':'on'}">☀️ 夏季</span>每 ${p.ivS} 天${p.tm===2?'，每天 2 次':''}</div><div class="kv"><span class="${w?'on':''}">❄️ 冬季</span>每 ${p.ivW} 天</div><small>${lt(p)}　${p.rain?'☔ 淋得到雨':'☂️ 不淋雨'}</small>${p.water?`<div>${esc(p.water)}</div>`:''}`)}
${B('🔆 日照',sn?`${p.sun} ${sn}`:'')}${B('🌡 適溫',esc(p.temp||''))}${B('🗓 生長季節',esc(p.season||''))}${B('🪴 土壤',p.soil?`${p.soil} ${PHN[p.soil]}`:'')}
${B('🧪 施肥',(p.fert?esc(p.fert):'')+(lf?`<small>最近：${fd(lf.t)}${lf.fert?'（'+esc(lf.fert)+'）':''}</small>`:''))}${B('💡 小提醒',esc(p.tip||''))}
${p.season||p.water||p.temp||p.fert?'':'<div class="card"><small>還沒有養護資料。按「✏️ 編輯」→「✨ 智能填寫」可以自動補上。</small></div>'}
${ph.length?`<b>近期照片</b><div class="strip">${ph.slice(0,8).map(l=>`<div data-act="vp" data-id="${l.id}"><img data-ph="${l.id}">${fd(l.t)}</div>`).join('')}</div>`:''}
<div class="acts"><button class="btn" data-act="pm" data-id="${id}">✏️ 編輯</button>${p.dead?'':`<button class="btn alt" data-act="sn" data-id="${id}">📸 快照</button><button class="btn alt" data-act="fe" data-id="${id}">🧪 施肥</button>`}</div><div class="acts"><button class="btn alt" data-act="cp" data-id="${id}">🔁 再種一株</button></div>`);hyd()}
function pSheet(id){const p=pl(id)||{name:'',cat:'香草',ivS:3,ivW:5,tm:1,rain:0,sun:'☀️',soil:'',fam:'',date:'',note:''};aiOn=!!p.ai;
const T=(i,l,v)=>`<label>${l}<input id="${i}" value="${esc(v||'')}"></label>`;
sheet(`<h3>${id?'✏️ 編輯 '+esc(p.name):'🌱 新增植物'}</h3><label>名稱<input id="pn" value="${esc(p.name)}"></label><button class="btn alt" style="width:100%" data-act="ai">✨ 智能填寫</button><small>輸入名稱後按這裡，會補上分類、澆水間隔與養護資訊，請記得確認。</small>
${T('pk','備註 / 第幾代（例：三世）',p.note)}
<div class="two"><label>分類<select id="pc">${opt(Object.keys(CAT),p.cat)}</select></label><label>日照<select id="ps">${opt(SUN.map(s=>[s[0],s[0]+' '+s[1]]),p.sun)}</select></label></div>
<div class="two"><label>夏季：幾天澆一次<input id="pi" type="number" min="1" max="90" value="${p.ivS}"></label><label>冬季：幾天澆一次<input id="pw" type="number" min="1" max="90" value="${p.ivW}"></label></div>
<div class="two"><label>夏季每天澆<select id="ptm"><option value="1">1 次</option><option value="2" ${p.tm===2?'selected':''}>2 次</option></select></label><label>淋得到雨？<select id="pr"><option value="0">否</option><option value="1" ${p.rain?'selected':''}>是</option></select></label></div>
<div class="two"><label>土壤酸鹼色標<select id="po">${PH.map(x=>`<option value="${x}" ${x===p.soil?'selected':''}>${x} ${PHN[x]||'未設定'}</option>`).join('')}</select></label>${T('pf','科屬',p.fam)}</div>
${T('pse','🗓 生長季節',p.season)}${T('ptp','🌡 適溫',p.temp)}${T('pwa','💧 需水說明',p.water)}${T('pfe','🧪 施肥重點',p.fert)}${T('ptip','💡 小提醒',p.tip)}
${S.members.length?`<label>主人<select id="pow">${opt([['','🏝️ 大家的'],...S.members.map(m=>[m.id,m.id===ME?m.name+'（我）':m.name])],p.own||'')}</select></label>`:''}
<label>購入 / 種植日<input id="pt" type="date" value="${p.date||''}"></label>
<button class="btn" style="width:100%" data-act="ps" data-id="${id||''}">儲存</button>
${id?`<div class="acts"><button class="btn red" data-act="${p.dead?'rv':'dd'}" data-id="${id}">${p.dead?'🌱 復活':'👼 變成小天使'}</button><button class="btn red" data-act="dp" data-id="${id}">刪除</button></div>`:''}`)}
function iSheet(id){const i=S.inv.find(x=>x.id===id)||{c:'土壤',n:'',ph:'',lv:0};
sheet(`<h3>${id?'編輯物料':'🧺 新增物料'}</h3><label>名稱<input id="in" value="${esc(i.n)}"></label><div class="two"><label>類別<select id="ic">${opt(IC,i.c)}</select></label><label>酸鹼色標<select id="ip">${PH.map(x=>`<option value="${x}" ${x===i.ph?'selected':''}>${x} ${PHN[x]||'未設定'}</option>`).join('')}</select></label></div><label>庫存<select id="il">${LV.map((l,k)=>`<option value="${k}" ${k===i.lv?'selected':''}>${l[1]} ${l[0]}</option>`).join('')}</select></label>
<button class="btn" style="width:100%" data-act="is" data-id="${id||''}">儲存</button>${id?`<div class="acts"><button class="btn red" data-act="di" data-id="${id}">刪除</button></div>`:''}`)}
function setSheet(){sheet(`<h3>⚙️ 設定</h3><div class="acts"><button class="btn s alt" data-act="prof">${me()?mav(ME):'👤 '}我的頭貼</button><button class="btn s alt" data-act="th">🌙 夜間模式</button></div><small>🎨 色系（只改這支手機）</small><div class="chips">${THM.map(x=>`<button class="chip ${(lgS('isl-cs')||'sage')===x[0]?'on':''}" data-act="cs" data-k="${x[0]}">${x[1]}</button>`).join('')}</div>${OWN||!GU?`<small>👑 管理者專區${GU?' · ☁️ 已連線雲端':''}</small><div class="acts"><button class="btn s" data-act="gs">☁️ 雲端同步</button>${OWN?'<button class="btn s" data-act="bk">📤 匯出</button><button class="btn s" data-act="im">📥 匯入</button>':''}</div>`:''}`)}
function profSheet(av,name){const m=me();AV={sk:0,hs:0,hc:0,ey:0,mo:0,ac:0,bg:0,...(m&&m.av),...av};
sheet(`<h3>👤 我的島民卡</h3><div id="avp" style="width:120px;margin:4px auto 8px">${avSvg(AV)}</div><label>名字<input id="mn" maxlength="10" placeholder="例：小島民" value="${esc(name!=null?name:(m?m.name:''))}"></label>
${Object.keys(APN).map(k=>`<small style="margin-top:8px">${APN[k]}</small><div class="chips" style="flex-wrap:wrap;padding:6px">${AP[k].map((v,i)=>v[0]==='#'?`<button class="chip ${AV[k]===i?'on':''}" style="background:${v};width:34px;height:34px;padding:0" data-act="avp" data-k="${k}" data-v="${i}"></button>`:`<button class="chip ${AV[k]===i?'on':''}" data-act="avp" data-k="${k}" data-v="${i}">${v}</button>`).join('')}</div>`).join('')}
<div class="acts"><button class="btn alt" data-act="avr">🎲 隨機</button><button class="btn" data-act="avs">儲存</button></div>${clm()}`)}
const clm=()=>{const O=(S.members||[]).filter(x=>x.id!==ME);if(!O.length)return '';const L=O.map(x=>`<button class="chip" data-act="claim" data-id="${x.id}"><span class="mav">${avSvg(x.av)}</span>${esc(x.name)}${x.ow?' 👑':''}</button>`).join('');return me()?`<details class="card blk"><summary>🔄 換成其他島民身分</summary><small>換了網址或手機時，用這個找回原本的自己。</small><div class="chips" style="flex-wrap:wrap">${L}</div></details>`:`<div class="card"><b>👋 以前用過嗎？</b><small>換了網址或手機，就會被當成新島民。點你原本的頭貼就能找回自己，不用重做。</small><div class="chips" style="flex-wrap:wrap">${L}</div></div>`};
function gsSheet(){const web=/^https?:$/.test(location.protocol),link=GU&&web?location.href.split('#')[0]+'#join='+encodeURIComponent(GU):'';
sheet(`<h3>☁️ 雲端同步</h3>${GU?`<small>✅ 已連線 Google 試算表。</small>
${web?`<b>邀請家人</b><small>把這個連結傳給家人，點開後做好島民卡就加入了。</small><textarea id="bt" data-act="sel" readonly style="min-height:90px">${esc(link)}</textarea><div class="acts"><button class="btn alt" data-act="bc">📋 複製邀請連結</button></div>`
:`<div class="card" style="background:var(--y);color:#3a2c00"><b>⚠️ 你現在是用手機或電腦裡的檔案開啟</b><small style="color:#3a2c00">這種情況下沒有可以分享的網址，家人打不開。建議把 HTML 放上 GitHub Pages，大家都從那個網址開。</small></div>`}
<b>加入碼（手動加入用）</b><small>家人開啟小陽台島 → ⚙️ 設定 → ☁️ 雲端同步 → 貼上這串 →「🙋 我是家人」。</small><textarea id="bt2" readonly style="min-height:70px" onclick="this.select()">${esc(GU)}</textarea>
<b>島民名單</b>${S.members.map(m=>`<div class="row sm"><span class="mav" style="width:30px;height:30px">${avSvg(m.av)}</span>${esc(m.name)}${m.ow?' 👑':''}${m.id===ME?'（我）':''}</div>`).join('')||'<small>還沒有人</small>'}<div class="acts"><button class="btn red" data-act="gdc">中斷這支手機的連線</button></div>`
:`<small>管理者：貼上部署好的 Apps Script 網址。<br>家人：貼上管理者給你的「加入碼」。</small><label>網址 / 加入碼<input id="gu" placeholder="https://script.google.com/macros/s/…/exec"></label><div class="acts"><button class="btn" data-act="gsv" data-k="own">👑 我是管理者</button><button class="btn alt" data-act="gsv" data-k="fam">🙋 我是家人</button></div><small>管理者連線時：試算表是空的，會上傳這支手機的資料；已有資料，就改成載入雲端。家人加入一律載入雲端資料。</small>`}<small id="bm"></small>`)}
const close=()=>{$('#sh').hidden=true;pend=null;render()};
document.addEventListener('input',e=>{if(e.target.id==='pq'){pq=e.target.value;$('#pg').innerHTML=pgrid();hyd()}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.f!==undefined&&t.files[0])pick(t.files[0])});
document.addEventListener('click',async e=>{const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,id=t.dataset.id,now=Date.now();
const add=(y,p,x={})=>S.logs.push({id:uid(),t:now,y,p,by:ME,ow:OWN?1:0,...x});
if('bk im br dl pst gs gsv gdc'.split(' ').includes(a)&&!OWN&&!(!GU&&'gs gsv'.includes(a)))return;
switch(a){
case'nv':tab=t.dataset.t;render();scrollTo(0,0);return;
case'x':close();return;
case'prof':profSheet();return;case'rph':rphSheet(id);return;
case'claim':{const m=mem(id);if(!m)return;if(!conf('cl'+id))return;const old=ME;ME=id;lsS('isl-me',id);if(old&&old!==id&&mem(old)&&!S.logs.some(l=>l.by===old)&&!S.plants.some(p=>p.own===old))S.members=S.members.filter(x=>x.id!==old);NEWOW=0;toast('歡迎回來，'+m.name+' 🏝️');save();close();return}
case'rps':{const l=S.logs.find(x=>x.id===id);if(!l)return;if(!pend)return toast('先選一張照片');t.textContent='⏳ 上傳中…';t.disabled=true;await putPh(l,pend.d);toast('照片補好了 📸');save();close();return}case'set':setSheet();return;
case'avp':{AV[t.dataset.k]=+t.dataset.v;$('#avp').innerHTML=avSvg(AV);t.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===t));return}
case'avr':{const o={};for(const k in AP)o[k]=Math.floor(Math.random()*AP[k].length);profSheet(o,$('#mn').value);return}
case'avs':{const n=$('#mn').value.trim();if(!n)return toast('取個名字吧');const m=me();if(m){m.name=n;m.av={...AV}}else S.members.push({id:ME,name:n,av:{...AV},ow:(NEWOW||!GU)?1:0});NEWOW=0;toast('島民卡已儲存 ✨');save();close();return}
case'cs':lsS('isl-cs',t.dataset.k);applyCs();render();setSheet();return;
case'gs':gsSheet();return;
case'gsv':{const u=$('#gu').value.trim();if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)){$('#bm').textContent='⚠️ 網址格式不對，要是 https://script.google.com/macros/s/…/exec';return}
$('#bm').textContent='⏳ 連線中…';t.disabled=true;let r;try{r=await (await fetch(u+'?a=all&_='+Date.now())).json();if(!r||!r.ok)throw 0}catch{t.disabled=false;$('#bm').textContent='⚠️ 連不上。請確認部署時「誰可以存取」選「所有人」，網址是 /exec 結尾。';return}
const fam=t.dataset.k==='fam';GU=u;lsS('isl-gu',u);NEWOW=fam?0:1;const empty=!(r.plants||[]).length;if(fam){applyServer(r);toast('已加入小陽台島 🏝️')}else if(empty){syn={};await gflush();toast('已上傳這支手機的資料 ☁️')}else{applyServer(r);toast('已載入雲端資料 ☁️')}if(!fam)upPh();close();if(!me())profSheet();else if(!fam){me().ow=1;save()}else render();return}
case'gdc':if(!conf('gdc'))return;GU=null;lsS('isl-gu',null);lsS('isl-syn',null);syn={};OWN=true;close();toast('已中斷，資料留在這支手機');return;
case'gm':gm=t.dataset.k;break;case'sa':showAll=!showAll;break;case'fc':fc=t.dataset.k;break;case'gf':gf=t.dataset.k;break;case'srt':srt=t.dataset.k;break;case'lf':lf=t.dataset.k;break;
case'vp':{const l=S.logs.find(x=>x.id===id),p=l&&pl(l.p);if(!p)return;sheet(`<h3>📸 ${esc(nm(p))}</h3><div class="pol" style="max-width:300px;margin:12px auto 14px"><img data-ph="${l.id}"><b>${esc(nm(p))}</b><small>${ft(l.t)}${l.note?' · '+esc(l.note):''}</small></div><div class="acts"><button class="btn alt" data-act="pe" data-id="${p.id}">看這株的資料</button></div>`);hyd();return}
case'dl':try{await DL.save({filename:'balcony-island-backup.json',data:JSON.stringify(S)});$('#bm').textContent='✅ 已送出下載（照片存在雲端，不在檔案內）'}catch(e){$('#bm').textContent='⚠️ 下載失敗（'+(e.code||'')+'）'}return;
case'w':{const p=pl(id);if(cnt(p)>=nd(p)){const L=S.logs.filter(l=>l.y==='w'&&l.p===id&&day(l.t)===day(now)),g=L[L.length-1];S.logs=S.logs.filter(l=>l!==g)}else add('w',id);break}
case'wg':t.dataset.ids.split(',').forEach(i=>{if(!wet(pl(i)))add('w',i)});break;
case'lv':{const i=S.inv.find(x=>x.id===id);i.lv=(i.lv+1)%3;break}
case'pe':id?pView(id):pSheet('');return;case'pm':pSheet(id);return;
case'ss':S.season=S.season==='w'?'s':'w';toast(S.season==='w'?'已切換為冬季 ❄️':'已切換為夏季 ☀️');break;
case'rn':{const td=l=>day(l.t)===day(now);if(rainOn())S.logs=S.logs.filter(l=>!(td(l)&&(l.y==='r'||(l.y==='w'&&l.r))));else{add('r','');alive().filter(p=>p.rain).forEach(p=>{for(let k=cnt(p);k<nd(p);k++)add('w',p.id,{r:1})})}break}
case'ai':{const n=$('#pn').value.trim();if(!n)return toast('先輸入植物名稱');const sm=await U('sample');if(!sm)return toast('這裡無法使用智能填寫');const b=t.textContent;t.textContent='⏳ 查詢中…';t.disabled=true;
try{const r=await sm.json(`你是園藝顧問。請針對植物「${n}」（台灣陽台栽培，繁體中文）只回傳一個 JSON 物件，欄位：cat(僅限 仙人掌/多肉塊根/香草/觀葉/草花/木本/蕨類/待確認 其中之一)、fam(科名)、sun(僅限這四個符號之一：☀️ 全日照、☀️⛅ 半日照、⛅ 明亮散光、⛅☁️ 耐陰)、season(生長季，8字內短標籤，例：春秋型、夏型、冬型、全年)、water(需水，12字內短句，例：土乾透再澆、保持微濕)、ivS(夏季建議幾天澆一次，整數)、ivW(冬季建議幾天澆一次，整數)、tm(夏季每天澆水次數，1或2)、temp(適溫，只寫範圍，例：15–30°C)、soil(土壤酸鹼偏好，僅限 🔴酸性 🟠微酸 🟢中性 🔵微鹼 🟣鹼性 的符號之一)、fert(施肥重點，一句)、tip(一句小提醒)。不確定的欄位請保守估計。`);
if(!r||typeof r!=='object')throw 0;const set=(i,v)=>{if(v!=null&&v!=='')$('#'+i).value=v};if(CAT[r.cat])set('pc',r.cat);if(SUN.some(s=>s[0]===r.sun))set('ps',r.sun);set('pf',r.fam);set('pse',r.season);set('pwa',r.water);if(+r.ivS>0)set('pi',Math.min(90,Math.round(r.ivS)));if(+r.ivW>0)set('pw',Math.min(90,Math.round(r.ivW)));if(+r.tm===2)set('ptm','2');set('ptp',r.temp);if(PH.includes(r.soil))set('po',r.soil);set('pfe',r.fert);set('ptip',r.tip);aiOn=true;toast('已填入，請確認後儲存 ✨')}catch(e){toast('智能填寫失敗：'+(e&&(e.code||e.message)||'')) }
t.textContent=b;t.disabled=false;return}case'ie':iSheet(id);return;case'sn':snapSheet(id);return;
case'fe':fertSheet(id?[id]:[]);return;
case'tg':t.classList.toggle('on');return;
case'sns':{const p=$('#sp').value,note=$('#sn').value.trim();if(!pend&&!note)return toast('拍張照或寫點備註吧');const l={id:uid(),t:pend?pend.t:now,y:'p',p,note,ph:!!pend,by:ME,ow:OWN?1:0};if(pend){let ok=0;t.textContent='⏳ 上傳中…';t.disabled=true;if(GU)try{const r=await gpost({a:'photo',data:pend.d.split(',')[1],name:l.id+'.jpg'});if(!r||!r.ok)throw r;l.ph='g:'+r.id;ok=1}catch(e){toast('照片上傳失敗，先存在手機，之後會自動補傳')}else if(AS&&DB)try{l.ph=(await AS.upload(d2b(pend.d))).id;ok=1}catch(e){toast('雲端上傳失敗（'+(e.code||'')+'），改存在手機')}if(!ok)await pdb('put',l.id,pend.d)}S.logs.push(l);toast('快照已儲存 📸');save();close();return}
case'fes':{const ids=[...document.querySelectorAll('#sc .chip.on')].map(c=>c.dataset.id);if(!ids.length)return toast('先選要施肥的植物');ids.forEach(i=>add('f',i,{fert:$('#ff').value,note:$('#fn').value.trim()}));toast('施肥已記錄 🧪');save();close();return}
case'ps':{const g=x=>$('#'+x).value,o={name:g('pn').trim(),note:g('pk').trim(),cat:g('pc'),sun:g('ps'),ivS:Math.max(1,+g('pi')||1),ivW:Math.max(1,+g('pw')||1),tm:+g('ptm'),rain:+g('pr'),soil:g('po'),fam:g('pf').trim(),season:g('pse').trim(),temp:g('ptp').trim(),water:g('pwa').trim(),fert:g('pfe').trim(),tip:g('ptip').trim(),date:g('pt'),ai:aiOn};if($('#pow'))o.own=g('pow');if(!o.name)return toast('請輸入名稱');let k=id;if(id)Object.assign(pl(id),o);else{k=uid();S.plants.push({id:k,...o})}toast('已儲存 🌱');save();render();pView(k);return}
case'cp':{const p=pl(id),n=S.plants.filter(x=>x.name===p.name).length,N='一二三四五六七八九十';if(!p.note)p.note='一世';const q={...p,id:uid(),note:(N[n]||n+1)+'世',date:new Date().toISOString().slice(0,10)};delete q.dead;S.plants.push(q);save();pSheet(q.id);toast('已新增 '+q.note);return}
case'th':{const d=document.documentElement,on=d.dataset.theme==='dark';if(on)delete d.dataset.theme;else d.dataset.theme='dark';try{localStorage.setItem('isl-th',on?'l':'d')}catch{}applyCs();return}
case'dd':add('d',id);pl(id).dead=1;save();close();return;
case'rv':delete pl(id).dead;save();close();return;
case'dp':if(!conf('dp'+id))return;S.plants=S.plants.filter(p=>p.id!==id);S.logs=S.logs.filter(l=>l.p!==id);save();close();return;
case'is':{const o={c:$('#ic').value,n:$('#in').value.trim(),ph:$('#ip').value,lv:+$('#il').value};if(!o.n)return toast('請輸入名稱');if(id)Object.assign(S.inv.find(x=>x.id===id),o);else S.inv.push({id:uid(),...o});save();close();return}
case'di':if(!conf('di'+id))return;S.inv=S.inv.filter(x=>x.id!==id);save();close();return;
case'ld':{if(!conf('ld'+id))return;const g=S.logs.find(x=>x.id===id);if(g&&typeof g.ph==='string'){if(g.ph.startsWith('g:')){if(GU)gpost({a:'delphoto',id:g.ph.slice(2)}).catch(()=>{})}else if(AS)AS.delete(g.ph).catch(()=>{})}pdb('del',id);S.logs=S.logs.filter(x=>x.id!==id);break}
case'bk':sheet(`<h3>📤 匯出備份</h3><small>點一下文字框會自動全選，再按「複製」，或長按選「複製」。</small><textarea id="bt" data-act="sel" readonly style="min-height:160px">${esc(JSON.stringify(S))}</textarea><div class="acts"><button class="btn alt" data-act="bc">複製</button>${DL?'<button class="btn alt" data-act="dl">💾 存成檔案</button>':''}</div><small id="bm"></small>`);return;
case'sel':t.select();t.setSelectionRange(0,1e9);return;
case'im':sheet(`<h3>📥 匯入備份</h3><small>把舊版複製的備份文字貼到下面的空白框，再按「匯入」。會覆蓋這個版本目前的資料。</small><textarea id="bt" placeholder="在這裡長按 → 貼上" style="min-height:160px"></textarea><div class="acts"><button class="btn alt" data-act="pst">📋 貼上</button><button class="btn red" data-act="br">匯入</button></div><small id="bm"></small>`);return;
case'pst':try{$('#bt').value=await navigator.clipboard.readText();$('#bm').textContent='已貼上，請按「匯入」'}catch{$('#bm').textContent='⚠️ 無法自動貼上，請長按上方文字框選「貼上」'}return;
case'bc':{const x=$('#bt');x.focus();x.select();x.setSelectionRange(0,1e9);let ok=0;try{await navigator.clipboard.writeText(x.value);ok=1}catch{try{ok=document.execCommand('copy')}catch{}}$('#bm').textContent=ok?'✅ 已複製，可以到另一個版本貼上':'⚠️ 自動複製失敗：文字已全選，請長按文字框選「複製」';return}
case'br':{const v=$('#bt').value.trim(),ds=[];for(const x of[v,...v.split(/\}\s*\{/).map((x,i,a)=>(i?'{':'')+x+(i<a.length-1?'}':''))]){try{const o=JSON.parse(x);if(o.plants&&o.inv&&o.logs)ds.push(o)}catch{}}
if(!ds.length){$('#bm').textContent='⚠️ 找不到有效的備份文字，請確認有完整貼上';return}
ds.sort((a,b)=>b.plants.length+b.logs.length-a.plants.length-a.logs.length);
if(!conf('br')){t.textContent='⚠️ 再按一次確認覆蓋';return}
{const mm=S.members;S=ds[0];if(!S.members||!S.members.length)S.members=mm}migrate();save();$('#bm').textContent='✅ 已匯入 '+S.plants.filter(p=>!p.dead).length+' 株植物';t.textContent='完成';setTimeout(close,1200);return}
}
save();render()});
boot();
</script>
</body>
</html>
