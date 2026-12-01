// Angular estimate normalized to viewport height: independent of device pixel ratio.
// An eight-point dead band prevents oscillation along thresholds and head movement.
export function skylineScreenHeight(height,distance,fov=65){
 return height/(2*Math.max(.01,distance)*Math.tan(Math.PI*fov/360));
}
export function chooseSkylineLod(current,screenHeight){
 return current==='near'?(screenHeight<.57?'far':'near'):(screenHeight>.65?'near':'far');
}
