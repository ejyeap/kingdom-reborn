'use strict';
/* ============ REALM: wealth, home and army grow with quests; swim school territory map ============
   Money + Personal finance quests grow the treasury (one coin -> grand bank).
   Systems quests grow the home (wooden shed -> grand castle).
   People quests grow the army in Roman units (one recruit -> ten legions).
   Points are counted from your completed quests, so they include past work and sync cleanly. */
(function(){
const P=Hero.pix,{G,px,ell,rect,compose,canvas,svgGroups}=P;
const GOLD={m:'#e2b23a',l:'#ffe08f',d:'#a87a1a'},WOODC={m:'#8a5a34',l:'#b07a4b',d:'#5e3b20'},STONE={m:'#c9c2b0',l:'#ece6d6',d:'#9a917c'};
const GREY={m:'#9aa3af',l:'#c9d1dc',d:'#6a7380'},PLANK={m:'#9a6a3c',l:'#c08a55',d:'#6a4524'},THATCH={m:'#d9b26a',l:'#f0d595',d:'#a8833e'};
const ROOF={m:'#b5483a',l:'#d86a52',d:'#7d2a20'},BLUE={m:'#3f6ec8',l:'#6a95f0',d:'#25478a'},PLASTER={m:'#e8dcc0',l:'#fff6e0',d:'#b5a682'};
const GRASS='#3f7a4a',GRASS2='#5fa868',LIT='#ffd86a',DOOR='#4a3020',WATER={m:'#2f6fb5',l:'#5fa0e0',d:'#1f4f8a'};

/* ---------- levels ---------- */
const T=[1,2,3,5,7,9,12,15,18,22,26,31,36,42,48,55,63,72,82,95];
const levelOf=p=>{let l=0;T.forEach((n,i)=>{if(p>=n)l=i+1});return l};
const WEALTH=['A single coin','A few coins','A small stack','Two stacks','Coin stacks','A little pile','A growing pile','A big pile','A coin hill','A coin mountain','A golden mountain','Mountain and a chest','An open treasure chest','Two treasure chests','A treasure hoard','A royal hoard','A vault','A small bank','A grand bank','The Kingdom Treasury'];
const HOME=['A lean-to','A wooden shed','A tidy shed','A log cabin','A warm cabin','A cottage','A fenced cottage','A two-storey house','A house with a garden','A stone house','A manor','A manor with a tower','A stone keep','A walled keep','A small castle','A gated castle','A castle with banners','A moated castle','A great castle','The Grand Castle'];
const ARMY=[['A recruit',1],['Two comrades',2],['Half a tent group',4],['Contubernium',8],['Two contubernia',16],['Four contubernia',32],['Half a century',40],['Centuria',80],['Maniple',160],['Two maniples',320],['Cohort',480],['Two cohorts',960],['Four cohorts',1920],['Half a legion',2400],['Legion',4800],['Legion with cavalry',5120],['Two legions',10240],['Three legions',15360],['Five legions',25600],['Army of ten legions',51200]];

function points(){const pt={wealth:0,home:0,army:0},tagOf=window.Voice&&Voice.tagOf?Voice.tagOf:()=>'other';
  const add=(t,n=1)=>{if(t==='money'||t==='pfin')pt.wealth+=n;else if(t==='systems')pt.home+=n;else if(t==='people')pt.army+=n};
  for(const k in S.days){for(const id of S.days[k].done||[]){const q=findQ(id);if(q)add(tagOf(q))}}
  for(const q of S.custom)if(q.doneDate)add(tagOf(q));
  for(const id in S.line||{})add('money');
  for(const b of S.bosses||[]){for(const w of b.weak||[])if(w.done)add(b.type);if(b.status==='defeated')add(b.type,3);for(const m of b.minions||[])if(m.status==='won')add(b.type,2)}
  return pt}

/* ---------- wealth scene 48x30 ---------- */
function coin(L,x,y){const g=G();ell(g,x,y,2.4,1.5,GOLD);L.push(g)}
function stack(L,x,base,n){for(let i=0;i<n;i++)coin(L,x,base-i*1.4)}
function pile(L,cx,base,hw,ht){const g=G();for(let y=base-ht;y<=base;y++){const t=(y-(base-ht)+1)/(ht+1),w=Math.round(hw*Math.sqrt(t));
  for(let x=cx-w;x<=cx+w;x++)px(g,x,y,(x*7+y*3)%5===0?GOLD.l:(x+y)%4===0?GOLD.d:GOLD.m)}L.push(g)}
function chest(L,x,y,open){const g=G();rect(g,x,y,x+11,y+6,WOODC);rect(g,x,y+2,x+11,y+2,GOLD.m);rect(g,x+5,y,x+6,y+6,GOLD.m);L.push(g);
  const l=G();if(open){rect(l,x,y-5,x+11,y-3,WOODC);rect(l,x,y-3,x+11,y-3,GOLD.d);L.push(l);const h=G();ell(h,x+5.5,y-0.4,5.2,2,GOLD);L.push(h)}
  else{ell(l,x+5.5,y-0.2,6,2.6,WOODC,(xx,yy)=>yy<y);rect(l,x+5,y-2,x+6,y,GOLD.m);L.push(l)}}
function gems(F,list){list.forEach(([x,y,c])=>{px(F,x,y,c);px(F,x+1,y,c);px(F,x,y-1,'#ffffff')})}
function bank(L,F,cx,base,s){const w=14+6*s,x0=cx-Math.floor(w/2),x1=x0+w-1,top=base-9-3*s;const g=G();
  rect(g,x0-1,base-1,x1+1,base,STONE);rect(g,x0,top+3,x1,base-2,PLASTER);L.push(g);
  const c=G();for(let x=x0+1;x<x1;x+=3)rect(c,x,top+4,x+1,base-3,STONE);rect(c,x0,top+3,x1,top+3,STONE.d);L.push(c);
  const r=G();for(let i=0;i<=4+s;i++){const hw=Math.round((w/2+1)*(i/(4+s)));rect(r,cx-hw,top+3-(4+s)+i,cx+hw-1,top+3-(4+s)+i,i===4+s?STONE.d:STONE.m)}L.push(r);
  const d=G();rect(d,cx-2,base-6,cx+1,base-2,DOOR);px(d,cx,base-4,GOLD.m);ell(d,cx,top+0.5,1.6,1.2,GOLD);L.push(d);
  if(s>=3){const dm=G();ell(dm,cx,top-4,5,4,GOLD,(x,y)=>y<=top-3);px(dm,cx,top-9,GOLD.l);L.push(dm);gems(F,[[cx-1,top-6,'#ffffff']])}}
function wealthScene(lv){canvas(48,30);const L=[],F=G();const B=28;
  const sp=[];const spark=(x,y)=>sp.push([x,y]);
  if(lv>=1&&lv<=2){coin(L,lv===1?24:21,B-1);if(lv===2)coin(L,27,B-1);spark(24,B-4)}
  if(lv>=3&&lv<=5){stack(L,22,B-1,3);if(lv>=4)stack(L,28,B-1,2);if(lv===5){stack(L,17,B-1,5);coin(L,32,B-1)}spark(22,B-7)}
  if(lv>=6&&lv<=8){const hw=[5,7,9][lv-6],ht=[4,5,7][lv-6];pile(L,24,B,hw,ht);stack(L,24-hw-4,B-1,lv-3);if(lv>=7)stack(L,24+hw+4,B-1,lv-4);spark(24,B-ht-1);spark(21,B-2)}
  if(lv>=9&&lv<=11){const hw=[12,15,18][lv-9],ht=[10,13,16][lv-9];pile(L,24,B,hw,ht);if(lv>=10){stack(L,4,B-1,6);stack(L,44,B-1,5)}spark(24,B-ht);spark(18,B-ht+5);spark(29,B-ht+7)}
  if(lv>=12&&lv<=16){pile(L,lv>=14?14:18,B,13,13);if(lv===12)chest(L,30,B-6,false);else chest(L,30,B-6,true);
    if(lv>=14)chest(L,34,B-15,lv>=15);if(lv>=15){chest(L,2,B-6,true);gems(F,[[12,B-3,'#e5484d'],[20,B-6,'#6aa9ff'],[26,B-2,'#3fb98a']])}
    if(lv>=16){const c=G();rect(c,12,B-17,17,B-15,GOLD);[12,14,15,17].forEach(x=>px(c,x,B-18,GOLD.l));px(c,14,B-16,'#e5484d');L.push(c)}
    spark(14,B-13);spark(36,B-9);spark(8,B-4)}
  if(lv===17){pile(L,12,B,11,11);const v=G();rect(v,26,B-18,45,B,GREY);L.push(v);const dd=G();ell(dd,35.5,B-9,6,6,{m:'#7d8590',l:'#c9d4e0',d:'#565c66'});L.push(dd);
    const h=G();rect(h,35,B-13,36,B-5,GOLD.m);rect(h,31,B-9,40,B-9,GOLD.m);L.push(h);chest(L,1,B-6,true);spark(12,B-10);spark(35,B-14)}
  if(lv>=18){const s=lv-17;bank(L,F,lv===20?28:27,B,s);pile(L,lv===20?6:7,B,lv===20?7:5,lv===20?8:5);if(lv>=19)chest(L,lv===20?36:36,B-6,true);
    if(lv===20){stack(L,44,B-1,6);stack(L,12,B-1,4)}spark(6,B-7);spark(27,B-20)}
  const parts=[{map:compose(L)},{map:F,cls:''}];
  sp.forEach(([x,y],i)=>{const s=G();px(s,x,y,'#ffffff');px(s,x-1,y,'#fff6c0');px(s,x+1,y,'#fff6c0');px(s,x,y-1,'#fff6c0');px(s,x,y+1,'#fff6c0');parts.push({map:s,cls:'a-tw a-d'+(i%3)})});
  return parts}

/* ---------- home scene 56x36 ---------- */
function gable(g,x0,x1,base,h,p){const cx=(x0+x1)/2;for(let i=0;i<h;i++){const hw=(x1-x0+2)/2*((i+1)/h);rect(g,Math.round(cx-hw),base-h+i,Math.round(cx+hw)-1,base-h+i,i===h-1?p.d:(i%2?p.m:p.l))}}
function wallR(L,x0,x1,top,base,p){const g=G();rect(g,x0,top,x1,base,p);L.push(g);return g}
function win(g,x,y,big){rect(g,x,y,x+(big?2:1),y+1,LIT);if(big)px(g,x+1,y,'#fff2b0')}
function door(g,x,base,w=2,h=4){rect(g,x,base-h+1,x+w-1,base,DOOR)}
function crenel(g,x0,x1,y,p){for(let x=x0;x<=x1;x++)if((x-x0)%2===0)px(g,x,y,p.l)}
function tower(L,x0,x1,base,top,p,cap,capP){const g=wallR(L,x0,x1,top,base,p);crenel(g,x0,x1,top-1,p);win(g,Math.round((x0+x1)/2)-1,top+3);
  if(cap==='cone'){const c=G();const cx=(x0+x1)/2;for(let i=0;i<7;i++){const hw=(x1-x0+3)/2*((i+1)/7);rect(c,Math.round(cx-hw),top-8+i,Math.round(cx+hw)-1,top-8+i,i%2?capP.m:capP.l)}L.push(c);return top-8}
  return top-1}
function flag(parts,x,top,c){const g=G();rect(g,x,top-5,x,top,'#5e3b20');rect(g,x+1,top-5,x+3,top-4,c||'#e5484d');px(g,x+3,top-3,c||'#e5484d');parts.push({map:g,cls:'a-flag'})}
function smoke(parts,x,y){[[0,0],[1,-2],[0,-4]].forEach(([dx,dy],i)=>{const g=G();px(g,x+dx,y+dy,'#cfd3dc');px(g,x+dx+1,y+dy,'#b5bac6');parts.push({map:g,cls:'a-smoke a-d'+i})})}
function homeScene(lv){canvas(56,36);const L=[],parts=[],B=33;const ground=G();rect(ground,0,34,55,35,GRASS);for(let x=0;x<56;x+=3)px(ground,x,34,GRASS2);
  const pb=[];
  if(lv===1){const g=G();for(let i=0;i<8;i++)rect(g,22+i,B-i,22+i,B,PLANK);L.push(g)}
  if(lv>=2&&lv<=3){const g=wallR(L,22,33,B-7,B,PLANK);door(g,26,B);if(lv===3){win(g,30,B-5);for(let x=22;x<=33;x+=2)rect(g,x,B-7,x,B,PLANK.d)}const r=G();gable(r,22,33,B-7,5,PLANK);L.push(r)}
  if(lv>=4&&lv<=5){const g=wallR(L,18,37,B-9,B,{m:'#8a5a34',l:'#b07a4b',d:'#5e3b20'});for(let y=B-9;y<=B;y+=2)rect(g,18,y,37,y,'#6a4524');door(g,26,B,3,5);win(g,20,B-6);win(g,33,B-6);
    const r=G();gable(r,17,38,B-9,7,THATCH);L.push(r);if(lv===5){const c=G();rect(c,33,B-17,35,B-12,GREY);L.push(c);smoke(parts,34,B-19)}}
  if(lv>=6&&lv<=7){const g=wallR(L,16,39,B-10,B,PLASTER);rect(g,16,B-2,39,B,GREY);door(g,26,B,3,5);win(g,19,B-7,1);win(g,33,B-7,1);
    const r=G();gable(r,15,40,B-10,8,THATCH);L.push(r);const c=G();rect(c,34,B-19,36,B-13,GREY);L.push(c);smoke(parts,35,B-21);
    if(lv===7){const f=G();for(let x=2;x<=13;x+=3)rect(f,x,B-3,x,B,PLANK.l);rect(f,2,B-2,13,B-2,PLANK.m);for(let x=42;x<=53;x+=3)rect(f,x,B-3,x,B,PLANK.l);rect(f,42,B-2,53,B-2,PLANK.m);L.push(f)}}
  if(lv>=8&&lv<=9){const g=wallR(L,16,39,B-16,B,PLASTER);rect(g,16,B-8,39,B-8,PLASTER.d);door(g,26,B,3,5);[[19,B-5],[33,B-5],[19,B-13],[26,B-13],[33,B-13]].forEach(([x,y])=>win(g,x,y,1));
    const r=G();gable(r,15,40,B-16,8,ROOF);L.push(r);const c=G();rect(c,34,B-25,36,B-19,GREY);L.push(c);smoke(parts,35,B-27);
    if(lv===9){const f=G();for(let x=1;x<=12;x+=3)rect(f,x,B-3,x,B,PLANK.l);rect(f,1,B-2,12,B-2,PLANK.m);L.push(f);const fl=G();[[44,B-1,'#e5484d'],[47,B-2,'#ffd86a'],[50,B-1,'#ff8fab'],[53,B-2,'#e5484d'],[46,B,'#5fa868'],[51,B,'#5fa868']].forEach(([x,y,c])=>px(fl,x,y,c));parts.push({map:fl})}}
  if(lv>=10&&lv<=12){const w=lv===10?24:34,x0=28-w/2,x1=x0+w-1;const g=wallR(L,x0,x1,B-15,B,GREY);door(g,26,B,4,6);for(let x=x0+3;x<x1-2;x+=6){win(g,x,B-12,1);win(g,x,B-6,1)}
    const r=G();gable(r,x0-1,x1+1,B-15,9,ROOF);L.push(r);if(lv===12){const tp=tower(L,x1+1,x1+6,B,B-24,GREY);flag(parts,x1+3,tp)}smoke(parts,x0+4,B-26)}
  if(lv>=13&&lv<=14){const tp=tower(L,22,33,B,B-24,GREY);door(L[L.length-1],26,B,4,6);flag(parts,27,tp);
    if(lv===14){const w=G();rect(w,4,B-9,21,B,GREY);crenel(w,4,21,B-10,GREY);rect(w,34,B-9,51,B,GREY);crenel(w,34,51,B-10,GREY);L.unshift(w)}}
  if(lv>=15){const big=lv>=19,gold=lv===20;const wl=G();rect(wl,8,B-11,47,B,GREY);crenel(wl,8,47,B-12,GREY);L.push(wl);
    const gt=G();ell(gt,27.5,B-4,4,5,DOOR,(x,y)=>true);rect(gt,24,B-4,31,B,DOOR);if(lv>=16){for(let x=24;x<=31;x+=2)rect(gt,x,B-6,x,B,'#3a3f47')}L.push(gt);
    const tops=[];const tw=(a,b,top)=>tops.push([Math.round((a+b)/2),tower(L,a,b,B,top,GREY,lv>=17||gold?'cone':null,gold?GOLD:BLUE)]);
    tw(3,10,B-19);tw(45,52,B-19);if(lv>=17)tw(22,33,B-27);if(big){tw(14,19,B-16);tw(36,41,B-16)}
    if(lv>=16)tops.forEach(([x,t],i)=>flag(parts,x,t,i%2?'#e2b23a':'#e5484d'));
    if(lv>=18){const m=G();rect(m,0,34,55,35,WATER.m);L.push({g:m,ol:false});const sh=G();for(let x=1;x<56;x+=4)px(sh,x,34,WATER.l);parts.push({map:sh,cls:'a-wave'})}}
  const base={map:compose([ground,...L])};return [base,...parts]}

/* ---------- army scene 64x32 ---------- */
const LEG=['...rrr...','..rrrrr..','..hhhhh..','..hfffh..','..hfefh..','...fff...','.ssbbbbp.','.sGbaabp.','.ssbbbbp.','.ssbbbbp.','.ssttttp.','..tt.ttp.','..ll.ll..','..dd.dd..'];
const LC={r:'#c8324a',h:'#a3abb5',f:'#f2c29b',e:'#1d1d2b',s:'#b52a3a',G:'#e2b23a',b:'#9aa3af',a:'#c9d1dc',t:'#c8324a',l:'#f2c29b',d:'#5e3b20',p:'#8a5a34'};
function legionary(x,y){const g=G();LEG.forEach((row,j)=>[...row].forEach((c,i)=>{if(c!=='.')px(g,x+i,y+j,LC[c])}));px(g,x+7,y-1,'#e0e6ee');px(g,x+7,y-2,'#e0e6ee');return g}
function mini(g,x,y){px(g,x+1,y,'#c8324a');px(g,x+1,y+1,'#a3abb5');px(g,x,y+2,'#b52a3a');px(g,x+1,y+2,'#c8324a');px(g,x,y+3,'#b52a3a');px(g,x+1,y+3,'#9aa3af');
  for(let i=-1;i<=3;i++)px(g,x+2,y+i,i<0?'#e0e6ee':'#8a5a34');px(g,x,y+4,'#5e3b20');px(g,x+1,y+4,'#5e3b20')}
function signum(g,x,y,eagle){rect(g,x,y,x,y+12,'#8a5a34');if(eagle){rect(g,x-2,y-2,x+2,y-1,'#e2b23a');px(g,x,y-3,'#ffe08f');px(g,x-3,y-3,'#e2b23a');px(g,x+3,y-3,'#e2b23a')}
  else{rect(g,x-2,y+1,x+2,y+4,'#c8324a');px(g,x,y+2,'#e2b23a');px(g,x,y-1,'#e0e6ee')}}
function block(g,x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(g,x+i,y+j,j%2===0?(i%2?'#a3abb5':'#c8324a'):(i%3===0?'#e2b23a':'#b52a3a'))}
function horse(g,x,y){rect(g,x,y+2,x+5,y+4,'#6a4524');rect(g,x+5,y,x+6,y+2,'#6a4524');px(g,x,y+5,'#3a2a1e');px(g,x+5,y+5,'#3a2a1e');px(g,x+2,y+1,'#c8324a');px(g,x+2,y,'#a3abb5')}
function armyScene(lv){canvas(64,32);const parts=[],A=G(),Bm=G();
  if(lv>=1&&lv<=4){const n=[1,2,4,8][lv-1],perRow=Math.min(n,4),rows=Math.ceil(n/4);const L1=[],L2=[];
    for(let i=0;i<n;i++){const r=Math.floor(i/4),c=i%4;const x=32-perRow*5+c*10,y=rows===1?16:2+r*15;(r%2?L2:L1).push(legionary(x,y))}
    parts.push({map:compose(L1),cls:'a-march'});if(L2.length)parts.push({map:compose(L2),cls:'a-march a-d1'});return parts}
  if(lv>=5&&lv<=10){const n=[16,24,32,40,48,60][lv-5],cols=Math.min(15,Math.ceil(n/4)),rows=Math.ceil(n/cols);let k=0;
    for(let r=0;r<rows;r++)for(let c=0;c<cols&&k<n;c++,k++)mini(r%2?Bm:A,4+c*4,6+r*6);
    const sg=G();const ns=lv>=10?4:lv>=9?2:lv>=8?1:0;for(let i=0;i<ns;i++)signum(sg,10+i*14,1,false);
    parts.push({map:A,cls:'a-march'},{map:Bm,cls:'a-march a-d1'},{map:sg,cls:'a-flag'});return parts}
  if(lv>=11&&lv<=14){const n=[6,12,24,30][lv-11];const cols=n<=6?3:n<=12?6:8,bw=n<=6?14:n<=12?8:6,bh=n<=6?8:n<=12?6:5;let k=0;const sg=G();
    for(let r=0;k<n;r++)for(let c=0;c<cols&&k<n;c++,k++){block(r%2?Bm:A,2+c*(bw+(n<=6?6:2)),6+r*(bh+2),bw,bh)}
    for(let i=0;i<Math.min(6,Math.ceil(n/6));i++)signum(sg,6+i*10,0,false);
    parts.push({map:A,cls:'a-march'},{map:Bm,cls:'a-march a-d1'},{map:sg,cls:'a-flag'});return parts}
  if(lv>=15&&lv<=16){const sg=G();for(let i=0;i<10;i++){const r=Math.floor(i/5),c=i%5;block(r?Bm:A,3+c*12,8+r*10,10,7)}signum(sg,32,0,true);
    if(lv===16){const h=G();for(let i=0;i<6;i++)horse(h,2+i*10,26);parts.push({map:h,cls:'a-march a-d2'})}
    parts.unshift({map:A,cls:'a-march'},{map:Bm,cls:'a-march a-d1'});parts.push({map:sg,cls:'a-flag'});return parts}
  const n=[2,3,5,10][lv-17],cols=n<=3?n:5,bw=n<=3?16:10,bh=n<=3?14:8;const sg=G();
  for(let i=0;i<n;i++){const r=Math.floor(i/cols),c=i%cols;const x=(64-cols*(bw+2))/2+c*(bw+2),y=n<=3?12:8+r*(bh+5);block(r%2?Bm:A,Math.round(x),y,bw,bh);signum(sg,Math.round(x+bw/2),y-6,true)}
  parts.push({map:A,cls:'a-march'},{map:Bm,cls:'a-march a-d1'},{map:sg,cls:'a-flag'});return parts}

/* ---------- Malaysia map (pixel) ---------- */
const PEN=([lon,lat])=>[(lon-99.6)*7.2,(6.85-lat)*7.2],BOR=([lon,lat])=>[40+(lon-109.5)*4.5,4+(7.5-lat)*4.5];
const STATES=[
  {id:'perlis',n:'Perlis',r:'P',poly:[[100.13,6.72],[100.38,6.7],[100.37,6.45],[100.13,6.43]]},
  {id:'kedah',n:'Kedah',r:'P',poly:[[100.13,6.43],[100.37,6.45],[100.38,6.7],[100.75,6.45],[101.0,6.25],[101.0,5.8],[100.75,5.55],[100.5,5.25],[100.35,5.3],[100.35,5.8],[100.25,6.2]]},
  {id:'penang',n:'Penang',r:'P',poly:[[100.15,5.5],[100.38,5.5],[100.5,5.25],[100.45,5.12],[100.2,5.22]]},
  {id:'perak',n:'Perak',r:'P',poly:[[100.35,5.3],[100.5,5.25],[100.75,5.55],[101.0,5.8],[101.3,5.75],[101.6,5.2],[101.6,4.6],[101.5,4.2],[101.75,3.85],[101.3,3.75],[100.95,3.85],[100.75,4.2],[100.55,4.6],[100.6,4.9],[100.4,5.1]]},
  {id:'kelantan',n:'Kelantan',r:'P',poly:[[101.0,5.8],[101.3,5.75],[101.6,5.2],[102.0,4.9],[102.35,5.25],[102.4,5.6],[102.3,6.15],[102.1,6.25],[101.85,5.95],[101.5,5.85],[101.25,6.0]]},
  {id:'terengganu',n:'Terengganu',r:'P',poly:[[102.3,6.15],[102.4,5.6],[102.35,5.25],[102.0,4.9],[102.5,4.6],[103.0,4.3],[103.45,4.3],[103.45,4.75],[103.1,5.2],[102.75,5.65]]},
  {id:'pahang',n:'Pahang',r:'P',poly:[[101.6,5.2],[102.0,4.9],[102.5,4.6],[103.0,4.3],[103.45,4.3],[103.45,3.9],[103.4,3.3],[103.5,2.9],[103.2,2.6],[102.9,2.7],[102.5,2.9],[102.1,3.25],[101.8,3.55],[101.75,3.85],[101.5,4.2],[101.6,4.6]]},
  {id:'selangor',n:'Selangor',r:'P',poly:[[100.95,3.85],[101.3,3.75],[101.75,3.85],[101.8,3.55],[101.95,3.2],[101.85,2.9],[101.6,2.65],[101.35,2.8],[101.3,3.0],[101.1,3.4]]},
  {id:'ns',n:'Negeri Sembilan',r:'P',poly:[[101.6,2.65],[101.85,2.9],[101.95,3.2],[102.1,3.25],[102.5,2.9],[102.6,2.6],[102.3,2.45],[102.0,2.4],[101.8,2.45]]},
  {id:'melaka',n:'Melaka',r:'P',poly:[[102.0,2.4],[102.3,2.45],[102.6,2.6],[102.5,2.25],[102.3,2.1],[102.1,2.2]]},
  {id:'johor',n:'Johor',r:'P',poly:[[102.5,2.25],[102.6,2.6],[102.5,2.9],[102.9,2.7],[103.2,2.6],[103.5,2.9],[103.9,2.4],[104.3,1.9],[104.25,1.45],[103.8,1.35],[103.5,1.3],[103.35,1.55],[102.9,1.8]]},
  {id:'kl',n:'Kuala Lumpur',r:'P',poly:[[101.6,3.25],[101.78,3.25],[101.78,3.03],[101.6,3.03]],pin:[101.69,3.14]},
  {id:'putrajaya',n:'Putrajaya',r:'P',poly:[[101.65,2.99],[101.74,2.99],[101.74,2.89],[101.65,2.89]]},
  {id:'sarawak',n:'Sarawak',r:'B',poly:[[109.6,1.9],[110.4,1.7],[111.0,1.5],[111.5,1.0],[112.2,1.4],[113.0,1.6],[113.8,2.3],[114.5,2.4],[115.0,3.5],[115.5,4.2],[115.3,4.6],[114.9,4.9],[114.6,4.6],[114.1,4.6],[113.5,4.0],[113.0,3.2],[111.6,2.9],[111.2,2.4],[110.4,1.8]]},
  {id:'sabah',n:'Sabah',r:'B',poly:[[115.3,4.6],[115.5,4.2],[116.0,4.35],[117.2,4.25],[118.0,4.4],[118.7,4.5],[119.2,5.1],[118.3,5.9],[117.7,6.4],[117.2,7.0],[116.8,6.9],[116.2,6.2],[115.7,5.6],[115.5,5.2]]},
  {id:'labuan',n:'Labuan',r:'B',poly:[[115.17,5.36],[115.3,5.36],[115.3,5.24],[115.17,5.24]],pin:[115.24,5.3]}
];
const BRUNEI={r:'B',poly:[[114.1,4.6],[114.6,4.6],[114.9,4.9],[115.3,4.6],[115.1,4.1],[114.7,4.0],[114.3,4.4]]};
const PINS={kl:[101.69,3.14],johor:[103.76,1.55],perak:[101.08,4.6],selangor:[101.5,3.1],penang:[100.33,5.4],kedah:[100.5,6.1],perlis:[100.2,6.55],kelantan:[102.2,5.9],terengganu:[103.1,5.2],pahang:[102.9,3.8],ns:[101.95,2.75],melaka:[102.25,2.25],putrajaya:[101.7,2.94],sarawak:[112.5,2.4],sabah:[116.8,5.4],labuan:[115.24,5.3]};
const DEF_BRANCHES=[{id:'b1',n:'Mahsa',st:'kl'},{id:'b2',n:'UM',st:'kl'},{id:'b3',n:'Ponderosa',st:'johor'},{id:'b4',n:'Shing Chung',st:'perak'}];
const branches=()=>S.branches||(S.branches=DEF_BRANCHES.map(b=>({...b})));
function inPoly(x,y,pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [xi,yi]=pts[i],[xj,yj]=pts[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c}
let mapGrid=null;
function grid(){if(mapGrid)return mapGrid;canvas(86,42);const g=new Map();
  const proj=st=>st.poly.map(st.r==='P'?PEN:BOR);const shapes=STATES.map(st=>({id:st.id,pts:proj(st)}));shapes.push({id:'brunei',pts:BOR===null?[]:BRUNEI.poly.map(BOR)});
  for(let y=0;y<42;y++)for(let x=0;x<86;x++)for(const s of shapes)if(inPoly(x+.5,y+.5,s.pts))g.set(y*86+x,s.id);
  for(const st of STATES)if(st.pin){const [x,y]=(st.r==='P'?PEN:BOR)(st.pin);for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]])g.set((Math.round(y)+dy)*86+Math.round(x)+dx,st.id)}
  return mapGrid=g}
