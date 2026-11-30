'use strict';
/* ============ AUDIO: sound effects by category and intensity, plus three music tracks ============
   Everything is synthesized with Web Audio: no files, works offline.
   Sound effects follow Me → Sounds. Music follows Me → Music (track, shuffle, volume). */
(function(){
let ctx=null,master,sfxBus,musBus,noiseBuf,quiet=0,critFlag=false;
function makeGraph(c){const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
  const m=c.createGain();m.gain.value=0.9;m.connect(comp);comp.connect(c.destination);
  const s=c.createGain();s.gain.value=0.6;s.connect(m);const mu=c.createGain();mu.gain.value=0;mu.connect(m);
  const nb=c.createBuffer(1,c.sampleRate,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  return{master:m,sfxBus:s,musBus:mu,noiseBuf:nb}}
function ac(){if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{ctx=new C()}catch(e){return null}({master,sfxBus,musBus,noiseBuf}=makeGraph(ctx))}
  if(ctx.state==='suspended'&&!document.hidden)ctx.resume().catch(()=>{});return ctx}
const mtof=m=>440*Math.pow(2,(m-69)/12);
let base=0; // offset added to scheduling times (used by the music scheduler)
function tone(bus,{f,t=0,d=.2,type='triangle',v=.2,a=.006,glide,pan=0,detune=0}){const c=ctx,t0=Math.max(c.currentTime,base)+t,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t0);if(glide)o.frequency.exponentialRampToValueAtTime(glide,t0+d);if(detune)o.detune.value=detune;
  g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(v,t0+a);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);o.connect(g);
  if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus)}else g.connect(bus);o.start(t0);o.stop(t0+d+.05)}
function noise(bus,{t=0,d=.15,v=.2,type='bandpass',f=2000,q=1,f2}){const c=ctx,t0=Math.max(c.currentTime,base)+t,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();
  s.buffer=noiseBuf;fl.type=type;fl.frequency.setValueAtTime(f,t0);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t0+d);fl.Q.value=q;
  g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);s.connect(fl);fl.connect(g);g.connect(bus);s.start(t0,Math.random()*.5);s.stop(t0+d+.05)}
const T=o=>tone(sfxBus,o),N=o=>noise(sfxBus,o);
const kick=(t=0,v=.4)=>T({f:150,glide:42,d:.28,type:'sine',v,t}),snare=(t=0,v=.18)=>{N({t,d:.16,f:1900,v,q:.6});T({f:190,t,d:.09,type:'triangle',v:v*.6})},hat=(t=0,v=.06)=>N({t,d:.05,f:9000,type:'highpass',v});
const arp=(notes,step,o)=>notes.forEach((m,i)=>T({f:mtof(m),t:(o.t||0)+i*step,d:o.d||.18,type:o.type||'square',v:o.v||.06,pan:o.pan||0}));

