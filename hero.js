'use strict';
/* ============ HERO, COINS, ARMORY, REWARD SHOP, WIN THE DAY, SIMPLE MODE ============
   Coins: 1 coin for every 5 XP earned from real actions, +10 for winning the day.
   The hero starts round and bare (one leaf). Coins buy gear in 5 slots, 20 items each.
   Coins also buy real-life rewards you choose. Coin packs for cash are a placeholder only. */
(function(){
/* ---------- pixel engine (shared with realm.js) ---------- */
let W=40,H=56;const OUT='#1c1420';const HW=40,HH=56;
const canvas=(w,h)=>{W=w;H=h};
const SKIN={m:'#f2c29b',l:'#ffdcbf',d:'#d9a07a'},HAIR={m:'#4a3020',l:'#6b4630',d:'#2e1c12'},LEAF={m:'#4fae4a',l:'#7fd46a',d:'#2f7a34'};
const WOOD={m:'#8a5a34',l:'#b07a4b',d:'#5e3b20'},GRIP={m:'#4a3426',l:'#6a4a36',d:'#2e1f16'};
const G=()=>new Map();
function px(g,x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&x<W&&y>=0&&y<H&&c)g.set(y*W+x,c)}
const shade=(p,nx,ny)=>{const v=nx*0.55+ny*0.85;return v<-0.5?p.l:v>0.55?p.d:p.m};
function ell(g,cx,cy,rx,ry,p,clip){
  for(let y=Math.floor(cy-ry-1);y<=Math.ceil(cy+ry+1);y++)for(let x=Math.floor(cx-rx-1);x<=Math.ceil(cx+rx+1);x++){
    const nx=(x+.5-cx)/rx,ny=(y+.5-cy)/ry;if(nx*nx+ny*ny>1||(clip&&!clip(x,y)))continue;
    px(g,x,y,typeof p==='string'?p:typeof p==='function'?p(x,y,nx,ny):shade(p,nx,ny))}}
function rect(g,x0,y0,x1,y1,p){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)
  px(g,x,y,typeof p==='string'?p:typeof p==='function'?p(x,y):x===x0&&x1>x0?p.l:x===x1&&x1>x0?p.d:p.m)}
function outline(g,out){for(const k of g.keys()){const x=k%W,y=(k-x)/W;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||X>=W||Y<0||Y>=H)continue;const kk=Y*W+X;if(!g.has(kk))out.set(kk,OUT)}}}
function compose(layers){const out=new Map();
  for(const L of layers){if(!L)continue;const g=L.g||L;if(L.ol!==false)outline(g,out);for(const [k,c] of g)out.set(k,c)}
  return out}
function shift(g,dx,dy){const o=G();for(const [k,c] of g){const x=k%W,y=(k-x)/W;px(o,x+dx,y+dy,c)}return o}
function rowsSvg(map,x0,y0,x1,y1){let s='';for(let y=y0;y<=y1;y++){let x=x0;while(x<=x1){const c=map.get(y*W+x);if(!c){x++;continue}let n=1;while(x+n<=x1&&map.get(y*W+x+n)===c)n++;s+=`<rect x="${x-x0}" y="${y-y0}" width="${n}" height="1" fill="${c}"/>`;x+=n}}return s}
function svg(map,scale,crop,cls,fit){let x0=0,y0=0,x1=W-1,y1=H-1;
  if(crop){x0=W;y0=H;x1=0;y1=0;for(const k of map.keys()){const x=k%W,y=(k-x)/W;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}if(x1<x0)return ''}
  const w=x1-x0+1,h=y1-y0+1;
  return `<svg class="px ${cls||''}" width="${fit||Math.round(w*scale)}" height="${fit||Math.round(h*scale)}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">`+rowsSvg(map,x0,y0,x1,y1)+'</svg>'}
// a scene of animated parts: [{map, cls}] each drawn as its own <g>
function svgGroups(parts,scale,cls){let s=`<svg class="px ${cls||''}" width="${Math.round(W*scale)}" height="${Math.round(H*scale)}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true">`;
  for(const p of parts)if(p&&p.map&&p.map.size)s+=`<g class="${p.cls||''}">${rowsSvg(p.map,0,0,W-1,H-1)}</g>`;
  return s+'</svg>'}

/* ---------- the body: fitness 0 (round, thick limbs, round face) to 100 (lean, six-pack) ---------- */
const lerp=(a,b,t)=>a+(b-a)*t;
function metrics(F){const t=Math.max(0,Math.min(100,F||0))/100,armL=lerp(7.4,10.9,t),legL=lerp(15,17.4,t);
  return{F,t,headX:lerp(8.4,6.0,t),headY:lerp(8,7.4,t),
    chX:lerp(11.9,7.4,t),chY:lerp(10.2,6.6,t),chC:lerp(29.4,25.4,t),beX:lerp(11.9,5.2,t),beY:lerp(10.2,7.6,t),beC:lerp(29.8,31.4,t),
    armX:lerp(4.2,2.1,t),armL,armR:40-armL,handR:lerp(3.1,2.1,t),
    thighX:lerp(4.6,2.2,t),calfX:lerp(3.6,1.8,t),legL,legR:40-legL,footX:lerp(3.8,2.7,t)}}