function mapScene(){const g=grid();canvas(86,42);const own=new Set(branches().map(b=>b.st));const land=G(),gold=G(),pins=[];
  for(const [k,id] of g){const x=k%86,y=(k-x)/86;const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>g.get((y+dy)*86+x+dx)!==id);
    if(id==='brunei')px(land,x,y,edge?'#4a4a5a':'#6a6a7a');
    else if(own.has(id))px(gold,x,y,edge?'#a87a1a':((x+y)%5===0?'#ffe08f':'#e2b23a'));
    else px(land,x,y,edge?'#2c5a33':((x*3+y)%7===0?'#5fa868':'#4f8a52'))}
  const st=STATES.reduce((a,s)=>(a[s.id]=s,a),{});const seen={};
  branches().forEach((b,i)=>{const s=st[b.st];if(!s)return;const c=PINS[b.st];let [x,y]=(s.r==='P'?PEN:BOR)(c);const k=b.st;seen[k]=(seen[k]||0)+1;x=Math.round(x)+(seen[k]-1)*3;y=Math.round(y);
    const f=G();rect(f,x,y-5,x,y,'#1c1420');rect(f,x+1,y-5,x+3,y-4,'#e5484d');px(f,x+1,y-3,'#e5484d');pins.push({map:f,cls:'a-flag a-d'+(i%3)})});
  return [{map:land},{map:gold,cls:'a-glow'},...pins]}