/* ---------- category motifs ---------- */
const CAT={
  health(){N({d:.32,f:500,f2:3200,v:.13,q:.7});arp([76,81,88],.06,{t:.05,d:.24,type:'square',v:.055})},
  money(){[95,100].forEach((m,i)=>{T({f:mtof(m),t:i*.08,d:.4,type:'sine',v:.15});T({f:mtof(m)*2.76,t:i*.08,d:.18,type:'sine',v:.04})})},
  pfin(){N({d:.05,f:3500,v:.22,type:'highpass'});T({f:mtof(96),t:.06,d:.55,type:'sine',v:.15});T({f:mtof(103),t:.06,d:.55,type:'sine',v:.1});T({f:mtof(91),t:.22,d:.3,type:'sine',v:.08})},
  systems(){arp([72,76,79,84,88],.045,{d:.08,type:'square',v:.06});T({f:mtof(96),t:.26,d:.12,type:'square',v:.05})},
  people(){[60,64,67,72].forEach((m,i)=>T({f:mtof(m),t:i*.03,d:.65,type:'triangle',v:.09,pan:(i-1.5)/3}));T({f:mtof(79),t:.18,d:.45,type:'sawtooth',v:.025})},
  love(){[79,83,86,91].forEach((m,i)=>T({f:mtof(m),t:i*.06,d:.6,type:'sine',v:.08,pan:(i-1.5)/4}));kick(.3,.18);kick(.48,.14)},
  other(){T({f:mtof(84),d:.55,type:'sine',v:.13});T({f:mtof(91),t:.07,d:.55,type:'sine',v:.09})},
  main(){kick(0,.3);arp([60,67,72,76],.07,{d:.4,type:'square',v:.06});[48,55].forEach(m=>T({f:mtof(m),t:.21,d:.8,type:'sawtooth',v:.035}))}
};
/* ---------- the library ---------- */
const SND={
  tick(){T({f:880,d:.12,v:.11});T({f:1320,t:.05,d:.12,v:.07})},
  crit(){arp([84,88,91,96,100],.04,{d:.2,v:.06});N({d:.28,f:6000,f2:12000,v:.09,type:'highpass'})},
  big(){arp([67,72,76,79],.08,{d:.3,type:'square',v:.07});kick(0,.25)},
  done({tag='other',combo=1,crit=false,power=0}){(CAT[tag]||CAT.other)();
    if(power>=40)[48,55].forEach(m=>T({f:mtof(m),d:.7,type:'sawtooth',v:.04}));else if(power>=20)T({f:mtof(48),d:.45,type:'triangle',v:.12});
    if(crit)SND.crit();
    if(combo>=2)T({f:mtof(96+Math.min(combo,8)),t:.12,d:.3,type:'sine',v:.06});
    if(combo>=3){kick(.02,.3);T({f:mtof(36+(combo%5)),t:.02,d:.35,type:'triangle',v:.12})}
    if(combo>=2){const r=60+Math.min(combo,12);// the combo announcer climbs with the streak
      arp([r,r+4,r+7,r+12],.05,{t:.38,d:.16,type:'square',v:.06});
      if(combo>=5){for(let i=0;i<6;i++)snare(.38+i*.035,.06+i*.015);[r-12,r-5,r].forEach(m=>T({f:mtof(m),t:.62,d:.6,type:'sawtooth',v:.05}));N({t:.62,d:.7,f:8000,type:'highpass',v:.08})}}},
  hit({type='money',combo=1}){kick(0,.4);N({d:.12,f:1200,v:.2,q:.8});
    T({f:mtof(type==='money'?88:type==='systems'?84:79),t:.08,d:.25,type:'square',v:.05,glide:mtof(type==='money'?100:96)});if(combo>=3)snare(.1,.12)},
  victory(){for(let i=0;i<10;i++)snare(i*.06,.05+i*.012);kick(.62,.45);
    arp([67,72,76],.12,{t:.62,d:.28,type:'square',v:.07});[60,64,67,72,79].forEach((m,i)=>T({f:mtof(m),t:1.0,d:1.2,type:i<3?'sawtooth':'square',v:.045,pan:(i-2)/4}));N({t:1.0,d:1.2,f:7000,type:'highpass',v:.1})},
  levelup(){arp([67,72,76,79,84],.09,{d:.22,type:'square',v:.07});[72,76,79,84].forEach(m=>T({f:mtof(m),t:.48,d:.9,type:'triangle',v:.06}));kick(.48,.3);N({t:.48,d:.9,f:8000,type:'highpass',v:.07})},
  daywon(){arp([72,72,72],.1,{d:.09,type:'square',v:.07});T({f:mtof(79),t:.32,d:.7,type:'square',v:.07});[60,64,67].forEach(m=>T({f:mtof(m),t:.32,d:.8,type:'triangle',v:.07}));kick(.32,.35);N({t:.32,d:.8,f:7500,type:'highpass',v:.09})},
  chestdrop(){kick(0,.35);arp([84,88,91],.05,{t:.1,d:.2,type:'sine',v:.08})},
  chestopen({tier='wood'}={}){T({f:180,glide:360,d:.45,type:'sawtooth',v:.035});N({t:.5,d:.3,f:2500,v:.15});
    const top={wood:[72,76,79],silver:[72,76,79,84],gold:[72,76,79,84,88],legend:[72,76,79,84,88,91,96]}[tier]||[72,76,79];arp(top,.06,{t:.55,d:.25,type:'square',v:.065});
    if(tier==='legend'||tier==='gold')[60,64,67,72].forEach((m,i)=>T({f:mtof(m),t:.55,d:1.2,type:'sine',v:.06,pan:(i-1.5)/3}))},
  lovegrow(){CAT.love();[64,68,71,76].forEach((m,i)=>T({f:mtof(m),t:.4,d:1.2,type:'triangle',v:.06,pan:(i-1.5)/3}));N({t:.4,d:1,f:8000,type:'highpass',v:.06})},
  realm(){[60,62,64,67,69,72,74,76,79,81,84].forEach((m,i)=>T({f:mtof(m),t:i*.035,d:.5,type:'triangle',v:.06,pan:(i-5)/8}))},
  fit(){T({f:mtof(55),glide:mtof(79),d:.4,type:'square',v:.05});arp([79,83,86],.07,{t:.35,d:.2,type:'square',v:.06})},
  equip(){N({d:.35,f:4000,f2:10000,type:'highpass',v:.12});T({f:2600,t:.02,d:.5,type:'sine',v:.08});T({f:3900,t:.02,d:.4,type:'sine',v:.04})},
  redeem(){CAT.pfin();[60,64,67,72].forEach((m,i)=>T({f:mtof(m),t:.35+i*.03,d:.6,type:'triangle',v:.07}))},
  creak(){T({f:120,glide:300,d:.7,type:'sawtooth',v:.03});N({d:.7,f:700,f2:1800,v:.06,q:4})},
  focus(){T({f:mtof(57),d:2.2,type:'sine',v:.16});T({f:mtof(57)*2.4,d:1.4,type:'sine',v:.05});T({f:mtof(64),t:.02,d:1.8,type:'sine',v:.06})},
  focusdone({combo=1}={}){T({f:mtof(69),d:1.6,type:'sine',v:.14});arp([69,72,76,81],.12,{t:.15,d:.5,type:'triangle',v:.07});if(combo>=3)kick(.15,.3)},
  undo(){T({f:900,glide:280,d:.3,type:'sine',v:.12});T({f:600,glide:200,t:.05,d:.3,type:'triangle',v:.06})},
  swap(){T({f:660,d:.07,type:'square',v:.05});T({f:990,t:.08,d:.07,type:'square',v:.05})},
  roll(){for(let i=0;i<6;i++)N({t:i*.05+Math.random()*.02,d:.03,f:3000+Math.random()*2000,v:.12});T({f:mtof(84),t:.35,d:.4,type:'sine',v:.1})},
  summon(){T({f:90,glide:55,d:.9,type:'sawtooth',v:.06});N({d:.9,f:300,type:'lowpass',v:.18});T({f:mtof(51),t:.3,d:.6,type:'square',v:.04})},
  voice(){T({f:1200,d:.06,type:'sine',v:.08});T({f:1600,t:.07,d:.06,type:'sine',v:.08})}
};
let duckT=null;
function duck(){if(!musBus||!ctx)return;const g=musBus.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(musicVol()*0.35,t+.05);
  clearTimeout(duckT);duckT=setTimeout(()=>{if(ctx){const t2=ctx.currentTime;musBus.gain.cancelScheduledValues(t2);musBus.gain.setValueAtTime(musBus.gain.value,t2);musBus.gain.linearRampToValueAtTime(musicOn()?musicVol():0,t2+.6)}},700)}
