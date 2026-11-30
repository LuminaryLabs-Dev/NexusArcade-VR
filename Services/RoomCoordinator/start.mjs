import {readFile} from 'node:fs/promises';
import {createCoordinator} from '@luminarylabs/nexus-shared-multiplayer/coordinator';
import {createArcadeProfile} from '../../Kits/Multiplayer/arcade-profile.mjs';
import {readShowroomData} from '../../scripts/showroom-source.mjs';
import {isWithinRoom,registryRef,validateBindings} from '../../Project/Scenes/scene-contract.mjs';
const {layout,bindings}=readShowroomData();
const cabinets=validateBindings(layout,bindings,{registryRef,games:layout.cabinets});
const profile=createArcadeProfile(cabinets,isWithinRoom);
const buildId=process.env.NEXUS_BUILD_ID; if(!buildId)throw Error('NEXUS_BUILD_ID is required');const config={...JSON.parse(await readFile(new URL('../../Project/Multiplayer/room-config.json',import.meta.url),'utf8')),buildId};const origins=(process.env.NEXUS_ALLOWED_ORIGINS??'http://localhost:8080').split(',');const {server}=createCoordinator({config,...profile,origins,checkpointPath:process.env.NEXUS_CHECKPOINT_PATH});server.listen(Number(process.env.PORT??8787),process.env.BIND_HOST??'127.0.0.1',()=>console.log('Local coordinator listening',server.address()));