/* ---------- UI ---------- */
const SCENES={wealth:{l:'Treasury',ic:'💰',tags:'Money or Personal finance',names:WEALTH,draw:wealthScene,scale:3},
  home:{l:'Home',ic:'🏠',tags:'Systems',names:HOME,draw:homeScene,scale:2.6},
  army:{l:'Army',ic:'⚔️',tags:'People',names:ARMY.map(a=>a[0]),draw:armyScene,scale:2.25}};
const svgCache={};
function sceneSvg(key,lv){const c=key+lv;if(!svgCache[c]){const parts=SCENES[key].draw(lv);svgCache[c]=svgGroups(parts,SCENES[key].scale,'scene')}return svgCache[c]}
function realmCard(){const pt=points();let h=`<div class="section-t"><h3>👑 Your realm</h3><span class="tiny muted">grows with every quest</span></div>`;
  for(const key of ['wealth','home','army']){const sc=SCENES[key],p=pt[key],lv=levelOf(p),next=T[lv],name=lv?sc.names[lv-1]:'Nothing yet';
    const prev=lv?T[lv-1]:0,pct=next?Math.round((p-prev)/(next-prev)*100):100;
    const extra=key==='army'&&lv?` · ${ARMY[lv-1][1].toLocaleString()} soldiers`:'';
    h+=`<div class="card rcard rc-${key}"><div class="rscene">${lv?sceneSvg(key,lv):`<div class="rempty">${sc.ic}<span class="tiny muted">Complete a ${sc.tags} quest to begin</span></div>`}</div>
      <div class="rinfo"><div class="row between"><b>${sc.ic} ${sc.l}</b><span class="rlv">Lv ${lv}/20</span></div><div class="rname">${esc(name)}${extra}</div>
      <span class="bar rbar"><i style="width:${pct}%"></i></span>
      <div class="tiny muted">${next?`${next-p} more ${sc.tags} ${next-p===1?'quest':'quests'} → ${esc(sc.names[lv])}`:'Fully grown. Legendary.'}</div></div></div>`}
  return h}