let BM=metrics(0); // current body, which the gear follows
function body(F){const m=BM=metrics(F);const t=m.t;const arms=G(),legs=G(),torso=G(),head=G(),hands=G(),face=G(),hair=G(),leaf=G();
  ell(arms,m.armL,28.6,m.armX,7.9,SKIN);ell(arms,m.armR,28.6,m.armX,7.9,SKIN);
  if(t>=0.5){ell(arms,m.armL+0.8,22.8,m.armX+1,2.6,SKIN);ell(arms,m.armR-0.8,22.8,m.armX+1,2.6,SKIN)} // shoulders
  for(const [x,sgn] of [[m.legL,-1],[m.legR,1]]){ell(legs,x,41.6,m.thighX,5.4,SKIN);ell(legs,x,47.8,m.calfX,4.6,SKIN);ell(legs,x+0.9*sgn,52.9,m.footX,1.9,SKIN)}
  ell(torso,20,m.chC,m.chX,m.chY,SKIN);ell(torso,20,m.beC,m.beX,m.beY,SKIN);if(t>0.35)rect(torso,18,18,21,21,SKIN);
  ell(head,20,12.5,m.headX,m.headY,SKIN);if(t<0.4)ell(head,20,19.4,lerp(6.2,4,t*2.5),2.4,SKIN); // round cheeks, double chin
  ell(hands,m.armL,36.2,m.handR,m.handR,SKIN);
  ell(hair,20,7.6,m.headX+0.3,4.1,HAIR,(x,y)=>y<=8);[[16,3],[19,2],[20,3],[23,3]].forEach(([x,y])=>px(hair,x,y,HAIR.m));
  [[17,12],[17,13],[22,12],[22,13]].forEach(([x,y])=>px(face,x,y,'#1d1d2b'));
  const bl=t<0.5?[[15,15],[16,15],[23,15],[24,15]]:[[16,15],[23,15]];bl.forEach(([x,y])=>px(face,x,y,'#ef9a8c'));
  [[18,15],[21,15],[19,16],[20,16]].forEach(([x,y])=>px(face,x,y,'#8a3a34'));
  if(t>=0.6){px(face,Math.round(20-m.headX)+1,16,SKIN.d);px(face,Math.round(20+m.headX)-2,16,SKIN.d)} // cheekbones
  if(t<0.4){rect(face,17,19,22,19,SKIN.d);[[15,25],[16,25],[23,25],[24,25]].forEach(([x,y])=>px(face,x,y,SKIN.d));rect(face,13,35,26,35,SKIN.d);rect(face,14,36,25,36,SKIN.l)} // chin, chest and belly folds
  if(t<0.6){px(face,19,31,SKIN.d);px(face,20,31,SKIN.d)} // navel
  if(t>=0.6){for(let y=27;y<=34;y++){px(face,19,y,SKIN.d);px(face,20,y,SKIN.d)}rect(face,17,30,22,30,SKIN.d);[[17,28],[22,28],[17,32],[22,32]].forEach(([x,y])=>px(face,x,y,SKIN.l))}
  if(t>=0.8){rect(face,16,27,23,27,SKIN.d);rect(face,17,33,22,33,SKIN.d);rect(face,14,24,18,24,SKIN.d);rect(face,21,24,25,24,SKIN.d);[[17,26],[22,26],[17,29],[22,29],[17,31],[22,31],[15,23],[24,23]].forEach(([x,y])=>px(face,x,y,SKIN.l))} // six-pack and chest
  if(t>=0.5){const L=Math.round(m.armL),R=Math.round(m.armR)-1;[[L-1,25],[L-1,26],[R+1,25],[R+1,26]].forEach(([x,y])=>px(face,x,y,SKIN.l));[[L,27],[R,27]].forEach(([x,y])=>px(face,x,y,SKIN.d))} // biceps
  if(t<0.3){[[Math.round(m.legL)-1,41],[Math.round(m.legR),41]].forEach(([x,y])=>px(face,x,y,SKIN.l))} // chubby knees
  ell(leaf,20,39.6,lerp(4.4,3.4,t),3.2,LEAF);px(leaf,19,43,LEAF.m);px(leaf,20,43,LEAF.m);for(let y=37;y<=42;y++)px(leaf,20,y,LEAF.d);px(leaf,20,36,LEAF.d);
  return {arms,legs,torso,head,hands,face,hair,leaf}}

