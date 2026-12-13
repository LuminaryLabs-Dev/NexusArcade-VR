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

window.startScene=async function(data,runtimeURL){
 const scene=JSON.parse(data);
 const runtime=await import(runtimeURL);
 const root=document.querySelector('main');
 let current;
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
  ctx.fillText(sceneHint(game),480,497,906);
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
