import {test} from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {safePath,verified} from './build.mjs';import {mappedKeys} from '../arcade-host.mjs';
test('path traversal rejected',()=>{for(const p of ['../x','a/../b','/a','a\\b','a/%2e%2e/x','a//b','a?b','a#b'])assert.equal(safePath(p),false);assert.equal(safePath('vendor/three.module.js'),true)});
test('integrity requires both bytes and digest',()=>{const b=Buffer.from('arcade'),sha256=createHash('sha256').update(b).digest('hex');assert(verified(b,{bytes:b.length,sha256}));assert(!verified(b,{bytes:b.length+1,sha256}));assert(!verified(Buffer.from('ARCADE'),{bytes:b.length,sha256}))});
test('input and release mapping',()=>{assert.deepEqual([...mappedKeys({x:-1,y:1,a:true,b:true},'NXA-000003')],['KeyA','KeyS','Space','Enter']);assert.deepEqual([...mappedKeys({x:1,y:-1,a:true,b:true},'NXA-000010')],['KeyD','KeyW','Space','Enter']);assert.deepEqual([...mappedKeys({x:0,y:0,a:false,b:false},'NXA-000003')],[]);assert.deepEqual([...mappedKeys({x:.1,y:-.1,a:true,b:true},'NXA-000004')],['Space','ShiftRight'])});

import '../Tests/focus.test.mjs';
import '../Tests/showroom-contract.test.mjs';
