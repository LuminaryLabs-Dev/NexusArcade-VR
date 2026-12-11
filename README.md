# NexusArcade-VR

Browser-first 3D arcade showroom and WebXR client for the 15-title Nexus Arcade catalog.

**Canonical GitHub Pages deployment:** [https://luminarylabs-dev.github.io/NexusArcade-VR/](https://luminarylabs-dev.github.io/NexusArcade-VR/)

The public root and `showroom.html` both open the outdoor rooftop arcade. The rooftop has a central aquarium, 16 playable cabinet stations, and a skyline with 25 distinct building models. Every station uses the shared 15-title library. No route flag is needed: M04 is the default rooftop, with its day/night cycle, revised skyline, inward-facing cabinets and horror elevator. M04 currently runs in solo mode pending multiplayer qualification. Use `?m04=0` to open the previous M03 rooftop, including its shared-room preview. `?m04=1` remains compatible with existing bookmarks. `cabinet.html` opens a standalone cabinet, not a second showroom.

## Runtime and asset pipeline

The browser build uses pinned source revisions:

- **NexusEngine Core:** `0.0.4`, commit `e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e`.
- **NexusEngine-Kits Shared Multiplayer:** commit `9e1c1cf30f2a0201792030b6f4fac6ea9a33cfc9`.
- **Browser renderer:** Three.js `0.186.1` / GLTFLoader / WebGL.
- **Networking and bundling:** PeerJS `1.5.5`; esbuild `0.25.12`.

The browser provider mounts the CAD-derived showroom GLB through the NexusEngine asset registry. The runtime uses the engine's scene, world, player, action-locomotion, camera, asset and network domains, plus the selected Shared Multiplayer extension and the project-local Arcade Focus kit. Three.js handles browser-side GLTF rendering and cabinet-screen composition. This is an actual pinned NexusEngine browser integration; it is not a native Unity build or a native OpenXR package.

`showroom-bindings.json` maps and validates the 15 cabinet roots and screen/material identities. It is a runtime GLB binding manifest, not NexusEngine Authoring serialization. The editable CAD/STEP and Blender production sources are retained under `Assets/ProductionSource/`, `Assets/Cabinet/` and `Assets/Showroom/`; the R04 asset inventory records 62 model identities. The R04 screen artwork is authored title artwork, not original game cover art or gameplay capture.

The build reads the pinned [NexusArcade-Games registry](https://github.com/LuminaryLabs-Dev/NexusArcade-Games/tree/bf8b7efc5edd536c978cfabe7fb4150b334a5621/registry), stages 15 titles, and verifies every source file against its manifest byte count and SHA-256. The build allowlist is limited to `LuminaryLabs-Dev/NexusArcade-Games` and the `the-long-haul` source in `LuminaryLabs-Publish/TheLongHaul`.

## Controls

### Desktop

- `WASD` walks; drag to look; mouse wheel zooms.
- Click a nearby cabinet to engage, or approach a selected cabinet and use **PLAY CABINET**.
- **GAMES** opens the title directory; **GAME UI** switches the active title to its original UI mode; **ENTER VR** requests an immersive session.
- While a cabinet is engaged: `Enter` / `Return` = A, `Right Shift` = B, and `Escape` releases the cabinet.

### WebXR

- Requires a browser that supports `immersive-vr` and the `local-floor` feature.
- Head tracking controls the view; the left thumbstick moves around the rooftop.
- Point a controller at a nearby cabinet and pull its trigger to engage. While engaged, the left thumbstick maps to the game's joystick, right A/B map to the game's A/B actions, and left X releases the cabinet.
- Controller rays can send pointer input to the cabinet screen. The desktop **GAMES** directory is not an in-world VR menu; VR selection uses the physical cabinet layout.
- `?offline=1` bypasses shared-room connection and starts solo mode. Use it before entering VR if the shared-room service is unavailable; the reconnect/solo buttons are desktop UI.

The WebXR code path is implemented, but no physical headset session, controller-ergonomics review or native OpenXR qualification is claimed.

## Rooftop multiplayer

The rooftop uses automatic sequential rooms with a capacity of 16 members, including the peer-host browser, shared avatar state, cabinet occupancy and exclusive cabinet engagement. The deployed configuration is `peer-host-preview` with `peerjs-cloud-preview` signaling and `endpoint: null`.

A managed HTTPS coordinator can be selected with `NEXUS_ROOM_ENDPOINT`; `Services/RoomCoordinator/start.mjs` is the service entrypoint, but no managed coordinator endpoint is deployed for the Pages site. The current preview therefore has browser-hosted room authority. If that host is lost, the room is fenced; seamless peer-host migration, trusted accounts, a durable hosted room service and a separately operated TURN service are not claimed.

The earlier 17-client proof and rooftop two-client checks used PeerJS/WebRTC with controlled signaling or relay infrastructure. They validate the peer gateway and cabinet authority path, not public PeerJS Cloud reachability or cross-WAN/NAT behavior. See [Validation/Multiplayer/README.md](Validation/Multiplayer/README.md) and the [R06 Pages qualification record](Validation/R06-pages-qualification.md).

## M05-00 graphics stability

M04 remains the default. M05-00b restores the original 2560×1440 desktop ceiling, DPR 1.5, MSAA and native XR framebuffer scale in balanced/high profiles, while keeping the smaller 512px procedural star cache by default. The 480 original botanical placements use source-baked eight-triangle, four-view cutout impostors at distance and authored LOD1 meshes nearby, capped at 55,000 assigned foliage triangles in balanced mode (22,000 low; 80,000 high). M03 remains unchanged. Debug mode shows actual renderer triangle counters and per-category instrumentation.

| Query | Purpose |
| --- | --- |
| `?debug=1` | FPS, draw calls, triangles, textures, operation receipts and previous local checkpoint |
| `?compat=1&debug=1` | Full-resolution M04; isolates MSAA, new sky/skyline/lighting, dynamic cabinet and foliage LOD transitions |
| `?cabinetLod=dynamic&debug=1` | Restore distance-based cosmetic cabinet upgrades (default reduced, high dynamic) |
| `?foliageLod=proxy&debug=1` | Disable near foliage mesh transitions without removing plants |
| `?msaa=0&debug=1` | Disable MSAA while retaining full resolution |
| `?safe=1&debug=1` | M04 safe profile: compatibility sky, original city, no dynamic M04 lighting, conservative scale |
| `?sky=0&debug=1` | Disable M04 sky and its cache |
| `?skyline=0&debug=1` | Skip revised skyline GLB, keep original city geometry |
| `?atmosphere=0&debug=1` | Freeze M04 sky clock and disable dynamic city/rooftop lighting |
| `?quality=low&debug=1` | Conservative rendering, keep M04 features |
| `?quality=high&debug=1` | Original resolution/MSAA, 1024px star cache, larger plant budget and near skyline tiers |
| `?m04=0&offline=1` | Previous M03 solo control |

M05-00c corrects a growing engine operation-receipt ledger: continuous locomotion uses the pinned NexusEngine pure kernel and engine-owned state updates, not the durable command API. This common movement correction also applies to M03; its rendering and layout are unchanged. M04 balanced cabinets retain their reduced authored geometry even when approached or engaged (only cosmetic fine hardware is omitted); high retains dynamic upgrades. M04 diagnostic modes preserve its cabinet rows and horror elevator. WebGL context loss stops the frame loop and offers safe-mode or M03 reload. Native browser crashes may prevent handlers from running; local checkpoints are not crash telemetry. Hardware retest is required. See [M05-00 validation](Validation/M05-00-stability.md).

## Build and verification

Use Node 22 and network access:

```sh
node scripts/build.mjs
node --test scripts/verify.mjs
node scripts/smoke.mjs
```

`node scripts/build.mjs` creates `dist/` from the pinned engine, kit and game sources. `node scripts/smoke.mjs` requires Playwright and a staged `dist/`; it runs the browser showroom, representative game-input and local PeerJS/WebRTC checks. There is no root npm package manifest; use the direct Node commands above.

The existing GitHub Pages workflow is [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). It packages the site on pushes to `main` and publishes `dist/`; qualification is a separate step before pushing. Match `showroom-build.json` to the release commit, then open the ordinary Pages entry point and launch and exit a cabinet.

## Validation boundaries

- The 15 game entry pages are staged independently of the 16 cabinet stations. Cutover checks covered launching and leaving a session from each station, not completing every game.
- Bumble Beez is the representative full gameplay/input qualification. The other titles have canvas-load evidence, not complete per-title control, save or progression certification.
- The registry currently marks Knockout Circuit, The Long Haul and Stormbound: Shelter Run as `offlineReady: false`.
- Game-owned browser storage is retained where each title supports it; universal cross-title save-state support is not claimed.
- Physical WebXR hardware, native OpenXR packaging and production WAN multiplayer remain separate qualification gates.

See [Validation/R06-pages-qualification.md](Validation/R06-pages-qualification.md), [Validation/R05-browser-qualification.md](Validation/R05-browser-qualification.md) and [Validation/R04-REPORT.md](Validation/R04-REPORT.md).

## Project standards and source records

- Framework: https://docs.google.com/document/d/1lZLgr2A99EBzMwoLl4iEY7NiFVFG6LjU8snI2eP3ZWI/edit
- Build guide: https://docs.google.com/document/d/1eqSuahh8MvZt4N1Flrv4d659R2s_uSPZzjJuTY7DNDU/edit
- R04 editable source archive: https://drive.google.com/file/d/11FGXsl_6zM5iiXrYunKkM-jw2Yh5il8u/view

This repository has no root-level `LICENSE` file. The engine, kit and game payloads remain subject to their respective upstream terms; this README does not grant additional redistribution rights.
