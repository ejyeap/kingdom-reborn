'use strict';
/* ============ LOVE: the Relationship track, the princess, Couple Quest, and purchase quests ============
   Relationship quests (and what you log in Couple Quest) grow a second character over 20 levels:
   from a leaf-clad maiden to a crowned princess, more and fancier hearts, and she walks closer
   to your hero until she hugs him.
   Also: quests about buying things (unless they're for her, or a boss step) give 1/4 XP and no coins. */
(function(){
const P=Hero.pix,{G,px,ell,rect,compose,canvas,svgGroups,lerp}=P;
const tagOf=q=>window.Voice&&Voice.tagOf?Voice.tagOf(q):'other';
const T=[1,2,3,5,7,9,12,15,18,22,26,31,36,42,48,55,63,72,82,95];
const levelOf=p=>{let l=0;for(const t of T)if(p>=t)l++;return l};
const NAMES=['A shy glance','First smile','Little hello','First date','Flower crown','Long walks','Inside jokes','Sweet notes','Picnic for two','Sunny days',
  'Dancing together','Promises','Silver tiara','Adventures','Blooming garden','Golden tiara','Royal cape','Hand in hand','Crowned together','Forever hug'];
const LOOKS=['Leaf maiden','Leaf maiden','Flower girl','Village girl','Flower-crowned','Blue dress','Pearl necklace','Golden bracelets','Bouquet bearer','Sun hat',
  'Pink gown','Silk gloves','Silver tiara','Lavender shawl','Ruffled gown','Golden tiara','Royal cape','Jewelled gown','Crowned princess','Radiant princess'];

/* ---------- Couple Quest link (read-only, through the same private sync code) ---------- */
const CQK='kingdomReborn.cq';
const cqGet=()=>{try{return JSON.parse(localStorage.getItem(CQK))||{}}catch(e){return {}}};
let cqBusy=false;
async function cqFetch(force){const st=window.Sync&&Sync.state&&Sync.state();if(!st||!st.code||cqBusy||!navigator.onLine)return false;
  const c=cqGet();if(!force&&c.fetched&&Date.now()-c.fetched<10*60e3)return false;cqBusy=true;
  try{const h={'Content-Type':'application/json',apikey:Sync.cfg.key};if(/^eyJ/.test(Sync.cfg.key))h.Authorization='Bearer '+Sync.cfg.key;
    const r=await fetch(`${Sync.cfg.url}/rest/v1/rpc/kr_couple_feed`,{method:'POST',headers:h,body:JSON.stringify({p_code:st.code}),cache:'no-store'});
    if(!r.ok)throw new Error('cq '+r.status);const j=await r.json();
    localStorage.setItem(CQK,JSON.stringify({linked:!!j.linked,linked_at:j.linked_at||null,items:j.items||[],fetched:Date.now()}));
    if(!c.linked&&j.linked&&(j.items||[]).length)setTimeout(()=>toast(`<div>💞 <b>Couple Quest linked!</b></div><div class="tiny muted">${j.items.length} shared moments now count toward your Relationship.</div>`),400);
    render();return true}catch(e){return false}finally{cqBusy=false}}
// what each Couple Quest entry is worth; things logged before the link count as memories (1/4)
function cqWeight(it){const n=it.net||0;switch(it.t){
  case 'cq_places':return n>=40?1.5:.25;case 'cq_restaurants':return n>=25?1:.25;case 'cq_milestones':return 2;
  case 'cq_dreams':return n>=100?3:n>=30?1:.25;case 'cq_lessons':case 'cq_rules':case 'cq_important_dates':return .5;default:return .25}}
function cqPoints(){const c=cqGet();if(!c.linked)return 0;const la=c.linked_at?Date.parse(c.linked_at):0;
  return (c.items||[]).reduce((a,it)=>a+cqWeight(it)*(Date.parse(it.at)<la?.25:1),0)}

/* ---------- points ---------- */
function questPoints(){let n=0;const seen=new Set();
  for(const k in S.days)for(const id of S.days[k].done||[]){const q=findQ(id);if(q&&tagOf(q)==='love'){n++;seen.add(id)}}
  for(const q of S.custom)if(q.doneDate&&!seen.has(q.id)&&tagOf(q)==='love')n++;
  for(const b of S.bosses||[])if(tagOf({t:b.name})==='love')for(const w of b.weak||[])if(w.done)n++;
  return n}
const total=()=>{const q=questPoints(),c=cqPoints();return{q,c,p:q+c}};

/* ---------- purchases: 1/4 XP and no coins, unless it's for her or part of a boss ---------- */
const nrm=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const BUY=/(^| )(buy|buying|bought|purchase|purchasing|shop|shopping|checkout|add to cart|shopee|lazada|taobao|amazon|order (a|an|the|new|some|more|my)|get (a )?new|upgrade my)( |$)/;
const isBuy=q=>!!q&&!LINE.includes(q)&&BUY.test(nrm(q.t));
const penal=q=>isBuy(q)&&tagOf(q)!=='love'&&!q.boss;
const lowXp=x=>Math.max(3,Math.round((x||0)/4));
const isDone=q=>!q?false:LINE.includes(q)?!!S.line[q.id]:q.area?day().done.includes(q.id):!!q.doneDate;
const _complete=complete;
complete=function(id){const q=findQ(id);if(!q||!penal(q)||isDone(q))return _complete(id);
  const x0=q.xp,cx=S.coinXp==null?S.xp:S.coinXp,rem=Math.max(0,Math.min(4,S.xp-cx));
  q.xp=lowXp(x0);S.coinXp=1e12; // no coins from this XP
  try{_complete(id)}finally{q.xp=x0;S.coinXp=S.xp-rem;save()}
  if(isDone(q))setTimeout(()=>toast(`<div>🛒 <b>Purchase quest:</b> ¼ XP, no coins.</div><div class="tiny muted">Buying things for her, or as a step of a boss, still earns full rewards.</div>`),900)};
const _qCard=qCard;
qCard=function(q,o={}){let h=_qCard(q,o);if(q&&q.xp&&penal(q))h=h.replace(`+${q.xp} XP`,`+${lowXp(q.xp)} XP · 🛒 no 🪙`);return h};

/* ---------- the princess (40×56, same scale as the hero; a touch shorter) ---------- */
const SK={m:'#f6caa6',l:'#ffe2c9',d:'#dca482'},HR={m:'#3a2418',l:'#5c3b28',d:'#22140c'},LF={m:'#4fae4a',l:'#7fd46a',d:'#2f7a34'};
const pal=(m,l,d)=>({m,l,d});
const LINEN=pal('#e9dcc0','#fbf3e0','#c7b48f'),BLUE=pal('#7fb2ff','#b4d3ff','#4f7fd6'),PINK=pal('#ff9cc4','#ffc6dd','#e06b9c'),
  LAV=pal('#c8a8ff','#e2d2ff','#9a78dc'),ROSE=pal('#ff7aa8','#ffb0ca','#d84f82'),IVORY=pal('#fff4e6','#ffffff','#e8cfa8'),
  GOLD=pal('#ffd166','#fff0b0','#d6a032'),SILV=pal('#dfe6f2','#ffffff','#a6b2c8'),RED=pal('#d63d5a','#f2708a','#9c2440'),STRAW=pal('#e8c27a','#f8dca2','#c49a4e');
const FL=['#ff8fb1','#ffffff','#ffd166','#c77dff','#ff5d7a'];
// a widening skirt, shaded left to right
function skirt(g,y0,y1,w0,w1,p,hem){for(let y=y0;y<=y1;y++){const w=lerp(w0,w1,(y-y0)/Math.max(1,y1-y0));
  for(let x=Math.round(20-w);x<=Math.round(19+w);x++){const r=(x-20+.5)/w;px(g,x,y,y>=y1-(hem||0)?p.d:r<-.55?p.l:r>.55?p.d:p.m)}}}
const flower=(g,x,y,c)=>{px(g,x,y,'#ffe08a');px(g,x-1,y,c);px(g,x+1,y,c);px(g,x,y-1,c);px(g,x,y+1,c)};
function princess(lv,hug){canvas(40,56);const L=[],sl=v=>lv>=v;
  const back=G(),legs=G(),arms=G(),bodyG=G(),dress=G(),head=G(),face=G(),fr=G(),acc=G(),acc2=G(),jw=G();
  // royal cape behind everything
  if(sl(17)){const c=G();skirt(c,21,54,8,15.5,RED);L.push(c)}
  // long hair behind the shoulders
  ell(back,20,12,7.2,6.6,HR);ell(back,20,22,7.6,11.5,HR,(x,y)=>y>=12);
  // legs, arms, body
  for(const [x,s] of [[18,-1],[22,1]]){ell(legs,x,42.5,2.1,4.8,SK);ell(legs,x,48.6,1.6,4,SK);ell(legs,x+.7*s,52.6,1.8,1.1,SK)}
  for(const x of hug?[26.4]:[13.6,26.4]){ell(arms,x,28.6,1.7,7.1,SK);ell(arms,x,36,1.6,1.6,SK)}
  rect(bodyG,19,19,20,21,SK);ell(bodyG,20,26.2,5.2,5.4,SK);ell(bodyG,20,32,4.1,3.1,SK);ell(bodyG,20,37,5.3,3.5,SK);
  ell(head,20,13.4,5.6,6.5,SK);
  // face
  [[18,14],[22,14],[18,13],[22,13]].forEach(([x,y])=>px(face,x,y,'#1d1d2b'));px(face,17,12,'#1d1d2b');px(face,23,12,'#1d1d2b');
  [[16,16],[24,16]].forEach(([x,y])=>px(face,x,y,'#f49aa8'));px(face,19,17,'#d9546e');px(face,20,17,'#d9546e');
  // bangs and side locks
  ell(fr,20,9.2,6.2,3.4,HR,(x,y)=>y<=10);[[15,11],[16,11],[24,11],[25,11],[14,12],[26,12],[14,13],[26,13]].forEach(([x,y])=>px(fr,x,y,HR.m));
  // ---- clothes ----
  const bod=(p)=>ell(dress,20,27,5.7,6,p,(x,y)=>y>=22&&y<=33);
  if(lv<=2){ // leaves
    ell(dress,17.6,25.6,2.7,2,LF);ell(dress,22.4,25.6,2.7,2,LF);px(dress,20,25,LF.d);
    ell(dress,20,37.8,6,3,LF);[[15,40],[17,41],[20,41],[23,41],[25,40]].forEach(([x,y])=>px(dress,x,y,LF.m));for(let y=36;y<=40;y++)px(dress,20,y,LF.d)}
  else if(lv<=5){bod(LINEN);skirt(dress,32,42,4.6,7.6,LINEN,0);px(dress,17,21,LINEN.d);px(dress,23,21,LINEN.d)}
  else if(lv<=10){bod(BLUE);skirt(dress,32,50,4.6,9,BLUE,1);rect(dress,15,32,25,32,'#ffffff');px(dress,24,33,'#ffffff');px(dress,25,34,'#ffffff')}
  else if(lv<=14){bod(PINK);skirt(dress,32,54,5,11.5,PINK,1);ell(dress,14.2,22.6,2.5,2,PINK);ell(dress,25.8,22.6,2.5,2,PINK)}
  else if(lv<=17){bod(ROSE);skirt(dress,32,54,5,12.5,ROSE,0);ell(dress,14.2,22.6,2.6,2.1,ROSE);ell(dress,25.8,22.6,2.6,2.1,ROSE);
    for(const y of [41,47])for(let x=Math.round(20-lerp(5,12.5,(y-32)/22));x<=Math.round(19+lerp(5,12.5,(y-32)/22));x++)px(dress,x,y,x%2?ROSE.l:'#ffffff');
    for(let x=9;x<=31;x+=4)flower(acc2,x,53,FL[(x>>2)%5])}
  else{const p=lv>=20?IVORY:pal('#ffe1ef','#ffffff','#f0a8c8');bod(p);skirt(dress,32,54,5,13,p,0);ell(dress,14.2,22.6,2.7,2.2,p);ell(dress,25.8,22.6,2.7,2.2,p);
    for(const y of [38,44,50])for(let x=Math.round(20-lerp(5,13,(y-32)/22))+1;x<=Math.round(19+lerp(5,13,(y-32)/22));x+=3)px(acc2,x,y,lv>=20?'#ffd166':['#8fd3ff','#ff8fb1','#c77dff'][x%3]);
    rect(dress,15,32,25,32,GOLD.m)}
  // sandals (only while the skirt shows the feet)
  if(lv>=4&&lv<=10){px(jw,17,53,'#8a5a34');px(jw,18,53,'#8a5a34');px(jw,22,53,'#8a5a34');px(jw,23,53,'#8a5a34')}
  // gloves, bracelets
  if(lv>=12){for(const x of hug?[26.4]:[13.6,26.4]){ell(acc,x,32.5,1.8,3.6,'#ffffff');ell(acc,x,36,1.7,1.7,'#ffffff')}}
  else if(lv>=8){(hug?[[26,33],[27,33]]:[[13,33],[14,33],[26,33],[27,33]]).forEach(([x,y])=>px(jw,x,y,GOLD.m))}
  // necklace and earrings
  if(lv>=16){[17,18,19,20,21,22].forEach((x,i)=>px(jw,x,i<1||i>4?21:22,GOLD.m));px(jw,19,23,'#ff4d6d');px(jw,20,23,'#ff4d6d')}
  else if(lv>=7)[[17,21],[18,22],[19,22],[20,22],[21,22],[22,21]].forEach(([x,y])=>px(jw,x,y,'#ffffff'));
  if(lv>=12){px(jw,14,16,GOLD.m);px(jw,26,16,GOLD.m)}
  // shawl
  if(lv>=14&&lv<=16){ell(acc,20,22.4,7.6,2.4,LAV,(x,y)=>y>=21)}
  if(lv>=17){ell(acc,20,21.6,7.4,1.8,'#ffffff');[15,18,22,25].forEach(x=>px(acc,x,21,'#2b2b3a'))} // fur collar
  // head: flower, crown of flowers, hat, tiaras, crown
  const hd=G();
  if(lv>=2&&lv<=4)flower(hd,25,8,'#ff8fb1');
  if(lv>=5&&lv<=9)for(let x=14;x<=26;x+=2)flower(hd,x,6.5+Math.abs(x-20)/4,FL[(x/2)%5|0]);
  if(lv>=10&&lv<=12){ell(hd,20,7.6,10,1.8,STRAW);ell(hd,20,5,5.2,3,STRAW,(x,y)=>y<=7);rect(hd,15,6,25,6,'#ff8fb1');flower(hd,24,5,'#ffffff')}
  if(lv>=13&&lv<=15){rect(hd,16,6,24,6,SILV.m);[[17,5],[20,4],[20,5],[23,5]].forEach(([x,y])=>px(hd,x,y,SILV.l));px(hd,20,3,'#8fd3ff')}
  if(lv>=16&&lv<=18){rect(hd,15,6,25,6,GOLD.m);[[16,5],[18,4],[20,3],[20,4],[22,4],[24,5]].forEach(([x,y])=>px(hd,x,y,GOLD.m));px(hd,20,5,'#ff4d6d');px(hd,17,5,'#8fd3ff');px(hd,23,5,'#8fd3ff')}
  if(lv>=19){rect(hd,15,4,25,7,GOLD);[[15,1],[15,2],[15,3],[20,0],[20,1],[20,2],[20,3],[25,1],[25,2],[25,3],[18,3],[22,3]].forEach(([x,y])=>px(hd,x,y,GOLD.m));
    px(hd,20,5,'#ff4d6d');px(hd,17,5,'#5fd38d');px(hd,23,5,'#8fd3ff');px(hd,15,1,'#ffffff');px(hd,20,0,'#ffffff');px(hd,25,1,'#ffffff')}
  // bouquet in her right hand
  const bq=G();if(lv>=9){const big=lv>=19;rect(bq,26,37,27,big?41:40,LF.d);const pts=big?[[25,35],[27,34],[29,35],[26,33],[28,32],[24,33],[30,33]]:[[25,35],[27,34],[29,35],[27,36]];
    pts.forEach(([x,y],i)=>flower(bq,x,y,FL[i%5]))}
  L.push(back,legs,arms,bodyG,dress,{g:acc2,ol:false},head,{g:face,ol:false},fr,acc,{g:jw,ol:false},hd,bq);
  return compose(L)}

/* ---------- hearts ---------- */
const HEARTS={
  s:{rows:['x.x','xxx','.x.']},
  m:{rows:['.x.x.','xxxxx','xxxxx','.xxx.','..x..']},
  l:{rows:['.xx.xx.','xxxxxxx','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...']},
  w:{rows:['w.....xx.xx.....w','ww...xxxxxxx...ww','.www.xxxxxxx.www.','..ww.xxxxxxx.ww..','......xxxxx......','.......xxx.......','........x........']},
  c:{rows:['...g.g.g...','...ggggg...','.xxx...xxx.','xxxxx.xxxxx','xxxxxxxxxxx','xxxxxxxxxxx','.xxxxxxxxx.','..xxxxxxx..','...xxxxx...','....xxx....','.....x.....']}};
const HCOL=[['#ff8fb1','#ffc6dd'],['#ff4d6d','#ff9aae'],['#ffd166','#fff0b0'],['#c77dff','#e6c8ff'],['#ff5d7a','#ffffff']];
function heart(g,x0,y0,kind,ci){const h=HEARTS[kind],[c,hl]=HCOL[ci%HCOL.length];
  h.rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch==='x')px(g,x0+x,y0+y,c);else if(ch==='w')px(g,x0+x,y0+y,'#ffffff');else if(ch==='g')px(g,x0+x,y0+y,'#ffd166')}));
  const hx=h.rows[0].indexOf('x');if(kind!=='s')px(g,x0+hx+(kind==='c'?0:0),y0+(kind==='c'?3:1),hl)}