function play(name,opts){if(window.__sfxLog)window.__sfxLog.push(name);if(!S.settings.sound||!SND[name]||!ac())return;try{duck();SND[name](opts||{})}catch(e){}}
window.sfx=play;

/* ---------- music: three looping chiptune tracks ---------- */
const _=null;
const TRACKS={
  march:{n:'Kingdom March',ic:'🏰',d:'Upbeat',bpm:112,
    chords:[[48,52,55],[43,47,50],[45,48,52],[41,45,48],[48,52,55],[43,47,50],[45,48,52],[41,45,48]],
    lead:[72,_,76,79,76,_,74,72, 71,_,74,79,77,76,74,_, 72,_,76,81,79,_,76,72, 74,_,77,81,79,77,76,74, 76,79,84,_,83,81,79,76, 74,_,79,83,81,79,77,74, 72,76,81,_,79,76,74,72, 77,76,74,72,74,_,71,_],
    drums:{k:[0,4],s:[2,6],h:'all'},bass:'march'},
  hearth:{n:'Quiet Hearth',ic:'🔥',d:'Calm',bpm:76,
    chords:[[57,60,64,67],[53,57,60,64],[48,55,59,64],[55,59,62,64],[57,60,64,67],[53,57,60,64],[48,55,59,64],[52,55,59,62]],
    lead:[76,_,_,_,_,74,_,_, 72,_,_,_,_,_,71,_, 72,_,_,74,_,_,76,_, 74,_,_,_,_,_,_,_, 79,_,_,_,76,_,_,_, 77,_,_,76,_,74,_,_, 72,_,_,_,_,74,_,_, 71,_,_,_,_,_,_,_],
    drums:{k:[0],s:[],h:'off',soft:true},bass:'soft',arp:true},
  road:{n:'Dragon Road',ic:'🐉',d:'Adventure',bpm:128,
    chords:[[50,53,57],[46,50,53],[53,57,60],[48,52,55],[50,53,57],[46,50,53],[53,57,60],[45,49,52]],
    lead:[74,_,77,81,79,77,76,74, 74,77,82,_,81,79,77,_, 77,81,84,_,82,81,79,77, 76,79,84,83,81,79,76,_, 86,_,84,81,79,81,77,_, 82,81,79,77,79,_,77,74, 77,_,81,84,86,84,81,79, 76,_,79,81,79,76,73,_],
    drums:{k:[0,3,4],s:[2,6],h:'all'},bass:'drive'}
};
const TRACK_IDS=Object.keys(TRACKS);
const musicOn=()=>S.settings.music!==false;
const musicVol=()=>0.22*((S.settings.musicVol==null?60:S.settings.musicVol)/100);
let cur=null,step=0,nextT=0,timer=null,loops=0;
function trackId(){const t=S.settings.track||'march';return t==='shuffle'?TRACK_IDS[loops%3]:TRACKS[t]?t:'march'}
const MT=o=>tone(musBus,o),MN=o=>noise(musBus,o);
function schedStep(tr,i,t){const sd=60/tr.bpm/2,bar=Math.floor(i/8)%8,s=i%8,ch=tr.chords[bar];base=t;
  const L=tr.lead[i%64];if(L!=null)MT({f:mtof(L),d:sd*(tr.arp?3.5:1.6),type:tr.arp?'sine':'square',v:tr.arp?.07:.045});
  if(tr.bass==='march'&&s%2===0)MT({f:mtof(ch[0]-12+(s===4?7:0)),d:sd*1.6,type:'triangle',v:.16});
  if(tr.bass==='drive')MT({f:mtof(ch[0]-12+(s%2?12:0)),d:sd*.9,type:'sawtooth',v:.05});
  if(tr.bass==='soft'&&s===0)MT({f:mtof(ch[0]-12),d:sd*7,type:'sine',v:.14});
  if(tr.arp){const n=ch[[0,1,2,3,2,1,2,3][s]%ch.length]+12;MT({f:mtof(n),d:sd*1.8,type:'triangle',v:.05,pan:(s%2?.3:-.3)})}
  else if(s===0)ch.forEach((n,k)=>MT({f:mtof(n+12),d:sd*7,type:'triangle',v:.025,pan:(k-1)/3}));
  const D=tr.drums;if(D.k.includes(s))MT({f:150,glide:42,d:.25,type:'sine',v:D.soft?.12:.28});if(D.s.includes(s)){MN({d:.14,f:1900,v:.09,q:.6})}
  if(D.h==='all'||(D.h==='off'&&s%2))MN({d:.04,f:9000,type:'highpass',v:D.soft?.025:.035});base=0}