function territoryCard(){const own=new Set(branches().map(b=>b.st)),byState={};branches().forEach(b=>(byState[b.st]=byState[b.st]||[]).push(b));
  const st=STATES.reduce((a,s)=>(a[s.id]=s,a),{});let i=0;canvas(86,42);
  return `<div class="section-t"><h3>🗺️ Swim school territory</h3><span class="tiny muted">${own.size} of ${STATES.length} states</span></div>
  <div class="card tcard"><div class="tmap">${svgGroups(mapScene(),4,'scene')}</div>
  <div class="tlist">${Object.keys(byState).map(k=>`<div class="trow"><span class="tst">🏴 ${esc(st[k]?st[k].n:k)}</span><span>${byState[k].map(b=>`<b>${esc(b.n)}</b>`).join(', ')}</span></div>`).join('')}</div>
  <p class="tiny muted" style="margin:8px 0 4px">Unconquered: ${STATES.filter(s=>!own.has(s.id)).map(s=>s.n).join(', ')}</p>
  <details class="tadd"><summary class="tiny muted">Edit branches</summary>
    ${branches().map(b=>`<div class="row between small" style="padding:4px 0"><span>${esc(b.n)} <span class="tiny muted">${esc(st[b.st]?st[b.st].n:b.st)}</span></span><button class="swap" data-a="brdel" data-v="${b.id}" aria-label="Remove branch">✕</button></div>`).join('')}
    <div class="row" style="margin-top:6px"><input id="brname" placeholder="New branch name" style="flex:1.4"><select id="brst" style="flex:1">${STATES.map(s=>`<option value="${s.id}">${s.n}</option>`).join('')}</select><button class="btn sm" data-a="bradd">Add</button></div></details></div>`}