const HCOUNT=[1,1,2,2,3,3,4,4,5,5,6,7,8,9,10,11,12,13,14,16];
function kindsFor(lv){const k=['s'];if(lv>=7)k.push('m');if(lv>=13)k.push('l');if(lv>=16)k.push('w');return k}
function rnd(seed){let s=seed*9301+49297;return()=>{s=(s*9301+49297)%233280;return s/233280}}

/* ---------- the scene: hero and princess, getting closer ---------- */
const SW=128,SH=66,GROUND=61;
function place(map,dst,dx,dy){for(const [k,c] of map){const x=k%40,y=(k-x)/40,X=x+dx,Y=y+dy;if(X>=0&&X<SW&&Y>=0&&Y<SH)dst.set(Y*SW+X,c)}}
const armROf=()=>40-lerp(7.4,10.9,Math.max(0,Math.min(100,window.Hero&&Hero.fitOf?Hero.fitOf():0))/100);
function gapFor(lv){if(lv>=20)return 17;if(lv>=18)return Math.round(armROf()-13.6+1);return Math.round(lerp(80,26,(Math.max(1,lv)-1)/16))}
const sceneCache=new Map();
function scene(lv){const vis=Math.max(1,lv),key=vis+'|'+JSON.stringify(Hero.heroMap?0:1)+'|'+(window.Hero&&Hero.fitOf?Math.round(Hero.fitOf()/10):0)+'|'+JSON.stringify((S.hero||{}).eq||{});
  if(sceneCache.has(key))return sceneCache.get(key);
  const hm=Hero.heroMap((S.hero||{}).eq||{}),pm=princess(vis,vis>=20);canvas(SW,SH);
  const d=gapFor(vis),x0=Math.round((SW-(40+d))/2),hy=GROUND-55,py=GROUND-54;
  const parts=[];
  // ground and a garden that grows
  const gr=G();for(let x=0;x<SW;x++){px(gr,x,GROUND+1,x%5===0?'#3e8a3a':'#4fae4a');for(let y=GROUND+2;y<SH;y++)px(gr,x,y,(x+y)%7===0?'#2f6b2c':'#356f31')}
  const r=rnd(7);for(let i=0;i<Math.floor(vis/2)+1;i++){const x=Math.round(4+r()*(SW-8));px(gr,x,GROUND,'#2f7a34');flower(gr,x,GROUND-1,FL[i%5])}
  parts.push({map:gr});
  const her=G(),him=G();place(pm,her,x0+d,py);place(hm,him,x0,hy);
  if(vis>=20){parts.push({map:him},{map:her});
    // her arm around his waist (gloved), drawn over him
    const arm=G(),sx=x0+d+14,sy=py+23,ex=x0+19,ey=hy+31;for(let i=0;i<=12;i++){const t=i/12;ell(arm,lerp(sx,ex,t),lerp(sy,ey,t),1.7,1.7,'#ffffff')}
    ell(arm,ex-1,ey,1.8,1.8,'#ffffff');parts.push({map:compose([arm])})}
  else{parts.push({map:him},{map:her,cls:'lp-bob'})}
  if(vis===18||vis===19){const hh=G(),hx=Math.round((x0+armROf()+x0+d+13.6)/2);ell(hh,hx,py+36,2.2,1.8,{m:'#f6caa6',l:'#ffe2c9',d:'#dca482'});parts.push({map:compose([hh])})}
  // hearts
  if(lv>=1){const n=HCOUNT[lv-1],kinds=kindsFor(lv),rr=rnd(lv*13+1),boxes=[[x0+5,hy,x0+35,GROUND],[x0+d+6,py-2,x0+d+34,GROUND]],placed=[];
    if(lv>=19){const g=G(),w=11,cx=Math.round(x0+(40+d)/2-w/2);heart(g,cx,1,'c',4);parts.push({map:g,cls:'lh-pulse'});placed.push([cx,1,cx+w,12])}
    for(let i=0;i<n;i++){const kind=kinds[(i+(lv%kinds.length))%kinds.length],w=HEARTS[kind].rows[0].length,h=HEARTS[kind].rows.length;let x,y,ok=false;
      for(let t=0;t<80&&!ok;t++){x=Math.round(2+rr()*(SW-w-4));y=Math.round(1+rr()*(GROUND-h-6));
        ok=![...boxes,...placed].some(([a,b,c,e])=>x<c+1&&x+w>a-1&&y<e+1&&y+h>b-1)}
      if(!ok)continue;placed.push([x,y,x+w,y+h]);const g=G();heart(g,x,y,kind,i+lv);parts.push({map:compose([g]),cls:'lh lh'+(i%4)})}}
  const s=svgGroups(parts,2.4,'lscene-svg');if(sceneCache.size>8)sceneCache.clear();sceneCache.set(key,s);return s}

