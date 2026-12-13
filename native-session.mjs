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

window.startScene=async function(data,runtimeURL){
 const scene=JSON.parse(data);
 const runtime=await import(runtimeURL);
 const root=document.querySelector('main');
 let current;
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
  ctx.fillText(win.cueMenu?'Stick to choose · A select':win.cueHint?win.cueHint+(game.id==='NXA-000025'?'   /   A jump · B pause':'   /   A pause · B restart'):sceneHint(game),480,497,906);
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
