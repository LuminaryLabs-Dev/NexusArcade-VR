# NexusArcade-VR

Browser-first 3D arcade showroom and WebXR client for the live Nexus Arcade browser catalog.

**Canonical GitHub Pages deployment:** [https://luminarylabs-dev.github.io/NexusArcade-VR/](https://luminarylabs-dev.github.io/NexusArcade-VR/)

The public root and `showroom.html` both open the outdoor rooftop arcade. The rooftop has a central aquarium, 16 playable cabinet stations, and a skyline with 25 distinct building models. Every station uses the shared live browser library. No route flag is needed: M04 is the default rooftop, with its day/night cycle, revised skyline, inward-facing cabinets and horror elevator. M04 currently runs in solo mode pending multiplayer qualification. Use `?m04=0` to open the previous M03 rooftop, including its shared-room preview. `?m04=1` remains compatible with existing bookmarks. `cabinet.html` opens a standalone cabinet, not a second showroom.

## Going Up and the rooftop regulars

The default rooftop opens with Pixel in a 20-second elevator scene. Walking, selecting a game from the directory, pressing the VR trigger or choosing **SKIP INTRO** takes you straight to the roof. Use `?intro=0` for a direct visit. Reduced motion skips the ride and pauses the regulars’ ambient choreography. Sound starts on the first pointer or keyboard interaction and can be muted in the navigation bar. The existing horror elevator behind the arrival point remains a separate destination.

The rooftop stages 22 regulars across 12 procedural toy designs. Each has three available colorways and five local key poses blended with activity-specific motion. The arcade spectators and celebrations are ambient performances independent of actual score data. Cabinet players shrink away on approach to clear the controls. The arrivals, counters and crowds are omitted in safe mode and the legacy M03 room.

## Runtime and asset pipeline

The browser build uses pinned source revisions:

- **NexusEngine Core:** `0.0.4`, commit `e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e`.
- **NexusEngine-Kits Shared Multiplayer:** commit `9e1c1cf30f2a0201792030b6f4fac6ea9a33cfc9`.
- **Browser renderer:** Three.js `0.186.1` / GLTFLoader / WebGL.
- **Networking and bundling:** PeerJS `1.5.5`; esbuild `0.25.12`.

The browser provider mounts the CAD-derived showroom GLB through the NexusEngine asset registry. The runtime uses the engine's scene, world, player, action-locomotion, camera, asset and network domains, plus the selected Shared Multiplayer extension and the project-local Arcade Focus kit. Three.js handles browser-side GLTF rendering and cabinet-screen composition. This is an actual pinned NexusEngine browser integration; it is not a native Unity build or a native OpenXR package.

`showroom-bindings.json` maps and validates the 15 cabinet roots and screen/material identities. It is a runtime GLB binding manifest, not NexusEngine Authoring serialization. The editable CAD/STEP and Blender production sources are retained under `Assets/ProductionSource/`, `Assets/Cabinet/` and `Assets/Showroom/`; the R04 asset inventory records 62 model identities. The R04 screen artwork is authored title artwork, not original game cover art or gameplay capture.

The pinned 15-title catalog supplies the original physical bindings and cover art. Each cabinet reads the Games registry at runtime, filters browser entries, and uses the pinned NexusArcade BrowserInstaller and a scoped service worker to verify and cache games on demand. Serve from HTTPS or localhost. On Switchyard press A / Enter to start, advance or retry. Move left, up and right for switches A, B and C, down for turbo, and use A / Enter and B / Right Shift for north and south signals. Double-tap B to reserve the high line. Double-tap Y or E to pause. Move the stick to highlight a choice on the station sign, then press A to select it.

## Game-owned cabinet UI

The rooftop and standalone cabinet use the same verified player. After a successful mount, the host chooses a presentation for that session. Exiting to the library clears that choice.

- A package that supplies a cabinet adapter through the scene’s `cabinet` field owns its board when the player signals `nexus-board`. The host copies that board directly. It skips mirrored labels, extra menus and the handoff tint.
- For a self-contained spatial game, set `"data-nexus-ui": "spatial"` in `interface.root` in the signed scene or put the same attribute on the playable canvas before mounting finishes. Marking the canvas selects it ahead of larger helper canvases. Draw the controls, tutorial, settings, feedback and results in the world. Keep the primary actions and retry available with cabinet input. Spatial games never need the original-page viewer.
- Older games without a board or declaration retain the cabinet’s existing controls and prompts. A board can explicitly request these helpers with `data-nexus-ui="host"`. A board declaration determines presentation only. Physical VR acceptance requires actual headset testing.

Display clicks and controller rays map through the same aspect-ratio fit as the game image. The black margins ignore input. Move the mouse to the navigation area or use Tab for desktop navigation during a game. Escape or left X returns to the library and a second press leaves the cabinet. Run the focused checks with `node --test Tests/cabinet-console.test.mjs Tests/switchyard-controls.test.mjs`.

## Controls

### Desktop

- `WASD` walks; drag to look; mouse wheel zooms.
- Click a nearby cabinet to engage, or approach a selected cabinet and use **PLAY CABINET**.
- **GAMES** opens the directory. **GAME UI** opens the original controls for compatible older titles. **ENTER VR** requests an immersive session.
- While a cabinet is engaged: `Enter` / `Return` = A, `Right Shift` = B, and `Escape` goes back one level.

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

## M05-00 graphics stability and platform policy

M04 is the default. Desktop browsers start in compatibility mode: up to 1920×1080, DPR 1, no MSAA, fixed reduced authored cabinet LOD, source-baked foliage impostors and simplified distant city. A per-frame flat-web governor reserves required geometry and limits total triangle submissions to 300,000, targeting 260,000. If required geometry alone exceeds the ceiling it stops with a diagnostic rather than hiding interactive or collision-critical surfaces. Decorative geometry may be omitted under pressure. The 1080p cabinet texture remains unchanged. M05-00e packages a separate source-derived cabinet GLB using pinned Meshoptimizer 0.25.0; original screen/marquee/side artwork, object names, transforms and material bindings are preserved. All 15 source cabinet assets are capped at 9,500 triangles before per-frame culling; cabinet 16 is a clone. Transmissive glass uses an inexpensive transparent coating in M04. The original source remains unchanged for the legacy M03 route.

Meta Quest/Oculus Browser is recognized automatically (or use `?platform=quest`). Quest uses the full M04 environment and the headset's recommended WebXR framebuffer scale (1.0) in immersive sessions. Flat preview remains budgeted; the desktop governor is not applied to stereo rendering. Hardware validation remains separate. M03 is an explicit legacy diagnostic fallback, not the new performance target.

| Query | Purpose |
| --- | --- |
| `?debug=1` | Web compatibility, FPS, triangles, budget and receipt diagnostics |
| `?platform=quest&debug=1` | Select Quest environment; enter immersive VR at native recommended scale |
| `?compat=0&debug=1` | Enable full M04 effects on desktop; the flat 300k cap still applies |
| `?quality=high&debug=1` | Higher flat resolution (2560×1440 ceiling); still budgeted |
| `?compat=0&sky=0&debug=1` | Isolate procedural sky |
| `?compat=0&skyline=0&debug=1` | Isolate revised skyline |
| `?compat=0&cabinetLod=dynamic&debug=1` | Restore cosmetic cabinet LOD transitions for diagnosis |
| `?foliageLod=proxy&debug=1` | Use foliage proxies only |
| `?safe=1&debug=1` | Conservative emergency profile |
| `?m04=0&offline=1` | Previous M03 solo route (legacy; excluded from M04 flat ceiling) |

The locomotion adapter retains no durable per-frame operation receipts. Context loss stops rendering and offers recovery links. Native process failures may bypass JavaScript. See [geometry](Validation/M05-00b-geometry.md), [locomotion](Validation/M05-00c-proximity.md) and [platform/budget](Validation/M05-00d-platform-budget.md) validation records.

## M05-01/02/03 — dynamic rooftop art

The M04 rooftop now includes 16 elevated, double-faced neon genre signs (one shared text atlas, three draws), a world-planar shader floor, and drifting depth-tested cloud volumes. Four original Luminary website shader studies are vendored at the pinned [source revision](https://github.com/LuminaryLabs-Dev/Website/tree/99f2240c213dc4d6c4cd67f7e566bd887bb0f708/shader/library): Interference Laboratory (034), Harmonic Ocean (037), Anodized Perforation (263), Gilded Flock (736). The original GLSL and common library are unchanged; `Assets/Shaders/Luminary/source-lock.json` records upstream Git blobs. The shader is confined to a flush circular optical-glass inlay in the actual arcade area (outer radius 10.70 m, inner radius 3.08 m around the aquarium), with narrow satin-metal rims, a turquoise edge highlight, view-dependent Fresnel sheen and simulated under-glass depth. The garden and perimeter floor remain the original deck material; opaque station discs are removed only while the shader floor is enabled so the inlay remains continuous. All cabinet controls, collision bounds, and thin station marker rings are retained. The glass is an opaque material treatment, not a transmission or reflection render pass. M05-02c adds a 25 mm raised dark-metal grate over the glass: one 320-triangle opaque alpha-tested annulus with 45 mm radial bars and 240 mm concentric ring spacing. Its openings reveal the animated glass and its edges glow according to the same crossfaded shader RGB/luminance. A bounded, height- and normal-dependent material tint gives nearby lower cabinet faces approximate upward light spill; no real-time global illumination, extra lights or extra render passes. Distant subpixel cells converge to a filtered representation. The fixed decorative station light pools are suppressed with the grate, and the surrounding deck and collision layout are unchanged. It changes every 300 seconds with a 12-second crossfade, using two RGBA8 targets and no extra WebGL context. Web renders one 384² pass at most 12 Hz; Quest 512² at most 15 Hz. Low profile uses 256²/8 Hz.

Clouds use small view-aligned density-slice volumes with opaque geometry depth testing and a soft building-height/footprint mask. Web uses 3×5 slices; Quest 4×8. The density fades around the solid roof and foreground buildings rather than intersecting player or cabinet geometry. No fullscreen raymarch, transmission pass or depth prepass is added. These are approximate local volumes, not a physically simulated cloud/weather system. Shader and cloud animation respect reduced-motion settings.

The effects are independently disableable with `?signs=0`, `?floor=0`, `?clouds=0`, `?grate=0` (exposed glass) or `?features=0`; `?safe=1` disables all three and M03 is unchanged. The browser budget still includes the auxiliary shader pass. See [M05 art validation](Validation/M05-visual-features.md).

## M05-04 — contemporary city and irregular street network

M04 uses the original 25 landmark meshes and new contemporary facade atlases: neutral concrete/stone, muted glass and metal cladding, realistic floor datums, window mullions, blinds and separate warm/cool occupancy emission. A low-cost analytic horizon sheen is restricted to glazed surfaces; no environment render target, transmission, or extra reflection pass is used. Foreground atlases are 512 px on web and 768 px on Quest instead of the previous 1024 px. District meshes keep lightweight envelope prototypes, with small rooftop utility housings. The surrounding blocks follow four deterministic, shared-corner skewed grids with varied road widths (5.8–7.9 m), sidewalks, broken lane paint and selected pedestrian crossings. Buildings align to their local block axes and avoid road/landmark clearances; the primary avenue and landmark placement remain. Web applies a lower distant building density. No arcade features or collision bounds change. `?city=legacy` restores the prior city appearance and block plan, as does safe mode. See [M05-04 validation](Validation/M05-04-modern-city.md).

## M05-05A — skyline architectural massing

The twelve highest projected-coverage landmarks are reconstructed from editable meter/story recipes (`Project/Scenes/m05-hero-massing.mjs`). Their accepted land parcels, orientation and street clearances are preserved; height, podiums, stepped and tapered masses, paired towers, crowns and coarse facade bands are upgraded. Three silhouette-consistent LODs use existing facade atlases and the original scene renderer. `?massing=0` retains the M05-04 architecture for comparisons; `?city=legacy` and M03 are unchanged. The browser gate and actual render-evidence gallery are required; see [M05-05A](Validation/M05-05A.md).

## M05-05B — architectural rooftop equipment

Sixteen reusable meter-scale kit families, with semantic near/middle/far meshes and a shared 256px atlas, are assembled on the actual roof sockets and verified district roof rectangles. Hero equipment follows its building LOD; district equipment is instanced by sector/family/tier. The complete all-visible equipment budget is 10,000 triangles, with optional distant equipment removed first if required. No extra lights, reflections or rendering passes. `?roofkit=0` restores the preceding A appearance (including its simple district housings). Source recipes live in `Project/Scenes/m05-roof-kit.mjs`; the build exports a portable GLB catalog and manifest. See [M05-05B](Validation/M05-05B.md).

## M05-05C — contemporary facade materials

Eight architectural facade systems cover all 25 landmarks. The twelve hero meshes retain their massing and roof sockets, but wall UVs now follow their local bay lengths and vary by face; restrained near-LOD piers, fins and balcony ledges are baked into existing meshes. Existing four-map atlas layout and resolution budgets are unchanged. Suite-level occupancy, blinds and warm/cool emission are distinct from daytime albedo, and analytic glazing uses the existing atmospheric daylight value, with no new lights or reflection passes. `?facades=0` restores B; combine `?facades=0&roofkit=0` for A or `?facades=0&massing=0` for M05-04. See [M05-05C](Validation/M05-05C.md).

## M05-05D — connected urban density and street realism

Preserves the C landmark parcels, base district layout and roof equipment. Adds four skewed corner neighborhoods and complementary infill with six low/mid-rise forms, a connected intersection graph and differentiated avenues, collectors, local streets and alleys. Continuous sector-batched asphalt, raised sidewalks, curb faces, crossings, access drives, parking pockets, planted gardens/plazas, street furniture and parked vehicles use static indexed and instanced geometry. Three shared 512px infill atlases carry floor-accurate 3/6/9-storey patterns; existing C atlases stay unchanged. Ground tones shift from purple to muted urban-earth colors. No additional scene lights, traffic simulation or reflection passes. `?urban=0` restores C; historical comparison scripts use that toggle. See [M05-05D](Validation/M05-05D.md).

## M05-05E — refined atmosphere and natural daylight

The E atmosphere is integrated with the qualified D street graph and district inventory. Default entry is clear morning; the original 720-second solar cycle remains continuous. Tilted sunlight, brighter blue sky with scattered procedural high clouds, warm bounce, neutral distance haze and a graded outer terrain mesh improve separation and preserve the urban datum. All city/arcade lighting uses existing lights and one analytic sky triangle; no new sky texture allocation in web compatibility, reflection capture, or additional scene render pass. `?airgrade=original` compares the original E grade on the D city, `?atmosphereE=0` restores D lighting; safe and legacy remain isolated. See [M05-05E](Validation/M05-05E.md).

## Build and verification

Use Node 22 and network access:

```sh
node scripts/build.mjs
node --test scripts/verify.mjs
node scripts/smoke.mjs
```

`node scripts/build.mjs` creates `dist/` from the pinned engine, kit and game sources. `node scripts/smoke.mjs` requires Playwright and a staged `dist/`; it runs the browser showroom, representative game-input and local PeerJS/WebRTC checks. There is no root npm package manifest; use the direct Node commands above.

On each push to `main`, [deploy.yml](.github/workflows/deploy.yml) runs `node scripts/build.mjs --package-only` and publishes `dist/` to [the rooftop arcade](https://luminarylabs-dev.github.io/NexusArcade-VR/). Run the Chromium render and shader checks separately with `node scripts/smoke-web-budget.mjs` after staging `dist/` and installing Playwright with Chromium. Match `showroom-build.json` to the release commit, then open the ordinary Pages entry point and launch and exit a cabinet.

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
