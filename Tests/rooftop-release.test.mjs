import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
const file=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('the release root mounts the rooftop without an opt-in or indoor fallback',()=>{
 const html=file('index.html'), entry=file('Providers/Browser/showroom.mjs');
 assert.match(html,/<small>ROOFTOP ARCADE<\/small>/);
 assert.match(html,/Loading 16 cabinets/);
 assert.match(html,/src="\.\/showroom\.js"/);
 assert(!/\.get\(['"]rooftop['"]\)/.test(entry),'A room query must not select the default scene');
 assert.match(entry,/roomFinish=buildRooftop\(/);
 assert(!/roomFinish=detailRoom\(/.test(entry),'The removed indoor showroom must not return as fallback');
});
test('old showroom links resolve to the canonical rooftop without preserving obsolete room mode',()=>{
 const html=file('showroom.html'), code=html.match(/<script>([\s\S]+?)<\/script>/)?.[1];
 assert(code);
 const origin='https://luminarylabs-dev.github.io/NexusArcade-VR/';
 for(const tail of ['', '?rooftop=corner', '?rooftop=1&offline=1#play']){
  const old=new URL('showroom.html'+tail,origin);let final;
  runInNewContext(code,{URL,URLSearchParams,location:{href:old.href,search:old.search,hash:old.hash,replace:u=>{final=u.href}}});
  assert.equal(final,origin+(old.searchParams.has('offline')?'?offline=1#play':''));
 }
 assert.match(file('cabinet.html'),/id="world"/,'The independent cabinet entry remains available');
});

test('M04 is default and M03 is an explicit fallback',()=>{
 const declaration=file('Providers/Browser/showroom.mjs').match(/^const m04Mode=.*;$/m)?.[0];
 assert(declaration);
 for(const [search,want] of [['',true],['?m04=1',true],['?offline=1',true],['?roofQA=1',true],['?m04=0',false],['?m04=0&offline=1',false]]){
  assert.equal(runInNewContext(declaration+'m04Mode',{URLSearchParams,location:{search}}),want,search);
 }
});
