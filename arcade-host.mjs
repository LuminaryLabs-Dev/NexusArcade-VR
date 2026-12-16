import {surface} from './package-player-35eca0668c42.mjs';
import {nativePage,paintScene,sceneHint,aim} from './native-session.mjs';
import {openLibrary} from './live-library.mjs';
import {yardKeys, yardMenu, playYard, paintYard, connectYardMenu} from './switchyard-controls.mjs';
import {consoleHit,createCabinetConsole} from './cabinet-console.mjs';
const neutral=()=>({x:0,y:0,a:false,b:false,library:false});
const accepted=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','Enter','NumpadEnter','ShiftRight','Escape','KeyL']);
const keyName=code=>code.startsWith('Digit')?code.slice(5):({Space:' ',Enter:'Enter',ShiftRight:'Shift',ShiftLeft:'Shift',Escape:'Escape',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight'}[code]??code.replace(/^Key/,'').toLowerCase());
const profiles={
  'NXA-000017':{connectMenu:connectYardMenu,note:'Stick: switches and turbo · A/B: signals · E: brake'},
  'NXA-000003':{a:'Space',b:'Enter',note:'A: dash / select · B: enter / retry'},
  'NXA-000004':{a:'Space',b:'ShiftRight',note:'A: fire · B: overdrive · original UI for aiming/start'},
  'NXA-000006':{a:'Space',b:'Enter',note:'A: punch · B: enter'},
  'NXA-000008':{a:'Space',b:'Enter',note:'WASD driving · additional controls in game UI'},
  'NXA-000009':{a:'Space',b:'Escape',note:'A: pump · B: pause'},
  'NXA-000010':{a:'Space',b:'Enter',note:'A: close doors · B: recenter'},
  'NXA-000011':{a:'Space',b:'Enter',note:'A/B: switch junction · original UI for start'},
  'NXA-000013':{a:'Space',b:'KeyE',menus:['#intro #start','#clear #again'],note:'A: jump · B: grapple · extra controls in game UI'},
  'NXA-000014':{a:'Space',b:'Enter',menus:['#panel #resume','#panel #levels button'],note:'A: jump · B: enter'},
  'NXA-000015':{a:'Enter',b:'Escape',note:'A: serve · B: pause · recipe controls in game UI'},
  'NXA-000016':{a:'KeyE',b:'Escape',note:'A: rescue · B: pause'}
};
export function mappedKeys(input,id){
 if(id==='NXA-000017')return yardKeys(input);
 const p=profiles[id]??{a:'Space',b:'Enter'},out=new Set();
 if(input.x<-.2)out.add('KeyA');if(input.x>.2)out.add('KeyD');
 if(input.y<-.2)out.add('KeyW');if(input.y>.2)out.add('KeyS');
 if(input.a)out.add(p.a);if(input.b)out.add(p.b);
 return out;
}

// A signed board adapter owns its pixels. A package can opt into spatial
// presentation without a board adapter, or explicitly request host assistance.
export function cabinetPresentation(declaration, boardConnected) {
 if(declaration==='spatial')return 'spatial';
 if(declaration==='host')return 'host';
 return boardConnected?'board':'host';
}

export function cabinetFit(width,height,mw,mh){
 const scale=Math.min(width/mw,height/mh),w=mw*scale,h=mh*scale;
 return {x:(width-w)/2,y:(height-h)/2,w,h};
}

// Controller rays and desktop clicks use the exact texture fit used for paint.
export function cabinetPoint(u,v,width,height,fit,rect){
 if(!fit||!Number.isFinite(u)||!Number.isFinite(v)||!rect.width||!rect.height)return null;
 const x=(u*width-fit.x)/fit.w,y=(v*height-fit.y)/fit.h;
 if(x<0||x>1||y<0||y>1)return null;
 return {clientX:rect.left+x*rect.width,clientY:rect.top+y*rect.height};
}
export function createArcadeHost({brakeLabel='Y / E',canvas,screen,status,libraryButton,uiButton,onBack,onVictory=()=>{},artFor}){
 let session,container,live, pending, waitForRelease = false;
 const storageKey='nexus-arcade-vr:last-game:v1';let games=[],selected=0,mode='loading',active=null,frame=null,previous=neutral(),held=new Set(),ui=false,error='',generation=0,video=null,stream=null,sourceCanvas=null;
 const consoleView=onBack?createCabinetConsole({artFor}):null;
 const W=screen.canvas.width,H=screen.canvas.height;
 let presentation='host',spatialMenu=null,fit=null;
 function present(next){
  presentation=next;
  if(next==='host')delete canvas.dataset.cabinetUi;
  else canvas.dataset.cabinetUi=next;
 }
 function screenPoint(u,v){
  if(!sourceCanvas||mode!=='playing'||!frame)return null;
  const pt=cabinetPoint(u,v,W,H,fit,sourceCanvas.getBoundingClientRect());
  if(!pt)return null;
  const target=presentation==='spatial'?sourceCanvas:frame.contentDocument.elementFromPoint(pt.clientX,pt.clientY)||sourceCanvas;
  return {...pt,target};
 }
 const setStatus=t=>status.textContent=t;
 function remember(){try{localStorage.setItem(storageKey,games[selected]?.id??'')}catch{}}
 function focus(){try{window.focus();canvas.focus({preventScroll:true})}catch{}}
 function send(type,code){try{const w=frame?.contentWindow;if(!w)return;const key=keyName(code),e=new w.KeyboardEvent(type,{key,code,bubbles:true,cancelable:true,location:code==='ShiftRight'?2:0});(profiles[active?.id]?.menus?w.document:w).dispatchEvent(e)}catch{}}
 function release(){for(const c of held)send('keyup',c);held.clear();previous=neutral()}
 function stopCapture(){if(stream)for(const t of stream.getTracks())t.stop();if(video){video.pause();video.srcObject=null}stream=null;video=null;sourceCanvas=null}
 function closeUI(){if(!ui)return;ui=false;if(frame)frame.classList.remove('original-game');uiButton.textContent='GAME UI';release();focus()}
 function unload(){
  choice=0;spatialMenu=null;fit=null;present('host');
  pending?.abort();pending=null;
 session?.dispose();session=null;container?.remove();container=null;consoleView?.reset();release();closeUI();stopCapture();generation++;if(frame)frame.remove();frame=null;active=null;uiButton.disabled=true}
 function library(message=''){unload();mode=games.length?'library':'loading';error=typeof message==='string'?message:'';setStatus(games.length?'W/S select · Enter launch · L library':'Loading catalog…');focus()}
 function pick(index){selected=(index+games.length)%games.length;remember()}
 async function launch(id){
  const n=games.findIndex(g=>g.id===id);if(n<0)return;
  unload();selected=n;remember();active=games[n];mode='starting';error='';const token=generation;
  pending = new AbortController();
  const game = active;
  let url;
  try {
    setStatus('Checking ' + game.title + '…');
    url = await live.install(game, pending.signal, update => {
      if (token === generation) setStatus('Installing ' + game.title + ' · ' + Math.round(update.percent) + '%');
    });
    if (token !== generation) return;
    const prefix = url.direct ? new URL('./verified-session/fbebfce954d540e51bb12f26bed36b2661bffa8bda1388b6d4011144649f4699/cabinet/',location.href) : new URL('./runtime/' + game.id + '/' + game.version + '/', location.href);
    const entry = new URL(url.href);
    if (entry.origin !== location.origin || !entry.pathname.startsWith(prefix.pathname)) throw Error('Invalid runtime URL');
    if(url.direct){
      const {mount}=await import(entry.href);
      if(token!==generation)return;
      const scoped=k=>{if(k!==url.save)throw Error('Wrong records namespace');return k};
      const records={read:k=>localStorage.getItem(scoped(k)),set:(k,v)=>localStorage.setItem(scoped(k),v)};
      container=document.createElement('section');
      container.inert=true;
      container.style.cssText='position:fixed;left:-2000px;top:0;width:960px;height:540px;pointer-events:none';
      document.body.append(container);
      const loaded=await mount(container,{signal:pending.signal,records,cabinet:true});
      if(token!==generation){loaded.dispose();return}
      session=loaded;
      container.addEventListener('nexus-victory',()=>{if(generation===token && session===loaded)onVictory()});
      present(cabinetPresentation(session.canvas?.dataset?.nexusUi,false));
      mode='playing';waitForRelease=!!(previous.a||previous.b);focus();setStatus(game.title+' · Stick rotate · A act · B tools');return;
    }
  } catch (reason) {
    if (token !== generation) return;
    container?.remove();container=null;mode = 'error';
    error = 'Install failed: ' + reason.message;
    setStatus(error);
    return;
  }
  frame=document.createElement('iframe');frame.title=active.title;frame.className='arcade-game';frame.allow='autoplay; gamepad';frame.referrerPolicy='no-referrer';
  const current=frame;
  const native=game.entry==='game.nexus'&&!url.mount;
  if(url.mount)frame.dataset.session='interface';
  frame.addEventListener('load',async()=>{
   if(generation!==token||current!==frame)return;
   try{
    const w=current.contentWindow,d=current.contentDocument;
    if(!d||!d.body)throw Error('Missing game document');
    d.addEventListener('nexus-victory',()=>{if(generation===token&&current===frame)onVictory()});
    if(url.mount){
      let boardConnected=false;
      const ready=()=>{boardConnected=true};
      d.addEventListener('nexus-board',ready,{once:true});
      try{await url.mount(current,true)}
      finally{d.removeEventListener('nexus-board',ready)}
      if(generation!==token||current!==frame)return;
      const declared=d.documentElement.dataset.nexusUi??d.querySelector('canvas[data-nexus-ui]')?.dataset.nexusUi;
      const uiMode=cabinetPresentation(declared,boardConnected);
      if(uiMode==='board')spatialMenu=profiles[game.id]?.connectMenu?.(w,send);
      present(spatialMenu?'spatial':uiMode);
    }else if(native){
      if(w.location.href!=='about:srcdoc'||typeof w.startScene!=='function')throw Error('Native console unavailable');
      await w.startScene(JSON.stringify(url.scene),url.runtime);
      if(generation!==token||current!==frame)return;
      present(cabinetPresentation(d.documentElement.dataset.nexusUi,false));
    }else if(w.location.origin!==location.origin||!w.location.pathname.startsWith(new URL('./',url).pathname))throw Error('Unexpected game navigation');
    w.addEventListener('keydown',forward,true);w.addEventListener('keyup',forward,true);
    function forward(e){if(onBack&&e.isTrusted&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown'&&!e.repeat)onBack();return}if(ui||!e.isTrusted||!accepted.has(e.code))return;e.preventDefault();e.stopImmediatePropagation();window.dispatchEvent(new KeyboardEvent(e.type,{code:e.code,key:e.key,bubbles:true,cancelable:true}))}
    waitForRelease = native || active.id === 'NXA-000017';
    mode='playing';uiButton.disabled=presentation==='spatial';setStatus(active.title+' · '+(native?sceneHint(active):(profiles[active.id]?.note??'Candidate controls · game UI for extra actions')));focus();
   }catch(e){if(generation!==token||current!==frame)return;present('host');mode='error';error=String(e.message);setStatus(error)}
  });
  if(url.mount)frame.srcdoc=surface;else if(native)frame.srcdoc=nativePage;else frame.src=url.href;document.body.append(frame);setStatus('Opening '+active.title+'…');
  setTimeout(()=>{if(generation===token&&mode==='starting'){mode='error';error='Game load timed out';setStatus(error)}},20000);
 }
 function toggleUI(){if(presentation==='spatial'||!frame||mode!=='playing')return;if(ui){closeUI();return}release();ui=true;frame.classList.add('original-game');uiButton.textContent='RETURN TO CABINET';try{frame.contentWindow.focus()}catch{}}
 libraryButton.onclick=library;uiButton.onclick=toggleUI;
 openLibrary().then(c=>{
  live=c;
  if(!Array.isArray(c.games)||!c.games.length)throw Error('Invalid catalog');
  games=c.games;let last;try{last=localStorage.getItem(storageKey)}catch{}const n=games.findIndex(g=>g.id===(last||'NXA-000003'));selected=n<0?0:n;mode='library';setStatus('W/S select · Enter launch · L library');
 }).catch(e=>{mode='error';error=e.message;setStatus(error)});
 function browse(input){
  if(mode!=='library')return null;
  if(input.y<-.2&&previous.y>=-.2)pick(selected-1);
  if(input.y>.2&&previous.y<=.2)pick(selected+1);
  const chosen=input.a&&!previous.a?games[selected]?.id:null;
  previous={...input};return chosen;
 }
 function selectLibraryRow(u,v){
  if(mode!=='library')return null;
  const hit=consoleHit(u,v,selected,games.length);
  if(hit?.action==='play')return games[hit.index]?.id;
  if(hit?.action==='select')pick(hit.index);
  return null;
 }
 // Some reviewed interfaces draw their start and resume controls outside the canvas.
 function cabinetMenu(){
   if(presentation!=='host')return null;
   const selectors=profiles[active?.id]?.menus,doc=frame?.contentDocument;
   if(!selectors||!doc)return null;
   for(const selector of selectors){
     const choices=Array.from(doc.querySelectorAll(selector)).filter(b=>b.getClientRects().length&&!b.disabled);
     if(choices.length)return choices;
   }
   return null;
 }
 let choice=0;
 function tick(input){
  if(ui)return;
  const rising=(k)=>input[k]&&!previous[k];
  if(rising('library')){library();previous={...input};return}
  if(mode==='library'){
   if(input.y<-.2&&previous.y>=-.2)pick(selected-1);
   if(input.y>.2&&previous.y<=.2)pick(selected+1);
   if(rising('a'))launch(games[selected].id);
  }else if(mode==='playing'){
   if (waitForRelease) {
     waitForRelease = input.a || input.b || (active.id==='NXA-000017' && input.yButton);
     // A joystick edge can arrive on the very frame Start is released.
     // Compare it with the previous frame before consuming this input.
     if(waitForRelease || active.id!=='NXA-000017'){
       previous = {...input};
       return;
     }
   }
   if(session){
     if(rising('a'))session.input('primary');
     else if(rising('b'))session.input('secondary');
     else if((Math.abs(input.x)>.2||Math.abs(input.y)>.2)&&Math.abs(previous.x)<=.2&&Math.abs(previous.y)<=.2)
       session.input('rotate',input.x,input.y);
     previous={...input};return;
   }
   if(active.id==='NXA-000017'){
     const win=frame.contentWindow;
     if(spatialMenu?spatialMenu(input,previous):yardMenu(win,rising('a'),rising('b'))){
       waitForRelease=input.a || input.b || input.yButton;
     }else if(['PLAYING','TUTORIAL'].includes(win.switchyard?.sim.state)){
       playYard(win,input,previous);
     }
     previous={...input};
     return;
   }
   const menu=cabinetMenu();
   if(menu){
     if(held.size)release();
     if(Math.abs(input.y)>.3&&Math.abs(previous.y)<=.3)choice=(choice+menu.length+Math.sign(input.y))%menu.length;
     if(rising('a')){
       menu[choice%menu.length].click();
       choice=0;
       waitForRelease=true;
     }
     previous={...input};return;
   }
   choice=0;
   const next=mappedKeys(input,active.id);
   if(active.entry==='game.nexus'&&active.id==='NXA-000026'){
     next.clear();
     aim(frame.contentWindow,input,rising('a'));
   }
   if(!frame?.dataset.session&&active.entry==='game.nexus'&&input.b){next.delete('Enter');next.add('KeyR')}
   for(const c of held)if(!next.has(c))send('keyup',c);
   for(const c of next)if(!held.has(c))send('keydown',c);
   held=next;
  }else if(mode==='error'&&rising('a'))library();
  previous={...input};
 }
 function copyFrame(){
  try{
   const canvases=[...(frame?.contentDocument?.querySelectorAll('canvas')??[])].filter(c=>c.width>1&&c.height>1);
   const marked=presentation==='spatial'?canvases.find(c=>c.dataset.nexusUi==='spatial'):null;
   const c=session?.canvas??marked??canvases.sort((a,b)=>b.width*b.height-a.width*a.height)[0];if(!c)return false;
   if(c!==sourceCanvas){stopCapture();sourceCanvas=c;try{stream=c.captureStream(30);video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;video.play().catch(()=>{})}catch{}}
   const media=video&&video.readyState>=2&&video.videoWidth?video:c;
   fit=cabinetFit(W,H,media.videoWidth||media.width,media.videoHeight||media.height);
   screen.imageSmoothingEnabled=active?.id!=='NXA-000003';screen.drawImage(media,fit.x,fit.y,fit.w,fit.h);
   // Leave game-owned surfaces untouched, including menus, pause and results.
   if(presentation!=='host')return true;
   if(!session&&!frame?.dataset.session&&active.entry==='game.nexus')paintScene(screen,W,H,frame.contentWindow,active);
   const menu=cabinetMenu();
   if(menu){
     screen.save();
     screen.fillStyle='#08152b';screen.fillRect(0,0,W,H);
     screen.textAlign='center';screen.fillStyle='#f2f7ff';screen.font='bold '+H*.087+'px system-ui';
     screen.fillText(active.title,W/2,H*.34,W*.88);
     screen.fillStyle='#75ead1';screen.font='bold '+H*.054+'px system-ui';
     screen.fillText('A / ENTER   ·   '+menu[choice%menu.length].innerText.trim().replace(/\s+/g,' '),W/2,H*.56,W*.9);
     screen.fillStyle='#ccd7ef';screen.font=H*.035+'px system-ui';
     screen.fillText(menu.length>1?'Stick up / down to choose a stage':profiles[active.id].note,W/2,H*.74,W*.9);
     screen.restore();
   }
   if(active.id==='NXA-000017')paintYard(screen,W,H,frame.contentWindow,brakeLabel);
   return true;
  }catch{return false}
 }
 function paint(now=performance.now()){
  screen.fillStyle='#050b16';screen.fillRect(0,0,W,H);
  if(mode==='playing'&&copyFrame()){
   if(presentation==='host')consoleView?.handoff(screen,W,H,now,consoleView.accent(selected));
   return;
  }
  if(consoleView&&games.length){consoleView.paint(screen,W,H,{games,selected,mode:mode==='playing'?'starting':mode,error,now});return;}
  const lw=960,lh=540;screen.save();screen.scale(W/lw,H/lh);
  screen.fillStyle='#66e4f2';screen.font='bold 34px system-ui';screen.fillText('NEXUS ARCADE',36,48);
  screen.font='17px system-ui';screen.fillStyle='#a6bbcf';screen.fillText(mode==='library'?'SELECT A GAME  /  '+games.length+' REGISTERED TITLES':mode.toUpperCase(),36,78);
  if(mode==='library'){
   const begin=Math.max(0,Math.min(selected-3,games.length-8));
   for(let i=begin;i<Math.min(games.length,begin+8);i++){const y=101+(i-begin)*44;if(i===selected){screen.fillStyle='#173f56';screen.fillRect(26,y-4,lw-52,40);screen.fillStyle='#73edf8'}else screen.fillStyle='#b7cadc';screen.font=(i===selected?'bold ':'')+'25px system-ui';screen.fillText((i===selected?'›  ':'   ')+games[i].title,42,y+24,lw-90)}
   screen.fillStyle='#85a6bd';screen.font='20px system-ui';screen.fillText('W/S OR STICK: SELECT  ·  A: PLAY',36,473);
   if(onBack)screen.fillText(error||'ESC / LEFT X: LEAVE CABINET',36,505,888);
  }else{screen.fillStyle='#b5c8d7';screen.font='25px system-ui';screen.fillText(active?.title??'Game catalog',36,145,lw-70);screen.font='19px system-ui';screen.fillText(error||'Waiting for live canvas. Desktop: GAME UI for original menus.',36,188,lw-70);screen.fillText('L / left Y: library',36,473)}
  screen.restore();
 }
 window.addEventListener('pagehide',unload);
 return {screenPoint,playingTitle:()=>mode==='playing'&&sourceCanvas?active?.title??null:null,browse,selectLibraryRow,tick,paint,release,library,launch,closeUI,isGameUI:()=>ui,frame:()=>frame,state:()=>({mode,presentation,selected:games[selected]?.id??null,active:active?.id??null,count:games.length,registryRef:live?.ref,held:[...held],accepting:!!session&&!waitForRelease,canvasReady:!!sourceCanvas,error})};
}