/* ---------- gear shapes (follow the body) ---------- */
const HELM={
  cap(g,p){ell(g,20,9.5,8.6,6,p,(x,y)=>y<=10);rect(g,11,10,28,10,p.a)},
  hood(g,p){ell(g,20,12.5,9,9.2,p,(x,y)=>{const nx=(x+.5-20)/5.4,ny=(y+.5-14.5)/5.8;return !(nx*nx+ny*ny<=1&&y>=8)})},
  helm(g,p){ell(g,20,9.5,8.6,6.2,p,(x,y)=>y<=10);rect(g,11,10,28,10,p.a);rect(g,11,11,13,16,p);rect(g,26,11,28,16,p)},
  horned(g,p){HELM.helm(g,p);const h=p.h||'#efe2c2';for(let t=0;t<7;t++){px(g,11-t*0.6,8-t,h);px(g,12-t*0.6,8-t,h);px(g,28+t*0.6,8-t,h);px(g,27+t*0.6,8-t,h)}},
  crown(g,p){ell(g,20,9.5,8.6,6,p,(x,y)=>y<=10);rect(g,12,4,27,6,p.a);[12,16,19,20,23,27].forEach(x=>{for(let y=1;y<=3;y++)if(y>1||x===19||x===20||x===12||x===27)px(g,x,y,p.a)});px(g,19,5,p.g||'#e5484d');px(g,20,5,p.g||'#e5484d')}
};
const torsoClip=(x,y)=>y>=21&&y<=37;
const AX=()=>Math.max(BM.chX,BM.beX)+0.6,AY=()=>9.8,AC=()=>29.4;
const ARMOR={
  tunic(g,p){ell(g,20,AC(),AX(),AY(),p,(x,y)=>torsoClip(x,y)&&!(y<=23&&Math.abs(x+.5-20)<=3-(y-21)));ell(g,20,AC(),AX(),AY(),p.a,(x,y)=>y===33)},
  vest(g,p){ell(g,20,AC(),AX(),AY(),p,(x,y)=>torsoClip(x,y)&&!(Math.abs(x+.5-20)<=2&&y<=34));[[17,25],[17,29],[22,25],[22,29]].forEach(([x,y])=>px(g,x,y,p.a))},
  chain(g,p){ell(g,20,AC(),AX(),AY(),(x,y,nx,ny)=>(x+y)%2?p.m:(nx*0.55+ny*0.85>0.5?p.d:p.l),torsoClip);ell(g,20,AC(),AX(),AY(),p.a,(x,y)=>y===34)},
  breast(g,p){ell(g,20,AC(),AX(),AY(),p,torsoClip);for(let y=22;y<=34;y++){px(g,19,y,p.l)}[[19,26],[20,26],[18,27],[21,27],[19,28],[20,28],[19,27],[20,27]].forEach(([x,y])=>px(g,x,y,p.a))},
  royal(g,p){ARMOR.breast(g,p);const x0=Math.round(20-AX()+2);rect(g,x0,35,39-x0,38,(x)=>x%2?p.a:p.d)}
};
const PAUL=new Set(['breast','royal']);
const band=(g,cx,y0,y1,p)=>ell(g,cx,28.6,BM.armX+0.6,8.1,p,(x,y)=>y>=y0&&y<=y1);
const BRACE={
  bands(g,p){band(g,BM.armL,29,32,p);band(g,BM.armR,29,32,p)},
  wraps(g,p){const f=(x,y)=>y%2?p.l:p.d;band(g,BM.armL,27,33,f);band(g,BM.armR,27,33,f)},
  spiked(g,p){BRACE.bands(g,p);const L=Math.round(BM.armL-BM.armX-1);[[0,29],[-1,30],[0,31]].forEach(([dx,y])=>{px(g,L+dx,y,p.l);px(g,39-L-dx,y,p.l)})},
  gauntlets(g,p){band(g,BM.armL,28,33,p);band(g,BM.armR,28,33,p);ell(g,BM.armL,36.2,BM.handR+0.4,BM.handR+0.4,p)},
  gem(g,p){BRACE.bands(g,p);const L=Math.round(BM.armL-0.5);[[L,30],[L,31],[39-L,30],[39-L,31]].forEach(([x,y])=>px(g,x,y,p.a))}
};
const SIDES=()=>[[BM.legL,-1],[BM.legR,1]];
const SHOE={
  sandals(g,p){for(const [x,s] of SIDES()){const c=x+0.9*s;rect(g,Math.round(c-BM.footX),55,Math.round(c+BM.footX)-1,55,p.d);rect(g,Math.round(x-BM.calfX),51,Math.round(x+BM.calfX)-1,51,p.m)}},
  shoes(g,p){for(const [x,s] of SIDES())ell(g,x+0.9*s,53,BM.footX+0.5,2.3,p)},
  boots(g,p){for(const [x] of SIDES()){const w=BM.calfX+0.8;rect(g,Math.round(x-w),46,Math.round(x+w)-1,51,p);rect(g,Math.round(x-w),46,Math.round(x+w)-1,46,p.a)}SHOE.shoes(g,p)},
  greaves(g,p){for(const [x] of SIDES()){const w=Math.max(BM.calfX,BM.thighX*0.85)+0.8;rect(g,Math.round(x-w),42,Math.round(x+w)-1,51,p);ell(g,x,42.6,w+0.4,1.6,p.a)}SHOE.shoes(g,p)},
  winged(g,p){SHOE.boots(g,p);const w=p.w||'#ffffff',x0=Math.round(BM.legL-BM.calfX-1.6);[[0,1],[-1,0],[-2,-1],[-1,1],[0,2],[-2,0]].forEach(([dx,dy])=>{px(g,x0+dx,47+dy,w);px(g,39-(x0+dx),47+dy,w)})}
};
const WEAP={
  stick(g,p){rect(g,31,14,32,41,p);px(g,30,22,p.d);px(g,33,30,p.d)},
  dagger(g,p){rect(g,31,33,32,40,GRIP);rect(g,28,32,35,32,p.a);rect(g,31,23,32,31,p);px(g,31,22,p.l)},
  sword(g,p){rect(g,31,33,32,40,GRIP);ell(g,31.5,41.5,1.7,1.3,p.a);rect(g,27,31,36,32,p.a);rect(g,30,9,33,30,p);rect(g,31,7,32,8,p);px(g,31,6,p.l)},
  axe(g,p){rect(g,31,10,32,41,WOOD);ell(g,35,15,4.4,5.6,p,(x,y)=>x>=33);ell(g,35,15,4.4,5.6,p.l,(x,y)=>x>=38)},
  spear(g,p){rect(g,31,9,32,42,WOOD);[[0,0],[1,1],[2,1],[3,2],[4,2],[5,2],[6,1],[7,1],[8,0]].forEach(([y,w])=>{for(let x=31-w;x<=32+w;x++)px(g,x,y,x<=31?p.l:p.m)});rect(g,29,9,34,9,p.a)},
  mace(g,p){rect(g,31,20,32,41,WOOD);ell(g,31.5,16,4.3,4.3,p);[[26,16],[37,16],[31,10],[32,10],[27,12],[36,12],[27,20],[36,20]].forEach(([x,y])=>px(g,x,y,p.l))},
  hammer(g,p){rect(g,31,14,32,41,WOOD);rect(g,25,8,38,15,p);rect(g,25,11,38,11,p.a)},
  staff(g,p){rect(g,31,9,32,42,WOOD);ell(g,31.5,5.5,3.5,3.5,{m:p.a,l:'#ffffff',d:p.m});px(g,30,4,'#ffffff')},
  great(g,p){rect(g,29,2,34,28,p);rect(g,31,4,32,26,p.d);rect(g,30,0,33,1,p);rect(g,25,29,38,30,p.a);rect(g,31,31,32,40,GRIP);ell(g,31.5,41.5,1.8,1.4,p.a)},
  trident(g,p){rect(g,31,9,32,42,WOOD);rect(g,27,1,28,9,p);rect(g,31,0,32,9,p);rect(g,35,1,36,9,p);rect(g,27,9,36,10,p);px(g,27,0,p.l);px(g,36,0,p.l)}
};