/* ---------- the card ---------- */
function loveCard(){const {q,c,p}=total(),lv=levelOf(p),next=T[lv],prev=lv?T[lv-1]:0,pct=next?Math.round((p-prev)/(next-prev)*100):100,cq=cqGet(),st=window.Sync&&Sync.state&&Sync.state();
  const recent=(cq.items||[]).slice(-3).reverse();
  return `<div class="section-t"><h3>💞 Relationship</h3><span class="tiny muted">dates, for her, with her, travel</span></div>
  <div class="card lcard"><div class="lscene">${scene(lv)}</div>
  <div class="row between" style="margin-top:6px"><b class="serif" style="color:#ff9cc4;font-size:17px">${lv?esc(NAMES[lv-1]):'Before the story'}</b><span class="rlv">Lv ${lv}/20</span></div>
  <div class="tiny muted">She is: <b style="color:var(--text)">${esc(LOOKS[Math.max(1,lv)-1])}</b>${lv>=20?' · and she’s hugging you':lv>=18?' · holding your hand':lv>=16?' · right beside you':''}</div>
  <span class="bar rbar lbar"><i style="width:${pct}%"></i></span>
  <div class="tiny muted">${next?`${fmt(next-p)} more to “${esc(NAMES[lv])}” · a 💞 quest counts 1`:'Together, fully. Legendary.'}</div>
  <div class="lsrc tiny"><span>💞 Quests <b>${q}</b></span><span>💑 Couple Quest <b>${cq.linked?fmt(c):'not linked'}</b></span></div>
  ${cq.linked&&recent.length?`<div class="tiny muted" style="margin-top:6px">Latest shared: ${recent.map(it=>esc(it.title||'')).filter(Boolean).join(' · ')}</div>`:''}
  ${st&&st.code?`<button class="btn sm" data-a="cqsync" style="margin-top:8px">🔄 Update from Couple Quest</button>`:`<p class="tiny muted" style="margin-top:8px">Turn on Sync (Me tab) to bring in your Couple Quest moments.</p>`}
  </div>`}
