import {switchyardCover} from './switchyard-cover.mjs';
// Layout and hit testing use the same cabinet-screen coordinates.
const themes=['#ee7d91','#61d9ee','#ffd361','#72e6eb','#c7a4ff','#ff9b75','#9dbcff','#e1be88','#96d5a1','#eaa786','#afc8ff','#95d8c0','#e5a0ff','#ffb985','#f9cf75'];
const covers=new Map([['NXA-000017','cover.svg'],['NXA-000003','cover.png'],['NXA-000005','cover.webp'],['NXA-000007','cover.webp'],['NXA-000010','cover.webp']]);
const tile={x:30,y:129,w:298,h:49,step:55,count:6};
const button={x:358,y:425,w:558,h:59};
const inside=(x,y,b)=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h;
export const firstVisible=(selected,count)=>Math.max(0,Math.min(selected-2,count-tile.count));
export function consoleHit(u,v,selected,count){
 if(![u,v].every(Number.isFinite)||count<1)return null;
 const x=u*960,y=v*540;
 if(inside(x,y,button))return {action:'play',index:selected};
 const row=Math.floor((y-tile.y)/tile.step);
 if(row<0||row>=tile.count||!inside(x,y,{...tile,y:tile.y+row*tile.step}))return null;
 const index=firstVisible(selected,count)+row;
 return index<count?{action:index===selected?'play':'select',index}:null;
}
function box(c,x,y,w,h,r,color){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
function label(c,text,x,y,size,color,weight=600,max=850){
 c.font=weight+' '+size+'px system-ui';c.fillStyle=color;c.fillText(text,x,y,max);
}
function sized(c,source,x,y,w,h,cover){
 const iw=source?.naturalWidth||source?.width,ih=source?.naturalHeight||source?.height;
 if(!iw||!ih)return false;
 const factor=(cover?Math.max:Math.min)(w/iw,h/ih),dw=iw*factor,dh=ih*factor;
 c.save();c.beginPath();c.roundRect(x,y,w,h,12);c.clip();
 c.drawImage(source,x+(w-dw)/2,y+(h-dh)/2,dw,dh);c.restore();return true;
}
export function createCabinetConsole({artFor=()=>null}={}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const logo=new Image();logo.src='./assets/luminary-bulb.png';
 const images=new Map();
 let last='',changedAt=0,gameAt=-Infinity,gameReady=false;
 function coverFor(game){
  if(!game||!covers.has(game.id))return null;
  if(!images.has(game.id)){
   const image=new Image();image.src=game.id==='NXA-000017'?switchyardCover:'./games/'+game.id+'/'+covers.get(game.id);images.set(game.id,image);
  }
  const i=images.get(game.id);return i.complete&&i.naturalWidth?i:null;
 }
 const alpha=(now,start,ms)=>reduced.matches?1:Math.min(1,Math.max(0,(now-start)/ms));
 function reset(){gameReady=false}
 function handoff(c,w,h,now,accent){
  if(!gameReady){gameReady=true;gameAt=now}
  const a=1-alpha(now,gameAt,220);
  if(a>0){
   c.save();c.globalAlpha=a*.67;c.fillStyle='#071019';c.fillRect(0,0,w,h);
   c.globalAlpha=a*.9;c.fillStyle=accent;c.fillRect(0,h-4,w,4);c.restore();
  }
 }
 function paint(c,w,h,{games,selected,mode,error,now}){
  const game=games[selected],accent=themes[selected%themes.length];
  const mark=mode+':'+game?.id;
  if(mark!==last){last=mark;changedAt=now;}
  c.save();c.scale(w/960,h/540);
  const bg=c.createLinearGradient(0,0,960,540);bg.addColorStop(0,'#121c29');bg.addColorStop(.58,'#0a111b');bg.addColorStop(1,'#081019');
  c.fillStyle=bg;c.fillRect(0,0,960,540);
  c.fillStyle=accent;c.fillRect(0,0,960,3);
  c.fillStyle='#253545';c.fillRect(30,85,886,1);
  if(logo.complete&&logo.naturalWidth)sized(c,logo,33,16,37,55,false);
  label(c,'LUMINARY LABS',84,31,13,'#cfdae4',750);
  label(c,'NEXUS ARCADE',82,64,32,'#f4f9ff',850);
  label(c,mode==='library'?'CABINET LIBRARY':'CABINET LOADING',711,43,16,accent,780,205);
  label(c,String(selected+1).padStart(2,'0')+' / '+String(games.length).padStart(2,'0'),846,66,17,'#d8e1eb',750,70);
  label(c,'ALL GAMES',30,113,14,'#b6c6d5',750);
  const first=firstVisible(selected,games.length);
  for(let i=first;i<Math.min(games.length,first+tile.count);i++){
   const y=tile.y+(i-first)*tile.step,focus=i===selected;
   box(c,tile.x,y,tile.w,tile.h,8,focus?'#293b4b':'#152332');
   if(focus){box(c,tile.x,y,5,tile.h,3,accent);label(c,'›',48,y+33,25,accent,820);}
   label(c,games[i].title,focus?74:52,y+31,21,focus?'#ffffff':'#c1d1e1',focus?780:580,224);
  }
  box(c,358,105,558,303,14,'#162433');
  c.save();c.globalAlpha=.64+.36*alpha(now,changedAt,160);
  const cover=coverFor(game),art=game?.id==='NXA-000017'?null:artFor(game?.id);
  const hasArt=sized(c,cover,370,117,534,192,true)||sized(c,art,377,127,520,161,false);
  if(!hasArt){
   const matte=c.createLinearGradient(370,117,900,309);matte.addColorStop(0,'#111e2b');matte.addColorStop(1,'#233344');
   box(c,370,117,534,192,11,matte);
   label(c,game?.title??'Game library',399,227,38,accent,900,482);
  }
  const shade=c.createLinearGradient(0,264,0,323);shade.addColorStop(0,'#16243300');shade.addColorStop(1,'#162433');
  c.fillStyle=shade;c.fillRect(370,264,534,61);c.restore();
  label(c,game?.title??'Game library',381,350,36,'#f2f7fb',850,512);
  label(c,mode==='library'?'SELECTED GAME':'OPENING GAME',383,383,15,accent,750);
  box(c,button.x,button.y,button.w,button.h,9,mode==='library'?accent:'#263747');
  if(mode==='library'){
   label(c,'▶  PLAY',379,461,26,'#071019',900);
   label(c,'ENTER / A',788,460,16,'#071019',820,110);
  }else label(c,'LOADING GAME…',379,461,25,'#f5f9fb',820);
  label(c,error||'W / S OR STICK TO BROWSE     ·     ESC / LEFT X TO GO BACK',30,517,17,error?'#ffb79f':'#c6d3df',630,886);
  c.restore();
 }
 return {paint,handoff,reset,accent:index=>themes[index%themes.length]};
}