/* ---------- materials (main, light, dark, accent) ---------- */
const M={
  straw:{m:'#d9b26a',l:'#f0d595',d:'#a8833e',a:'#7a5a2a'},cloth:{m:'#d8cfc0',l:'#f3ece0',d:'#a99f90',a:'#8a5a3c'},
  wool:{m:'#7f8fa8',l:'#a5b4ca',d:'#5a6880',a:'#c9a35c'},leather:{m:'#8a5a34',l:'#b07a4b',d:'#5e3b20',a:'#d8a24a'},
  wood:{m:'#9a6a3c',l:'#c08a55',d:'#6a4524',a:'#4e7a34'},rust:{m:'#9c5a3a',l:'#c27a52',d:'#6e3a22',a:'#5a4a40'},
  copper:{m:'#c4743c',l:'#e8a06a',d:'#8a4a22',a:'#4fa58a'},bronze:{m:'#b5853a',l:'#d9ad62',d:'#7d5a22',a:'#5a3a1a'},
  forest:{m:'#3f7a4a',l:'#5fa868',d:'#28533a',a:'#c9a35c'},iron:{m:'#7d8590',l:'#a3abb5',d:'#565c66',a:'#3a3f47'},
  steel:{m:'#9aa8b8',l:'#c9d4e0',d:'#6a7888',a:'#4f8fe8'},silver:{m:'#c9d1dc',l:'#f0f4f8',d:'#9aa3af',a:'#6aa9ff'},
  gold:{m:'#e2b23a',l:'#ffe08f',d:'#a87a1a',a:'#e5484d'},jade:{m:'#3fb98a',l:'#7fe0b8',d:'#25805c',a:'#e2b23a'},
  ruby:{m:'#c8324a',l:'#f0667e',d:'#861d30',a:'#e2b23a'},sapphire:{m:'#3462c8',l:'#6a95f0',d:'#1f3f8a',a:'#e2e8f0'},
  obsidian:{m:'#3a2f4a',l:'#5e4f78',d:'#1f1828',a:'#a78bfa'},crystal:{m:'#8fe3f0',l:'#d8f8ff',d:'#4fb0c8',a:'#ffffff',g:'#6aa9ff'},
  dragonbone:{m:'#e8dcc0',l:'#fff6e0',d:'#b5a682',a:'#c8324a',h:'#fff6e0'},phoenix:{m:'#f06a2a',l:'#ffb35a',d:'#b33a14',a:'#ffe08f',w:'#ffb35a'},
  void:{m:'#5a2a8a',l:'#8a4fd0',d:'#2e1250',a:'#3fe0d0',h:'#3fe0d0'},celestial:{m:'#f4f0ff',l:'#ffffff',d:'#c9c2e8',a:'#f2c14e',g:'#6aa9ff',w:'#ffe08f'}
};
const PRICE=[5,10,15,22,30,40,52,66,82,100,125,150,180,215,255,300,350,410,480,560];
const SLOTS={
  weapon:{l:'Weapons',ic:'🗡️',draw:WEAP,items:[['Twig Stick','stick','wood'],['Rusty Dagger','dagger','rust'],['Oak Staff','staff','wood'],['Copper Dagger','dagger','copper'],['Bronze Axe','axe','bronze'],['Iron Sword','sword','iron'],["Hunter's Spear",'spear','leather'],['Steel Mace','mace','steel'],['War Hammer','hammer','iron'],['Silver Sword','sword','silver'],['Jade Trident','trident','jade'],['Golden Axe','axe','gold'],['Ruby Greatsword','great','ruby'],['Sapphire Staff','staff','sapphire'],['Obsidian Hammer','hammer','obsidian'],['Crystal Spear','spear','crystal'],['Dragonbone Greatsword','great','dragonbone'],['Phoenix Blade','sword','phoenix'],['Void Trident','trident','void'],['Sunforged Kingblade','great','celestial']]},
  helmet:{l:'Helmets',ic:'🪖',draw:HELM,items:[['Straw Hat','cap','straw'],['Cloth Hood','hood','cloth'],['Leather Cap','cap','leather'],['Copper Helm','helm','copper'],['Wool Hood','hood','wool'],['Bronze Helm','helm','bronze'],['Viking Helm','horned','iron'],['Iron Helm','helm','iron'],['Steel Helm','helm','steel'],['Ranger Hood','hood','forest'],['Silver Horned Helm','horned','silver'],['Golden Helm','helm','gold'],['Jade Crown Helm','crown','jade'],['Ruby Horned Helm','horned','ruby'],['Sapphire Helm','helm','sapphire'],['Obsidian Horned Helm','horned','obsidian'],['Crystal Crown','crown','crystal'],['Dragonbone Horns','horned','dragonbone'],['Phoenix Crown','crown','phoenix'],['Celestial Crown','crown','celestial']]},
  armor:{l:'Body armor',ic:'🛡️',draw:ARMOR,items:[['Potato Sack','tunic','straw'],['Cloth Tunic','tunic','cloth'],['Leather Vest','vest','leather'],['Padded Jacket','tunic','wool'],['Copper Chainmail','chain','copper'],['Bronze Breastplate','breast','bronze'],['Iron Chainmail','chain','iron'],['Ranger Vest','vest','forest'],['Steel Breastplate','breast','steel'],['Silver Chainmail','chain','silver'],["Knight's Plate",'royal','steel'],['Golden Breastplate','breast','gold'],['Jade Armor','royal','jade'],['Ruby Plate','breast','ruby'],['Sapphire Mail','chain','sapphire'],['Obsidian Plate','royal','obsidian'],['Crystal Armor','breast','crystal'],['Dragonbone Armor','royal','dragonbone'],['Phoenix Plate','royal','phoenix'],['Celestial Armor','royal','celestial']]},
  braces:{l:'Arm braces',ic:'🧤',draw:BRACE,items:[['Rope Bands','bands','straw'],['Cloth Wraps','wraps','cloth'],['Leather Bracers','bands','leather'],['Copper Bands','bands','copper'],['Fighter Wraps','wraps','wool'],['Bronze Bracers','bands','bronze'],['Spiked Leather','spiked','leather'],['Iron Gauntlets','gauntlets','iron'],['Steel Bracers','spiked','steel'],['Silver Gauntlets','gauntlets','silver'],['Ranger Bracers','gem','forest'],['Golden Bracers','gem','gold'],['Jade Gauntlets','gauntlets','jade'],['Ruby Spikes','spiked','ruby'],['Sapphire Bracers','gem','sapphire'],['Obsidian Gauntlets','gauntlets','obsidian'],['Crystal Bracers','gem','crystal'],['Dragon Claws','spiked','dragonbone'],['Phoenix Gauntlets','gauntlets','phoenix'],['Celestial Bracers','gem','celestial']]},
  shoes:{l:'Shoes',ic:'👢',draw:SHOE,items:[['Flip-flops','sandals','straw'],['Cloth Slippers','shoes','cloth'],['Leather Sandals','sandals','leather'],['Leather Shoes','shoes','leather'],['Wool Boots','boots','wool'],['Copper Boots','boots','copper'],['Ranger Boots','boots','forest'],['Bronze Greaves','greaves','bronze'],['Iron Boots','boots','iron'],['Steel Greaves','greaves','steel'],['Swift Boots','winged','silver'],['Silver Greaves','greaves','silver'],['Golden Boots','boots','gold'],['Jade Greaves','greaves','jade'],['Ruby Boots','boots','ruby'],['Sapphire Wings','winged','sapphire'],['Obsidian Greaves','greaves','obsidian'],['Crystal Boots','winged','crystal'],['Phoenix Treads','winged','phoenix'],['Celestial Greaves','greaves','celestial']]}
};
const SLOT_ORDER=['weapon','helmet','armor','braces','shoes'];
const ITEMS={};
for(const s of SLOT_ORDER)SLOTS[s].items.forEach(([n,shape,mat],i)=>{const id=s+'_'+(i+1);ITEMS[id]={id,slot:s,n,shape,mat,tier:i,price:PRICE[i]}});

/* ---------- drawing the hero ---------- */
const H_=()=>S.hero||(S.hero={owned:{},eq:{}});
function itemLayer(it){const g=G();SLOTS[it.slot].draw[it.shape](g,M[it.mat]);
  if(it.slot==='weapon'){const dx=Math.round(BM.armR-31.5);return dx?shift(g,dx,0.7):shift(g,0,0.7)}return g}