function tick(){if(!ctx||!cur)return;const tr=TRACKS[cur],sd=60/tr.bpm/2;
  while(nextT<ctx.currentTime+0.15){schedStep(tr,step,nextT);nextT+=sd;step++;
    if(step>=64*2){step=0;loops++;if(S.settings.track==='shuffle'){cur=trackId();return}}}}
function startMusic(){if(!musicOn()||document.hidden||!ac())return;const want=trackId();
  if(cur!==want){cur=want;step=0;nextT=ctx.currentTime+0.1}
  if(!timer){nextT=Math.max(nextT,ctx.currentTime+0.1);timer=setInterval(tick,25)}
  const g=musBus.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(musicVol(),t+1.2)}
function stopMusic(){if(!ctx)return;const g=musBus.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.4);
  clearInterval(timer);timer=null;cur=null}
function syncMusic(){musicOn()&&!document.hidden?startMusic():stopMusic()}

/* ---------- hooking sounds into the game ----------
   Old code calls sound(1|2|3). Calls made inside a wrapped action are muted (the wrapper plays a better one);
   other calls are held for a moment so a toast or context in the same tick can swap in the right sound. */
let asName=null,asOpts=null,pend=null,chestUntil=0,chestTier='wood';
const TIER_OF=t=>/LEGEND/.test(t)?'legend':/GOLD/.test(t)?'gold':/SILVER/.test(t)?'silver':'wood';
sound=function(k){if(quiet){if(k===2)critFlag=true;return}
  if(pend){pend.k=Math.max(pend.k,k);return}
  pend={k,name:asName,opts:asOpts};
  const fx=document.getElementById('fx'),last=fx&&fx.lastElementChild;
  if(!pend.name&&k===2&&last&&/CHEST!/.test(last.textContent||'')){pend.name='chestdrop';pend.opts={tier:TIER_OF(last.textContent)}}
  if(!pend.name&&k===3&&Date.now()<chestUntil){pend.name='chestopen';pend.opts={tier:chestTier};chestUntil=0}
  queueMicrotask(()=>{const p=pend;pend=null;play(p.name||(p.k===2?'crit':p.k===3?'big':'tick'),p.opts)})};
