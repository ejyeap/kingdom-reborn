'use strict';
/* ============ EDIT: rename a quest after it's set (and its first step), rename bosses and their steps ============
   Your own quests change in place. Built-in side quests and main-quest steps keep their originals
   and store your wording as an override (S.qtext), so it's easy to undo by renaming back. */
(function(){
const cleanT=(v,n)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,n);
const isDone=q=>!q?false:LINE.includes(q)?!!S.line[q.id]:q.area?day().done.includes(q.id):!!q.doneDate;
const own=q=>S.custom.includes(q)||(S.customPool||[]).includes(q);
const editBtn=id=>`<button class="qed" data-a="qedit" data-v="${esc(id)}" aria-label="Edit quest">✏️</button>`;
// an ✏️ next to every quest's tag chip (cards and side-quest board rows)
function addEdit(h){return h.replace(/(<button class="tagc" style="[^"]*" data-a="vtag" data-v="([^"]*)"[^>]*>[\s\S]*?<\/button>)/g,(m,btn,id)=>{
  const q=findQ(id.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'"));return q&&!q.auto&&!isDone(q)?btn+editBtn(q.id):btn})}
for(const v of ['vQuests','vToday']){const f=window[v];window[v]=function(){return addEdit(f())}}
// the current main-quest step gets one too
const _vQ=vQuests;vQuests=function(){return _vQ().replace(/(<div class="step cur"><span class="n">\d+<\/span><div style="flex:1">)([\s\S]*?)(<div class="tiny muted")/,(m,a,t,b)=>{const q=LINE.find(x=>!S.line[x.id]);return q?a+t+' '+editBtn(q.id)+b:m})};

function qedit(id){const q=findQ(id);if(!q)return;const mine=S.custom.includes(q),builtIn=!own(q);
  openModal(`<h2>✏️ Edit quest</h2>
  <label class="f" for="qedt">Quest name</label><input id="qedt" maxlength="120" value="${esc(q.t)}">
  ${mine?`<label class="f" for="qedtiny">Tiny first step <span class="tiny muted">(optional)</span></label><input id="qedtiny" maxlength="140" value="${esc(q.tiny||'')}" placeholder="Set a 10-minute timer and just start.">`:''}
  ${builtIn?`<p class="tiny muted" style="margin-top:6px">This is a built-in quest. Your wording replaces it everywhere.${S.qtext&&S.qtext[q.id]?` <button class="tiny" style="color:var(--gold2);text-decoration:underline" data-a="qreset" data-v="${esc(q.id)}">Restore the original</button>`:''}</p>`:''}
  <div class="grid2" style="margin-top:14px"><button class="btn" data-a="close">Cancel</button><button class="btn gold" data-a="qsave" data-v="${esc(q.id)}">Save</button></div>
  ${mine?`<button class="btn ghost block" style="margin-top:10px;color:#ff8a8a" data-a="qdel" data-v="${esc(q.id)}">🗑️ Delete this quest</button>`:''}`);
  const el=$('#qedt');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}}
function setName(q,t){if(own(q))q.t=t;else{S.qtext=S.qtext||{};const orig=q._orig!=null?q._orig:q.t;if(t===orig)delete S.qtext[q.id];else S.qtext[q.id]=t;q.t=t}}
Object.assign(A,{
  qedit:v=>qedit(v),
  qsave:v=>{const q=findQ(v);if(!q)return;const t=cleanT(($('#qedt')||{}).value,120);if(!t){toast('Give the quest a name.');const el=$('#qedt');if(el)el.focus();return}
    const old=q.t;setName(q,t);const ti=$('#qedtiny');if(ti&&S.custom.includes(q)){const tt=cleanT(ti.value,140);if(tt)q.tiny=tt}
    save();closeModal();render();if(old!==t)toast(`<div>✏️ Renamed to <b>${esc(t)}</b></div>`)},
  qreset:v=>{const q=findQ(v);if(!q||!S.qtext)return;delete S.qtext[q.id];if(q._orig!=null)q.t=q._orig;save();closeModal();render();toast('↩️ Original name restored.')},
  qdel:v=>{const q=findQ(v);if(!q||!S.custom.includes(q))return;if(!confirm(`Delete “${q.t}”?`))return;S.custom=S.custom.filter(x=>x!==q);save();closeModal();render();toast(`🗑️ Deleted “${esc(q.t)}”`)},
  // bosses: name and steps
  bren:v=>{const b=(S.bosses||[]).find(x=>x.id===v);if(!b)return;
    openModal(`<h2>✏️ Rename boss</h2><label class="f" for="bedt">Boss name</label><input id="bedt" maxlength="80" value="${esc(b.name)}">
    <div class="grid2" style="margin-top:14px"><button class="btn" data-a="bopen" data-v="${b.id}">Cancel</button><button class="btn gold" data-a="brensave" data-v="${b.id}">Save</button></div>`);const el=$('#bedt');if(el)el.focus()},
  brensave:v=>{const b=(S.bosses||[]).find(x=>x.id===v);if(!b)return;const t=cleanT(($('#bedt')||{}).value,80);if(!t)return;b.name=t;save();render();A.bopen(b.id);toast(`<div>✏️ Boss renamed: <b>${esc(t)}</b></div>`)},
  bwren:v=>{const [bid,wid]=v.split('|'),b=(S.bosses||[]).find(x=>x.id===bid),w=b&&b.weak.find(x=>x.id===wid);if(!w)return;
    openModal(`<h2>✏️ Edit step</h2><p class="small muted" style="margin:2px 0 8px">${esc(b.name)}</p><input id="bwedt" maxlength="120" value="${esc(w.t)}">
    <div class="grid2" style="margin-top:14px"><button class="btn" data-a="bopen" data-v="${b.id}">Cancel</button><button class="btn gold" data-a="bwrensave" data-v="${esc(v)}">Save</button></div>`);const el=$('#bwedt');if(el)el.focus()},
  bwrensave:v=>{const [bid,wid]=v.split('|'),b=(S.bosses||[]).find(x=>x.id===bid),w=b&&b.weak.find(x=>x.id===wid);if(!w)return;const t=cleanT(($('#bwedt')||{}).value,120);if(!t)return;w.t=t;save();render();A.bopen(b.id)}
});
// Enter saves
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target||!e.target.id)return;const m={qedt:'qsave',qedtiny:'qsave',bedt:'brensave',bwedt:'bwrensave'}[e.target.id];if(!m)return;
  const btn=document.querySelector(`#modal [data-a="${m}"]`);if(btn){e.preventDefault();btn.click()}});
const css=document.createElement('style');css.textContent=`.qed{display:inline-flex;align-items:center;justify-content:center;min-width:28px;min-height:24px;padding:0 4px;margin-right:6px;border-radius:99px;font-size:12px;opacity:.75;vertical-align:middle}
.qed:hover,.qed:focus-visible{opacity:1;background:#ffffff14}.bwrow .qed{margin:0 0 0 auto}.bren{font-size:14px;opacity:.7;margin-left:4px;vertical-align:middle}`;document.head.appendChild(css);
window.EditQ={qedit,addEdit};
})();