Object.assign(A,{
  bradd:()=>{const n=clean(($('#brname')||{}).value||'',40),st=($('#brst')||{}).value;if(!n){toast('Name the branch first.');return}
    branches().push({id:'b'+Date.now().toString(36),n,st});save();render();toast(`<div>🏴 <b>${esc(n)}</b> added to your territory!</div>`)},
  brdel:v=>{if(!confirm('Remove this branch from the map?'))return;S.branches=branches().filter(b=>b.id!==v);save();render()}
});

/* realm level-ups are celebrated once */
function realmTick(){const pt=points(),seen=S.realmSeen||(S.realmSeen={wealth:levelOf(pt.wealth),home:levelOf(pt.home),army:levelOf(pt.army)});
  for(const key of ['wealth','home','army']){const lv=levelOf(pt[key]);if(lv>(seen[key]||0)){seen[key]=lv;save();const sc=SCENES[key];
    setTimeout(()=>{burst(60);sound(3);toast(`<div>${sc.ic} <b>Your ${sc.l.toLowerCase()} grew: ${esc(sc.names[lv-1])}!</b></div><div class="tiny muted">Level ${lv} of 20. See it in the Kingdom tab.</div>`)},2400)}}}

const _vKingdom=vKingdom;
vKingdom=function(){const h=_vKingdom(),mark='<div class="card"><div class="row between"><h3 style="font-size:15px">🏆 Days won';const i=h.indexOf(mark);const add=realmCard()+territoryCard();
  return i<0?h+add:h.slice(0,i)+add+h.slice(i)};