const cache=new Map();
function heroMap(eq,F){canvas(HW,HH);if(F==null)F=fitOf();F=Math.round(F/10)*10;const key=F+'|'+SLOT_ORDER.map(s=>eq[s]||'').join('|');if(cache.has(key))return cache.get(key);
  const b=body(F),I=s=>eq[s]&&ITEMS[eq[s]];const L=[b.arms,b.legs,b.torso,b.head,b.hands,{g:b.face,ol:false},b.hair,b.leaf];
  const sh=I('shoes'),ar=I('armor'),br=I('braces'),hl=I('helmet'),wp=I('weapon');
  if(sh)L.push(itemLayer(sh));
  if(ar){L.push(itemLayer(ar));if(PAUL.has(ar.shape)){const p=G(),r=lerp(4,3,BM.t);ell(p,BM.armL+1.8,22.6,r,3,M[ar.mat]);ell(p,BM.armR-1.8,22.6,r,3,M[ar.mat]);L.push(p)}}
  if(br)L.push(itemLayer(br));
  if(hl)L.push(itemLayer(hl));
  if(wp)L.push(itemLayer(wp));
  const rh=G();if(br&&br.shape==='gauntlets')ell(rh,BM.armR,36.2,BM.handR+0.4,BM.handR+0.4,M[br.mat]);else ell(rh,BM.armR,36.2,BM.handR,BM.handR,SKIN);L.push(rh);
  const m=compose(L);if(cache.size>60)cache.clear();cache.set(key,m);return m}
const heroSvg=(scale,eq,F)=>{const m=heroMap(eq||H_().eq,F);canvas(HW,HH);return svg(m,scale,false,'hero')};
const iconCache={};
function itemIcon(id){if(!iconCache[id]){canvas(HW,HH);const it=ITEMS[id];BM=metrics(0);let m=compose([itemLayer(it)]);
    if(it.slot==='braces'||it.slot==='shoes')m=new Map([...m].filter(([k])=>k%W<20)); // one arm / one foot reads better as an icon
    iconCache[id]=svg(m,1,true,'icon',40)}return iconCache[id]}
function power(eq){return SLOT_ORDER.reduce((a,s)=>a+(eq[s]?ITEMS[eq[s]].tier+1:0),0)}
const TITLES=[[0,'Bare Beginner'],[1,'Scrappy Starter'],[8,'Village Fighter'],[20,'Squire of the Realm'],[35,'Knight Errant'],[50,'Champion'],[70,'Legendary Hero'],[95,'Sovereign of the Reborn Kingdom']];
const heroTitle=eq=>{const p=power(eq);let t=TITLES[0][1];for(const [n,l] of TITLES)if(p>=n)t=l;return t};

/* ---------- fitness: health quests slim the hero down, a pause slowly softens him ---------- */
const FIT_GAIN=6,FIT_DECAY=3,FIT_GRACE=2;
const FIT_STAGES=[[0,'Round'],[20,'Soft'],[40,'Getting fit'],[60,'Fit'],[80,'Six-pack']];
const fitOf=()=>{const h=S.hero;return h&&h.fit!=null?h.fit:0};
const stageOf=f=>{let i=0;FIT_STAGES.forEach(([n],k)=>{if(f>=n)i=k});return i};
const isHealth=q=>q&&(window.Voice&&Voice.tagOf?Voice.tagOf(q)==='health':q.area==='body');
function healthCount(k){const d=S.days[k];if(!d)return 0;let n=0;
  for(const id of d.done||[])if(isHealth(findQ(id)))n++;
  for(const q of S.custom)if(q.doneDate===k&&isHealth(q))n++;
  if(d.flags&&d.flags.steps)n++;if(d.flags&&d.flags.sleep)n++;
  return n}
function fitTick(){const h=H_(),k=dayKey();
  if(h.fit==null){h.fit=0;h.fitSeen={};h.fitChecked=k;h.fitLast=null}
  if(!h.fitSeen)h.fitSeen={};
  const s0=stageOf(h.fit);let changed=false,lost=0;
  // days that have fully passed: a day with no health action after the grace period costs a little
  for(let x=addDays(h.fitChecked||k,1);x<k;x=addDays(x,1)){
    if(healthCount(x)>0)h.fitLast=x;
    else if(h.fitLast&&diffDays(h.fitLast,x)>=FIT_GRACE&&h.fit>0){const d=Math.min(h.fit,FIT_DECAY);h.fit-=d;lost+=d}
    h.fitChecked=x;changed=true}
  // health actions today
  const n=healthCount(k),seen=h.fitSeen[k]||0;
  if(n>seen){h.fit=Math.min(100,h.fit+FIT_GAIN*(n-seen));h.fitSeen[k]=n;h.fitLast=k;changed=true}
  for(const d in h.fitSeen)if(diffDays(d,k)>14)delete h.fitSeen[d];
  if(!changed)return;save();const s1=stageOf(h.fit);
  if(s1>s0)setTimeout(()=>toast(`<div>💪 <b>Your hero is getting fitter: ${FIT_STAGES[s1][1]}!</b></div><div class="tiny muted">Health quests keep paying off. Fitness ${h.fit}/100.</div>`),2000);
  else if(lost>0)setTimeout(()=>toast(`<div>🍩 <b>Your hero softened a little</b> (fitness ${h.fit}/100)</div><div class="tiny muted">No health quest for a couple of days. One walk or stretch gets him moving again. No guilt.</div>`),2600)}
function fitCard(){const f=fitOf(),st=FIT_STAGES[stageOf(f)][1],h=H_(),idle=h.fitLast?diffDays(h.fitLast,dayKey()):null;
  return `<div class="fitrow"><span>💪 Fitness <b>${f}</b>/100 · ${st}</span><span class="bar fitbar"><i style="width:${f}%"></i></span>
  <span class="tiny muted">${idle!=null&&idle>=FIT_GRACE?'Softening: do a health quest to turn it around.':'Health quests (walks, workouts, sleep and step goals) slim him down. A 2-day pause slowly softens him.'}</span></div>`}

/* ---------- coins ---------- */
const COIN_PER_XP=5;
let shownCoins=null;
function coinTick(){
  if(S.coins==null){S.coins=Math.floor((S.xp||0)/COIN_PER_XP);S.coinXp=S.coins*COIN_PER_XP;save();
    if(S.coins>0)setTimeout(()=>toast(`<div>🪙 <b>${S.coins} coins</b> for the ${S.xp} XP you’ve already earned</div><div class="tiny muted">Spend them in the Armory or the Reward shop (tap 🪙 at the top).</div>`),1800)}
  if(S.coinXp==null)S.coinXp=S.xp;
  if(S.xp-S.coinXp>=COIN_PER_XP){const n=Math.floor((S.xp-S.coinXp)/COIN_PER_XP);S.coins+=n;S.coinXp+=n*COIN_PER_XP;save()}
  else if(S.xp<S.coinXp-500)S.coinXp=S.xp}
