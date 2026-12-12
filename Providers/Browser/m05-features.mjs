import {visualProfile} from '../../Project/Scenes/m05-visual-policy.mjs';
import {createGenreSignage} from './m05-signage.mjs';
import {createShaderFloor} from './m05-floor.mjs';
import {createCloudBanks} from './m05-clouds.mjs';
export function createM05Features(parent,deck,cabinets,bounds,dynamic,stability,search){
 const profile=visualProfile(search,stability.platform,stability.quality,stability.safe);
 const signs=profile.signs?createGenreSignage(parent,cabinets,dynamic):null;
 const floor=profile.floor?createShaderFloor(deck,profile,dynamic):null;
 const clouds=profile.clouds?createCloudBanks(parent,bounds,profile,dynamic,Boolean(stability.atmosphereE),Boolean(stability.airRefined)):null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let start=null,seconds=0,override=null;
 return {attachReceivers:models=>floor?.attachReceivers(models),update(now,view,renderer,day,air=null){start??=now;seconds=override??Math.max(0,(now-start)*.001);const animated=reduced.matches?0:seconds;signs?.update(animated);const auxiliary=floor?.update(now,seconds,renderer,animated)??0;clouds?.update(now,animated,view,day,air);return auxiliary;},probe:renderer=>floor?.probe(renderer)??null,setTime(value){if(value!==null&&(!Number.isFinite(value)||value<0))throw Error('Invalid M05 feature time');override=value;},evidence:()=>({profile,seconds,signs:signs?.evidence()??null,floor:floor?.evidence()??null,clouds:clouds?.evidence()??null}),dispose(){signs?.dispose();floor?.dispose();clouds?.dispose();}};
}