const _render=render;
render=function(){realmTick();return _render()};

const css=document.createElement('style');css.textContent=`
svg.scene{display:block;image-rendering:pixelated;max-width:100%;height:auto}
svg.scene g{transform-box:fill-box;transform-origin:center}
.rcard{display:flex;gap:12px;align-items:center;padding:12px}
.rscene{flex:none;width:150px;display:grid;place-items:center;border-radius:12px;padding:4px;background:radial-gradient(ellipse at 50% 100%,rgba(242,193,78,.14),transparent 70%),var(--bg2)}
.rc-home .rscene{background:linear-gradient(180deg,#24305a,#1a2140)}
.rc-army .rscene{background:linear-gradient(180deg,#3a2a1e33,var(--bg2))}
.rempty{display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 6px;font-size:26px;text-align:center}
.rinfo{flex:1;min-width:0}.rlv{font:700 12px Georgia,serif;color:var(--gold2)}
.rname{font-size:13px;margin:2px 0 6px;color:var(--text)}
.rbar{display:block;height:7px;margin-bottom:4px}
.tcard{padding:12px}.tmap{border-radius:12px;overflow:hidden;background:repeating-linear-gradient(0deg,#1d2c55 0 3px,#203260 3px 4px);padding:6px;display:grid;place-items:center}
.trow{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--line);font-size:14px}.tst{color:var(--gold2);white-space:nowrap}
.a-tw{animation:tw 2.2s ease-in-out infinite;opacity:0}.a-d1{animation-delay:.6s}.a-d2{animation-delay:1.2s}
@keyframes tw{0%,100%{opacity:0}45%,55%{opacity:1}}
.a-smoke{animation:sm 2.6s ease-out infinite}
@keyframes sm{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(-4px);opacity:0}}
.a-flag{animation:fl2 .9s steps(2) infinite}
@keyframes fl2{50%{transform:translateY(-.5px) scaleX(.9)}}
.a-march{animation:mar .8s steps(2) infinite}
@keyframes mar{50%{transform:translateY(-1px)}}
.a-wave{animation:tw 1.6s ease-in-out infinite}
.a-glow{animation:glo 2.4s ease-in-out infinite}
@keyframes glo{50%{filter:brightness(1.25)}}
.wchero svg{animation:hbob 2.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.a-tw,.a-smoke,.a-flag,.a-march,.a-wave,.a-glow,.wchero svg{animation:none}.a-tw{opacity:1}}`;document.head.appendChild(css);

window.Realm={points,levelOf,sceneSvg,mapScene,T,WEALTH,HOME,ARMY,STATES};
render();
})();