function coinPill(){let el=$('#hCoin');if(!el){$('#hFun').insertAdjacentHTML('afterend','<button class="pill" id="hCoin" data-a="armory" aria-label="Coins and armory">🪙 0</button>');el=$('#hCoin')}
  el.textContent=`🪙 ${S.coins||0}`;
  if(shownCoins!=null&&S.coins>shownCoins){const d=S.coins-shownCoins;el.classList.remove('cpop');void el.offsetWidth;el.classList.add('cpop');
    const fx=$('#fx');if(fx){const f=document.createElement('div');f.className='coinflt';f.textContent=`+${d} 🪙`;fx.appendChild(f);setTimeout(()=>f.remove(),1600)}}
  shownCoins=S.coins}

/* ---------- win the day: any 3 real things ---------- */
function winsToday(){const k=dayKey(),d=day();let n=(d.done||[]).length;
  n+=S.custom.filter(q=>q.doneDate===k).length;
  for(const id in S.line||{})if(S.line[id]===k)n++;
  for(const b of S.bosses||[])for(const w of b.weak||[])if(w.done===k)n++;
  if((d.focusMin||0)>=10)n++;
  return n}
function winCheck(){const k=dayKey();S.wonDays=S.wonDays||{};if(S.wonDays[k]||winsToday()<3)return;
  S.wonDays[k]=1;S.coins=(S.coins||0)+10;
  if(window.Juice){const j=Juice.J();j.chests.push({id:'w'+Date.now().toString(36),t:'silver',date:k})}
  save();setTimeout(()=>{if(!(S.wonDays||{})[k])return;burst(70);sound(3);toast(`<div>🏆 <b>Day won!</b> Three real things done.</div><div class="tiny muted">+10 🪙 and a Silver Chest. Anything else today is a bonus.</div>`)},1200)}
function winCard(){const n=winsToday(),won=S.wonDays&&S.wonDays[dayKey()];
  return `<div class="card wincard ${won?'won':''}"><div class="wchero" data-a="armory" role="button" aria-label="Your hero">${heroSvg(1.5)}</div>
  <div style="flex:1;min-width:0"><b>${won?'🏆 Day won!':'🏆 Win the day'}</b>
  <div class="wdots">${[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}${n>3?`<span class="tiny muted" style="margin-left:6px">+${n-3} bonus</span>`:''}</div>
  <div class="tiny muted">${won?'Anything more today is a bonus. Rest is allowed.':n===0?'Do any 3 real things: a quest, a side quest or a 10-min focus block.':`${3-n} more to win today`}</div></div>
  <button class="btn sm" data-a="armory">🪙 ${S.coins||0}</button></div>`}
function wonCalendar(){const t=dayKey(),start=addDays(t,-27),won=S.wonDays||{};let h='<div class="wcal">';
  for(let i=27;i>=0;i--){const k=addDays(start,i);h+=`<i class="${won[k]?'on':''} ${k===t?'today':''}" title="${k}">${won[k]?'🏆':''}</i>`}
  return h+'</div>'}

/* ---------- Armory ---------- */
let armCat='weapon',armSel=null;
function armory(){const h=H_(),sel=armSel&&ITEMS[armSel],prev={...h.eq};if(sel)prev[sel.slot]=sel.id;
  const owned=sel&&h.owned[sel.id],on=sel&&h.eq[sel.slot]===sel.id,short=sel?sel.price-(S.coins||0):0;
  const action=!sel?`<p class="small muted" style="text-align:center">Tap any item to try it on.</p>`
    :owned?`<button class="btn ${on?'':'gold'} block" data-a="armequip" data-v="${sel.id}">${on?'Take it off':'Equip'}</button>`
    :short>0?`<button class="btn block" disabled>Need ${short} more 🪙</button>`
    :`<button class="btn gold block" data-a="armbuy" data-v="${sel.id}">Buy for ${sel.price} 🪙</button>`;
  openModal(`<div class="row between"><h2>🛡️ Armory</h2><span class="pill">🪙 ${S.coins||0}</span></div>
  <div class="armtop"><div class="armhero">${heroSvg(2.9,prev)}</div>
    <div style="flex:1;min-width:0"><b class="serif" style="font-size:17px">${esc(heroTitle(h.eq))}</b><div class="tiny muted">Gear power ${power(h.eq)} · ${Object.keys(h.owned).length}/100 items</div>
    ${sel?`<div style="margin-top:10px"><b>${esc(sel.n)}</b><div class="tiny muted">${SLOTS[sel.slot].l} · ${owned?(on?'equipped':'owned'):sel.price+' 🪙'}</div></div>`:''}
    <div style="margin-top:10px">${action}</div></div></div>
  <div class="armcats">${SLOT_ORDER.map(s=>`<button class="chip ${armCat===s?'on':''}" data-a="armcat" data-v="${s}">${SLOTS[s].ic} ${SLOTS[s].l}</button>`).join('')}</div>
  <div class="armgrid">${SLOTS[armCat].items.map((_,i)=>{const id=armCat+'_'+(i+1),it=ITEMS[id],o=h.owned[id],e=h.eq[it.slot]===id;
    return `<button class="armitem ${o?'own':''} ${e?'eq':''} ${armSel===id?'sel':''} ${!o&&it.price>(S.coins||0)?'pricey':''}" data-a="armsel" data-v="${id}">
      <span class="ai">${itemIcon(id)}</span><span class="an">${esc(it.n)}</span><span class="ap">${e?'✓ on':o?'owned':it.price+' 🪙'}</span></button>`}).join('')}</div>
  <div class="grid2" style="margin-top:12px"><button class="btn sm" data-a="rshop">🎁 Reward shop</button><button class="btn sm" data-a="coinshop">💎 Get coins</button></div>
  <button class="btn ghost block" data-a="close" style="margin-top:8px">Close</button>`)}

