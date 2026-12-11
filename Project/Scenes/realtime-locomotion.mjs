// A renderer frame is a transient simulation sample, not a durable idempotent operation.
// The pinned engine's command API retains every receipt and clones the entire history.
// Keep engine-owned state, use the engine's pure locomotion kernel, and publish only
// the bounded frame state through the engine update API.
export function createRealtimeLocomotion(api,advance,config){
 let steps=0,idleSkips=0;
 function step(delta,x,z){
  const state=api.getState(),v=state.velocity??{x:0,y:0,z:0};
  if(Math.hypot(x,z)<1e-6&&Math.hypot(v.x,v.z)<.001&&state.grounded===true&&state.lastIntent?.mode==='idle'){
   if(v.x!==0||v.y!==0||v.z!==0)api.update({velocity:{x:0,y:0,z:0}});
   idleSkips++;return {position:state.position,velocity:{x:0,y:0,z:0},idle:true};
  }
  const frame=advance(state,{delta,input:{x,z,jump:false},contact:{grounded:true,groundHeight:0}},config);
  api.update({position:frame.position,velocity:frame.velocity,facing:frame.facing,grounded:frame.grounded,jumping:frame.jumping,dashing:frame.dashing,gliding:frame.gliding,sequence:frame.sequence,recoveryRequired:frame.recoveryRequired,lastIntent:frame.intent,lastFrame:frame,transitions:[...(state.transitions??[]),...frame.transitions].slice(-128)});
  for(const transition of frame.transitions)api.emit(transition.replaceAll('-',''),{frame});
  steps++;return frame;
 }
 return {step,evidence:()=>({steps,idleSkips,operationReceipts:Object.keys(api.getState().operationReceipts??{}).length})};
}