const fmt=n=>Math.round(n*10)/10;
A.cqsync=async()=>{toast('💑 Checking Couple Quest…');const ok=await cqFetch(true);if(!ok)toast('Couldn’t reach Couple Quest right now. Your progress is safe; try again later.');else{const c=cqGet();toast(c.linked?`<div>💑 <b>Up to date.</b> ${c.items.length} shared moments.</div>`:'<div>This kingdom isn’t linked to Couple Quest yet.</div>')}};

/* level-ups are celebrated once */
function loveTick(){const lv=levelOf(total().p);if(S.loveSeen==null){S.loveSeen=lv;save();return}
  if(lv<S.loveSeen){S.loveSeen=lv;save();return}
  if(lv>S.loveSeen){S.loveSeen=lv;save();setTimeout(()=>{burst(70);toast(`<div>💞 <b>Your love grew: ${esc(NAMES[lv-1])}!</b></div><div class="tiny muted">Level ${lv} of 20 · she’s now: ${esc(LOOKS[lv-1])}. See it in the Kingdom tab.</div>`)},2600)}}

const _vKingdom=vKingdom;
vKingdom=function(){const h=_vKingdom(),mark='<div class="section-t"><h3>👑 Your realm';const i=h.indexOf(mark);const add=loveCard();return i<0?h+add:h.slice(0,i)+add+h.slice(i)};
const _render=render;render=function(){const r=_render();loveTick();return r};