/* ---------- Reward shop: real-life rewards bought with coins ---------- */
const DEF_REWARDS=[{ic:'🎮',n:'30 min of gaming',p:15},{ic:'🧋',n:'Bubble tea',p:25},{ic:'🎬',n:'Movie night',p:60},{ic:'🍜',n:'Favourite meal out',p:90},{ic:'🕹️',n:'A new game',p:400}];
const R_=()=>{if(!S.rewards)S.rewards=DEF_REWARDS.map((r,i)=>({id:'r'+i,...r}));if(!S.redeemed)S.redeemed=[];return S.rewards};
function rshop(){const R=R_();
  openModal(`<div class="row between"><h2>🎁 Reward shop</h2><span class="pill">🪙 ${S.coins||0}</span></div>
  <p class="small muted" style="margin:4px 0 10px">Real treats you’ve earned. Buy one, then enjoy it guilt-free.</p>
  ${R.map(r=>{const can=(S.coins||0)>=r.p;return `<div class="rrow"><span class="ric">${esc(r.ic||'🎁')}</span><div style="flex:1;min-width:0"><b class="ell" style="display:block">${esc(r.n)}</b><span class="tiny muted">${r.p} 🪙</span></div>
    <button class="btn sm ${can?'gold':''}" data-a="rbuy" data-v="${r.id}" ${can?'':'disabled'}>${can?'Redeem':'Need '+(r.p-(S.coins||0))}</button><button class="swap" data-a="rdel" data-v="${r.id}" aria-label="Remove reward">✕</button></div>`}).join('')}
  <label class="f">Add your own reward</label><div class="row"><input id="rname" placeholder="e.g. New running shoes" style="flex:2"><input id="rprice" inputmode="numeric" placeholder="🪙" style="flex:1"><button class="btn sm" data-a="radd">Add</button></div>
  ${S.redeemed.length?`<details style="margin-top:12px"><summary class="small muted">Redeemed (${S.redeemed.length})</summary>${S.redeemed.slice(-12).reverse().map(x=>`<div class="small" style="padding:4px 0">${esc(x.n)} <span class="tiny muted">${x.d} · ${x.p} 🪙</span></div>`).join('')}</details>`:''}
  <div class="grid2" style="margin-top:12px"><button class="btn sm" data-a="armory">🛡️ Armory</button><button class="btn sm" data-a="coinshop">💎 Get coins</button></div>
  <button class="btn ghost block" data-a="close" style="margin-top:8px">Close</button>`)}

/* ---------- coin packs (placeholder: no payment is connected) ---------- */
const PACKS=[{c:100,p:'RM 4.90'},{c:550,p:'RM 19.90',tag:'+10%'},{c:1200,p:'RM 39.90',tag:'+20%'},{c:3000,p:'RM 89.90',tag:'+35%'}];
function coinshop(){openModal(`<h2>💎 Get coins</h2><p class="small muted" style="margin:4px 0 12px">Coin packs (coming soon). Nothing can be bought yet and no payment is connected. The best coins are still the ones you earn.</p>
  <div class="packs">${PACKS.map((k,i)=>`<button class="pack" data-a="packbuy" data-v="${i}"><b>🪙 ${k.c.toLocaleString()}</b>${k.tag?`<span class="ptag">${k.tag}</span>`:''}<span class="tiny muted">${k.p}</span></button>`).join('')}</div>
  <button class="btn ghost block" data-a="armory" style="margin-top:12px">Back to the Armory</button>`)}

Object.assign(A,{
  armory:()=>{armSel=null;armory()},
  armcat:v=>{armCat=v;armSel=null;armory()},
  armsel:v=>{armSel=armSel===v?null:v;armory()},
  armbuy:v=>{const it=ITEMS[v],h=H_();if(!it||h.owned[v])return;if((S.coins||0)<it.price){toast('Not enough coins yet. Every quest earns more.');return}
    S.coins-=it.price;h.owned[v]=dayKey();h.eq[it.slot]=v;save();burst(50);sound(3);
    if(window.Juice){try{navigator.vibrate&&S.settings.juice!==false&&navigator.vibrate([30,40,60])}catch(e){}}
    armory();toast(`<div>✨ <b>${esc(it.n)}</b> equipped!</div><div class="tiny muted">${esc(heroTitle(h.eq))} · gear power ${power(h.eq)}</div>`)},
  armequip:v=>{const it=ITEMS[v],h=H_();if(!it||!h.owned[v])return;if(h.eq[it.slot]===v)delete h.eq[it.slot];else h.eq[it.slot]=v;save();render();armory()},
  rshop:()=>rshop(),
  radd:()=>{const n=clean(($('#rname')||{}).value||'',60),p=Math.round(+(($('#rprice')||{}).value||0));if(!n||!(p>0)){toast('Give the reward a name and a coin price.');return}
    R_().push({id:'r'+Date.now().toString(36),ic:'🎁',n,p});save();rshop()},
  rdel:v=>{if(!confirm('Remove this reward?'))return;S.rewards=R_().filter(r=>r.id!==v);save();rshop()},
  rbuy:v=>{const r=R_().find(x=>x.id===v);if(!r||(S.coins||0)<r.p)return;if(!confirm(`Spend ${r.p} 🪙 on “${r.n}”?`))return;
    S.coins-=r.p;S.redeemed.push({n:r.n,p:r.p,d:dayKey()});save();burst(60);sound(3);closeModal();render();
    toast(`<div>🎉 <b>${esc(r.n)}</b> is yours.</div><div class="tiny muted">You earned it. Enjoy it fully, no guilt.</div>`)},
  coinshop:()=>coinshop(),
  packbuy:()=>toast('<div>💎 <b>Coming soon.</b></div><div class="tiny muted">Payments aren’t connected yet. Nothing was charged.</div>')
});

/* ---------- views ---------- */
const _vToday=vToday;
vToday=function(){const h=_vToday();const i=h.indexOf('<div class="card');const c=winCard();return i<0?h+c:h.slice(0,i)+c+h.slice(i)};
const _vKingdom=vKingdom;
vKingdom=function(){const eq=H_().eq;
  return `<div class="card herocard"><div class="hbig" data-a="armory" role="button" aria-label="Open the Armory">${heroSvg(3.4)}</div>
  <div style="flex:1;min-width:0"><div class="tiny muted">Your hero</div><b class="serif" style="font-size:19px;color:var(--gold2)">${esc(heroTitle(eq))}</b>
  <div class="tiny muted" style="margin-top:2px">Gear power ${power(eq)} · ${Object.keys(H_().owned).length}/100 items</div>
  ${fitCard()}
  <div class="hslots">${SLOT_ORDER.map(s=>`<span title="${SLOTS[s].l}">${eq[s]?itemIcon(eq[s]):`<em>${SLOTS[s].ic}</em>`}</span>`).join('')}</div>
  <div class="pill" style="display:inline-block;margin-top:8px">🪙 ${S.coins||0} coins</div></div></div>
  <div class="grid2" style="margin:-4px 0 14px"><button class="btn gold" data-a="armory">🛡️ Armory</button><button class="btn" data-a="rshop">🎁 Rewards</button></div>
  <div class="card"><div class="row between"><h3 style="font-size:15px">🏆 Days won · last 4 weeks</h3><span class="tiny muted">${Object.keys(S.wonDays||{}).length} total</span></div>${wonCalendar()}
  <p class="tiny muted" style="margin-top:8px">Win a day by doing any 3 real things. Missed days cost nothing.</p></div>`+_vKingdom()};
