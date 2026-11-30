/** Product-local arcade focus policy. Not a renderer, simulation engine or installer. */
const validId=id=>typeof id==='string'&&/^NXA-\d{6}$/.test(id);
const clone=v=>structuredClone(v);
const neutral=()=>Object.freeze({x:0,y:0,a:false,b:false,xButton:false,yButton:false});
const validInput=v=>v&&['x','y'].every(k=>Number.isFinite(v[k])&&Math.abs(v[k])<=1)&&['a','b','xButton','yButton'].every(k=>typeof v[k]==='boolean');
const isNeutral=v=>v.x===0&&v.y===0&&!v.a&&!v.b&&!v.xButton&&!v.yButton;
export function createArcadeFocusState(cabinetIds,{publish=()=>{}}={}){
  const ids=new Set(cabinetIds);if(!ids.size||ids.size!==cabinetIds.length||[...ids].some(x=>!validId(x)))throw new TypeError('Invalid cabinet inventory');
  let state={cabinetId:null,generation:0,phase:'explore',awaitNeutral:false,actions:neutral()};
  const emit=(type,payload={})=>publish(Object.freeze({type,cabinetId:state.cabinetId,generation:state.generation,...clone(payload)}));
  function clear(){if(state.cabinetId!==null&&!isNeutral(state.actions)){state={...state,actions:neutral()};emit('arcade.input',{actions:state.actions});}}
  function release(reason='manual'){
    if(state.phase==='explore')return snapshot();
    clear();emit('cabinet.release',{reason});state={cabinetId:null,generation:state.generation+1,phase:'explore',awaitNeutral:true,actions:neutral()};emit('locomotion.restore');return snapshot();
  }
  function engage(id,{inRange=false,selected=false,library=false}={}){
    if(!ids.has(id))throw new RangeError('Unknown cabinet');if(!inRange||!selected)throw new Error('Cabinet selection or proximity missing');
    if(state.cabinetId===id)return snapshot();if(state.phase!=='explore')release('switch');
    state={cabinetId:id,generation:state.generation+1,phase:library?'library':'loading',awaitNeutral:true,actions:neutral()};emit('cabinet.engage');return snapshot();
  }
  function play(gameId){
    if(state.phase!=='library'||!validId(gameId))return null;
    clear();
    state={...state,gameId,generation:state.generation+1,phase:'loading',awaitNeutral:true,actions:neutral()};
    emit('game.request',{gameId});
    return snapshot();
  }
  function backToLibrary(reason='manual'){
    if(!state.gameId||!['playing','loading'].includes(state.phase))return false;
    clear();
    emit('game.leave',{gameId:state.gameId,reason});
    const {gameId,...seat}=state;
    state={...seat,generation:seat.generation+1,phase:'library',awaitNeutral:true,actions:neutral()};
    return true;
  }
  function ready(id,generation){if(state.cabinetId!==id||state.generation!==generation||state.phase!=='loading')return false;state={...state,phase:'playing'};emit('game.launch',state.gameId?{gameId:state.gameId}:{});return true;}
  function failed(id,generation,reason='load failed'){if(state.cabinetId!==id||state.generation!==generation)return false;emit('game.error',{reason});if(!backToLibrary('load failed'))release('load failed');return true;}
  function route(input){if(!validInput(input))throw new TypeError('Invalid logical action');const v=Object.freeze(clone(input));
    if(state.awaitNeutral){if(isNeutral(v))state={...state,awaitNeutral:false};return {target:'none',actions:neutral()};}
    if(state.phase==='explore')return {target:'locomotion',actions:v};
    if(state.phase==='library')return {target:'library',cabinetId:state.cabinetId,actions:v};
    if(state.phase!=='playing')return {target:'none',actions:neutral()};
    state={...state,actions:v};emit('arcade.input',{actions:v});return {target:'cabinet',cabinetId:state.cabinetId,generation:state.generation,actions:v};
  }
  function snapshot(){return clone(state);}
  function reset(){release('reset');state={cabinetId:null,generation:state.generation+1,phase:'explore',awaitNeutral:true,actions:neutral()};return snapshot();}
  return Object.freeze({engage,play,backToLibrary,ready,failed,release,route,snapshot,reset});
}
export {neutral};