const say=(name,opts)=>{if(pend){pend.name=name;pend.opts=opts}else play(name,opts)};
const isDone=q=>!q?false:LINE.includes(q)?!!S.line[q.id]:q.area?day().done.includes(q.id):!!q.doneDate;
const tagOf=q=>window.Voice&&Voice.tagOf?Voice.tagOf(q):'other';
const combo=()=>window.Juice?Juice.J().combo.n||1:1;
const muted=f=>{quiet++;try{return f()}finally{quiet--}};
const _complete=complete;
complete=function(id){const q=findQ(id),was=isDone(q),x0=S.xp;critFlag=false;const r=muted(()=>_complete(id));
  if(q&&!was&&isDone(q))play('done',{tag:LINE.includes(q)?'main':tagOf(q),combo:combo(),crit:critFlag,power:S.xp-x0});return r};
const _bweak=A.bweak;
A.bweak=v=>{const [bid,wid]=v.split('|');const b=(S.bosses||[]).find(x=>x.id===bid),w=b&&b.weak.find(x=>x.id===wid);const was=!!(w&&w.done),won=b&&b.status==='defeated';
  muted(()=>_bweak(v));
  if(w&&!was&&w.done){if(b.status==='defeated'&&!won)play('victory');else play('hit',{type:b.type,combo:combo()})}else if(w&&was&&!w.done)play('undo')};
const _bfinal=A.bfinal;
A.bfinal=v=>{const b=(S.bosses||[]).find(x=>x.id===v),won=b&&b.status==='defeated';muted(()=>_bfinal(v));if(b&&!won&&b.status==='defeated')play('victory')};
const _levelUp=levelUp;
levelUp=function(l,p){const showing=$('#modal').classList.contains('hidden')&&lvlOf(S.xp)>=l;muted(()=>_levelUp(l,p));if(showing)play('levelup')};
// actions whose own sound(…) call (made only on success) becomes a named sound
const as=(obj,key,name)=>{const f=obj[key];if(typeof f!=='function')return;obj[key]=function(...a){const n0=asName,o0=asOpts;asName=typeof name==='function'?name(...a):name;asOpts=null;
  try{return f.apply(this,a)}finally{asName=n0;asOpts=o0}}};
as(A,'armbuy','equip');as(A,'rbuy','redeem');as(A,'bcreate',v=>v==='past'?'victory':'summon');
roll=(f=>function(){asName='roll';try{return f()}finally{asName=null}})(roll);
startFocus=(f=>function(...a){asName='focus';try{return f(...a)}finally{asName=null}})(startFocus);
const _swap=swap;swap=function(i){const r=_swap(i);play('swap');return r};
const _finish=finishFocus;finishFocus=function(...a){const x0=S.xp,r=muted(()=>_finish(...a));if(S.xp>x0)play('focusdone',{combo:combo()});return r};
const _bodyXp=bodyXp;bodyXp=function(...a){const x0=S.xp,r=muted(()=>_bodyXp(...a));if(S.xp>x0)play('done',{tag:'health',combo:combo(),power:S.xp-x0});return r};
const _crack=A.chestcrack;if(_crack)A.chestcrack=(...a)=>{const c=window.Juice&&Juice.J().chests[0];if(c&&Date.now()>chestUntil){chestTier=c.t;chestUntil=Date.now()+4000;play('creak')}return _crack(...a)};
const _undo=undo;undo=function(id){const q=findQ(id),was=isDone(q)||(q&&!!(LINE.includes(q)?S.line[id]:q.doneDate));_undo(id);const q2=findQ(id);
  if(was&&q2&&!(LINE.includes(q2)?S.line[id]:q2.area?day().done.includes(id):q2.doneDate))play('undo')};
const _ul=A.undolast;A.undolast=(...a)=>{play('undo');return _ul(...a)};
// day won, realm growth and fitness stages announce themselves with toasts
const _toast=toast;
toast=function(h){const s=String(h);
  if(s.includes('<b>Day won!</b>'))say('daywon');else if(s.includes('Your love grew'))say('lovegrow');else if(s.includes(' grew: '))say('realm');else if(s.includes('getting fitter'))say('fit');
  return _toast(h)};