const _vMe=vMe;
vMe=function(){return _vMe().replace('<div class="toggle"><span>Sounds</span>',`<div class="toggle"><span>Simple mode <span class="tiny muted">(hide main quest, play &amp; body logs)</span></span><button class="sw ${S.settings.simple?'on':''}" data-a="set" data-v="simple" aria-label="Simple mode"></button></div><div class="toggle"><span>Sounds</span>`)};
const _render=render;
render=function(){coinTick();fitTick();winCheck();const r=_render();coinPill();return r};

/* ---------- level-ups wait for the open screen (voice question, armory, chest) to close ---------- */
const _levelUp=levelUp;let pendingLU=null;
levelUp=function(l,prev){if(lvlOf(S.xp)<l){pendingLU=null;return} // an undo took the XP back
  if(!$('#modal').classList.contains('hidden')){pendingLU=pendingLU?[l,pendingLU[1]]:[l,prev];return}_levelUp(l,prev)};
const _closeModal=closeModal;
closeModal=function(){_closeModal();if(pendingLU){const [l,p]=pendingLU;pendingLU=null;setTimeout(()=>levelUp(l,p),300)}};

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.top{grid-template-columns:auto 1fr auto auto}
#hCoin{color:var(--gold2);font-weight:700}#hCoin.cpop{animation:cpop2 .6s ease-out}
@keyframes cpop2{40%{transform:scale(1.3)}}
.coinflt{position:absolute;right:16px;top:calc(56px + env(safe-area-inset-top));font:800 18px Georgia,serif;color:#ffe08f;text-shadow:0 2px 0 #000;animation:cfl 1.5s ease-out forwards}
@keyframes cfl{0%{opacity:0;transform:translateY(10px)}20%{opacity:1}100%{opacity:0;transform:translateY(40px)}}
svg.hero,svg.icon{display:block;image-rendering:pixelated}
.wincard{display:flex;gap:12px;align-items:center;border-color:rgba(242,193,78,.45)}
.wincard.won{background:linear-gradient(180deg,rgba(242,193,78,.14),var(--card))}
.wchero{flex:none;width:60px;height:86px;display:grid;place-items:end center;background:radial-gradient(ellipse at 50% 100%,rgba(242,193,78,.25),transparent 65%);border-radius:12px}
.wdots{display:flex;gap:6px;align-items:center;margin:6px 0 4px}
.wdots i{width:18px;height:18px;border-radius:50%;border:2px solid var(--gold);display:block}
.wdots i.on{background:var(--gold);box-shadow:0 0 10px rgba(242,193,78,.6)}
.herocard{display:flex;gap:14px;align-items:center;background:radial-gradient(ellipse at 20% 100%,rgba(124,77,219,.25),transparent 60%),var(--card)}
.hbig{flex:none;padding:6px;border-radius:14px;background:radial-gradient(ellipse at 50% 100%,rgba(242,193,78,.22),transparent 65%)}
.hbig svg{animation:hbob 2.8s ease-in-out infinite}
@keyframes hbob{50%{transform:translateY(-3px)}}
.hslots{display:flex;gap:6px;margin-top:10px}
.hslots span{width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:var(--bg2);border:1px solid var(--line);overflow:hidden}
.hslots span svg{width:28px;height:28px}
.hslots em{font-style:normal;opacity:.35;font-size:16px}
.wcal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:10px}
.wcal i{aspect-ratio:1;border-radius:6px;background:var(--bg2);border:1px solid var(--line);display:grid;place-items:center;font-size:13px;font-style:normal}
.wcal i.on{background:rgba(242,193,78,.18);border-color:var(--gold)}.wcal i.today{outline:2px solid var(--text)}
.armtop{display:flex;gap:14px;align-items:flex-start;margin:10px 0}
.armhero{flex:none;padding:6px;border-radius:14px;background:radial-gradient(ellipse at 50% 100%,rgba(242,193,78,.22),transparent 65%),var(--bg2);border:1px solid var(--line)}
.armcats{display:flex;gap:6px;overflow-x:auto;margin:6px -16px 10px;padding:0 16px 4px;scrollbar-width:none}
.armcats::-webkit-scrollbar{display:none}.armcats .chip{flex:none;padding:6px 10px;font-size:13px}
.armgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.armitem{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 3px 6px;border-radius:12px;background:var(--bg2);border:1px solid var(--line);min-width:0}
.armitem .ai{height:46px;display:grid;place-items:center}
.armitem .ai svg{width:44px;height:44px}
.armitem .an{font-size:10px;line-height:1.2;text-align:center;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:24px}
.armitem .ap{font-size:10px;color:var(--gold2);font-weight:700}
.armitem.pricey{opacity:.55}.armitem.own .ap{color:var(--body)}
.armitem.eq{border-color:var(--body);box-shadow:0 0 0 1px var(--body)}
.armitem.sel{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold),0 0 14px -4px rgba(242,193,78,.7);opacity:1}
.rrow{display:flex;gap:10px;align-items:center;padding:10px;margin-bottom:8px;border-radius:12px;background:var(--card);border:1px solid var(--line)}
.ric{font-size:24px}
.packs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pack{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 8px;border-radius:14px;background:var(--card);border:1px dashed var(--line);font-size:17px}
.ptag{position:absolute;top:6px;right:6px;font-size:10px;font-weight:800;background:var(--gold);color:#2a1d00;border-radius:99px;padding:1px 6px}
.fitrow{display:flex;flex-direction:column;gap:4px;margin-top:8px;font-size:13px}
.fitbar{display:block;height:8px}.fitbar>i{background:linear-gradient(90deg,#5fd38d,#b6f09a)}
@media (prefers-reduced-motion:reduce){.hbig svg{animation:none}}`;document.head.appendChild(css);

if(S.settings.simple==null){S.settings.simple=true;save();setTimeout(()=>toast('<div>✨ <b>Simple mode is on.</b></div><div class="tiny muted">Today now shows just your quests and the day’s wins. Turn it off any time in Me → Settings.</div>'),4200)}
window.Hero={ITEMS,SLOTS,heroSvg,heroMap,itemIcon,winsToday,power,heroTitle,fitOf,healthCount,fitTick,pix:{G,px,ell,rect,compose,outline,shift,canvas,svgGroups,lerp,OUT}};
render();
})();
