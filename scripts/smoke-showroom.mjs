import assert from 'node:assert/strict';
// Exercise the public rooftop after the standalone cabinet check.
export async function smokeShowroom(browser,base){
 const page=await browser.newPage({viewport:{width:1280,height:800}});page.setDefaultTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.log('showroom console:',m.text().slice(0,350))});
 const state=()=>page.evaluate(()=>window.showroomQA.state());
 try{
  await page.goto(new URL('./?offline=1&debug=1',base).href,{timeout:90000});await page.waitForFunction(()=>window.showroomQA?.state().ready||window.showroomQA?.state().error,{},{timeout:120000});let s=await state();assert(s.ready,s.error);assert.equal(s.bindings,16);assert.equal(await page.locator('header small').innerText(),'ROOFTOP ARCADE');assert.equal(s.engine.scene,'showroom');assert.equal(s.engine.asset,'ready');assert.equal(s.engine.player,'enabled');assert(s.engine.sharedMultiplayer);assert.equal(s.engine.engineRef,'e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e');assert.deepEqual(s.texture,[1920,1080]);
  await page.waitForFunction(()=>showroomQA.state().render.frame>2&&showroomQA.state().host.count===15);s=await state();assert(s.render.triangles>0&&s.render.triangles<=300000&&s.render.webBudget?.ok,JSON.stringify(s.render));assert(s.geometry.mergedDrawsSaved>0);assert.equal(s.botanical.mode,'budgeted-impostors');assert.equal(s.botanical.instances,480);assert(s.botanical.triangles<=55000);assert(s.render.categoryTriangles&&typeof s.render.categoryTriangles==='object');console.log('PASS R05 actual NexusEngine scene, asset receipt and 16 rooftop stations',JSON.stringify(s.render));
  await page.locator('#world').focus();const before=s.position[2];await page.keyboard.down('w');await page.waitForFunction(z=>showroomQA.state().position[2]<z-.15,before);await page.keyboard.up('w');assert.equal((await state()).engine.player,'enabled');
  // Accessible directory moves the viewer near the intended physical cabinet;
  // actual pointer ray/explicit engagement still has to acquire focus.
  await page.locator('#directory-button').click();await page.locator('[data-game="NXA-000003"]').click();await page.waitForFunction(()=>showroomQA.state().selected==='NXA-000003');await page.locator('#engage').click();await page.waitForFunction(()=>showroomQA.state().engine.focus.phase==='library'&&!showroomQA.state().engine.focus.awaitNeutral);await page.keyboard.press('Enter');await page.waitForFunction(()=>showroomQA.state().engine.focus.phase==='playing'&&showroomQA.state().host.canvasReady);s=await state();assert.equal(s.engine.player,'disabled');assert.equal(s.active,'NXA-000003');assert.equal(s.activeFrames,1);const locked=s.position.slice(),game=page.frames().find(f=>f.url().includes('/games/NXA-000003/'));assert(game);await game.waitForFunction(()=>window.__BUMBLE_STATE__?.mode==='menu');
  await page.locator('#world').focus();await page.keyboard.down('Enter');await page.waitForFunction(()=>showroomQA.state().buttons?.a<0);await game.waitForFunction(()=>window.__BUMBLE_STATE__?.mode==='playing');await page.keyboard.up('Enter');await page.waitForFunction(()=>showroomQA.state().buttons?.a===0);
  const gx=await game.evaluate(()=>window.__BUMBLE_STATE__.player.x);await page.keyboard.down('d');await page.waitForFunction(()=>showroomQA.state().joystick[1]<0);await game.waitForFunction(x=>window.__BUMBLE_STATE__.player.x!==x,gx);assert.deepEqual((await state()).position,locked);await page.keyboard.up('d');await page.waitForFunction(()=>showroomQA.state().joystick[1]===0);await page.keyboard.down('ShiftRight');await page.waitForFunction(()=>showroomQA.state().buttons?.b<0);await page.keyboard.up('ShiftRight');await page.waitForFunction(()=>showroomQA.state().buttons?.b===0);
  const z=(await state()).zoom;await page.mouse.move(640,400);await page.mouse.wheel(0,-250);await page.waitForFunction(x=>showroomQA.state().zoom>x,z);await page.screenshot({path:'showroom-smoke.png'});await page.keyboard.down('d');await page.waitForFunction(()=>showroomQA.state().host.held.includes('KeyD'));await page.keyboard.press('Escape');await page.waitForFunction(()=>showroomQA.state().engine.focus.phase==='library');await page.keyboard.press('Escape');await page.waitForFunction(()=>!showroomQA.state().active&&showroomQA.state().activeFrames===0);assert.equal((await state()).engine.player,'enabled');await page.keyboard.up('d');assert.equal((await state()).engine.focus.phase,'explore');console.log('PASS R05 real Bumble Beez movement, A/B, 1080p screen, camera zoom, exclusive focus, release and session disposal');
  assert.deepEqual(errors,[]);
  const ids=await page.locator('[data-game]').evaluateAll(es=>es.map(e=>e.dataset.game));
  assert.equal(new Set(ids).size,16);
  const outcomes=[];
  for(const id of ids){
   await page.locator('#directory-button').click();
   await page.locator('[data-game="'+id+'"]').click();
   await page.locator('#engage').click();
   await page.waitForFunction(()=>showroomQA.state().engine.focus.phase==='library'&&!showroomQA.state().engine.focus.awaitNeutral);
   await page.keyboard.down('Enter');
   await page.waitForFunction(id=>{const s=showroomQA.state();return s.active===id&&s.host.canvasReady&&s.engine.focus.phase==='playing'},id);
   await page.keyboard.up('Enter');
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>showroomQA.state().engine.focus.phase==='library');
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>showroomQA.state().engine.focus.phase==='explore'&&showroomQA.state().activeFrames===0);
   outcomes.push({id,canvas:true});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS rooftop station launch and return: '+outcomes.length);
  return outcomes;
 }catch(e){console.error('R05 QA STATE',JSON.stringify(await page.evaluate(()=>window.showroomQA?.state()??null).catch(()=>null)));throw e}finally{await page.close()}
}