/* ---------- settings ---------- */
if(S.settings.music==null){S.settings.music=true;save()}
const _set=A.set;A.set=(v,el)=>{_set(v,el);if(v==='music'){syncMusic();if(musicOn())toast(`<div>🎵 Music on: <b>${TRACKS[trackId()].n}</b></div>`)}if(v==='sound'&&S.settings.sound)play('tick')};
A.mtrack=v=>{S.settings.track=v;S.settings.music=true;save();loops=0;cur=null;syncMusic();render()};
const _vMe=vMe;
vMe=function(){const t=S.settings.track||'march';
  return _vMe().replace('<div class="toggle"><span>Sounds</span>',`<div class="toggle"><span>🎵 Music</span><button class="sw ${musicOn()?'on':''}" data-a="set" data-v="music" aria-label="Music"></button></div>
  <div class="mtracks">${TRACK_IDS.map(id=>`<button class="chip ${t===id?'on':''}" data-a="mtrack" data-v="${id}">${TRACKS[id].ic} ${TRACKS[id].n}<span class="tiny muted"> · ${TRACKS[id].d}</span></button>`).join('')}<button class="chip ${t==='shuffle'?'on':''}" data-a="mtrack" data-v="shuffle">🔀 Shuffle</button></div>
  <div class="toggle"><span class="tiny muted">Music volume</span><input type="range" id="mvol" min="0" max="100" value="${S.settings.musicVol==null?60:S.settings.musicVol}" style="width:55%" aria-label="Music volume"></div>
  <div class="toggle"><span>🔊 Sound effects</span>`)};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='mvol'){S.settings.musicVol=+e.target.value;if(ctx&&timer){musBus.gain.cancelScheduledValues(ctx.currentTime);musBus.gain.setValueAtTime(musicVol(),ctx.currentTime)}}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='mvol')save()});
// browsers only allow sound after a tap: start the music on the first one
const firstTap=()=>{ac();if(!timer)syncMusic()};document.addEventListener('pointerdown',firstTap,{passive:true});document.addEventListener('keydown',firstTap);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMusic();if(ctx)ctx.suspend().catch(()=>{})}else{if(ctx)ctx.resume().catch(()=>{});syncMusic()}});

const css=document.createElement('style');css.textContent=`.mtracks{display:flex;flex-wrap:wrap;gap:6px;margin:-2px 0 6px}.mtracks .chip{font-size:13px;padding:6px 10px}#mvol{accent-color:var(--gold)}`;document.head.appendChild(css);

/* ---------- offline preview (renders sounds or a music clip to a WAV, for testing) ---------- */
async function preview(kind,secs){const C=window.OfflineAudioContext||window.webkitOfflineAudioContext;const oc=new C(2,Math.ceil(44100*secs),44100);
  const save0={ctx,master,sfxBus,musBus,noiseBuf};ctx=oc;({master,sfxBus,musBus,noiseBuf}=makeGraph(oc));musBus.gain.value=0.3;const S0=S.settings.sound;S.settings.sound=true;
  try{if(kind==='sfx'){let t=0;const seq=[['done',{tag:'health'}],['done',{tag:'money'}],['done',{tag:'pfin'}],['done',{tag:'systems'}],['done',{tag:'people'}],['done',{tag:'other'}],['done',{tag:'money',crit:true}],
      ['done',{tag:'health',combo:2}],['done',{tag:'systems',combo:3}],['done',{tag:'people',combo:5}],['hit',{type:'money'}],['victory'],['chestopen',{tier:'legend'}],['levelup'],['daywon'],['realm'],['equip'],['undo']];
      for(const [n,o] of seq){base=t;SND[n](o||{});t+=n==='victory'?2.4:n==='chestopen'||n==='levelup'||n==='daywon'?1.6:(o&&o.combo>=5)?1.6:1.0}}
    else{const tr=TRACKS[kind],sd=60/tr.bpm/2;let t=0.05;for(let i=0;t<secs-0.5;i++,t+=sd)schedStep(tr,i,t)}
    base=0;const buf=await oc.startRendering();return buf}
  finally{({ctx,master,sfxBus,musBus,noiseBuf}=save0);S.settings.sound=S0;base=0}}
window.Audio8={play,preview,TRACKS,startMusic,stopMusic,state:()=>({ctx:ctx&&ctx.state,cur,timer:!!timer})};
})();