setTimeout(()=>cqFetch(false),2500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)cqFetch(false)});
window.addEventListener('online',()=>cqFetch(false));

const css=document.createElement('style');css.textContent=`
.lcard{border-color:#ff9cc455;background:linear-gradient(180deg,#2a1f45,#231a3c)}
.lscene{border-radius:12px;overflow:hidden;background:linear-gradient(180deg,#3a2a5e 0%,#5a3a6e 60%,#6b4a72 100%)}
.lscene svg{display:block;width:100%;height:auto}
.lbar i{background:linear-gradient(90deg,#ff6fae,#ffb0ca)!important}
.lsrc{display:flex;gap:12px;flex-wrap:wrap;margin-top:6px;color:var(--muted)}.lsrc b{color:#ff9cc4}
.lh{animation:lhf 3.2s ease-in-out infinite}.lh1{animation-delay:.8s}.lh2{animation-delay:1.6s}.lh3{animation-delay:2.4s}
@keyframes lhf{0%,100%{transform:translateY(0);opacity:.85}50%{transform:translateY(-2px);opacity:1}}
.lh-pulse{animation:lhp 1.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes lhp{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
.lp-bob{animation:lpb 2.6s ease-in-out infinite}@keyframes lpb{50%{transform:translateY(-.6px)}}
@media (prefers-reduced-motion:reduce){.lh,.lh-pulse,.lp-bob{animation:none}}`;document.head.appendChild(css);
window.Love={total,levelOf,princess,scene,cqFetch,cqGet,isBuy,penal,lowXp,NAMES,LOOKS};
})();
