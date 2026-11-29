'use strict';
/* ============ UNDO: an instant Undo after every completion, and full reward recall when unticking ============
   Each completion stores a receipt of what it gave: XP (including combo/rested/shiny bonus), coins,
   fitness, a won day and any chest that dropped. Unticking later reverses exactly that.
   The Undo bar (10 s) restores everything to the moment before the tap, victories included. */
(function(){
const J=()=>window.Juice?Juice.J():{chests:[]};
const BAR_MS=10000;
function stamp(){const k=dayKey(),d=day();return{k,xp:S.xp,dxp:d.xp,earned:d.earned,coins:S.coins||0,coinXp:S.coinXp||0,
  fit:(S.hero&&S.hero.fit)||0,won:!!(S.wonDays&&S.wonDays[k]),chests:new Set(J().chests.map(c=>c.id))}}
function record(key,b){const d=S.days[b.k]||day();d.ledger=d.ledger||{};
  const L=d.ledger[key]={xp:S.xp-b.xp,dxp:d.xp-b.dxp,earned:d.earned-b.earned,coins:(S.coins||0)-b.coins,coinXp:(S.coinXp||0)-b.coinXp,
    fit:((S.hero&&S.hero.fit)||0)-b.fit,won:!b.won&&!!(S.wonDays&&S.wonDays[b.k]),chests:J().chests.filter(c=>!b.chests.has(c.id)).map(c=>c.id)};
  save();
  // chests drop a moment later: add them to the receipt
  setTimeout(()=>{const dd=S.days[b.k];const l=dd&&dd.ledger&&dd.ledger[key];if(!l)return;
    for(const c of J().chests)if(!b.chests.has(c.id)&&!l.chests.includes(c.id))l.chests.push(c.id);save()},3200)}
function reverse(l,k){const dd=S.days[k];
  S.xp=Math.max(0,S.xp-Math.max(0,l.xp));if(dd){dd.xp=Math.max(0,dd.xp-Math.max(0,l.dxp));dd.earned=Math.max(0,dd.earned-Math.max(0,l.earned))}
  S.coins=Math.max(0,(S.coins||0)-Math.max(0,l.coins));S.coinXp=(S.coinXp||0)-Math.max(0,l.coinXp);
  if(S.hero&&l.fit>0){S.hero.fit=Math.max(0,S.hero.fit-l.fit);if(S.hero.fitSeen&&S.hero.fitSeen[k])S.hero.fitSeen[k]=Math.max(0,S.hero.fitSeen[k]-1)}
  if(l.won&&S.wonDays)delete S.wonDays[k];
  const cs=J().chests;for(const id of l.chests||[]){const i=cs.findIndex(c=>c.id===id);if(i>=0)cs.splice(i,1)}}

/* a won day needs 3 real things: if an undo drops it below 3, its +10 coins and Silver Chest go back too */
function revokeWin(){const k=dayKey();if(!(S.wonDays&&S.wonDays[k])||!window.Hero||Hero.winsToday()>=3)return false;
  delete S.wonDays[k];S.coins=Math.max(0,(S.coins||0)-10);const cs=J().chests,i=cs.findIndex(c=>c.id[0]==='w'&&c.date===k);if(i>=0)cs.splice(i,1);return true}
let lastAction=0;

/* ---------- the Undo bar ---------- */
let snap=null,barT=null;
function offer(text,s0){snap={s:s0,text,at:Date.now()};const el=$('#undobar');
  el.innerHTML=`<button data-a="undolast"><b>↩️ Undo</b> <span class="ell">${esc(text)}</span></button><i></i>`;
  el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(barT);barT=setTimeout(hideBar,BAR_MS)}
function hideBar(){const el=$('#undobar');if(el)el.classList.remove('on');snap=null}
function undoLast(){if(!snap)return;const s0=snap.s,text=snap.text;hideBar();
  try{localStorage.setItem(KEY,s0)}catch(e){}load();save();closeModal();render();
  // anything still on a timer (a chest about to drop) is cleared when it lands
  const keep=new Set(J().chests.map(c=>c.id)),undoneAt=Date.now();setTimeout(()=>{if(lastAction>undoneAt)return;const cs=J().chests;let ch=false;for(let i=cs.length-1;i>=0;i--)if(!keep.has(cs[i].id)){cs.splice(i,1);ch=true}if(ch){save();render()}},3600);
  toast(`<div>↩️ <b>Undone:</b> ${esc(text)}</div><div class="tiny muted">XP, coins and rewards are back to how they were.</div>`)}

/* ---------- completing ---------- */
const isDone=q=>!q?false:LINE.includes(q)?!!S.line[q.id]:q.area?day().done.includes(q.id):!!q.doneDate;
const _complete=complete;
complete=function(id){const q=findQ(id);if(!q||isDone(q))return _complete(id);
  lastAction=Date.now();const s0=JSON.stringify(S),b=stamp();_complete(id);
  if(isDone(q)){record(id,b);offer(`“${q.t}”`,s0)}};

/* ---------- unticking: take back exactly what it gave ---------- */
undo=function(id){const q=findQ(id);if(!q)return;
  const k=LINE.includes(q)?S.line[id]:q.area?dayKey():q.doneDate;if(!k||!isDoneOn(q,k))return;
  if(!confirm(`Undo “${q.t}” and take back its rewards?`))return;
  const dd=S.days[k]||day(),l=dd.ledger&&dd.ledger[id];
  if(l)reverse(l,k);else{const g=dd.g&&dd.g[id];if(g){S.xp=Math.max(0,S.xp-g.xp);dd.xp=Math.max(0,dd.xp-g.xp);dd.earned=Math.max(0,dd.earned-g.fun)}}
  if(LINE.includes(q))delete S.line[id];else if(q.area){dd.done=dd.done.filter(x=>x!==id);if(q.once)delete S.once[id]}else q.doneDate=null;
  if(dd.g)delete dd.g[id];if(dd.ledger)delete dd.ledger[id];const lostWin=revokeWin();hideBar();save();render();
  toast(`<div>↩️ <b>Undone:</b> “${esc(q.t)}”</div><div class="tiny muted">Its XP${l&&l.coins>0?', coins':''}${l&&l.fit>0?', fitness':''}${l&&l.chests&&l.chests.length?' and chest':''} were taken back.${lostWin?' The day is no longer won, so its +10 🪙 and chest went back too.':''}</div>`)};
function isDoneOn(q,k){if(LINE.includes(q))return S.line[q.id]===k;if(q.area)return(S.days[k]||{done:[]}).done.includes(q.id);return q.doneDate===k}

/* ---------- boss steps and victories ---------- */
const findStep=v=>{const [bid,wid]=v.split('|');const b=(S.bosses||[]).find(x=>x.id===bid);return{b,w:b&&b.weak.find(x=>x.id===wid)}};
const _bweak=A.bweak;
A.bweak=v=>{const {b,w}=findStep(v);if(!w)return _bweak(v);const key='w:'+v;
  if(w.done){const k=w.done,dd=S.days[k],l=dd&&dd.ledger&&dd.ledger[key];if(!l||b.status==='defeated')return _bweak(v);
    if(!confirm(`Undo the step “${w.t}” and take back its rewards?`))return;
    reverse(l,k);w.done=null;delete dd.ledger[key];revokeWin();hideBar();save();render();
    if(!$('#modal').classList.contains('hidden'))A.bopen(b.id);toast(`<div>↩️ Step undone: “${esc(w.t)}”</div><div class="tiny muted">The boss got its HP back, and the rewards were returned.</div>`);return}
  lastAction=Date.now();const s0=JSON.stringify(S),st=stamp(),wasWon=b.status==='defeated';_bweak(v);
  if(w.done){record(key,st);offer(b.status==='defeated'&&!wasWon?`victory over “${b.name}”`:`step “${w.t}”`,s0)}};
const _bfinal=A.bfinal;
A.bfinal=v=>{lastAction=Date.now();const b=(S.bosses||[]).find(x=>x.id===v);const s0=JSON.stringify(S);_bfinal(v);if(b&&b.status==='defeated')offer(`victory over “${b.name}”`,s0)};

A.undolast=()=>undoLast();

document.body.insertAdjacentHTML('beforeend','<div id="undobar" role="status"></div>');
const css=document.createElement('style');css.textContent=`
#undobar{position:fixed;left:14px;bottom:calc(144px + env(safe-area-inset-bottom));z-index:9;display:none;max-width:min(260px,calc(100% - 100px));border-radius:14px;overflow:hidden;
  background:#2b2558;border:1px solid var(--gold);box-shadow:0 10px 30px -8px rgba(0,0,0,.8)}
#undobar.on{display:block;animation:ubin .25s ease-out}
#undobar button{display:flex;gap:6px;align-items:center;padding:10px 12px;font-size:14px;min-height:44px;width:100%;text-align:left}
#undobar button b{color:var(--gold2);white-space:nowrap}#undobar .ell{min-width:0;color:var(--muted)}
#undobar i{display:block;height:3px;background:var(--gold);transform-origin:left;animation:ubar ${BAR_MS}ms linear forwards}
body.on-keeper #undobar{bottom:calc(292px + env(safe-area-inset-bottom))}
@keyframes ubin{from{transform:translateY(12px);opacity:0}}
@keyframes ubar{to{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){#undobar.on{animation:none}}`;document.head.appendChild(css);
window.UndoX={reverse,undoLast,hideBar};
})();
