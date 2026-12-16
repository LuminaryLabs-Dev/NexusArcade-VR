// Only a pinned console player executes. Scene JSON is passed as data after verification.
export async function readScene(manifest, url, arcade, signal) {
  const base='https://cdn.jsdelivr.net/gh/LuminaryLabs-Dev/NexusArcade@13fcb7cb066992de7e8f946b6db6d6a3c54daf88/console/';
  const {nativeEntry,nativeData}=await import(base+'catalog.mjs');
  async function read(path){
    signal.throwIfAborted();
    const file=manifest.files.find(f=>f.path===path);
    if(!file)throw Error('Unlisted scene file');
    const response=await fetch(url(path),{signal,cache:'no-store'});
    const bytes=await response.arrayBuffer();
    if(!response.ok||response.headers.get('X-Nexus-Arcade-Integrity')!==file.sha256||
       bytes.byteLength!==file.bytes||await arcade.sha256(bytes)!==file.sha256)throw Error('Installed scene integrity failure');
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const descriptor=await read(manifest.entry);
  const scene=nativeData(await read(nativeEntry(descriptor,manifest,arcade.assertSafeRelativePath)));
  return {scene,href:url(manifest.entry),runtime:base+'native-player.mjs'};
}

export const nativePage=`<!DOCTYPE html><html><head>
<meta charset="utf-8">
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js"}}</script>
<style>body{margin:0;overflow:hidden;background:#102136}main{height:100vh;position:relative}
.game-controls{position:absolute;bottom:5%;left:4%}button{padding:12px;touch-action:none}#restart{position:absolute;top:4%;right:4%}</style>
</head><body><main></main><button id="restart">Restart</button>
<script>
// Pinned configured-scene assigns move-N and contact-N once per increasing
// frame. Keep the newest eight frames plus every non-frame operation.
// Restore the current snapshot without advancing the simulation clock.
function frameHistory() {
  let ticks = 0, disabled = false;
  return game => {
    if (disabled || ++ticks % 48 !== 0 || !game?.getSnapshot || !game.loadSnapshot) return;
    try {
      const snap = game.getSnapshot();
      if (snap.schema !== 'nexusengine.configured-scene-snapshot/1' ||
          !Number.isSafeInteger(snap.frame) || snap.frame < 48) return;
      let changed = false;
      for (const [domain, pattern] of [['actionLocomotion', /^move-([1-9][0-9]*)$/], ['worldContact', /^contact-([1-9][0-9]*)$/]]) {
        const receipts = snap.apis?.[domain]?.operationReceipts;
        if (!receipts) continue;
        for (const id of Object.keys(receipts)) {
          const match = pattern.exec(id);
          if (match && Number(match[1]) <= snap.frame - 8) {
            delete receipts[id];
            changed = true;
          }
        }
      }
      if (changed) game.loadSnapshot(snap);
    } catch (error) {
      disabled = true;
      console.warn('Frame history retained', error);
    }
  };
}

// A crossing writes two notes. Only the first contact in each gap counts.
function stormSong(config){
 let notes,streak=0,falls,shields=0,gain=0,parameter,echo,feedback='',sustain=0;
 const {phrases,lanes}=config;
 const names=lanes.map(l=>l[0]),colors=['#ff6198','#ffd172','#56c9ff'];
 const strip=document.createElement('div');
 strip.style.cssText='position:absolute;top:1.5%;left:50%;transform:translateX(-50%);display:flex;justify-content:center;gap:8px;pointer-events:none;background:#0c112de3;border:1px solid #65809b;padding:.34rem .9rem;border-radius:7px;white-space:nowrap;font:700 clamp(11px,2.25vmin,19px) system-ui';
 const parts=Array.from({length:3},()=>strip.appendChild(document.createElement('span')));
 function paint(){
  for(let i=0;i<2;i++){
   const hide=echo&&notes[0]!=null&&i===1&&notes[1]==null;
   const hit=notes[i]==null?'':notes[i]===parameter[i]?'✓ ':'× ';
   parts[i].textContent=hit+(hide?'Recall':names[parameter[i]])+(i?'':'  ›');
   parts[i].style.color=hide?'#fff':colors[parameter[i]];
  }
  parts[2].textContent='  ×'+(1+streak);parts[2].style.color='#9bffe4';
 }
 return {
  strip,
  reset(){streak=shields=gain=0;feedback='';sustain=0},
  build:()=>['Silk','Guard','Aegis'][shields]+' + '+['Bell','Chorus','Overtone'][gain],
  begin(act){
   const index=act%phrases.length;
   parameter=phrases[(index+Math.floor(act/phrases.length)*3)%phrases.length];
   notes=[null,null];falls=0;echo=(act+1)%config.memoryEvery===0;paint();
  },
  observe(state,playNote){
   if(state.respawns>falls){
    falls=state.respawns;
    if(falls>shields)streak=0;
    feedback=falls>shields?'Splash • chain broken':'Guard saved the chain';
    playNote(155);sustain=performance.now()+950;paint();
   }
   for(let i=0;i<2;i++){
    if(notes[i]!=null)continue;
    const k=lanes.findIndex(l=>state.collected.includes(l[i+1]));
    if(k<0)continue;
    notes[i]=k;
    playNote([392,493.88,587.33][k]);
    paint();
   }
  },
  hint(){
   const lead=performance.now()<sustain?feedback:echo?'Echo • memorize both':'Play';
   return lead+'  '+names[parameter[0]]+' › '+(echo&&notes[0]!=null&&notes[1]==null?'?':names[parameter[1]])+'  ×'+(1+streak);
  },
  award(multiplier){
   const matches=notes.filter((v,i)=>v===parameter[i]).length;
   const perfect=matches===2&&falls<=shields;
   const value=2+matches*2+(perfect?(1+streak)*(2+gain)+(echo?5:0):0);
   streak=perfect?Math.min(3,streak+1):0;
   feedback=(perfect?'Harmony':matches?'Partial':'Crossed')+'  +'+value*multiplier;
   sustain=performance.now()+800;
   return value;
  },
  choose(show,done){
   show('crew','Tune the bells','Guard protects your chain from one more fall per trip. Chorus boosts perfect chords.',
    [[shields?'Aegis':'Guard',()=>{shields++;done()}],[gain?'Overtone':'Chorus',()=>{gain++;done()}]]);
  }
 };
}

// Timed sessions on the pinned native scene player.
function mountRelay(root,scene,mount,report,cabinet=false){
 const config=scene.arcadeSession,lanes=config.lanes;
 const song=config.format==='storm-song/1'?stormSong(config):null;
 const dock=config.format==='dock-freight/1';
 let drops=0,jetty='';
 const menu=document.createElement('section'),bar=document.createElement('button');
 const original=root.style.position;
 root.style.position='relative';
 menu.style.cssText='position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:7px;background:#081229bb;color:#ffedce;text-align:center;font:600 clamp(13px,2vmin,19px) system-ui;overflow:auto;padding:12px;z-index:3';
 bar.style.cssText='position:absolute;right:4%;bottom:5%;min-height:44px;border:1px solid #ffd790;border-radius:8px;background:#091932;color:white;padding:8px 18px';
 bar.textContent='Pause';
 let mode,player,active,lease,started,last,act,total,score,fly,spot,choice,items,heading,detail,generation=0,frame,closed=false;
 let audio,sound=true,lastBeat,route,tip='',until=0;
 const clock=n=>[Math.floor(Math.ceil(n)/60),Math.ceil(n)%60].map(x=>String(x).padStart(2,'0')).join(':');
 const build=()=>song?song.build():dock?['Deckhand','Pilot','Captain'][fly]+' + '+['Standard','Broker','Exporter'][spot]:['Apprentice','Fly crew','Head rigger'][fly]+' + '+['Hand','Spot crew','Light master'][spot];
 function chime(hz){
  if(!sound||!window.AudioContext)return;
  try{
   audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
   const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
   o.frequency.value=hz;g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+.34);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.35);
  }catch{}
 }
 function tick(){
  const now=performance.now();let dt=(now-last)/1000;last=now;
  if(mode==='title'||mode==='options'||mode==='end'||closed)return;
  if(mode==='paused'||mode==='settings'){
   const use=Math.min(dt,lease);lease-=use;dt-=use;
   if(lease<=0)resume();
  }
  active=Math.max(0,active-dt);
  if(active<=.000001||now-started>=420000){
   active=0;if(mode==='run')player.game.pause();
   show('end',song?(total>=config.target?'Storm virtuoso':'Dawn chorus'):dock?(total>=config.target?'Harbor master':'Shift ended'):total>=config.target?'Standing ovation':'Curtain call',total+' points • '+act+(song?' crossings • ':dock?' loads • ':' acts • ')+build(),[['Restart',start],['Exit to title',title]]);
  }
 }
 function draw(){
  if(closed)return;
  tick();
  const paused=mode==='paused'||mode==='settings';
  const line=paused?'Pause '+clock(lease)+(lease<15?' • resuming soon':'')+'   /   '+clock(active):
   total+' pts  ·  '+score+'/'+scene.settings.goal+'  ·  '+clock(active);
  if(mode==='run'&&active<=60&&lastBeat!==Math.ceil(active)){
   lastBeat=Math.ceil(active);if(lastBeat%3===0)chime(392);
  }
  const hint=song?(active<=60?'DOUBLE · ':'')+song.hint():performance.now()<until?tip:(active<=60?'DOUBLE  ·  ':'')+(dock?lanes[act%3][0]+' +9 · '+jetty:'Call '+lanes[act%3][0]+' +5');
  report(line,mode==='run'?hint:'',mode==='run'?null:{heading,detail,choice,labels:items.map(x=>x[0])});
  frame=requestAnimationFrame(draw);
 }
 function highlight(){
  Array.from(menu.querySelectorAll('button')).forEach((b,i)=>{
   b.style.background=i===choice?'#ffcc66':'#14294a';b.style.color=i===choice?'#10172a':'white';
  });
 }
 function show(next,h,d,rows){
  mode=next;heading=h;detail=d;items=rows;choice=0;bar.hidden=true;
  menu.replaceChildren();menu.style.display='grid';
  const title=document.createElement('strong'),copy=document.createElement('span');
  title.textContent=h;title.style.cssText='color:#ffcc66;font:700 clamp(21px,4vmin,42px) Georgia';
  copy.textContent=d;copy.style.maxWidth='46ch';menu.append(title,copy);
  rows.forEach(([label,fn])=>{
   const b=document.createElement('button');b.textContent=label;b.onclick=fn;
   b.style.cssText='border:1px solid #987d5b;border-radius:8px;min-height:44px;width:min(320px,78vw);font:inherit';
   menu.append(b);
  });highlight();
 }
 function play(){
  mode='run';bar.hidden=false;menu.style.display='none';root.focus();
 }
 function mountAct(){
  const pass=++generation;
  player?.dispose();player=null;root.replaceChildren();score=0;route=new Set();drops=0;jetty='';
  const b={};
  for(const [id,v] of Object.entries(scene.bindings)){
   b[id]={...v};
   if(v.movingPlatform){
    const scale=Math.max(.65,1-.04*act);
    b[id].travelSeconds=v.travelSeconds*scale*(v.collectible?1+spot*.28:1);
    if(!v.collectible)b[id].pauseSeconds=v.pauseSeconds*(1+.32*fly);
   }
   if(!dock&&v.player)b[id].speed=v.speed*(1+.075*fly);
  }
  song?.begin(act);
  const trim=frameHistory();
  player=mount(root,{...scene,bindings:b},state=>{
   if(closed||pass!==generation||mode!=='run')return;
   trim(player?.game);
   if(song)song.observe(state,chime);
   if(dock){
    const boats=Object.keys(b).filter(id=>b[id].movingPlatform);
    const dest=score>=4?boats.find(id=>b[id].travel[2]):boats.find(id=>b[id].travel[0]);
    const axis=score>=4?2:0;
    const distance=Math.abs((state.platforms?.[dest]?.[axis]??10)-(axis===2?1.23:-2.18));
    jetty=(axis===2?'Blue':'Orange')+(distance<.44?' docked':' en route');
    if(state.respawns>drops){
     drops=state.respawns;tip='Overboard • clean bonus lost';until=performance.now()+1350;chime(132);
    }
   }
   if(state.score>score){
    score=state.score;if(!song)chime(440+score*55);
    for(const [label,...ids] of lanes)if(ids.some(x=>state.collected.includes(x)))route.add(label);
   }
   if(state.status==='won'){
    mode='award';
    queueMicrotask(()=>{
     if(pass!==generation||closed||mode!=='award')return;
     tick();if(mode==='end')return;
     const contract=lanes[act%3];
     const called=dock?(act%3===0?score===8:contract.slice(1).every(id=>state.collected.includes(id))):route.has(contract[0]);
     const reward=song?song.award(active<=60?2:1)*(active<=60?2:1):dock?(6+(score-8)*(2+spot*2)+(called?9:0)+(drops?0:4))*(active<=60?2:1):(score*2+(called?5:0)+(score>4?3+spot*2:0))*(active<=60?2:1);
     document.dispatchEvent(new Event('nexus-victory'));
     total+=reward;act++;tip=(dock?'Load ':'Act ')+act+'  +'+reward+(called?(dock?' • contract':' • on cue'):'');until=performance.now()+1800;chime(1046);
     const proceed=()=>{mountAct();play()};
     if(song){
      if(act===2||act===6)song.choose(show,proceed);else proceed();
     }else if(act===1||act===3){
      if(dock)show('crew','Choose your crew','Pilot extends boarding time. Broker adds two points per red crate. Clock runs.',
       [[fly?'Captain':'Pilot',()=>{fly++;proceed()}],[spot?'Exporter':'Broker',()=>{spot++;proceed()}]]);
      else show('crew','Cast your crew','Fly → Rigger: faster cart, longer holds. Spot → Master: slower lights, extra bonus. Clock runs.',
       [[fly?'Head rigger':'Fly crew',()=>{fly++;proceed()}],[spot?'Light master':'Spot crew',()=>{spot++;proceed()}]]);
     }else proceed();
    });
   }
  });
  const controls=root.querySelector('.game-controls');
  if(controls){
   controls.style.cssText='position:absolute;bottom:5%;left:3%;display:flex;gap:4px;touch-action:none';
   for(const b of controls.querySelectorAll('button'))b.style.cssText='min-width:44px;min-height:44px;background:#12213eee;border:1px solid #93c8d5;border-radius:8px;color:white;font-size:18px';
  }
  if(song&&!cabinet)root.append(song.strip);
  root.append(bar,menu);
 }
 function reset(){song?.reset();total=act=fly=spot=score=0;lease=120;active=300;until=lastBeat=0}
 function start(){
  reset();mode='starting';mountAct();last=started=performance.now();chime(523);play();
 }
 function settings(){
  const inRun=mode!=='title'&&mode!=='options';
  show(inRun?'settings':'options','Sound','Cue chimes and final-minute rhythm',[[sound?'Mute chimes':'Enable chimes',()=>{sound=!sound;chime(660);settings()}],['Back',inRun?pauseMenu:title]]);
 }
 function title(){
  reset();mode='title';mountAct();player.game.pause();
  if(song)show('title','Skip Current','Jump from each striped edge. Match Rose (left), Sun (center) or Rain (right), then land on gold. Echo hides note two. Target '+config.target+'.',[['Play',start],['Settings',settings]]);
  else if(dock)show('title','Shift Dock','Take both gold seals north. Ride ferries or walk. Express skips red freight. East needs both pier crates. Target '+config.target+' in five minutes.',[['Play',start],['Settings',settings]]);
  else show('title','Scene Change','Take 4 cues to gold. Left weave • center curtains • right moving lights. Reach '+config.target+' in five minutes.',[['Play',start],['Settings',settings]]);
 }
 function pauseMenu(){show('paused','Intermission',build()+' • '+total+' points',[['Resume',resume],['Settings',settings],['Restart',start],['Exit to title',title]])}
 function resume(){player.game.pause();play()}
 function pause(){
  if(mode!=='run')return;
  tick();if(mode!=='run')return;
  if(lease<=0){tip='Pause time spent';until=performance.now()+1400;return}
  player.game.pause();pauseMenu();
 }
 bar.onclick=pause;
 function key(e){
  if(closed)return;
  const k=e.code;
  if(song&&mode==='run'&&k==='Space')return;
  if(song&&(k==='KeyP'||(cabinet&&k==='KeyR'))){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat){if(mode==='run')pause();else if(mode==='paused')resume()}
   return;
  }
  if(k==='KeyR')return;
  if(mode==='run'&&!['Space','Enter','Escape'].includes(k))return;
  if(!['Space','Enter','Escape','KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(mode==='run'){pause();return}
  if(mode==='award'||mode==='starting')return;
  if(k==='Escape'){if(mode==='paused'||mode==='settings')resume();return}
  if(k==='Space'||k==='Enter'){items[choice][1]();return}
  choice=(choice+(['KeyW','KeyA','ArrowLeft','ArrowUp'].includes(k)?-1:1)+items.length)%items.length;highlight();
 }
 window.addEventListener('keydown',key,true);title();draw();
 return {restart:start,dispose(){
  closed=true;generation++;cancelAnimationFrame(frame);window.removeEventListener('keydown',key,true);
  player?.dispose();menu.remove();bar.remove();root.style.position=original;audio?.close().catch(()=>{});
 }};
}

// Trusted host implementation for Blood Maiden v0.4.0. Payload supplies data only.
function isRavenWell(scene){
 const c=scene.arcadeSession;
 if(scene.world?.id!=='blood-maiden'||c?.format!=='crimson-pilgrimage/1')return false;
 const expected={"pilgrimage.mjs":"4cf4d5f5fef0f50d2a51975ed5403aa829fef6740a55664c5795736be24565c6","garden.mjs":"f4b60b57746238b402b53ab1f18f5b0446d90f7b8f601469604baabcf366b2dd","host.mjs":"e0e3a98eb5e0aa9c2c134bdd7df462c72c4a2d9a2748928b4dda30b81cd3cc9c","realm.json":"61b9b90619d920e15600a2cde06c3f8cfa948cf73704638f235581a4499ac8b4"};
 return Object.entries(expected).every(([file,h])=>c.sourceHashes?.[file]===h);
}
// Shared 60 Hz simulation. All coordinates are ground-plane metres.
function pilgrimage(cfg) {
 const {sites,home,realms}=cfg;
 const roles=['Crimson Witch','Gloam Witch','Grave Oracle'];
 const branches=[['Long Step','Raven Flight'],['Blood Ring','Eclipse']];
 const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), keep=(x,n)=>Math.min(n,Math.max(-n,x));
 const s={mode:'title',choice:0,chimes:true,prior:'title',events:[]};
 function emit(kind,p=s.p){s.events.push({kind,x:p.x,z:p.z})}
 function menu(mode){s.mode=mode;s.choice=0}
 function begin(role){
  Object.assign(s,{role,p:{...home},t:0,wall:0,pause:0,hp:4,charge:0,score:0,realm:0,visits:0,carry:[],spirits:[],rings:[],ranks:[0,0],dash:0,dx:0,dz:-1,inv:0,next:2,upgrades:0,combo:0,tip:'Steal a flame, then return to the well',hint:5,events:[],waves:0,grace:0,seals:[],warning:12});
  menu('run');emit('start')
 }
 const labels=()=>({
  title:['Play','Settings'],role:roles,rites:branches.map((b,i)=>b[s.ranks?.[i]||0]),
  pause:['Resume','Settings','Restart','Exit to title'],options:[s.chimes?'Mute chimes':'Enable chimes','Back'],
  result:['Play again','Exit to title']
 }[s.mode]||[]);
 function key(k){
  if(k==='pause'){
   if(s.mode==='run')menu('pause');
   else if(s.mode==='pause')menu('run');
   else if(s.mode==='options')menu(s.prior);
   return
  }
  if(s.mode==='run'){
   if(k==='act'&&s.charge<=0){
    s.dash=.19;s.inv=Math.max(s.inv,.45);
    s.charge=(s.role===1?1.45:2.25)-s.ranks[0]*.36;
    emit('step');pulse(1.7+s.ranks[1]*.72,false)
   }
   return
  }
  let n=labels().length;
  if(k==='prev'||k==='next'){s.choice=(s.choice+(k==='next'?1:n-1))%n;return}
  if(k!=='act')return;
  const i=s.choice;
  switch(s.mode){
   case 'role':begin(i);break;
   case 'result':menu(i?'title':'role');break;
   case 'rites':s.ranks[i]++;s.upgrades++;menu('run');s.inv=1;emit('rite');break;
   case 'options':if(i)menu(s.prior);else{s.chimes=!s.chimes;emit('rite')}break;
   case 'title':case 'pause':
    if(i===1){s.prior=s.mode;menu('options')}
    else if(s.mode==='title')menu('role');
    else if(i===2)begin(s.role);
    else menu(i===3?'title':'run');
  }
 }
 function pulse(r,banish){
  s.rings.push({...s.p,r,t:0});
  for(const e of s.spirits)if(d(s.p,e)<r){
   if(banish||s.role===2||s.ranks[1]===2){e.gone=true;s.score+=15;emit('banish',e)}
   else e.stun=2.2
  }
 }
 function tip(msg){s.tip=msg;s.hint=2.3}
 function advance(dt,x,z){
  if(s.mode!=='run')return;
  s.t+=dt;
  for(const k of ['charge','dash','inv','hint','grace'])s[k]=Math.max(0,s[k]-dt);
  const len=Math.hypot(x,z);
  if(len&&s.dash<=0){s.dx=x/len;s.dz=z/len}
  const speed=s.dash?15+s.ranks[0]*2:len?4.65:0;
  s.p.x=keep(s.p.x+s.dx*dt*speed,10);
  s.p.z=keep(s.p.z+s.dz*dt*speed,6.5);
  s.walk=speed;
  s.rings.forEach(r=>r.t+=dt);s.rings=s.rings.filter(r=>r.t<.56);
  const pressure=s.carry.length;
  const finale=s.t>=240;
  // The Crown predicts an escape route. A warned seal can be crossed with Raven Step.
  if(s.t>=s.warning){
   const count=finale?3:s.realm>3?2:1;
   const vx=s.p.x,vz=s.p.z;
   for(let i=0;i<count;i++){
    const k=(i-(count-1)/2)*3.7;
    const u=s.walk?s.dx:0,v=s.walk?s.dz:1;
    s.seals.push({x:keep(vx+u*3.2-v*k,9.6),z:keep(vz+v*3.2+u*k,6),age:0,spent:false})
   }
   s.warning=s.t+(finale?3.6:Math.max(4.8,8-.42*s.realm));emit('warn')
  }
  for(const a of s.seals){
   a.age+=dt;
   if(a.age<1.04||a.spent||d(s.p,a)>1.9)continue;
   a.spent=true;
   if(s.inv>0){s.score+=40;tip('Raven escape +40');emit('banish')}
   else{s.combo=0;s.carry.pop();s.inv=1.6;emit('hit');tip('Seal broke your chain')}
  }
  s.seals=s.seals.filter(a=>a.age<1.63);
  if(s.t>=s.next){
   const angle=++s.waves*2.39996;
   s.next=s.t+Math.max(1.4,5.8-s.realm*.21-pressure*.65-(finale?1:0));
   if(s.spirits.length<10)s.spirits.push({x:Math.cos(angle)*10,z:Math.sin(angle)*6.4,stun:1,age:0});
  }
  for(const e of s.spirits){
   e.age+=dt;e.stun=Math.max(0,e.stun-dt);
   if(e.gone||e.stun>0)continue;
   const gap=d(e,s.p)||.001;
   const step=dt*(1.25+s.realm*.113+pressure*.46+(finale?.46:0));
   if(gap<.72&&s.inv===0){
    s.hp--;s.inv=1.65;s.combo=0;s.carry.pop();e.gone=true;emit('hit');tip('Caught • last flame lost');
    if(s.hp<=0){Object.assign(s.p,home);s.hp=4;s.carry=[];s.spirits=[];s.score=Math.max(0,s.score-120);tip('Revived at the well • −120')}
   }else if(gap<.9&&s.dash){e.gone=true;s.score+=15;emit('banish',e)}
   else{e.x+=(s.p.x-e.x)*step/gap;e.z+=(s.p.z-e.z)*step/gap}
  }
  s.spirits=s.spirits.filter(e=>!e.gone&&e.age<28);
  for(let i=0;i<sites.length;i++){
   if(d(s.p,sites[i])>1.25||s.carry.includes(i)||s.grace)continue;
   s.carry.push(i);emit('steal',sites[i]);
   tip(s.carry.length===3?'Triple • return to the well':'Another flame multiplies the offering')
  }
  if(s.carry.length&&d(s.p,home)<1.42){
   const n=s.carry.length;
   const award=(n*n*50+10*Math.min(5,s.combo))*(finale?2:1);
   s.score+=award;s.combo++;s.visits++;s.realm=Math.min(realms.length-1,Math.floor(s.visits/2));
   s.hp=Math.min(4,s.hp+(s.role===0||n===3?1:0));
   pulse(3.8+s.ranks[1],true);emit('bank');tip('Offering +'+award+' • '+realms[s.realm]);
   s.carry=[];s.grace=.35;
   if(s.upgrades<2&&s.visits>=[2,6][s.upgrades])menu('rites')
  }
 }
 function tick(delta,x=0,z=0){
  if(!['run','pause','rites','options'].includes(s.mode)||s.mode==='options'&&s.prior==='title')return;
  const dt=Math.max(0,Math.min(delta,420-s.wall));s.wall+=dt;
  let rest=dt;
  if(s.mode!=='run'){
   const use=Math.min(rest,120-s.pause);s.pause+=use;rest-=use;
   if(s.pause>=120){
    if(s.mode==='rites')key('act');else menu('run')
   }
  }
  // When backgrounded, elapsed time still counts. Avoid unbounded catch-up.
  if(rest>.5){s.t+=rest-.5;rest=.5}
  while(rest>1e-8&&s.mode==='run'&&s.t<300){
   const h=Math.min(1/60,rest);advance(h,x,z);rest-=h
  }
  if(s.t>=300-1e-6||s.wall>=420-1e-6){s.t=300;menu('result');emit('end')}
 }
 return {s,tick,key,labels,roles,branches}
}

function garden(T,root,cfg){
 const world=new T.Scene(),camera=new T.OrthographicCamera(-14,14,8,-8,.2,100);
 camera.position.set(0,24,20);camera.lookAt(0,0,0);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
 renderer.setSize(1280,720,false);
 const canvas=renderer.domElement;
 canvas.style.cssText='width:100%;height:100%;object-fit:contain;display:block;background:#0b0813;touch-action:none';
 root.replaceChildren(canvas);world.background=new T.Color(0x17152a);
 const light=new T.DirectionalLight(0xcacafa,2.25);
 light.position.set(-8,15,9);world.add(light,new T.HemisphereLight(0xffefe6,0x454072,1.85));
 const gold=0xf7bd65,ivory=0xffdfae,red=0xaf1e43,rock=0x41364d,dark=0x161322,slate=0x69617a;
 const geo={box:new T.BoxGeometry(),cone:new T.ConeGeometry(.5,1,8),drum:new T.CylinderGeometry(.5,.5,1,10),gem:new T.OctahedronGeometry(.5),loop:new T.TorusGeometry(.5,.023,6,48).rotateX(Math.PI/2),orb:new T.IcosahedronGeometry(.5,1),skirt:new T.CylinderGeometry(.21,.5,1,8)};
 const materials=new Map(),batches=new Map(),tmp=new T.Object3D();
 let seed=73;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const material=(color,glow)=>{let id=color+'-'+glow;if(!materials.has(id))materials.set(id,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,flatShading:true,roughness:.86}));return materials.get(id)};
 function item(parent,type,c,x,y,z,w,h,d=w,glow=false,rz=0,ry=0){
  const m=material(c,glow);
  if(!parent){
   const key=type+'-'+m.uuid;
   if(!batches.has(key))batches.set(key,{type,m,rows:[]});
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,ry,rz);tmp.updateMatrix();
   batches.get(key).rows.push(tmp.matrix.clone());return;
  }
  const a=new T.Mesh(geo[type],m);a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(0,ry,rz);parent.add(a);return a
 }
 const stone=(...v)=>item(null,...v);
 function group(){const g=new T.Group();world.add(g);return g}
 function glow(x,y,z,color,power=8){const p=new T.PointLight(color,power,5);p.position.set(x,y,z);world.add(p);return p}
 stone('box',0x211c32,0,-.45,0,36,.6,28);
 for(let z=-10;z<=10;z++)for(let x=-15;x<=15;x++){
  const road=Math.abs(x)<2||Math.abs(z)<2&&Math.abs(x)<=9;
  const tile=road?[0x706075,0x5c5066,0x665b6c]:[0x353044,0x40394c,0x463c50,0x393546];
  stone('box',tile[Math.floor(rand()*tile.length)],x,-.13+rand()*.024,z,.976,.25,.977)
 }
 for(let i=0;i<680;i++){
  const x=rand()*27-13.5,z=rand()*18-9;
  if(Math.abs(x)<1.85||Math.abs(z)<1.55)continue;
  stone('gem',rand()<.28?0xb64555:0x66546b,x,.025,z,.04+rand()*.09,.025,.18,false,0,rand()*6)
 }
 function tower(x,z,h){
  stone('drum',dark,x,h*.5,z,1.8,h);
  for(let i=0;i<5;i++)stone('drum',i===4?slate:rock,x,h*i/5+.17,z,1.98,.19);
  stone('cone',0x392539,x,h+1.15,z,2.15,2.6);
  stone('gem',gold,x,h+2.58,z,.28,.7);
  for(let i=1;i<4;i++)stone('box',gold,x,h*i/4,z+.87,.17,.48,.13,true)
 }
 for(let i=-6;i<=6;i++){
  let x=i*2.2;
  stone('box',rock,x,.85,-8.7,2.16,1.7,1.2);
  stone('box',slate,x,1.77,-8.7,2.24,.22,1.45);
  stone('box',dark,x,2.12,-8.7,.9,.56,.9);
  if(i%3===0)tower(x,-8.8,3+rand()*2)
 }
 for(const sign of [-1,1]){
  for(let i=0;i<9;i++){
   const z=-7+i*1.9,x=sign*(11.9+rand()*.8);
   stone('drum',dark,x,1,z,.42,2);
   for(let j=0;j<3;j++)stone('cone',j===2?0x43324e:0x241e36,x,1.8+j*.8,z,2.9-j*.67,2.6);
  }
  for(let z of [-4.6,4.9]){
   let x=sign*9.6;
   stone('box',rock,x,.45,z,1.1,.9,1);
   stone('drum',gold,x,1,z,1.2,.16);
   stone('gem',0xff914b,x,1.45,z,.61,1,.58,true);
   glow(x,1.4,z,0xff6420,14)
  }
  for(let i=0;i<19;i++){
   const x=sign*(2.8+rand()*7.3),z=(rand()<.5?-1:1)*(5.8+rand()*2.75);
   stone('box',dark,x,.2,z,.54,.85,.28,false,rand()*.36-.18);
   stone('box',0x65506c,x,.46,z,.81,.16,.24);
   for(let k=0;k<5;k++)stone('gem',k===1?0xef4562:0x744453,x+rand()-.5,.18,z+rand()-.5,.32,.51)
  }
 }
 const altars=cfg.sites.map(({x,z},i)=>{
  stone('drum',dark,x,.06,z,3,.13);stone('drum',slate,x,.16,z,2.5,.16);
  for(const sign of [-1,1]){
   let u=x+sign*1.04;
   stone('box',rock,u,1.14,z-.58,.36,2.3,.47);
   stone('box',gold,u,1.78,z-.58,.44,.14,.54);
   stone('box',slate,x+sign*.52,2.45,z-.58,1.56,.34,.5,false,-sign*.77);
   stone('cone',dark,u,2.5,z-.58,.63,1.16);
   stone('drum',ivory,x+sign*.77,.44,z+.46,.15,.44);
   stone('gem',gold,x+sign*.77,.77,z+.46,.12,.22,.12,true)
  }
  stone('gem',gold,x,3.13,z-.58,.28,.65);
  const aura=group();aura.position.set(x,0,z);
  const ring=item(aura,'loop',0xffb367,0,.29,0,2.23,1,2.23,true);
  const gem=item(aura,'gem',0xff6635,0,1,0,.82,1.49,.82,true);
  item(gem,'gem',ivory,0,.02,.23,.48,.8,.58,true);
  return {aura,gem,ring,light:glow(x,1.36,z,0xff5826,18)}
 });
 const home=cfg.home;
 for(let i=0;i<3;i++)stone('drum',[rock,gold,dark][i],0,.085+i*.09,home.z,3.52-i*.28,.12);
 stone('drum',0x298e9c,0,.34,home.z,2.45,.065);
 const well=item(world,'loop',0x7efaff,0,.4,home.z,2.7,1,2.7,true);
 glow(0,1,home.z,0x22eaff,14);
 for(const {type,m,rows} of batches.values()){
  let inst=new T.InstancedMesh(geo[type],m,rows.length);
  rows.forEach((v,i)=>inst.setMatrixAt(i,v));world.add(inst)
 }
 const witch=group(),cloak=group();witch.add(cloak);
 const shadow=item(witch,'drum',0x19111f,0,.05,0,1.29,.024,.87);
 const robe=item(cloak,'skirt',red,0,.65,0,.99,1.17);
 item(cloak,'drum',gold,0,.85,0,.68,.1);
 item(cloak,'orb',ivory,0,1.26,0,.64,.64);
 item(cloak,'drum',0x32182f,0,1.49,0,1.55,.105);
 item(cloak,'cone',0x451c39,.08,1.91,0,.91,.96,.89,false,-.2);
 item(cloak,'drum',0xff4a56,0,1.59,0,.84,.11);
 item(cloak,'gem',gold,-.35,1.6,.1,.25,.3,.25,true);
 const tail=item(cloak,'box',red,0,.9,-.72,.4,.13,1.35);
 const sparks=[0,1,2].map(()=>item(witch,'gem',0xffd670,0,1,0,.33,.52,.33,true));
 const ghosts=Array.from({length:10},()=>{
  const a=group();
  item(a,'skirt',0x211a3c,0,.69,0,.86,1.23);
  item(a,'orb',0x533577,0,1.22,0,.87,.95);
  item(a,'orb',0x130f24,0,1.19,.26,.74,.68,.46);
  for(const j of [-1,1])item(a,'gem',0xff5580,j*.16,1.22,.51,.134,.21,.1,true);
  item(a,'loop',0xd985e5,0,.08,0,1.05,1,1.05,true);return a
 });
 const rings=[0,1,2].map(()=>item(world,'loop',0xffce92,0,.54,0,2,1,2,true));
 const seals=[0,1,2].map(()=>{
  const a=group();item(a,'loop',0xff305f,0,.09,0,3.8,2,3.8,true);
  for(let i=0;i<6;i++)item(a,'gem',0xff9668,1.8*Math.cos(i*1.047),.23,1.8*Math.sin(i*1.047),.22,.46,.22,true);
  const flame=item(a,'gem',0xff3070,0,.65,0,.51,1.47,.51,true);
  return {a,flame}
 });
 function draw(s,t){
  seals.forEach(({a,flame},i)=>{
   const q=s.seals?.[i];a.visible=!!q&&!q.spent;if(!q)return;
   a.position.set(q.x,0,q.z);a.rotation.y=4*t;flame.scale.y=q.age<1.04?.3:3.8;
   a.scale.setScalar(.9+.1*Math.sin(t*11))
  });
  const pos=s.p||home;witch.position.set(pos.x,0,pos.z);
  cloak.position.y=.26+.08*Math.sin(t*5);cloak.rotation.y=Math.atan2(s.dx||0,s.dz||1);
  cloak.rotation.z=s.walk?.09*Math.sin(t*16):0;cloak.visible=!s.inv||Math.sin(t*24)<.65;
  tail.rotation.x=.23+.19*Math.sin(t*6);
  robe.material=tail.material=material([red,0x3658db,0x418d82][s.role||0],false);
  sparks.forEach((v,i)=>{v.visible=i<(s.carry?.length||0);v.position.set(Math.cos(t*3+2.09*i)*.88,1.5,Math.sin(t*3+2.09*i)*.88)});
  ghosts.forEach((v,i)=>{const e=s.spirits?.[i];v.visible=!!e;if(!e)return;v.position.set(e.x,.12+Math.sin(4*t+i)*.14,e.z);v.scale.y=e.stun?.47:1});
  altars.forEach((v,i)=>{v.aura.visible=!s.carry?.includes(i);v.light.intensity=v.aura.visible?16+Math.sin(t*7+i)*2:0;v.gem.position.y=1.39+.15*Math.sin(t*3+i);v.gem.rotation.y=t*2});
  rings.forEach((v,i)=>{const r=s.rings?.[i];v.visible=!!r;if(!r)return;v.position.set(r.x,.55,r.z);v.scale.setScalar(r.r*2*Math.sin(r.t*2.72))});
  well.scale.setScalar(1+.08*Math.sin(t*4));light.color.set(s.t>=240?0xff9164:cfg.tints[s.realm||0]);
  renderer.render(world,camera)
 }
 return {canvas,draw,dispose(){world.traverse(o=>{if(o.isInstancedMesh)o.dispose()});for(const a of Object.values(geo))a.dispose();for(const m of materials.values())m.dispose();renderer.dispose();canvas.remove()}}
}

function mountMarch(T,root,cfg,notify,cabinet=false){
 const {s,labels,key,roles,tick,branches}=pilgrimage(cfg),stage=garden(T,root,cfg);
 const bag=new AbortController(),held=new Set(),opt={signal:bag.signal};
 const hud=document.createElement('div');
 hud.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font:600 clamp(12px,1.5vw,20px) system-ui;color:#ffdfbf';
 if(!cabinet)root.append(hud);
 let last=performance.now(),raf,signature='',audio,t=0,drag;
 const detail=()=>{
  switch(s.mode){
   case 'title':return 'Steal fire from three crypts. Return to the blue well. More flames draw faster pursuit. Step through red seals.';
   case 'role':return ['Heal with every offering','Recover Raven Step faster','Banish nearby ghosts on every step'][s.choice];
   case 'rites':return s.choice?['Widen the circle that stuns hunters','Banish every hunter inside the ring'][s.ranks[1]]:['Travel further and recharge faster','Master the longest and fastest step'][s.ranks[0]];
   case 'pause':return roles[s.role]+' · '+s.score+' points';
   case 'options':return 'Ritual bells and pursuit warnings';
   case 'result':return s.score+' points · '+s.visits+' offerings · '+roles[s.role]+' · '+s.ranks.map((v,i)=>v?branches[i][v-1]:'').filter(Boolean).join(' + ');
  }
 };
 function cue(event){
  if(!s.chimes||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={warn:[165,146],bank:[392,587,784],steal:[659,988],hit:[146,98],step:[294],rite:[330,440,554],start:[220,330,440],end:[523,392,330,262],banish:[880]};
  for(const [i,hz] of (notes[event.kind]||[]).entries()){
   const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.095;
   o.type=event.kind==='hit'?'triangle':'sine';o.frequency.setValueAtTime(hz,at);
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.054,at+.012);v.gain.exponentialRampToValueAtTime(.0001,at+.56);
   o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.6)
  }
 }
 function input(action){key(action);if(s.mode!=='run')held.clear();paint()}
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 function paint(){
  for(const event of s.events.splice(0))cue(event);
  const plays=s.mode==='run',rest=Math.ceil(120-(s.pause||0)),left=Math.ceil(300-(s.t||0));
  const heading={title:'Blood Maiden',role:'Choose your path',rites:'Choose a rite',pause:'Intermission',options:'Settings',result:s.score>=cfg.target?'Crown of embers':'Dawn at the well'}[s.mode];
  const isBreak=s.mode==='pause'||s.mode==='rites'||s.mode==='options'&&s.prior==='pause';
  const line=isBreak?'Pause '+time(rest)+(rest<=10?' • resuming soon':''):(s.score||0)+' / '+cfg.target+'   •   '+time(left)+'   •   '+('♥'.repeat(s.hp||4));
  const hint=plays?(s.t>=240?'DOUBLE  ·  ':'')+(s.seals.some(a=>a.age<1.04)?'Evade red seals • use Raven Step':s.hint?s.tip:cfg.realms[s.realm]+'   •   '+s.carry.length+' flames')+'   /   '+(s.charge?'Step '+s.charge.toFixed(1):'Step ready'):'';
  const menu=plays?null:{title:heading,detail:detail(),labels:labels(),choice:s.choice};
  const sig=JSON.stringify([menu,line,hint]);if(signature===sig)return;signature=sig;
  notify(line,hint,menu);
  if(cabinet)return;
  const bar=(text,top)=>{const b=document.createElement('div');b.textContent=text;b.style.cssText='position:absolute;'+top+':2%;max-width:92%;text-align:center;background:#100a19ea;border:1px solid #83624c;padding:.45em 1em;letter-spacing:.05em';hud.append(b)};
  hud.replaceChildren();bar(line,'top');
  if(plays){bar(hint,'bottom');return}
  const panel=document.createElement('section');
  panel.style.cssText='background:linear-gradient(#291420fa,#100b17fa);border:1px solid #b88c60;box-shadow:0 0 0 5px #170d17,0 20px 100px #09050deb;padding:2.8vh 4vw;text-align:center;width:min(420px,75%);pointer-events:auto;max-height:74%;overflow:auto';
  const tag=document.createElement('small');tag.textContent='✦   THE RAVEN WELL   ✦';tag.style.cssText='letter-spacing:.24em;color:#e5a665;font-size:.67em';
  const h=document.createElement('h1');h.textContent=heading;h.style.cssText='font:normal clamp(24px,4.2vw,54px) Georgia;color:#ffe4c3;margin:1vh 0';
  const sub=document.createElement('p');sub.textContent=menu.detail;sub.style.cssText='font:normal 0.91em/1.45 Georgia;color:#dbc2bd;min-height:2.7em;margin:1vh auto 2.4vh';
  panel.append(tag,h,sub);
  menu.labels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.style.cssText='cursor:pointer;width:100%;padding:1.1vh;margin:.42vh auto;display:block;font:600 1em Georgia;letter-spacing:.05em;color:#fff2dc;border:1px solid '+(s.choice===i?'#f7bf80;background:#942a43':'#654652;background:#251421');
   b.onclick=()=>{s.choice=i;input('act')};panel.append(b)
  });
  hud.append(panel);bar('Arrows to move  ·  Space to step or choose  ·  P to pause','bottom')
 }
 const directions={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
 window.addEventListener('keydown',e=>{
  const k=e.code;if(!directions[k]&&!['Space','Enter','KeyP','KeyR'].includes(k))return;
  e.preventDefault();if(e.repeat)return;
  if(directions[k]){if(s.mode==='run')held.add(k);else input(directions[k].reduce((a,b)=>a+b)>0?'next':'prev')}
  else if(k==='KeyP'||cabinet&&k==='KeyR')input('pause');
  else if(k==='KeyR')restart();else input('act')
 },opt);
 window.addEventListener('keyup',e=>held.delete(e.code),opt);
 window.addEventListener('blur',()=>{held.clear();drag=null;if(s.mode==='run')input('pause')},opt);
 stage.canvas.onpointerdown=e=>{
  if(s.mode!=='run')return;
  const rect=stage.canvas.getBoundingClientRect();
  if(e.clientX>rect.left+.67*rect.width){input(e.clientY<rect.top+rect.height*.18?'pause':'act');return}
  stage.canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,z:e.clientY,u:0,v:0}
 };
 stage.canvas.onpointermove=e=>{if(drag?.id===e.pointerId){drag.u=e.clientX-drag.x;drag.v=e.clientY-drag.z}};
 stage.canvas.onpointercancel=stage.canvas.onpointerup=e=>{if(e.pointerId===drag?.id)drag=null};
 function restart(){if(s.role==null)return;s.mode='role';s.choice=s.role;held.clear();drag=null;input('act')}
 function frame(now){
  let x=0,z=0;
  for(const code of held){x+=directions[code][0];z+=directions[code][1]}
  if(drag&&Math.hypot(drag.u,drag.v)>8){x=drag.u;z=drag.v}
  const delta=Math.max(0,(now-last)/1000);last=now;
  tick(delta,x,z);if(s.mode!=='run')held.clear();if(s.mode==='run')t+=delta;
  paint();stage.draw(s,t);raf=requestAnimationFrame(frame)
 }
 frame(last);
 return {restart,dispose(){bag.abort();cancelAnimationFrame(raf);audio?.close();stage.dispose();hud.remove()}}
}

// Trusted host implementation for Bubble Raft Assault v0.4.0. Payload supplies data only.
function isGaleRun(scene){
 const c=scene.arcadeSession;
 if(scene.world?.id!=='bubble-raft-assault'||c?.format!=='gale-run/1')return false;
 const expected={"tide.mjs":"5004ec9d79957be4a244f5ceaa73001f94132b069f33932e816a1dae40abc5f2","ocean.mjs":"f1e117636335d06ec69054d2ab12b1d20fe2b2dc006b46a8ae6fbc5339407af6","host.mjs":"2bbb870d13ecd69cd4c0ccdf5e3b438b9b906315652d0033101b2872f6052362","tide.json":"6267778ff5a92b6cca8a2bb567169ad73ac95cc2f73ceaac422528dc4a2f1791"};
 return Object.entries(expected).every(([file,h])=>c.sourceHashes?.[file]===h);
}
function tide(cfg){
 const s={mode:'title',choice:0,audio:true,events:[],best:0,quiet:false};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function menu(mode){s.mode=mode;s.choice=0;s.held=false;s.charge=0}
 function event(kind,label){s.events.push(kind);if(label){s.note=label;s.flash=1.1}}
 function init(){
  Object.assign(s,{x:0,v:0,y:0,vy:0,t:0,rest:0,wall:0,dist:0,score:0,hits:0,misses:0,chain:0,air:0,low:0,perfect:0,
   nr:0,speed:11,wind:0,realm:0,oxygen:2,shields:1,slow:0,hit:0,charge:0,held:false,flash:0,boost:0,stars:0,ranks:[0,0],cool:0,events:[],fog:0});
  menu('run');event('start','Ride the green arch')
 }
 init();menu('title');s.events.length=0;
 function row(n){
  const code=(Math.imul(n+139,2654435761)>>>0)^(Math.imul(n+29,1779033703)>>>3);
  const low=n===0?1:n===1?0:((code>>>4)%3);
  const high=(low+1+((code>>>11)&1))%3;
  const block=3-low-high;
  return {n,z:(n+1)*cfg.spacing,low,high,block,drift:n>=4&&n%3===1,treasure:n%5===4}
 }
 function lane(r,idx){return cfg.lanes[idx]+(r.drift&&idx!==r.block?Math.sin(s.t*1.6+r.n)*1.12:0)}
 function options(){
  switch(s.mode){
   case 'title':return ['Play','Settings'];
   case 'settings':return [s.audio?'Mute sound':'Enable sound',s.quiet?'Full motion':'Reduce motion','Back'];
   case 'pause':return ['Resume','Settings','Restart','Exit to title'];
   case 'rig':return cfg.choices.map((b,i)=>b[s.ranks[i]]);
   case 'end':return ['Race again','Exit to title'];
   default:return []
  }
 }
 function control(k){
  if(k==='pause'){
   if(s.mode==='pause')menu('run');else if(s.mode==='run')menu('pause');else if(s.mode==='settings')menu(s.from);
   return
  }
  if(k==='restart'){init();return}
  if(s.mode==='run'){
   if(k==='go'&&!s.y&&!s.cool){
    if(!s.oxygen){event('miss','Refill at a sea gate');return}
    s.held=true
   }
   if(k==='up'&&s.held){
    if(s.charge>.12){s.oxygen--;s.vy=5.1+6.3*s.charge;s.y=.01;event('lift')}
    s.held=false;s.charge=0
   }
   return
  }
  const n=options().length;
  if(k==='next'||k==='prev'){s.choice=(s.choice+(k==='next'?1:n-1))%n;event('select');return}
  if(k!=='go')return;
  let i=s.choice;
  if(s.mode==='settings'){
   if(i===0)s.audio=!s.audio;else if(i===1)s.quiet=!s.quiet;else menu(s.from);
   event('select');return
  }
  if(s.mode==='rig'){
   const ability=options()[i];s.ranks[i]++;if(i===0)s.shields++;
   menu('run');event('upgrade',ability);return
  }
  if(s.mode==='end'){if(i===0)init();else{init();menu('title')}return}
  if(i===1){s.from=s.mode;menu('settings')}
  else if(i===3){init();menu('title')}
  else if(i===2||s.mode==='title')init();else menu('run')
 }
 function crossing(r){
  let air=s.y>1.53;
  const gap=Math.abs(s.x-lane(r,air?r.high:r.low));
  const hit=Math.abs(s.x-lane(r,r.block))<2.26;
  if(gap<=2.25+s.ranks[0]*.36){
   const perfect=gap<.82;
   s.chain++;s.hits++;if(air)s.air++;else s.low++;
   if(perfect)s.perfect++;
   if(!air)s.oxygen=Math.min(3,s.oxygen+(perfect||s.ranks[0]===2?2:1));
   if(!air&&s.low%(s.ranks[0]===2?2:4)===0)s.shields=Math.min(3,s.shields+1);
   const points=((air?170+s.ranks[1]*40:85)+(perfect?40:0)+Math.min(7,s.chain)*15)*(r.treasure?2:1)*(s.t>=240?2:1);
   s.score+=points;s.stars+=air?2:1;
   event(air?'star':'bank',(perfect?'Bullseye  ':'')+(air?'Sky pearl':'Sea gate')+'  +'+points);
   if(air)s.boost=1.25;
  }else{
   s.misses++;
   if(hit&&s.shields){s.shields--;event('guard','Shield saved your streak')}
   else {s.chain=0;if(hit){s.hit=.53;s.slow=1.25}event('miss',hit?'Reef strike':air?'Jump through gold':'Steer through green')}
  }
  s.nr++;
  const upgrades=s.ranks[0]+s.ranks[1];
  if(upgrades<2&&s.stars>=[4,16][upgrades])menu('rig')
 }
 function step(dt,x){
  s.t+=dt;s.realm=Math.min(9,Math.floor(s.t/30));
  for(const k of ['hit','slow','boost','flash','cool'])s[k]=Math.max(0,s[k]-dt);
  s.fog=s.t<32?0:Math.max(0,Math.sin(s.t*.115+.6))**3;
  s.wind=s.t<10?0:(1.45+s.realm*.27)*Math.sin(s.t*.63+.7);
  s.speed=11+s.realm*.63+(s.boost?2.6:0)-(s.slow?5:0);
  s.dist+=dt*s.speed;
  const want=x*10.1+s.wind*(s.ranks[0]?.52:1)*(s.y>0?1.32:1);
  s.v+=(want-s.v)*(1-Math.exp(-dt*9));
  s.x=clamp(s.x+s.v*dt,-9,9);
  if(s.held)s.charge=clamp(s.charge+dt*(1.08+.29*s.ranks[1]),0,1);
  if(s.y>0){
   s.vy-=dt*19;s.y+=dt*s.vy;
   if(s.y<=0){s.y=0;s.vy=0;s.cool=.14;event('splash')}
  }
  let next=row(s.nr);
  if(next.z<=s.dist)crossing(next)
 }
 function tick(dt,x=0){
  if(!['run','pause','rig','settings'].includes(s.mode)||s.mode==='settings'&&s.from==='title')return;
  let rem=clamp(dt,0,420-s.wall);s.wall+=rem;
  while(rem>1e-7&&s.t<300-1e-7){
   if(s.mode!=='run'){
    const n=Math.min(rem,120-s.rest);s.rest+=n;rem-=n;
    if(s.rest>=120-1e-7){if(s.mode==='rig')control('go');else menu('run')}
    continue
   }
   const sub=Math.min(1/60,rem,300-s.t);
   step(sub,clamp(x,-1,1));rem-=sub
  }
  if(s.t>=300-1e-7||s.wall>=420-1e-7){
   s.t=300;s.best=Math.max(s.score,s.best);menu('end');event('end')
  }
 }
 return {s,control,init,options,row,lane,tick}
}

function ocean(T,root,game){
 const {s,row,lane}=game;
 const world=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.15,250);
 const r=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
 r.setSize(1280,720,false);
 const canvas=r.domElement;
 canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain;background:#071a35;touch-action:none';
 root.replaceChildren(canvas);
 const sky=document.createElement('canvas');sky.width=1024;sky.height=576;
 const ctx=sky.getContext('2d'),tex=new T.CanvasTexture(sky);tex.colorSpace=T.SRGBColorSpace;
 world.background=tex;world.fog=new T.FogExp2(0xffd8ab,.016);
 const lighting=new T.HemisphereLight(0xfff6e6,0x9de9ff,1.66);world.add(lighting);
 const sun=new T.DirectionalLight(0xffdfab,2.08);sun.position.set(12,20,-5);world.add(sun);
 const geo={box:new T.BoxGeometry(),drum:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.5,1,8),cliff:new T.CylinderGeometry(.24,.5,1,7),ring:new T.TorusGeometry(1,.081,8,40),gem:new T.OctahedronGeometry(.5),orb:new T.IcosahedronGeometry(.5,1),float:new T.SphereGeometry(.5,16,10),kite:new T.ConeGeometry(.5,1,3)};
 const mats=new Map(),instances=[];
 const mat=(color,luminous=false)=>{
  const k=color+':'+luminous;
  if(!mats.has(k))mats.set(k,luminous?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.86,flatShading:true}));
  return mats.get(k)
 };
 function group(parent=world){const a=new T.Group();parent.add(a);return a}
 function part(g,type,c,x,y,z,w,h,d=w,lit=false){
  const a=new T.Mesh(geo[type],mat(c,lit));a.position.set(x,y,z);a.scale.set(w,h,d);g.add(a);return a
 }
 const deep=0x133451,hull=0x962e20,orange=0xf15b27,ivory=0xfff5cc,teal=0x04cac3,foam=0xc6fff0;
 let seed=1817;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 function horizon(i){
  let storm=i>=8;
  const skyRamp=ctx.createLinearGradient(0,0,0,240);
  skyRamp.addColorStop(0,storm?'#583e86':'#4286bc');skyRamp.addColorStop(.52,storm?'#dd779e':'#ffc195');skyRamp.addColorStop(1,'#ffebb2');
  ctx.fillStyle=skyRamp;ctx.fillRect(0,0,1024,576);
  const halo=ctx.createRadialGradient(707,126,24,707,126,198);
  halo.addColorStop(0,'#fffbad');halo.addColorStop(1,'#ffb87000');
  ctx.fillStyle=halo;ctx.fillRect(490,0,480,315);
  ctx.fillStyle='#fff9d1';ctx.beginPath();ctx.arc(707,126,41,0,Math.PI*2);ctx.fill();
  for(let n=0;n<18;n++){
   ctx.fillStyle=n%2?'#fff2c486':'#ffdad156';ctx.beginPath();
   ctx.ellipse((n*327)%1050,35+(n*79)%130,43+(n*11)%60,1.4+(n%4),-.026,0,Math.PI*2);ctx.fill()
  }
  tex.needsUpdate=true
 }
 let lastSky=-1;
 const plane=new T.PlaneGeometry(270,175,122,115);plane.rotateX(-Math.PI/2);
 const sea=new T.Mesh(plane,new T.MeshStandardMaterial({color:0x077d9a,metalness:.14,roughness:.27,flatShading:true}));
 sea.position.set(0,-.08,-65);world.add(sea);
 const pos=plane.attributes.position;
 const wave=(x,z,t)=>Math.sin(z*1.5+x*.35+t)*.109+Math.sin(x*.94-z*.39+t*.57)*.105+Math.cos(x*.19+z*.25+t*.19)*.12;
 const ghost=new T.Object3D();
 function batch(type,color,n,lit){
  const a=new T.InstancedMesh(geo[type],mat(color,lit),n);a.frustumCulled=false;world.add(a);instances.push(a);return a
 }
 function stamp(a,j,x,y,z,w,h,d,rot=0){
  ghost.position.set(x,y,z);ghost.rotation.set(0,rot,0);ghost.scale.set(w,h,d);ghost.updateMatrix();a.setMatrixAt(j,ghost.matrix)
 }
 const flecks=Array.from({length:470},()=>[rnd()*60-30,rnd()*80,rnd()*.96+.1,rnd()*.5]);
 const glints=batch('gem',0xa1ffef,470,true),shine=batch('gem',0xffe9ac,170,true),spray=batch('orb',foam,112,true);
 const islands=[];
 for(const sign of [-1,1])for(let i=0;i<10;i++){
  const g=group(),size=2+rnd()*5;
  g.position.x=sign*(16+rnd()*8);
  const h=4+rnd()*15;
  for(let k=0;k<3;k++){
   const ht=h*(1-k*.32),wd=size*(1-k*.1);
   const a=part(g,'cliff',[0x365978,0x344463,0x426e81][k],k*2.9*sign,ht*.38,k*1.7,wd,ht);
   a.rotation.y=rnd()*3;
   part(g,'cliff',0x258a74,k*2.9*sign,ht*.88,k*1.7,wd*.55,.57).rotation.y=a.rotation.y
  }
  if(i%3===0){
   const base=h*.88;
   part(g,'cliff',ivory,0,base+1.6,0,1.73,3.5);
   part(g,'drum',orange,0,base+3.2,0,1.64,.5);
   part(g,'drum',0xffec8b,0,base+3.9,0,1,1,1,true);
   part(g,'cone',hull,0,base+4.72,0,1.93,.93)
  }
  islands.push({g,offset:i*14+rnd()*6})
 }
 const gates=Array.from({length:4},()=>{
  const a=group(),lo=group(a),hi=group(a),rock=group(a);
  const arch=part(lo,'ring',0x4dffbf,0,.64,0,2.32,2.32,2.32,true);
  const gold=part(hi,'ring',0xffbd32,0,3.48,0,2.19,2.19,2.19,true);
  for(let sign of [-1,1]){
   part(lo,'drum',deep,2.28*sign,.66,0,.41,1.6);
   part(lo,'drum',ivory,2.28*sign,.94,0,.48,.43);
   part(lo,'orb',0xb5ffc3,2.28*sign,1.65,0,.57,.57,.57,true);
   part(hi,'gem',ivory,2.17*sign,3.48,0,.47,.72,.47,true);
   part(rock,'cliff',0x273953,sign*.91,1.28,.09,2.09,3.76).rotation.z=-sign*.26;
   part(rock,'box',0xff4b38,sign*.32,2.4,1.19,.26,1.89,.23,true).rotation.z=sign*.74
  }
  part(rock,'cone',0x324b6b,0,1.97,0,2.9,5);
  part(rock,'drum',0x65f8df,0,.13,0,4.3,.1,3.8);
  const coin=part(hi,'gem',0xfff4a6,0,3.5,0,1.45,1.95,1.41,true);
  const pearl=part(lo,'orb',0xdffff6,0,1.12,0,.95,.95,.95,true);
  const beam=part(hi,'box',0xffbc45,0,.15,6,.26,.12,9,true);
  return {a,lo,hi,rock,coin,pearl,arch,gold,beam}
 });
 const boat=group(),h=group(boat);
 const disc=part(world,'drum',0x075577,0,.04,0,2.6,.03,3.4);
 for(const x of [-1.17,-.57,0,.57,1.17]){
  let f=part(h,'drum',Math.abs(x)>1?orange:0xbc6334,x,0,0,.61,3.48,.61);f.rotation.x=Math.PI/2;
  for(const z of [-1.3,1.3])part(h,'drum',0x483840,x,0,z,.64,.19,.64).rotation.x=Math.PI/2;
  part(h,'drum',ivory,x,0,1.755,.43,.035,.43).rotation.x=Math.PI/2
 }
 for(let z=-1.4;z<=1.5;z+=.36)part(h,'box',z>1?0xffcd75:0xeaa159,0,.33,z,2.5,.12,.33);
 for(const x of [-1.23,1.23]){
  part(h,'box',deep,x,.51,0,.13,.23,3.1);
  part(h,'drum',orange,x,.74,1.15,.39,.53);
  part(h,'drum',ivory,x,.92,1.15,.4,.17)
 }
 part(h,'box',deep,0,.66,-.25,1.39,.54,.93);
 part(h,'cliff',teal,0,1.27,.22,.88,.88);
 part(h,'orb',0x38252e,0,1.94,.14,.8,.8,.8);
 part(h,'drum',orange,0,2.08,.14,1.09,.13);
 part(h,'float',0xf98328,0,2.14,.14,.81,.53,.81);
 part(h,'box',ivory,0,1.63,.16,.79,.15,.73);
 const scarf=part(h,'box',0xff5433,.29,1.61,.8,.24,.083,1.2);
 for(const sign of [-1,1])part(h,'drum',teal,sign*.42,1.19,-.22,.26,.78).rotation.x=1.34;
 for(let k of [-1,0,1])part(h,'orb',ivory,k*.54,.47,1.42,.19,.17,.19);
 const tanks=[-1,0,1].map(k=>part(h,'orb',teal,k*.54,.66,1.42,.31,.32,.31,true));
 const ribbons=Array.from({length:7},(_,i)=>part(h,'box',i%3===0?ivory:orange,0,.85,0,.16,.09,.34));
 const balloon=new T.Mesh(geo.float,new T.MeshPhongMaterial({color:0x56edff,opacity:.28,transparent:true,shininess:110,depthWrite:false}));
 h.add(balloon);balloon.position.y=1.4;
 const wakeRing=part(h,'ring',foam,0,.15,0,1,1,1,true);wakeRing.rotation.x=Math.PI/2;
 const gulls=Array.from({length:9},()=>{
  const a=group();
  const wings=[-1,1].map(k=>{const w=group(a);part(w,'gem',ivory,k*.63,0,0,1.73,.15,.61);return w});
  return {a,wings}
 });
 function draw(t){
  const dist=s.dist;
  if(lastSky!==s.realm){lastSky=s.realm;horizon(lastSky)}
  world.fog.density=.011+s.fog*.019;
  const flow=dist*.97+t*1.25;
  for(let j=0;j<pos.count;j++)pos.setY(j,wave(pos.getX(j),pos.getZ(j)-65,flow));
  pos.needsUpdate=true;
  let j=0;
  for(const [x,d,size,angle] of flecks){
   const z=10-((d-dist%80+80)%80),y=wave(x,z,flow)+.05;
   stamp(glints,j,x,y,z,size,.031,.085,-angle);
   if(j<170){
    const u=(9-z)*.32+x*.18;
    stamp(shine,j,u,wave(u,z,flow)+.13,z,size*1.8,.035,.1,angle*.3)
   }j++
  }
  for(const {g,offset} of islands)g.position.z=18-(offset-dist%140+140)%140;
  for(let i=0;i<4;i++){
   const q=gates[i],p=row(s.nr+i);
   q.a.position.z=dist-p.z;
   q.lo.position.x=lane(p,p.low);q.hi.position.x=lane(p,p.high);q.rock.position.x=lane(p,p.block);
   q.coin.rotation.y=t*2;q.pearl.position.y=1.15+.17*Math.sin(t*4);
   q.gold.material=mat(p.treasure?0xff9557:0xffcf44,true);q.coin.scale.y=p.treasure?2.72:1.95;
   q.beam.visible=i===0&&p.z-dist>5
  }
  for(let i=0;i<gulls.length;i++){
   const {a,wings}=gulls[i];a.position.set(-22+((t*4+i*1.7)%44),5+.8*Math.sin(i+t),-22-Math.abs(i-4)*2.37);
   a.rotation.y=-1.17;wings[0].rotation.z=Math.sin(t*5+i)*.56;wings[1].rotation.z=-wings[0].rotation.z
  }
  const bob=wave(s.x,0,flow);
  boat.position.set(s.x,s.y+.37+bob,0);disc.position.set(s.x,bob+.034,0);
  h.rotation.z=-s.v*.029+(s.quiet?0:.045*Math.sin(3*t));h.rotation.x=s.quiet?0:s.vy*.024+.04*Math.sin(t*4.2);
  scarf.rotation.y=.18+.33*Math.sin(t*7);
  tanks.forEach((v,i)=>v.material=mat(i<s.oxygen?0x71fff0:0x153953,true));
  ribbons.forEach((v,i)=>{
   v.position.set(-1.17+Math.sin(t*5-i*.81)*i*.055+s.wind*.028*i,1.11+.05*i+.08*Math.cos(t*6-i*.53),1.13+i*.25);
   v.rotation.y=Math.sin(t*4-i*.81)*.37
  });
  balloon.visible=s.charge>.05||s.y>0;balloon.scale.setScalar(s.y>0?4.56:1+s.charge*3.65);
  wakeRing.visible=s.held;wakeRing.scale.setScalar(1.6+s.charge*.6);
  for(let i=0;i<112;i++){
   const u=(i/112+t*1.63)%1,sign=i%2?1:-1;
   let x=s.x+sign*(1+u*(1.2+Math.sin(i)*.8))-s.v*u*.17;
   stamp(spray,i,x,.12+.72*Math.sin(u*3.14)*(.45+Math.abs(Math.sin(i))),.25+u*4.8,(1-u)*.5,.16,(1-u)*.72)
  }
  spray.visible=s.y<.47;
  for(const a of instances)a.instanceMatrix.needsUpdate=true;
  cam.position.set(s.x*.74,6.95+(s.quiet?0:s.y*.3),10.7);cam.lookAt(s.x*.48,1.25,-10);
  r.render(world,cam)
 }
 return {draw,canvas,dispose(){instances.forEach(a=>a.dispose());tex.dispose();plane.dispose();sea.material.dispose();balloon.material.dispose();Object.values(geo).forEach(a=>a.dispose());mats.forEach(m=>m.dispose());r.dispose();canvas.remove()}}
}

function mountGale(T,root,cfg,notify,cabinet=false){
 const game=tide(cfg),{s,control,options}=game,stage=ocean(T,root,game);
 const bag=new AbortController(),held=new Set(),opt={signal:bag.signal};
 const hud=document.createElement('div'),panel=document.createElement('section');
 hud.style.cssText='position:absolute;inset:0;pointer-events:none;font:700 clamp(12px,1.4vw,20px) system-ui;color:#fffce8;display:grid;place-items:center';
 if(!cabinet)root.append(hud);
 let last=performance.now(),raf,signature='',audio,t=0,drag,actionId;
 const record='nexus-arcade:bubble-raft-assault:gale-run:v1';
 try{s.best=Math.max(0,Number(localStorage.getItem(record))||0)}catch{}
 const detail=()=>{
  switch(s.mode){
   case 'title':return 'Steer through green arches to refill air. Hold to inflate. Release over the gold trail to fly through high rings.';
   case 'rig':return s.choice?['Charge faster and earn 40 extra per jump','Fastest charge and 80 extra per jump'][s.ranks[1]]:['Resist crosswinds, widen your catch and add a shield','Widest catch and one shield every two sea gates'][s.ranks[0]];
   case 'pause':return cfg.realms[s.realm]+' • '+s.hits+' gates • '+s.score+' points';
   case 'settings':return 'Chimes signal gates and upgrades. Reduced motion steadies the camera.';
   case 'end':return s.score+' points • '+s.air+' sky • '+s.low+' sea • Best '+s.best+' • '+s.ranks.map((v,i)=>v?cfg.choices[i][v-1]:'').filter(Boolean).join(' + ');
  }
 };
 function cue(kind){
  if(kind==='end'){try{localStorage.setItem(record,String(s.best))}catch{}}
  if(!s.audio||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={start:[294,440,587],bank:[494,740],star:[659,988,1319],miss:[138,86],guard:[262,196],lift:[262,392,523],splash:[156],upgrade:[330,440,554,659],select:[415],end:[587,494,440,587]};
  for(const [i,hz] of (notes[kind]||[]).entries()){
   const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.075;
   o.type=['miss','splash'].includes(kind)?'triangle':'sine';o.frequency.setValueAtTime(hz,at);
   if(kind==='lift')o.frequency.exponentialRampToValueAtTime(hz*1.96,at+.18);
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.052,at+.012);v.gain.exponentialRampToValueAtTime(.0001,at+.51);
   o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.53)
  }
 }
 function input(k){control(k);paint()}
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 const box=(edge)=>{let el=document.createElement('div');el.style.cssText='position:absolute;'+edge+';background:#082740ee;border-radius:12px;padding:.54em 1em;max-width:93%;text-align:center;font-variant-numeric:tabular-nums';hud.append(el);return el};
 const score=box('top:2%'),banner=box('bottom:3%');
 const pause=document.createElement('button');
 pause.style.cssText='pointer-events:auto;position:absolute;top:2%;right:2%;cursor:pointer;color:#fff;background:#082740e0;border:1px solid #fff8;border-radius:11px;padding:.62em .84em;font:inherit';
 pause.textContent='Ⅱ';pause.setAttribute('aria-label','Pause');pause.onclick=()=>input('pause');hud.append(pause,panel);
 panel.style.cssText='pointer-events:auto;color:#fffdeb;background:linear-gradient(155deg,#143952fb,#061934fa);border:1px solid #87e1d2;box-shadow:0 14px 70px #04233c88;padding:clamp(12px,3vh,32px) clamp(18px,3.1vw,44px);border-radius:24px;width:min(420px,77%);text-align:left;max-height:71%;overflow:auto';
 function paint(){
  for(const kind of s.events.splice(0))cue(kind);
  const plays=s.mode==='run',rest=Math.ceil(120-s.rest),left=Math.ceil(300-s.t);
  const title={title:'Gale Run',rig:'Rig your raft',pause:'Intermission',settings:'Settings',end:s.score>=cfg.target?'Golden wake':'Landfall'}[s.mode];
  const isBreak=['pause','rig'].includes(s.mode)||s.mode==='settings'&&s.from==='pause';
  const line=isBreak?'Pause '+time(rest)+(rest<=10?' • resuming soon':''):s.score+' / '+cfg.target+'  ·  '+time(left)+'  ·  Air '+s.oxygen+'  ·  Guard '+s.shields;
  const next=game.row(s.nr),gap=next.z-s.dist;
  const wind=Math.abs(s.wind)<.55?'Calm':s.wind>0?'Wind →':'← Wind';
  const advice=s.held?(gap/s.speed<.85&&gap/s.speed>.22?'Release now':'Bubble '+Math.round(s.charge*100)+'%'):s.y>0?'Airborne':s.flash?s.note:!s.oxygen?'Green refills air':s.t<11?'Hold then release for gold':cfg.realms[s.realm];
  const hint=(s.t>=240?'DOUBLE  ·  ':'')+advice+'   /   '+wind+'   /   '+(next.treasure?'Bonus • ':'')+Math.ceil(gap)+' m';
  const menu=plays?null:{title,heading:title,detail:detail(),labels:options(),choice:s.choice};
  const sig=JSON.stringify([line,hint,menu]);if(signature===sig)return;signature=sig;
  notify(line,hint,menu);
  if(cabinet)return;
  score.textContent=line;pause.hidden=!plays;
  banner.textContent=plays?hint:matchMedia('(pointer:coarse)').matches?'Drag left side to steer • Hold right to inflate':'← → steer   /   Space to choose or inflate   /   P pause';
  banner.style.backgroundColor=s.hit?'#832c25':s.held?'#6f4400ed':'#082740ee';
  panel.hidden=plays;
  if(plays){panel.replaceChildren();return}
  const tag=document.createElement('small');tag.textContent='BUBBLE RAFT ASSAULT';tag.style.cssText='color:#79f6d5;font-size:.7em;letter-spacing:.21em';
  const h=document.createElement('h1');h.textContent=title;h.style.cssText='margin:.1em 0;font:italic 900 clamp(28px,5vw,67px)/1 system-ui;letter-spacing:-.06em;color:#fff1bc';
  const sub=document.createElement('p');sub.textContent=menu.detail;sub.style.cssText='font:500 .94em/1.42 system-ui;color:#d1ebf3;margin:.9em 0';
  panel.replaceChildren(tag,h,sub);
  menu.labels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.style.cssText='cursor:pointer;width:100%;padding:.63em;margin:.15em auto;display:block;font:700 .94em system-ui;border-radius:11px;border:0;'+(s.choice===i?'background:#ffc450;color:#122440':'background:#28536c;color:#ffffff');
   b.onclick=()=>{s.choice=i;input('go')};panel.append(b)
  })
 }
 const dirs={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,KeyW:-1,KeyS:1,ArrowUp:-1,ArrowDown:1};
 window.addEventListener('keydown',e=>{
  const k=e.code;if(!dirs[k]&&!['Space','Enter','KeyP','KeyR','Escape'].includes(k))return;
  if(k==='Escape')return;
  e.preventDefault();if(e.repeat)return;
  if(dirs[k]){if(s.mode==='run')held.add(k);else input(dirs[k]===1?'next':'prev')}
  else if(k==='KeyP'||cabinet&&k==='KeyR')input('pause');
  else if(k==='KeyR')input('restart');else input('go')
 },opt);
 window.addEventListener('keyup',e=>{held.delete(e.code);if(['Space','Enter'].includes(e.code))input('up')},opt);
 window.addEventListener('blur',()=>{held.clear();drag=null;if(s.mode==='run')input('pause')},opt);
 stage.canvas.onpointerdown=e=>{
  if(s.mode!=='run')return;
  const rect=stage.canvas.getBoundingClientRect();
  stage.canvas.setPointerCapture(e.pointerId);
  if(e.clientX>rect.left+.66*rect.width){actionId=e.pointerId;input('go')}
  else drag={id:e.pointerId,x:e.clientX,u:0}
 };
 stage.canvas.onpointermove=e=>{if(drag?.id===e.pointerId)drag.u=Math.min(1,Math.max(-1,(e.clientX-drag.x)/48))};
 stage.canvas.onpointercancel=stage.canvas.onpointerup=e=>{if(e.pointerId===drag?.id)drag=null;if(e.pointerId===actionId){actionId=null;input('up')}};
 function restart(){held.clear();drag=null;input('restart')}
 let beat=-1;
 function frame(now){
  let x=drag?.u||0;
  for(const k of held)if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k))x+=dirs[k];
  const dt=Math.max(0,(now-last)/1000);last=now;
  game.tick(dt,x);
  if(s.mode!=='run'){held.clear();drag=null}else{
   t+=dt;
   if(s.t>=240&&Math.floor(s.t/2)!==beat){beat=Math.floor(s.t/2);cue('select')}
  }
  paint();stage.draw(s.mode==='title'?now/1800:t);raf=requestAnimationFrame(frame)
 }
 frame(last);
 return {restart,dispose(){bag.abort();cancelAnimationFrame(raf);audio?.close();stage.dispose();hud.remove()}}
}

// Trusted host implementation for Bumble Beez v0.3.0. Payload supplies data only.
function isHoneyWaltz(scene){
 const c=scene.arcadeSession;
 if(scene.world?.id!=='bumble-beez'||c?.format!=='honey-waltz/1')return false;
 const expected={"forage.mjs":"6ca5af8e61bc7325d0e2fe37aa2094483b8b8029b32988459f5b59f1b8c70452","meadow.mjs":"42176207c7614b426c9ce7ac60eb07709f9436b443bc6b079d3bac0108626285","host.mjs":"bc2a468a270a9e66aa162780ece8b4a9608af200186f346d779f7244cae36ade","garden.json":"c968378403cd45c19890c24776e684d9c37024ad2ef481687a1d3787c7988083"};
 return Object.entries(expected).every(([file,h])=>c.sourceHashes?.[file]===h);
}
function forage(cfg){
 const s={mode:'title',choice:0,audio:true,events:[],best:0,quiet:false};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function menu(mode){s.mode=mode;s.choice=0;s.held=false;s.charge=0}
 function event(kind,label){s.events.push(kind);if(label){s.note=label;s.flash=1.1}}
 function init(){
  Object.assign(s,{x:0,z:0,vx:0,vz:0,dx:1,dz:0,t:0,rest:0,wall:0,score:0,bag:[],sunbag:[],trips:0,sets:0,lost:0,dashes:0,
    flash:0,boost:0,hit:0,ranks:[0,0],cool:0,events:[],burst:0,focus:0,clouds:[],
    flowers:cfg.flowers.map(([x,z,type])=>({x,z,type,rest:0}))});
  menu('run');event('start','Fly right to the gilded daisy')
 }
 init();menu('title');s.events.length=0;
 function options(){
  switch(s.mode){
   case 'title':return ['Play','Settings'];
   case 'settings':return [s.audio?'Mute sound':'Enable sound',s.quiet?'Full motion':'Reduce motion','Back'];
   case 'pause':return ['Resume','Settings','Restart','Exit to title'];
   case 'rig':return cfg.choices.map((b,i)=>b[s.ranks[i]]);
   case 'end':return ['Fly again','Exit to title'];
   default:return []
  }
 }
 function control(k){
  if(k==='pause'){
   if(s.mode==='pause')menu('run');else if(s.mode==='run')menu('pause');else if(s.mode==='settings')menu(s.from);
   return
  }
  if(k==='restart'){init();return}
  if(s.mode==='run'){
   if(k==='go'&&!s.cool){
    s.boost=.29;s.cool=3.4-s.ranks[1]*.9;s.dashes++;event('lift','Dash • Rainproof')
   }
   return
  }
  const n=options().length;
  if(k==='next'||k==='prev'){s.choice=(s.choice+(k==='next'?1:n-1))%n;event('select');return}
  if(k!=='go')return;
  let i=s.choice;
  if(s.mode==='settings'){
   if(i===0)s.audio=!s.audio;else if(i===1)s.quiet=!s.quiet;else menu(s.from);
   event('select');return
  }
  if(s.mode==='rig'){
   const ability=options()[i];s.ranks[i]++;
   menu('run');event('upgrade',ability);return
  }
  if(s.mode==='end'){if(i===0)init();else{init();menu('title')}return}
  if(i===1){s.from=s.mode;menu('settings')}
  else if(i===3){init();menu('title')}
  else if(i===2||s.mode==='title')init();else menu('run')
 }
 function capacity(){return 3+s.ranks[0]}
 function worth(){
  const count=s.bag.length;
  const kinds=new Set(s.bag).size;
  const bonus=kinds===3?220:kinds===1&&count>=3?340:0;
  const raw=count*60+count*count*14+bonus+80*s.focus;
  return {bonus,points:Math.round(raw*(s.ranks[0]===2?1.25:1))*(s.t>=240?2:1)}
 }
 function step(dt,x,z){
  s.t+=dt;
  for(const k of ['flash','hit','boost','cool','burst'])s[k]=Math.max(0,s[k]-dt);
  const len=Math.hypot(x,z);
  if(len>.03){s.dx=x/len;s.dz=z/len}
  const speed=s.boost?17:5.8+.8*s.ranks[1]-.17*s.bag.length;
  const a=1-Math.exp(-dt*(s.boost?35:14));
  s.vx+=(speed*(s.boost?s.dx:x/Math.max(1,len))-s.vx)*a;
  s.vz+=(speed*(s.boost?s.dz:z/Math.max(1,len))-s.vz)*a;
  s.x=clamp(s.x+dt*s.vx,-13,13);s.z=clamp(s.z+dt*s.vz,-6.2,6.2);
  const home=Math.hypot(s.x,s.z)<1.55;
  const sun=Math.floor(s.t/12)*7%12;
  for(const [i,f] of s.flowers.entries()){
   f.rest=Math.max(0,f.rest-dt);
   if(!f.rest&&s.bag.length<capacity()&&Math.hypot(s.x-f.x,s.z-f.z)<1.16+.08*s.ranks[0]){
    f.rest=9;s.bag.push(f.type);s.sunbag.push(i===sun);
    if(i===sun){s.focus++;if(s.ranks[1]===2)s.cool=0}
    event(i===sun?'star':'bank',(i===sun?'Sunlit ':'')+cfg.names[f.type]+(s.bag.length===capacity()?' • Fly home!':''))
   }
  }
  if(home&&s.bag.length){
   const {bonus,points}=worth();
   s.score+=points;s.trips++;s.burst=1;s.cool=0;
   if(bonus)s.sets++;
   s.bag=[];s.sunbag=[];s.focus=0;
   event('upgrade',(bonus===340?'Pure honey':bonus?'Bouquet':'Honey')+' +'+points);
   if(s.trips===3||s.trips===7)menu('rig')
  }
  const count=s.t<16?0:s.t<100?1:s.t<240?2:3;
  for(let i=0;i<count;i++){
   const q=s.t*(.19+.025*i)+i*2.09;
   const c=s.clouds[i]??={};
   c.x=10.6*Math.cos(q);c.z=4.7*Math.sin(q*(i===0?1:1.6));
   if(!home&&s.bag.length&&!s.boost&&!s.hit&&Math.hypot(s.x-c.x,s.z-c.z)<1.45){
    s.bag.pop();if(s.sunbag.pop())s.focus--;s.hit=1.8;s.lost++;
    event('miss','Rain washed off one • Dash through')
   }
  }
  if(s.t>=240&&s.t-dt<240)event('star','Golden hour • Double honey')
 }

 function tick(dt,x=0,z=0){
  if(!['run','pause','rig','settings'].includes(s.mode)||s.mode==='settings'&&s.from==='title')return;
  let rem=clamp(dt,0,420-s.wall);s.wall+=rem;
  while(rem>1e-7&&s.t<300-1e-7){
   if(s.mode!=='run'){
    const n=Math.min(rem,120-s.rest);s.rest+=n;rem-=n;
    if(s.rest>=120-1e-7){if(s.mode==='rig')control('go');else menu('run')}
    continue
   }
   const sub=Math.min(1/60,rem,300-s.t);
   step(sub,x,z);rem-=sub
  }
  if(s.t>=300-1e-7||s.wall>=420-1e-7){
   s.t=300;s.best=Math.max(s.score,s.best);menu('end');event('end')
  }
 }
 return {s,control,init,options,capacity,worth,tick,cfg}
}

function meadow(T,root,game){
 const {s,cfg}=game,scene=new T.Scene(),cam=new T.OrthographicCamera(-15,15,8.4375,-8.4375,.1,100);
 cam.position.set(0,25,15);cam.lookAt(0,0,0);
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),canvas=r.domElement;
 r.setSize(1280,720,false);canvas.style.cssText='width:100%;height:100%;object-fit:contain;display:block;background:#103339;touch-action:none';root.replaceChildren(canvas);
 scene.background=new T.Color(0x148a95);
 const key=new T.DirectionalLight(0xffe3a5,2.04);key.position.set(-7,11,3);
 const fill=new T.HemisphereLight(0xfff9df,0x79526c,2.1);scene.add(fill,key);
 const g={dot:new T.SphereGeometry(.5,12,9),gem:new T.IcosahedronGeometry(.5,0),pad:new T.CylinderGeometry(.5,.42,1,26),box:new T.BoxGeometry(),ring:new T.TorusGeometry(1,.034,6,48),hex:new T.CylinderGeometry(.5,.5,1,6),cone:new T.ConeGeometry(.5,1,9)};
 const materials=new Map(),tau=Math.PI*2;
 function group(parent=scene,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function put(p,k,c,x,y,z,w,h=w,d=w){
  if(!materials.has(c))materials.set(c,c[0]==='!'?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.77}));
  const o=new T.Mesh(g[k],materials.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
 }
 function ring(p,x,y,z,c,size){const o=put(p,'ring',c,x,y,z,size);o.rotation.x=Math.PI/2;return o}
 function pack(p){
  p.updateMatrixWorld(true);const m=new Map();
  p.traverse(o=>{if(o.isMesh){const id=o.geometry.uuid+o.material.uuid;if(!m.has(id))m.set(id,[]);m.get(id).push(o)}});
  const inv=p.matrixWorld.clone().invert();p.clear();
  for(const a of m.values()){
   const b=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);
   a.forEach((o,i)=>b.setMatrixAt(i,o.matrixWorld.clone().premultiply(inv)));p.add(b)
  }
 }
 let seed=416;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const shore=group(),shimmers=[];
 const water=new T.ShaderMaterial({
 uniforms:{time:{value:0},dusk:{value:0}},
 vertexShader:'varying vec2 p; void main(){p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:[
  'varying vec2 p;uniform float time;uniform float dusk;',
  'void main(){float t=time*.46;vec2 a=p*vec2(29.,39.);',
  'float u=sin(a.x*.68+a.y*.49+t)+cos(a.y*.39+t)+sin(a.x*.5-t);',
  'float l=sin(a.y*1.8+u+t*.6)+sin(a.x*.9-u*.56-t)+.6*cos(a.y*.7+a.x*.9-t);',
  'vec3 c=mix(vec3(.042,.36,.51),vec3(.105,.66,.67),smoothstep(-2.7,2.4,u));',
  'c+=vec3(.14,.25,.19)*smoothstep(1.68,2.75,l);',
  'c+=vec3(.3,.36,.25)*smoothstep(2.34,2.6,l);',
  'gl_FragColor=vec4(mix(c,c*vec3(.86,.62,.81)+vec3(.18,.015,.065),dusk),1.);}'
 ].join(' ')});
 const pond=new T.Mesh(new T.BoxGeometry(1,1,1),water);pond.scale.set(36,.1,27);pond.position.y=-.69;scene.add(pond);
 for(let i=0;i<80;i++){
  const x=32*rnd()-16,z=22*rnd()-11;
  put(shore,'dot',i%3?'#48c8ca':'#2294a7',x,-.606,z,.45+rnd()*1.55,.045,.08+rnd()*.21)
 }
 for(let i=0;i<24;i++)shimmers.push(put(scene,'gem','!#fff7cf',30*rnd()-15,-.57,20*rnd()-10,.12));
 function island(x,z,w,d){
  put(shore,'pad','#4dd5c3',x+.04,-.59,z+.13,w+.58,.14,d+.58);
  put(shore,'pad','#145e62',x+.08,-.51,z+.16,w+.4,.16,d+.4);
  put(shore,'pad','#805638',x,-.4,z,w,.54,d);
  put(shore,'pad','#86bc4b',x,-.135,z,w+.06,.33,d+.06);
  put(shore,'pad','#b4d657',x,.018,z,w*.81,.066,d*.81)
 }
 island(0,0,5.4,4.9);
 for(const f of s.flowers){
  island(f.x,f.z,3.84,3.5);
  for(let j=0;j<10;j++){
   const a=j*2.4,rho=1.19+rnd()*.48;
   const x=f.x+Math.cos(a)*rho,z=f.z+Math.sin(a)*rho*.91;
   put(shore,'cone',j%2?'#68a932':'#417e49',x,.17,z,.22,.35+.49*rnd(),.17).rotation.z=.48*Math.sin(a);
   if(j%3===0)put(shore,'dot',j%2?'#fffad5':'#ffb537',x,.33,z,.17)
  }
 }
 for(let i=0;i<70;i++){
  const x=30*rnd()-15,z=(6.6+rnd()*4)*(i%2?-1:1);
  const v=.8+rnd()*2.2;
  put(shore,'dot','#17665e',x,-.25,z,v,.4,v*.95);
  const o=put(shore,'dot',i%3?'#33905c':'#58aa46',x,-.13,z,v*.9,.35,v*.87);
  if(i%3===0)for(let j=0;j<5;j++)put(shore,'dot','#ffa098',x+.3*Math.cos(j*1.256),.13,z+.3*Math.sin(j*1.256),.41,.46,.41)
 }
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const x=(14.7+rnd())*side,z=i*1.55-8.5;
  put(shore,'pad','#2d6e58',x,.2,z,2,1.6,1.8);
  for(let j=0;j<8;j++)put(shore,'cone',j%2?'#7eb752':'#427d40',x+rnd()-.5,1.15,z+rnd()-.5,.45,1.6*rnd()+.4,.45).rotation.z=rnd()-.5
 }
 const home=group(shore);
 put(home,'pad','#74412b',0,.21,0,2.98,.4,2.59);
 for(let i=0;i<5;i++)put(home,'dot',i%2?'#ffb122':'#ffcd3e',0,.58+i*.37,0,2.62-.073*i*i,.86,2.32-.063*i*i);
 put(home,'dot','#593021',0,.98,1.01,.76,.92,.37);
 put(home,'box','#db8142',0,.66,1.36,1.13,.13,.61);
 for(let j=0;j<3;j++)put(home,'dot','#579c32',.28*(j-1),2.49,0,.43,.2,.8).rotation.y=j;
 pack(shore);
 const halo=ring(scene,0,.14,0,'!#fffda7',1.91);
 const colors=['#fff3be','#ff554a','#9c64ff'],petals=[9,5,6],sun=ring(scene,0,.37,0,'!#ffe567',1.45);
 const blooms=s.flowers.map(f=>{
  const k=f.type,obj=group(scene,f.x,.16,f.z);
  put(obj,'dot','#518139',.16,.11,-.16,2.39,.21,2.15);
  for(let j=0;j<5;j++){
   const a=tau/5*j;
   put(obj,'dot',j%2?'#61a843':'#457f40',Math.sin(a)*.85,.18,Math.cos(a)*.85,.48,.22,1.24).rotation.y=a
  }
  for(let i=0;i<petals[k];i++){
   const a=i*tau/petals[k];
   const p=put(obj,k===2?'gem':'dot',colors[k],.69*Math.sin(a),.52,.69*Math.cos(a),[.48,1.18,.96][k],k===1?.67:.38,1.31);
   p.rotation.order='YXZ';p.rotation.y=a;p.rotation.x=-.31
  }
  put(obj,'pad','#bc6421',0,.62,0,1.12,.36,1.12);
  put(obj,'dot','#ffc128',0,.8,0,.99,.47,.99);
  for(let i=0;i<6;i++)put(obj,'gem','!#ffee66',.31*Math.cos(i*1.047),1,.31*Math.sin(i*1.047),.14);
  pack(obj);return obj
 });
 const cells=Array.from({length:12},(_,i)=>{
  const a=i*tau/12;
  return put(scene,'hex','!#ffbd22',Math.sin(a)*2,.39,Math.cos(a)*1.87,.54,.31,.54)
 });
 const gold=put(scene,'gem','!#fff873',0,2,0,.55,.92,.55);
 const bee=group(),shadow=put(scene,'dot','#275c55',0,.14,0,1.25,.05,.84);
 const wings=[];
 for(let k=0;k<5;k++)put(bee,'dot',k%2?'#392332':'#ffb20e',0,0,.46-k*.24,.9-.042*(k-1.7)**2,.86-.04*(k-1.7)**2,.62);
 put(bee,'dot','#ffcf45',0,.045,.57,.98,.94,.89);
 for(const i of [-1,1]){
  put(bee,'dot','#291d32',.27*i,.17,.92,.16,.27,.16);
  put(bee,'dot','!#ffffff',.27*i,.225,.99,.055);
  put(bee,'dot','#42293d',.26*i,.6,.67,.057,.55,.057).rotation.z=-.43*i;
  put(bee,'dot','#573447',.37*i,.84,.67,.19);
  const w=group(bee,.17*i,.3,-.17);wings.push(w);
  put(w,'dot','#cdfffb',i*.52,0,-.13,1.23,.14,.65).rotation.y=i*.43;
  put(w,'dot','#9edbea',i*.32,0,-.49,.78,.13,.48).rotation.y=i*.54
 }
 const bag=Array.from({length:5},()=>put(scene,'hex','#ffe584',0,2,0,.43,.32,.43));
 const trail=Array.from({length:19},()=>put(scene,'gem','!#fff5a0',0,2,0,.14));
 const clouds=Array.from({length:3},()=>{
  const p=group();ring(p,0,.31,0,'!#9defff',1.43);
  for(let i=0;i<5;i++)put(p,'dot',i%2?'#425883':'#6681a6',.56*i-1.12,2.35+.45*Math.sin(i*.81),-.7,1.34,1.13,1.09);
  for(let i=0;i<10;i++)put(p,'box','!#acfcff',rnd()*2.4-1.2,1,rnd()*.77-.3,.038,.46,.038);
  return p
 });
 const sparks=Array.from({length:26},()=>put(scene,'gem','!#ffdf38',0,1,0,.19));
 let old=0;
 function draw(t){
  const v=s.quiet?0:t,dt=Math.max(0,Math.min(.1,t-old));old=t;
  const late=Math.max(0,Math.min(1,(s.t-195)/70));key.color.setRGB(1,.82-.34*late,.5-.24*late);fill.intensity=2.1-late*.57;
  key.position.x=-7+late*15;water.uniforms.time.value=v;water.uniforms.dusk.value=late;
  cells.forEach((o,i)=>o.visible=(i+1)*cfg.target<=12*s.score);
  for(let i=0;i<shimmers.length;i++)shimmers[i].scale.setScalar(.27*Math.max(.04,Math.sin(i*2+v*2)));
  const n=Math.floor(s.t/12)*7%12,focus=s.flowers[n];
  gold.position.set(focus.x,2.05+.19*Math.sin(v*4),focus.z);gold.rotation.y=v*2;gold.visible=sun.visible=!focus.rest;
  sun.position.set(focus.x,.3,focus.z);sun.scale.setScalar(1.5+.1*Math.cos(v*4));
  blooms.forEach((o,i)=>{const f=s.flowers[i];o.scale.setScalar(f.rest?.22+.32*(1-f.rest/9):1);o.rotation.y=.14*Math.sin(v+i)});
  halo.scale.setScalar(1.91+(s.bag.length?.18*Math.sin(v*7):0));
  bee.position.set(s.x,1.65+.11*Math.sin(v*5)+(s.boost?.7:0),s.z);
  if(s.mode==='title'){
   bee.position.set(8.95+Math.sin(v)*1.2,2.7+.36*Math.sin(v*2),Math.cos(v)*1.07);bee.scale.setScalar(2.15);shadow.visible=false
  }else{bee.scale.setScalar(1);shadow.visible=true}
  bee.rotation.y=s.mode==='title'?-.93+.21*Math.sin(v):Math.atan2(s.dx,s.dz);bee.rotation.x=.023*Math.hypot(s.vx,s.vz);bee.visible=!s.hit||s.quiet||Math.floor(t*9)%3!==0;
  wings[0].rotation.z=-.43-.46*Math.sin(v*42);wings[1].rotation.z=-wings[0].rotation.z;
  shadow.position.set(s.x,.135,s.z);
  bag.forEach((b,i)=>{b.visible=i<s.bag.length;if(!b.visible)return;
   b.material=materials.get(colors[s.bag[i]]);const a=t*2+i*tau/s.bag.length;
   b.position.set(s.x+Math.cos(a)*1.25,1.64,s.z+Math.sin(a)*1.25)
  });
  clouds.forEach((o,i)=>{const c=s.clouds[i];o.visible=!!c;if(c){o.position.set(c.x,0,c.z);for(let j=6;j<16;j++)o.children[j].position.y=2.35-((t*3.9+j*.79)%2.2)}});
  sparks.forEach((o,i)=>{o.visible=s.burst>0;if(!o.visible)return;const a=i*2.4,d=(1-s.burst)*(i%3+2);o.position.set(Math.cos(a)*d,2+Math.sin((1-s.burst)*3.14)*2,Math.sin(a)*d);o.scale.setScalar(.38*s.burst)});
  for(let i=trail.length-1;i>=0;i--){const o=trail[i],q=i?trail[i-1].position:bee.position;o.position.lerp(q,1-Math.exp(-dt*27));o.scale.setScalar((s.boost?.38:.15)*(1-i/20));o.visible=!s.quiet}
  r.render(scene,cam)
 }
 return {draw,canvas,dispose(){scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});for(const m of materials.values())m.dispose();for(const o of Object.values(g))o.dispose();water.dispose();pond.geometry.dispose();r.dispose();canvas.remove()}}
}

function mountHive(T,root,cfg,notify,cabinet=false){
 const game=forage(cfg),{s,control,options}=game,stage=meadow(T,root,game);
 const bag=new AbortController(),held=new Set(),opt={signal:bag.signal};
 const hud=document.createElement('div'),panel=document.createElement('section');
 hud.style.cssText='position:absolute;inset:0;pointer-events:none;font:700 clamp(12px,1.4vw,20px) system-ui;color:#fffce8;display:grid;place-items:center';
 if(!cabinet)root.append(hud);
 let last=performance.now(),raf,signature='',audio,t=0,drag,actionId;
 const record='nexus-arcade:bumble-beez:honey-waltz:v1';
 try{s.best=Math.max(0,Number(localStorage.getItem(record))||0)}catch{}
 const detail=()=>{
  switch(s.mode){
   case 'title':return 'Fly to blooms. Fly home with pollen. Match three of a kind or collect all three types. Dash through rain. Bank '+cfg.target+' in five minutes. Grow at 3 and 7 deliveries.';
   case 'rig':return s.choice?['Fly faster and dash more often','Fastest flight. Sunlit flowers refresh dash.'][s.ranks[1]]:['Carry four flowers and reach farther','Carry five. All deliveries earn 25% extra.'][s.ranks[0]];
   case 'pause':return time(Math.ceil(300-s.t))+' left • '+s.trips+' trips • '+s.score+' honey';
   case 'settings':return 'A soft chime signals pollen. A falling note means rain. Reduced motion softens wingbeats and hides trails.';
   case 'end':return s.score+' honey • '+s.trips+' trips • '+s.sets+' sets • Best '+s.best+' • '+s.ranks.map((v,i)=>v?cfg.choices[i][v-1]:'').filter(Boolean).join(' + ');
  }
 };
 function cue(kind){
  if(kind==='end'){try{localStorage.setItem(record,String(s.best))}catch{}}
  if(!s.audio||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={start:[294,440,587],bank:[494,740],star:[659,988,1319],miss:[138,86],guard:[262,196],lift:[262,392,523],splash:[156],upgrade:[330,440,554,659],select:[415],end:[587,494,440,587]};
  for(const [i,hz] of (notes[kind]||[]).entries()){
   const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.075;
   o.type=['miss','splash'].includes(kind)?'triangle':'sine';o.frequency.setValueAtTime(hz,at);
   if(kind==='lift')o.frequency.exponentialRampToValueAtTime(hz*1.96,at+.18);
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.052,at+.012);v.gain.exponentialRampToValueAtTime(.0001,at+.51);
   o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.53)
  }
 }
 function input(k){control(k);paint()}
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 const box=(edge)=>{let el=document.createElement('div');el.style.cssText='position:absolute;'+edge+';background:#193b3aee;border-radius:12px;padding:.54em 1em;max-width:93%;text-align:center;font-variant-numeric:tabular-nums';hud.append(el);return el};
 const score=box('top:2%'),banner=box('bottom:3%');
 const pause=document.createElement('button');
 pause.style.cssText='pointer-events:auto;position:absolute;top:2%;right:2%;cursor:pointer;color:#fff;background:#193b3ae0;border:1px solid #fff8;border-radius:11px;padding:.62em .84em;font:inherit';
 score.style.maxWidth='76%';score.style.fontSize='clamp(10px,1.38vw,20px)';pause.textContent='Ⅱ';pause.setAttribute('aria-label','Pause');pause.onclick=()=>input('pause');hud.append(pause,panel);
 panel.style.cssText='pointer-events:auto;color:#fffdeb;background:linear-gradient(155deg,#285344fb,#102630fa);border:1px solid #87e1d2;box-shadow:0 14px 70px #04233c88;padding:clamp(12px,3vh,32px) clamp(18px,3.1vw,44px);border-radius:24px;width:min(420px,77%);text-align:left;max-height:71%;overflow:auto';
 function paint(){
  for(const kind of s.events.splice(0))cue(kind);
  const plays=s.mode==='run',rest=Math.ceil(120-s.rest),left=Math.ceil(300-s.t);
  const title={title:'Honey Waltz',rig:'Grow your hive',pause:'Intermission',settings:'Settings',end:s.score>=48000?'Royal harvest':s.score>=38000?'Golden hive':s.score>=cfg.target?'Queen of the pond':'Nightfall'}[s.mode];
  const isBreak=['pause','rig'].includes(s.mode)||s.mode==='settings'&&s.from==='pause';
  const line=isBreak?'Pause '+time(rest)+(rest<=10?' • resuming soon':''):s.score+' / '+cfg.target+'  ·  '+time(left)+'  ·  Pollen '+s.bag.length+'/'+game.capacity()+'  ·  '+(s.cool?'Dash '+Math.ceil(s.cool):'Dash ready');
  const tip=s.bag.length===game.capacity()?'Full • Return to hive':s.bag.length?s.bag.map(k=>cfg.names[k]).join(' + '):s.t<13?'Fly to a flower and back':cfg.phase[Math.min(4,Math.floor(s.t/60))]+' • Dash through rain';
  const hint=(s.t>=240?'DOUBLE  ·  ':'')+(s.flash?s.note:tip)+(s.bag.length?'   /   Home +'+game.worth().points:'');
  const menu=plays?null:{title,heading:title,detail:detail(),labels:options(),choice:s.choice};
  const sig=JSON.stringify([line,hint,menu]);if(signature===sig)return;signature=sig;
  notify(line,hint,menu);
  if(cabinet)return;
  score.textContent=line;pause.hidden=!plays;
  banner.textContent=plays?hint:matchMedia('(pointer:coarse)').matches?'Drag left side to steer • Tap right to dash':'WASD fly   /   Space to choose or dash   /   P pause';
  banner.style.backgroundColor=s.hit?'#832c25':s.boost?'#6f4400ed':'#193b3aee';
  panel.hidden=plays;
  if(plays){panel.replaceChildren();return}
  const tag=document.createElement('small');tag.textContent='BUMBLE BEEZ';tag.style.cssText='color:#79f6d5;font-size:.7em;letter-spacing:.21em';
  const h=document.createElement('h1');h.textContent=title;h.style.cssText='margin:.1em 0;font:italic 900 clamp(28px,5vw,67px)/1 system-ui;letter-spacing:-.06em;color:#fff1bc';
  const sub=document.createElement('p');sub.textContent=menu.detail;sub.style.cssText='font:500 .94em/1.42 system-ui;color:#d1ebf3;margin:.9em 0';
  panel.replaceChildren(tag,h,sub);
  menu.labels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.style.cssText='cursor:pointer;width:100%;padding:.63em;margin:.15em auto;display:block;font:700 .94em system-ui;border-radius:11px;border:0;'+(s.choice===i?'background:#ffc450;color:#122440':'background:#336756;color:#ffffff');
   b.onclick=()=>{s.choice=i;input('go')};panel.append(b)
  })
 }
 const dirs={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,KeyW:-1,KeyS:1,ArrowUp:-1,ArrowDown:1};
 window.addEventListener('keydown',e=>{
  const k=e.code;if(!dirs[k]&&!['Space','Enter','KeyP','KeyR','Escape'].includes(k))return;
  if(k==='Escape')return;
  e.preventDefault();if(e.repeat)return;
  if(dirs[k]){if(s.mode==='run')held.add(k);else input(dirs[k]===1?'next':'prev')}
  else if(k==='KeyP'||cabinet&&k==='KeyR')input('pause');
  else if(k==='KeyR')input('restart');else input('go')
 },opt);
 window.addEventListener('keyup',e=>{held.delete(e.code);if(['Space','Enter'].includes(e.code))input('up')},opt);
 window.addEventListener('blur',()=>{held.clear();drag=null;if(s.mode==='run')input('pause')},opt);
 stage.canvas.onpointerdown=e=>{
  if(s.mode!=='run')return;
  const rect=stage.canvas.getBoundingClientRect();
  stage.canvas.setPointerCapture(e.pointerId);
  if(e.clientX>rect.left+.66*rect.width){actionId=e.pointerId;input('go')}
  else drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0}
 };
 stage.canvas.onpointermove=e=>{if(drag?.id===e.pointerId){drag.u=(e.clientX-drag.x)/42;drag.v=(e.clientY-drag.y)/42}};
 stage.canvas.onpointercancel=stage.canvas.onpointerup=e=>{if(e.pointerId===drag?.id)drag=null;if(e.pointerId===actionId){actionId=null;input('up')}};
 function restart(){held.clear();drag=null;input('restart')}
 let beat=-1;
 function frame(now){
  let x=drag?.u||0,z=drag?.v||0;
  for(const k of held)if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k))x+=dirs[k];else z+=dirs[k];
  const dt=Math.max(0,(now-last)/1000);last=now;
  game.tick(dt,x,z);
  if(s.mode!=='run'){held.clear();drag=null}else{
   t+=dt;
   const pulse=Math.floor(s.t*(s.t<240?2.08:2.55));
   if(s.audio&&audio&&beat!==pulse){
    beat=pulse;
    const base=[196,146.83,164.81,130.81,196,164.81,146.83,146.83][Math.floor(beat/6)%8];
    const k=beat%6,v=audio.createGain(),o=audio.createOscillator(),at=audio.currentTime;
    o.frequency.value=base*[1,3,2.5,1.5,2,3][k];o.type=k%3?'sine':'triangle';
    v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(k%3?.012:.022,at+.028);v.gain.exponentialRampToValueAtTime(.0001,at+.52);
    o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.55)
   }
  }
  paint();stage.draw(s.mode==='title'?now/1800:t);raf=requestAnimationFrame(frame)
 }
 frame(last);
 return {restart,dispose(){bag.abort();cancelAnimationFrame(raf);audio?.close();stage.dispose();hud.remove()}}
}

// Trusted host implementation for Chroma Break v0.2.0. Payload supplies data only.
function isPrismSpire(scene){
 const c=scene.arcadeSession;
 if(scene.world?.id!=='chroma-break'||c?.format!=='prism-spire/1')return false;
 const expected={"prism.mjs":"fe5b8f5e6e1d35a2ec921544ec90696b22edf2f96843734bd0b31eb6bf3a5785","spire.mjs":"d03354f4177c041a49c2af069e3b475fa5700099b7491596e509376e1eb3f05a","host.mjs":"3b486b6e14be26f33306d34ffa1603b97dad77f8b25ed15da5cb2e26b96d76f2","prism.json":"4fb3babfc8789c5e2c95a1031af212e8ca71d4dea3146e4d4e46a3e214f10821"};
 return Object.entries(expected).every(([file,h])=>c.sourceHashes?.[file]===h);
}
function prism(cfg){
 const s={mode:'title',choice:0,audio:true,events:[],best:0,quiet:false};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function menu(mode){s.mode=mode;s.choice=0;s.held=false;s.charge=0}
 function event(kind,label){s.events.push(kind);if(label){s.note=label;s.flash=1.1}}
 function rand(n){
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;
  return Math.floor(n*s.seed/4294967296)
 }
 const wrap=i=>(i+12)%12;
 function init(){
  Object.assign(s,{seed:471,t:0,rest:0,wall:0,score:0,events:[],flash:0,lane:0,turn:0,power:0,chain:0,streak:0,heat:14,
   rows:0,tiles:0,miss:0,caught:0,waves:0,breaks:0,drops:[],pops:[],ball:null,swapped:false,over:false,ranks:[0,0],hit:0,
   curr:0,next:1,peak:0,grid:cfg.first.map(v=>Array.from(v,Number))});
  menu('run');event('start','Space • complete the rose trio')
 }
 init();menu('title');s.events=[];
 function steer(d){
  s.turn+=d;s.lane=wrap(s.lane+d);event('select')
 }
 // A connected component may straddle lane eleven and lane zero.
 function group(x,y,grid=s.grid){
  const c=grid[x][y];if(c==null)return [];
  let a=[[x,y]],seen=new Set([x+12*y]);
  for(let i=0;i<a.length;i++){
   const [p,q]=a[i];
   for(const [u,v] of [[wrap(p-1),q],[wrap(p+1),q],[p,q-1],[p,q+1]]){
    const k=u+v*12;
    if(v>=0&&grid[u][v]===c&&!seen.has(k)){seen.add(k);a.push([u,v])}
   }
  }
  return a
 }
 function predict(x,c){
  const g=s.grid.map(a=>a.slice());g[x].push(c);return group(x,g[x].length-1,g)
 }
 function reward(cells,depth){
  const value=Math.round(cells.length*100*(1+.1*(s.chain-1)+.5*depth)*(s.t>=240?2:1));
  s.tiles+=cells.length;s.score+=value;s.power=Math.min(12,s.power+Math.min(4,cells.length-1));
  for(const [x,y] of cells){s.pops.push({x,y,c:s.grid[x][y],life:.59});s.grid[x][y]=-1}
  for(let x=0;x<12;x++)s.grid[x]=s.grid[x].filter(v=>v>=0);
  if(cells.length>=4||depth>0){
   const x= cells[(cells.length/2)|0][0];
   s.drops.push({x,life:2.35,span:2.35})
  }
  return value
 }
 function refill(){
  for(const a of s.grid)a.unshift(rand(4));s.rows++;
 }
 function recover(){
  if(s.grid.some(a=>a.length>cfg.depth)){
   s.breaks++;s.hit=.7;s.chain=0;s.over=false;s.power=Math.max(0,s.power-3);
   for(const a of s.grid)if(a.length>4)a.splice(4);
   s.score=Math.max(0,s.score-950);event('miss','Overflow • shield reset −950')
  }
 }
 function settle(){
  const {x,c,wild}=s.ball;s.ball=null;
  const col=s.grid[x];col.push(c);
  let cells=group(x,col.length-1),total=0;
  if(wild)cells=col.map((v,y)=>[x,y]);
  if(cells.length>=3||wild){
   s.chain=Math.min(s.chain+1,5+s.ranks[0]*2);s.peak=Math.max(s.chain,s.peak);s.streak=6+s.ranks[0]*2;
   total=reward(cells,0);
   let combos=0,shifted=cells.slice();
   // Pull loose cells upward, then resolve any newly aligned sets.
   for(let depth=1;depth<12&&!wild;depth++){
    let found=[];
    for(const [i,start] of shifted){
     for(let j=start;j<s.grid[i].length;j++){
      const f=group(i,j);if(f.length>=3){found=f;break}
     }
     if(found.length)break
    }
    if(!found.length)break;
    shifted=shifted.concat(found);
    total+=reward(found,depth);combos++
   }
   s.waves+=combos;
   event(combos?'star':'bank',(wild?'Purge':combos?'Cascade ×'+(combos+1):'Clear '+cells.length)+'  +'+total);
  }else{
   s.miss++;s.chain=0;event('splash','Linked • add another '+cfg.names[c])
  }
  if(s.grid.reduce((n,a)=>n+a.length,0)<16){refill();refill();s.heat=Math.max(6,s.heat)}
  recover();
  if(s.tiles>=(s.ranks[0]+s.ranks[1]===0?34:100)&&s.ranks[0]+s.ranks[1]<2)menu('rig')
 }
 function launch(){
  if(s.ball)return;
  const x=s.lane;
  s.ball={x,c:s.curr,t:0,span:.33+.035*(8-s.grid[x].length),wild:s.over};
  if(s.over){s.power=0;s.over=false}
  s.curr=s.next;s.next=rand(4);s.swapped=false;event('lift')
 }
 function step(dt){
  s.t+=dt;
  for(const key of ['flash','hit','streak'])s[key]=Math.max(0,s[key]-dt);
  if(!s.streak)s.chain=0;
  for(const p of s.pops)p.life-=dt;s.pops=s.pops.filter(p=>p.life>0);
  for(const d of s.drops){
   d.life-=dt;
   if(d.life<=0){
    const delta=Math.abs(d.x-s.lane);
    if(Math.min(delta,12-delta)<=(s.ranks[1]?1:0)){
     s.caught++;s.score+=s.ranks[0]===2?600:300;s.power=Math.min(12,s.power+3);s.heat=Math.min(s.t>=240?8:16,s.heat+(s.ranks[1]===2?3:.7));event('guard','Caught • extra charge')
    }
   }
  }
  s.drops=s.drops.filter(d=>d.life>0);
  if(s.ball){s.ball.t+=dt;if(s.ball.t>=s.ball.span)settle()}
  s.heat-=dt;
  if(s.heat<=0&&!s.ball){
   refill();s.heat=14-Math.min(4,Math.floor(s.t/60))*1.75;event('select','New ring');recover()
  }
  if(s.t>=240&&s.t-dt<240){event('star','Whiteout • double points');s.heat=Math.min(7,s.heat)}
 }

 function options(){
  switch(s.mode){
   case 'title':return ['Play','Settings'];
   case 'settings':return [s.audio?'Mute sound':'Enable sound',s.quiet?'Full motion':'Reduce motion','Back'];
   case 'pause':return ['Resume','Settings','Restart','Exit to title'];
   case 'rig':return cfg.choices.map((b,i)=>b[s.ranks[i]]);
   case 'end':return ['Play again','Exit to title'];
   default:return []
  }
 }
 function control(k){
  if(k==='pause'){
   if(s.mode==='pause')menu('run');else if(s.mode==='run')menu('pause');else if(s.mode==='settings')menu(s.from);
   return
  }
  if(k==='restart'){init();return}
  if(s.mode==='run'){
   if(k==='left'||k==='right')steer(k==='left'?-1:1);
   if(k==='go')launch();
   if(k==='swap'&&!s.swapped){[s.curr,s.next]=[s.next,s.curr];s.swapped=true;event('select','Colors swapped')}
   if(k==='purge'){
    if(s.power===12){s.over=!s.over;event('star',s.over?'Purge armed':'Purge saved')}
    else event('select','Purge • '+s.power+' of 12')
   }
   return
  }
  const n=options().length;
  if(k==='next'||k==='prev'){s.choice=(s.choice+(k==='next'?1:n-1))%n;event('select');return}
  if(k!=='go')return;
  let i=s.choice;
  if(s.mode==='settings'){
   if(i===0)s.audio=!s.audio;else if(i===1)s.quiet=!s.quiet;else menu(s.from);
   event('select');return
  }
  if(s.mode==='rig'){
   const ability=options()[i];s.ranks[i]++;
   menu('run');event('upgrade',ability);return
  }
  if(s.mode==='end'){if(i===0)init();else{init();menu('title')}return}
  if(i===1){s.from=s.mode;menu('settings')}
  else if(i===3){init();menu('title')}
  else if(i===2||s.mode==='title')init();else menu('run')
 }
 function tick(dt){
  if(!['run','pause','rig','settings'].includes(s.mode)||s.mode==='settings'&&s.from==='title')return;
  let rem=clamp(dt,0,420-s.wall);s.wall+=rem;
  while(rem>1e-7&&s.t<300-1e-7){
   if(s.mode!=='run'){
    const n=Math.min(rem,120-s.rest);s.rest+=n;rem-=n;
    if(s.rest>=120-1e-7){if(s.mode==='rig')control('go');else menu('run')}
    continue
   }
   const sub=Math.min(1/60,rem,300-s.t);
   step(sub);rem-=sub
  }
  if(s.t>=300-1e-7||s.wall>=420-1e-7){
   s.t=300;s.best=Math.max(s.score,s.best);menu('end');event('end')
  }
 }
 return {s,control,init,options,predict,group,tick,cfg}
}

function spire(T,root,game){
 const {s,cfg}=game;
 const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 ren.setSize(1280,720,false);ren.autoClear=false;
 const canvas=ren.domElement;canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain;touch-action:none;background:#080a1f';root.replaceChildren(canvas);
 const world=new T.Scene(),cam=new T.PerspectiveCamera(34,16/9,.1,170);
 cam.position.set(0,2.9,23);cam.lookAt(0,.12,0);
 const pi=Math.PI,arc=pi/6;
 const geo={tube:new T.CylinderGeometry(1,1,1,48),box:new T.BoxGeometry(),ring:new T.TorusGeometry(1,.029,6,72),orb:new T.SphereGeometry(.5,16,10),crystal:new T.OctahedronGeometry(.5),plane:new T.PlaneGeometry()};
 const mats=new Map(),textures=[];
 function group(p=world,x=0,y=0,z=0){const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 function part(p,k,m,x,y,z,w,h=w,d=w){
  if(typeof m==='string'){
   if(!mats.has(m))mats.set(m,m[0]==='!'?new T.MeshBasicMaterial({color:m.slice(1)}):new T.MeshStandardMaterial({color:m,roughness:.29,metalness:.42}));
   m=mats.get(m)
  }
  const o=new T.Mesh(geo[k],m);p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o
 }
 function tex(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;const a=c.getContext('2d');
  paint?.(a);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;textures.push(map);return map
 }
 function skin(map,alpha=false){
  const m=new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha});mats.set(map,m);return m
 }
 let seed=246;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sky=tex(1920,1080,a=>{
  const grad=a.createLinearGradient(0,0,0,1080);
  for(const [off,c] of [[0,'#080921'],[.32,'#281655'],[.6,'#ae4488'],[.76,'#ff906f'],[1,'#211246']])grad.addColorStop(off,c);
  a.fillStyle=grad;a.fillRect(0,0,1920,1080);
  for(let i=0;i<710;i++){a.globalAlpha=rand();a.fillStyle='#fff';a.fillRect(rand()*1920,rand()*570,1.6,1.6)}
  a.globalAlpha=1;
  const light=a.createRadialGradient(1510,372,40,1510,372,340);
  light.addColorStop(0,'#ff708f');light.addColorStop(1,'#fb367000');a.fillStyle=light;a.fillRect(1100,0,820,745);
  for(let y=-158;y<=158;y+=7){
   const w=Math.sqrt(158**2-y**2);a.fillStyle=y<-26?'#fff4c4':y<42?'#ffc680':'#ff8183';a.fillRect(1510-w,375+y,w*2,y<0?8:4)
  }
  for(let i=0;i<4;i++)for(let x=-50;x<1920;){
   const w=12+rand()*65,y=425+i*115+rand()*186,h=1080-y;
   a.fillStyle=['#6b3474','#3d286e','#201e53','#0f1035'][i];a.fillRect(x,y,w,h);
   a.fillRect(x+w*.4,y-15,w*.26,16);
   if(rand()<.5){a.fillRect(x+w*.5,y-70,2,62);a.fillStyle='#ff7fbc';a.fillRect(x+w*.5-1,y-71,4,4)}
   for(let k=6;k<w-4;k+=8)for(let b=12;b<h;b+=10)if(rand()<.15){a.fillStyle=rand()<.5?'#ef79986b':'#6ef4ff70';a.fillRect(x+k,y+b,4,3)}
   x+=w+rand()*14
  }
 });
 world.background=sky;
 world.add(new T.HemisphereLight(0xffe6ff,0x8daaff,1.65));
 for(const [x,y,z,c] of [[5,6,6,0xffcab8],[-3,2,5,0x82edff],[-1,0,-6,0xff56df]]){
  const l=new T.DirectionalLight(c,2.6);l.position.set(x,y,z);world.add(l)
 }
 const city=group();
 for(let i=0;i<42;i++){
  const x=(i%2?1:-1)*(5+rand()*20),z=-3-rand()*16,y=-8+rand()*8;
  const w=.85+rand()*1.7;
  part(city,'box','#111336',x,y-8,z,w,16,w);
  part(city,'box',i%3?'!#6d64e9':'!#f35da4',x,y,z,w+.02,.08,w+.02);
  for(let j=0;j<12;j++)if(rand()<.59)part(city,'box',j%2?'!#5e74a9':'!#703c91',x,y-.4-j*.42,z+w*.505,w*.77,.11,.035)
 }
 function pack(p){
  const map=new Map();p.updateMatrixWorld(true);
  p.traverse(o=>{if(!o.isMesh)return;const id=o.material.uuid+o.geometry.uuid;if(!map.has(id))map.set(id,[]);map.get(id).push(o)});
  const inv=p.matrixWorld.clone().invert();p.clear();
  for(const list of map.values()){
   const b=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
   list.forEach((o,i)=>b.setMatrixAt(i,o.matrixWorld.clone().premultiply(inv)));p.add(b)
  }
 }
 pack(city);
 function hoop(p,y,r,c){const o=part(p,'ring',c,0,y,0,r);o.rotation.x=pi/2;return o}
 const chassis=group();
 part(chassis,'tube','#10152c',0,1.4,0,2.69,7.7,2.69);
 for(let i=0;i<12;i++){
  const lane=group(chassis);lane.rotation.y=i*arc;
  part(lane,'box','#1a2543',0,1.38,2.68,1.35,7.92,.14);
  part(lane,'box','!#474978',.664,1.38,2.75,.022,7.95,.05);
  for(let j=0;j<8;j++)part(lane,'box','!#3e4567',0,4.48-j*.97,2.77,.09,.09,.02).rotation.z=.785
 }
 for(const y of [5.22,-2.96,-5.22]){
  part(chassis,'tube','#3b445f',0,y,0,3.47,.31,3.47);
  part(chassis,'tube','#161b31',0,y-.2,0,3.36,.18,3.36);
  hoop(chassis,y-.08,3.5,y===-2.96?'!#ff496f':'!#76fcff');
  hoop(chassis,y+.15,3.47,'!#975cff');
  for(let i=0;i<36;i++){
   const a=tau(i/36);
   part(chassis,'box','!#ffe3c0',Math.sin(a)*3.485,y+.017,Math.cos(a)*3.485,.14,.052,.04).rotation.y=a
  }
 }
 function tau(v){return v*2*pi}
 for(let j=0;j<14;j++)part(chassis,'tube',j%2?'#263855':'#595177',0,-3.3-j*.124,0,1.44,.11,1.44);
 for(let i=0;i<8;i++)hoop(chassis,4.95-i*.97,2.83,'!#425582');
 pack(chassis);
 const tint=cfg.palette;
 function glyph(a,x,y,k,size,c){
  a.fillStyle=c;a.textAlign='center';a.textBaseline='middle';a.font='900 '+size+'px Arial';a.fillText(cfg.symbols[k],x,y)
 }
 const lenses=tint.map((c,k)=>skin(tex(256,144,a=>{
  const grad=a.createLinearGradient(0,0,0,144);
  grad.addColorStop(0,'#ffffff');grad.addColorStop(.09,c);grad.addColorStop(.5,c);grad.addColorStop(1,'#101232');
  a.fillStyle='#0b0d28';a.fillRect(0,0,256,144);
  a.fillStyle=grad;a.beginPath();a.roundRect(3,3,250,138,24);a.fill();
  a.fillStyle='#15112855';a.beginPath();a.roundRect(13,13,230,118,16);a.fill();
  a.fillStyle=c;a.beginPath();a.roundRect(16,16,224,112,15);a.fill();
  a.fillStyle='#ffffff50';a.beginPath();a.moveTo(20,21);a.lineTo(168,21);a.lineTo(119,55);a.lineTo(20,73);a.closePath();a.fill();
  glyph(a,128,77,k,88,'#18162c');
  for(const x of [35,221]){a.fillStyle='#ffffffca';a.fillRect(x,63,3,19)}
 })));
 function jewel(p){
  const o=group(p);
  part(o,'box','#323d63',0,0,0,1.53,.927,.42);
  part(o,'plane',lenses[0],0,0,.214,1.535,.924,1);
  return o
 }
 const drum=group();
 const slots=Array.from({length:12},(_,x)=>{
  const col=group(drum);col.rotation.y=x*arc;
  return Array.from({length:9},(_,y)=>{const o=jewel(col);o.position.set(0,4.48-.97*y,3.045);return o})
 });
 // Shared transparent overlays keep the jewel faces and their symbols intact.
 const rim=skin(tex(320,192,a=>{
  a.shadowColor='#72fffc';a.shadowBlur=16;
  a.strokeStyle='#edffff';a.lineWidth=7;
  a.beginPath();a.roundRect(23,15,274,162,24);a.stroke();a.stroke()
 }),true);
 const ghosts=tint.map((c,k)=>skin(tex(256,144,a=>{
  a.beginPath();a.roundRect(7,7,242,130,21);
  a.fillStyle=c+'70';a.fill();
  a.strokeStyle=c;a.lineWidth=6;a.setLineDash([17,10]);a.stroke();
  glyph(a,128,77,k,83,'#ffffff')
 }),true));
 const outlines=slots.map(col=>col.map(o=>part(o,'plane',rim,0,0,.232,1.78,1.08,1)));
 const guide=group(drum),cursor=jewel(world);
 const landing=part(guide,'plane',ghosts[0],0,0,3.36,1.535,.924,1);
 const landingRim=part(guide,'plane',rim,0,0,3.38,1.78,1.08,1);
 landingRim.renderOrder=1;
 cursor.position.set(0,-4.04,3.12);
 const launchPad=group();
 part(launchPad,'box','#192448',0,-4.73,3,2.28,.25,1.11);
 part(launchPad,'box','!#eafbff',0,-4.58,3.48,2.14,.085,.1);
 for(const i of [-1,1]){
  part(launchPad,'box','#926ba3',i*1.06,-4.19,3,.25,.86,.91).rotation.z=-i*.3;
  part(guide,'box','!#93ffff',i*.845,0,3.49,.028,.94,.04)
 }
 const trail=Array.from({length:15},(_,j)=>part(guide,'box','!#faf6ff',0,-.6-.42*j,3.47,.055,.15,.02));
 const ball=jewel(drum),orbs=Array.from({length:10},()=>part(drum,'crystal','!#fff5c8',0,0,0,.62,.9,.62));
 const sparks=Array.from({length:130},(_,i)=>part(drum,'crystal','!'+tint[i%4],0,0,0,.22));
 const halo=hoop(world,-2.96,3.555,'!#ff3169');
 const ortho=new T.OrthographicCamera(-640,640,360,-360,.01,8);ortho.position.z=1;
 const layer=new T.Scene(),map=tex(1280,720),a=map.image.getContext('2d');
 map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 part(layer,'plane',skin(map,true),0,0,0,1280,720,1);
 function box(x,y,w,h,c,r=13){
  a.fillStyle=c;a.beginPath();a.roundRect(x,y,w,h,r);a.fill()
 }
 function text(x,y,v,size,c='#f1f7ff',spacing=1){
  a.textAlign='left';a.textBaseline='middle';a.fillStyle=c;a.font='800 '+size+'px system-ui';a.letterSpacing=spacing+'px';a.fillText(v,x,y);a.letterSpacing='0px'
 }
 let last='',angle=0,old=0;
 function draw(t){
  const run=s.mode==='run',dt=Math.max(0,Math.min(.12,t-old));old=t;
  angle=s.mode==='title'&&!s.quiet?t*.64:s.quiet||Math.abs(angle+s.turn*arc)>7?-s.turn*arc:angle+(-s.turn*arc-angle)*(1-Math.exp(-dt*21));
  drum.rotation.y=chassis.rotation.y=angle;
  const len=s.grid[s.lane].length;
  const aiming=run&&!s.ball;
  const predicted=game.predict(s.lane,s.curr),hint=predicted.length;
  const clearing=aiming&&(s.over||hint>=3);
  const marked=new Set();
  if(clearing){
   if(s.over){
    for(let y=0;y<=len;y++)marked.add(s.lane+12*y)
   }else for(const [x,y] of predicted)marked.add(x+12*y)
  }
  rim.opacity=s.quiet?1:.91+.09*Math.cos(t*5);
  slots.forEach((col,x)=>col.forEach((o,y)=>{
   const c=s.grid[x][y];o.visible=c!=null;
   outlines[x][y].visible=o.visible&&marked.has(x+12*y);
   if(o.visible){o.children[1].material=lenses[c];o.position.z=x===s.lane&&run?3.145:3.045}
  }));
  guide.visible=aiming;guide.rotation.y=s.lane*arc;guide.position.y=4.48-.97*len;
  landing.material=ghosts[s.curr];landingRim.visible=clearing;
  trail.forEach(o=>{o.visible=o.position.y+guide.position.y> -3.38});
  halo.visible=s.hit>0||s.heat<2.5&&Math.cos(t*10)>.1;
  cursor.children[1].material=lenses[s.curr];cursor.visible=!s.ball;cursor.position.y=-4.026+(s.quiet?0:.06*Math.sin(t*4));
  ball.visible=!!s.ball;
  if(s.ball){
   const b=s.ball,y=4.48-.97*s.grid[b.x].length;
   ball.rotation.y=arc*b.x;ball.position.set(3.21*Math.sin(b.x*arc),-4.03+(y+4.03)*b.t/b.span,3.21*Math.cos(b.x*arc));
   ball.children[1].material=lenses[b.c]
  }
  orbs.forEach((o,i)=>{
   const d=s.drops[i];o.visible=!!d;
   if(!d)return;
   const u=d.x*arc;o.position.set(3.84*Math.sin(u),-4.2+7.2*d.life/d.span,3.84*Math.cos(u));o.rotation.y=t*7
  });
  sparks.forEach((o,i)=>{
   const p=s.pops[Math.floor(i/4)];o.visible=!!p;if(!p)return;
   const k=i%4,l=1-p.life/.59,u=p.x*arc+.29*l*Math.sin(i*17),d=3.39+l*(s.quiet?.34:1.52);
   o.position.set(Math.sin(u)*d,4.48-.97*p.y+l*(k-1)*1.5-l*l*1.9,Math.cos(u)*d);
   o.material=mats.get('!'+tint[p.c]);o.scale.setScalar(.43*(1-l));o.rotation.z=l*4+i
  });
  const stamp=[s.mode,aiming,s.turn,s.curr,s.next,s.over,s.score,s.power,s.grid.map(c=>c.join('')).join('.'),s.chain,Math.ceil(s.heat),s.hit>0,s.drops.map(d=>d.x+'-'+Math.floor(d.life*7))].join('/');
  if(last!==stamp){
   last=stamp;a.clearRect(0,0,1280,720);
   if(run){
    box(48,135,300,407,'#0d102bec',23);box(48,135,7,407,'#45dce9',6);
    text(82,177,'RING VIEW',19,'#a3f9ff',4);
    text(82,211,'All 12 lanes',25);
    for(let x=0;x<12;x++)for(let j=0;j<8;j++){
     const c=s.grid[x][j],px=80+20*x,py=249+j*23;
     box(px,py,17,19,c==null?'#292e51':tint[c],4);
     if(c!=null)glyph(a,px+8.5,py+10,c,13,'#101225')
     if(marked.has(x+12*j)){
      a.strokeStyle='#dbffff';a.lineWidth=2;a.strokeRect(px+1,py+1,15,17);
      if(c==null)glyph(a,px+8.5,py+10,s.curr,13,tint[s.curr])
     }
    }
    a.lineWidth=2;a.strokeStyle='#fff';a.strokeRect(79+20*s.lane,244,19,189);
    for(const d of s.drops)glyph(a,88+20*d.x,255+172*(1-d.life/d.span),0,21,'#fff');
    text(81,462,'LANE  '+String(1+s.lane).padStart(2,'0'),18,'#fefbce',2);
    text(81,504,'Next ring   '+Math.ceil(s.heat)+'s',23,s.heat<3?'#ff8696':'#ddf1ff');
    box(935,135,296,407,'#0d102bec',23);box(1224,135,7,407,'#ff699e',6);
    text(968,178,'PRISM  /  '+(s.chain||0)+'×',19,'#ffa2c9',3);
    for(let i=0;i<2;i++){
     const c=i?s.next:s.curr,x=968+122*i;
     text(x,224,i?'HOLD':'NOW',17,'#bdc8eb',2);
     box(x,246,106,72,tint[c]);glyph(a,x+53,282,c,49,'#1a1632')
    }
    text(968,354,s.over?'PURGE ARMED':hint>=3?'Match  '+hint:'Link  '+hint,25,hint>=3?'#54faff':'#fff');
    text(968,399,'CHARGE   '+s.power+'/12',16,'#e1dffd',2);
    for(let i=0;i<12;i++)box(968+i*19,424,15,21,i<s.power?'#fed375':'#37345b',4);
    text(968,489,s.power===12?'↓  Arm purge':'↑  Swap colors',20,s.power===12?'#ffdb83':'#abfbfc');
    if(s.hit)box(0,0,1280,720,'#ff205739',0)
   }
   map.needsUpdate=true
  }
  ren.clear();ren.render(world,cam);ren.clearDepth();ren.render(layer,ortho)
 }
 return {canvas,draw,dispose(){for(const m of mats.values())m.dispose();for(const g of Object.values(geo))g.dispose();for(const t of textures)t.dispose();city.traverse(o=>o.isInstancedMesh&&o.dispose());chassis.traverse(o=>o.isInstancedMesh&&o.dispose());ren.dispose();canvas.remove()}}
}

function mountPrism(T,root,cfg,notify,cabinet=false){
 const game=prism(cfg),{s,control,options}=game,stage=spire(T,root,game);
 const bag=new AbortController(),held=new Set(),opt={signal:bag.signal};
 const hud=document.createElement('div'),panel=document.createElement('section');
 hud.style.cssText='position:absolute;inset:0;pointer-events:none;font:700 clamp(12px,1.4vw,20px) system-ui;color:#fffce8;display:grid;place-items:center';
 if(!cabinet)root.append(hud);
 let last=performance.now(),raf,signature='',audio,t=0,drag,actionId;
 const record='nexus-arcade:chroma-break:prism-spire:v1';
 try{s.best=Math.max(0,Number(localStorage.getItem(record))||0)}catch{}
 const detail=()=>{
  switch(s.mode){
   case 'title':return 'Turn the spire and launch into the center lane. Connect three matching symbols to clear them. Catch falling diamonds for charge. Reach '+cfg.target+' in five minutes.';
   case 'rig':return s.choice?['Catch diamonds one lane to either side','Catches delay new rings for three seconds'][s.ranks[1]]:['Longer streaks with higher bonuses','Max chain of nine. Double catch points.'][s.ranks[0]];
   case 'pause':return time(Math.ceil(300-s.t))+' left • '+s.tiles+' cleared • '+s.score+' points';
   case 'settings':return 'Symbols distinguish colors. Reduce motion for instant turns and shorter trails.';
   case 'end':return [s.score+' points',s.tiles+' cleared',s.waves+' cascades','Best '+s.best,...s.ranks.map((v,i)=>v?cfg.choices[i][v-1]:'')].filter(Boolean).join(' • ');
  }
 };
 function cue(kind){
  if(kind==='end'){try{localStorage.setItem(record,String(s.best))}catch{}}
  if(!s.audio||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={start:[220,330,440,554],bank:[330,494,659],star:[659,988,1319],miss:[138,86],guard:[262,196],lift:[262,392,523],splash:[156],upgrade:[330,440,554,659],select:[415],end:[440,554,659,880]};
  for(const [i,hz] of (notes[kind]||[]).entries()){
   const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.075;
   o.type=['miss','splash'].includes(kind)?'triangle':'sine';o.frequency.setValueAtTime(hz,at);
   if(kind==='lift')o.frequency.exponentialRampToValueAtTime(hz*1.96,at+.18);
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.052,at+.012);v.gain.exponentialRampToValueAtTime(.0001,at+.51);
   o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.53)
  }
 }
 function input(k){control(k);paint()}
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 const box=(edge)=>{let el=document.createElement('div');el.style.cssText='position:absolute;'+edge+';background:#141331ee;border-radius:12px;padding:.54em 1em;max-width:93%;text-align:center;font-variant-numeric:tabular-nums';hud.append(el);return el};
 const score=box('top:2%'),banner=box('bottom:3%');
 const pause=document.createElement('button');
 pause.style.cssText='pointer-events:auto;position:absolute;top:2%;right:2%;cursor:pointer;color:#fff;background:#141331e0;border:1px solid #fff8;border-radius:11px;padding:.62em .84em;font:inherit';
 score.style.maxWidth='76%';score.style.fontSize='clamp(10px,1.38vw,20px)';pause.textContent='Ⅱ';pause.setAttribute('aria-label','Pause');pause.onclick=()=>input('pause');hud.append(pause,panel);
 panel.style.cssText='pointer-events:auto;color:#fffdeb;background:linear-gradient(155deg,#30245ffb,#100e27fa);border:1px solid #8d82e8;box-shadow:0 14px 70px #04233c88;padding:clamp(12px,3vh,32px) clamp(18px,3.1vw,44px);border-radius:24px;width:min(420px,77%);text-align:left;max-height:71%;overflow:auto';
 function paint(){
  for(const kind of s.events.splice(0))cue(kind);
  const plays=s.mode==='run',rest=Math.ceil(120-s.rest),left=Math.ceil(300-s.t);
  const title={title:'Prism Spire',rig:'Choose a circuit',pause:'Intermission',settings:'Settings',end:s.score>=cfg.target?'Prism mastered':'Signal lost'}[s.mode];
  const isBreak=['pause','rig'].includes(s.mode)||s.mode==='settings'&&s.from==='pause';
  const line=isBreak?'Pause '+time(rest)+(rest<=10?' • resuming soon':''):s.score+' / '+cfg.target+'  ·  '+time(left)+'  ·  Lane '+(s.lane+1)+'  ·  '+s.tiles+' clear';
  const tip=matchMedia('(pointer:coarse)').matches?'Swipe to turn or tap sides • Center to launch • ↑ swap • ↓ purge':'← → Turn   /   Space launch   /   ↑ Swap   /   ↓ Purge';
  const hint=(s.t>=240?'DOUBLE • ':'')+(s.flash?s.note:s.heat<2.5?'New ring incoming':s.drops.length?'Catch the falling diamond':cabinet?cfg.phase[Math.min(4,Math.floor(s.t/60))]+' • ↑ swap ↓ purge':tip);
  const menu=plays?null:{title,heading:title,detail:detail(),labels:options(),choice:s.choice};
  const sig=JSON.stringify([line,hint,menu]);if(signature===sig)return;signature=sig;
  notify(line,hint,menu);
  if(cabinet)return;
  score.textContent=line;pause.hidden=!plays;
  banner.textContent=tip;
  if(plays)banner.textContent=hint;
  banner.style.backgroundColor=s.hit?'#8b2442':'#141331ee';
  panel.hidden=plays;
  if(plays){if(panel.childNodes.length)panel.replaceChildren();return}
  const tag=document.createElement('small');tag.textContent='CHROMA BREAK';tag.style.cssText='color:#7cf3ff;font-size:.7em;letter-spacing:.21em';
  const h=document.createElement('h1');h.textContent=title;h.style.cssText='margin:.1em 0;font:italic 900 clamp(28px,5vw,67px)/1 system-ui;letter-spacing:-.06em;color:#ffe4f3';
  const sub=document.createElement('p');sub.textContent=menu.detail;sub.style.cssText='font:500 .94em/1.42 system-ui;color:#d1ebf3;margin:.9em 0';
  panel.replaceChildren(tag,h,sub);
  menu.labels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.style.cssText='cursor:pointer;width:100%;padding:.63em;margin:.15em auto;display:block;font:700 .94em system-ui;border-radius:11px;border:0;'+(s.choice===i?'background:#51e4ff;color:#122440':'background:#413677;color:#ffffff');
   b.onclick=()=>{s.choice=i;input('go')};panel.append(b)
  })
 }
 let repeat=0;const dirs={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,KeyW:-1,KeyS:1,ArrowUp:-1,ArrowDown:1};
 window.addEventListener('keydown',e=>{
  const k=e.code;if(!dirs[k]&&!['Space','Enter','KeyP','KeyR','Escape'].includes(k))return;
  if(k==='Escape')return;
  e.preventDefault();if(e.repeat)return;
  if(dirs[k]){if(s.mode==='run'){
    if(['KeyW','ArrowUp','KeyS','ArrowDown'].includes(k))input(dirs[k]<0?'swap':'purge');
    else {held.add(k);repeat=.34;input(dirs[k]<0?'left':'right')}
   }else input(dirs[k]===1?'next':'prev')}
  else if(k==='KeyP'||cabinet&&k==='KeyR')input('pause');
  else if(k==='KeyR')input('restart');else input('go')
 },opt);
 window.addEventListener('keyup',e=>{held.delete(e.code);if(['Space','Enter'].includes(e.code))input('up')},opt);
 window.addEventListener('blur',()=>{held.clear();drag=null;if(s.mode==='run')input('pause')},opt);
 stage.canvas.onpointerdown=e=>{
  if(s.mode!=='run')return;
  const rect=stage.canvas.getBoundingClientRect(),w=Math.min(rect.width,rect.height*16/9);
  stage.canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:(e.clientX-rect.left-rect.width/2)/w,moved:false}
 };
 stage.canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId||s.mode!=='run')return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dy)>36&&Math.abs(dy)>Math.abs(dx)){input(dy<0?'swap':'purge');drag=null;return}
  if(Math.abs(dx)>32){input(dx>0?'right':'left');drag.x=e.clientX;drag.moved=true}
 };
 stage.canvas.onpointercancel=()=>{drag=null};
 stage.canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved&&s.mode==='run')input(Math.abs(drag.u)<.205?'go':drag.u<0?'left':'right');
  drag=null
 };
 function restart(){held.clear();drag=null;input('restart')}
 let beat=-1;
 function frame(now){
  const dt=Math.max(0,(now-last)/1000);last=now;
  if(held.size&&s.mode==='run'){
   repeat-=dt;
   if(repeat<=0){repeat=.112;control(dirs[[...held].at(-1)]<0?'left':'right')}
  }
  game.tick(dt);
  if(s.mode!=='run'){held.clear();drag=null}else{
   t+=dt;
   const pulse=Math.floor(s.t*(s.t<240?3.33:4));
   if(s.audio&&audio&&beat!==pulse){
    beat=pulse;
    const base=[110,146.83,164.81,130.81,110,130.81,164.81,98][Math.floor(beat/8)%8];
    const k=beat%8,v=audio.createGain(),o=audio.createOscillator(),at=audio.currentTime;
    o.frequency.value=base*[1,2,3,4,1,3,6,3][k];o.type=k%4?'sine':'triangle';
    v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(k%4?.012:.022,at+.028);v.gain.exponentialRampToValueAtTime(.0001,at+.52);
    o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.55)
   }
  }
  paint();stage.draw(s.mode==='title'?now/1800:t);raf=requestAnimationFrame(frame)
 }
 frame(last);
 return {restart,dispose(){bag.abort();cancelAnimationFrame(raf);audio?.close();stage.dispose();hud.remove()}}
}

window.startScene=async function(data,runtimeURL){
 const scene=JSON.parse(data);
 const runtime=await import(runtimeURL);
 const root=document.querySelector('main');
 let current;
 if(isRavenWell(scene)){
   const T=await import('three');
   current=mountMarch(T,root,scene.arcadeSession,(line,hint,menu)=>{
     window.gameLabel=line;window.cueHint=hint;
     window.cueMenu=menu?{...menu,heading:menu.title}:null;
   },true);
   document.getElementById('restart').onclick=current.restart;
   window.addEventListener('pagehide',()=>current.dispose(),{once:true});
   return;
 }
 if(isGaleRun(scene)){
   const T=await import('three');
   current=mountGale(T,root,scene.arcadeSession,(line,hint,menu)=>{
     window.gameLabel=line;window.cueHint=hint;
     window.cueMenu=menu?{...menu,heading:menu.title}:null;
   },true);
   document.getElementById('restart').onclick=current.restart;
   window.addEventListener('pagehide',()=>current.dispose(),{once:true});
   return;
 }
 if(isHoneyWaltz(scene)){
   const T=await import('three');
   current=mountHive(T,root,scene.arcadeSession,(line,hint,menu)=>{
     window.gameLabel=line;window.cueHint=hint;
     window.cueMenu=menu?{...menu,heading:menu.title}:null;
   },true);
   document.getElementById('restart').onclick=current.restart;
   window.addEventListener('pagehide',()=>current.dispose(),{once:true});
   return;
 }
 if(isPrismSpire(scene)){
   const T=await import('three');
   current=mountPrism(T,root,scene.arcadeSession,(line,hint,menu)=>{
     window.gameLabel=line;window.cueHint=hint;
     window.cueMenu=menu?{...menu,heading:menu.title}:null;
   },true);
   document.getElementById('restart').onclick=current.restart;
   window.addEventListener('pagehide',()=>current.dispose(),{once:true});
   return;
 }
 if((scene.world?.id==='scene-change' && scene.arcadeSession?.format==='cue-relay/1') || (scene.world?.id==='shift-dock' && scene.arcadeSession?.format==='dock-freight/1') || (scene.world?.id==='skip-current' && scene.arcadeSession?.format==='storm-song/1')){
   current=mountRelay(root,scene,runtime.mountGame,(line,hint,menu)=>{
     window.gameLabel=line;window.cueHint=hint;window.cueMenu=menu;
   },true);
   document.getElementById('restart').onclick=current.restart;
   window.addEventListener('pagehide',()=>current.dispose(),{once:true});
   return;
 }
 function restart(){
   current?.dispose();root.replaceChildren();
   const trim = ((scene.world?.id === 'counterweight') ||
      (scene.world?.id === 'mail-hook')) ? frameHistory() : null;
   current=runtime.mountGame(root,scene,state=>{
     trim?.(current?.game);
     window.gameLabel=runtime.gameMessage(state);
   });
 }
 document.getElementById('restart').onclick=restart;
 window.addEventListener('pagehide',()=>current?.dispose(),{once:true});
 restart();
};
</script></body></html>`;

export function paintScene(ctx,width,height,win,game){
  ctx.save();
  ctx.scale(width/960,height/540);
  ctx.fillStyle='#0a162bec';ctx.fillRect(0,0,960,40);ctx.fillRect(0,478,960,62);
  ctx.fillStyle='#fcf4cf';ctx.font='bold 21px system-ui';ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(game.title,24,20,470);ctx.textAlign='right';ctx.fillText(win.gameLabel||'',935,20,410);
  ctx.textAlign='center';ctx.fillStyle='white';
  ctx.fillText(win.cueMenu?'Stick to choose · A select':win.cueHint?win.cueHint+(game.id==='NXA-000004'&&game.version==='0.2.0'?'   /   A fire · B pause':game.id==='NXA-000003'&&game.version==='0.3.0'?'   /   A dash · B pause':game.id==='NXA-000002'&&game.version==='0.4.0'?'   /   Hold A to soar · B pause':game.id==='NXA-000001'?'   /   A step · B pause':game.id==='NXA-000025'?'   /   A jump · B pause':'   /   A pause · B restart'):sceneHint(game),480,497,906);
  if(win.cueMenu){
    const m=win.cueMenu;
    ctx.fillStyle='#07142ded';ctx.fillRect(64,80,832,380);
    ctx.fillStyle='#ffcc66';ctx.font='bold 38px Georgia';ctx.fillText(m.heading,480,140,740);
    ctx.font='bold 19px system-ui';ctx.fillStyle='#fff4df';ctx.fillText(m.detail,480,193,780);
    m.labels.forEach((name,i)=>{
      ctx.fillStyle=i===m.choice?'#ffcc66':'#14294a';ctx.fillRect(284,228+i*53,392,46);
      ctx.fillStyle=i===m.choice?'#10172a':'white';ctx.fillText(name,480,251+i*53,360);
    });
  }
  ctx.restore();
  if(game.id==='NXA-000026'){
    const c=win.document.querySelector('canvas'),p=win.arcadeCursor;
    if(!p||!c)return;
    const scale=Math.min(width/c.width,height/c.height);
    ctx.save();
    ctx.translate(width/2+(p.x-.5)*c.width*scale,height/2+(p.y-.5)*c.height*scale);
    ctx.beginPath();ctx.arc(0,0,width/92,0,2*Math.PI);
    ctx.strokeStyle='#041f33';ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#79ffdf';ctx.lineWidth=3;ctx.stroke();ctx.restore();
  }
}

export function sceneHint(game){
  if(game.id==='NXA-000004'&&game.version==='0.2.0')return 'Turn left or right · ↑ swap · ↓ purge · A fire · B pause';
  if(game.id==='NXA-000003'&&game.version==='0.3.0')return 'Stick to fly · A dashes · B pauses';
  if(game.id==='NXA-000002'&&game.version==='0.4.0')return 'Stick steers · Hold A then release to soar · B pauses';
  if(game.id==='NXA-000001'&&game.version==='0.4.0')return 'Stick moves · A steps · B pauses';
  if(game.id==='NXA-000025'&&game.version==='0.3.0')return 'A jump or select · B pause';
  if(game.id==='NXA-000026')return 'Aim with stick · A claim · B restart';
  return 'Stick to move'+(game.controls?.some(c=>c.includes('Jump'))?' · A jump':'')+' · B restart';
}
export function aim(win,input,claim){
  const now=performance.now();
  const p=win.arcadeCursor??={x:.5,y:.5,time:now};
  const dt=Math.min(.08,(now-p.time)/1000);
  p.time=now;
  const move=(n,v)=>Math.max(.01,Math.min(.99,n+(Math.abs(v)>.18?v:0)*dt*.46));
  p.x=move(p.x,input.x);p.y=move(p.y,input.y);
  const canvas=win.document.querySelector('canvas');
  if(!canvas||!claim)return;
  const rect=canvas.getBoundingClientRect();
  canvas.dispatchEvent(new win.MouseEvent('click',{bubbles:true,clientX:rect.left+rect.width*p.x,clientY:rect.top+rect.height*p.y}));
}
