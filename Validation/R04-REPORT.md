# R04 validation report

| Gate | Actual result |
|---|---|
| Blender archive and runtime | PASS: 9/9 shard hashes, total length and manifest hash; safe archive extraction; real native render/save/export/import |
| Exact original CAD | PASS: 2/2 source hashes, STEP reopen valid, 38 solids, 25 regenerated named parts, source shape/volume checks and no unexplained collisions |
| 62 asset identities | PRESENT: 3 saved integrated candidates, all 62 model roots in each showroom source; 186 candidate-stage appearances, three rendered inspection grids |
| Individual GLB exports | PASS 62/62 clean native import: finite geometry, nonzero triangles, root identity, no external GLB buffers/images |
| Cabinet assembly | 3 rendered candidates; P03 selected for integration review, not fully qualified |
| Showroom assembly | 3 rendered candidates; dense P02 rejected after render timeout; P02 optimized retry and P03 rendered |
| Cabinet LOD exports | PASS structural reimport: 22494, 8146, 1559 triangles, one named live screen each |
| Showroom source GLB | PASS structural reimport: 424152 triangles, 15 cabinets and 15 screens; above proposed 300000 triangle runtime target |
| Optimized showroom GLB | PASS structural reimport: 208932 triangles, 15 cabinets, 15 screens; static triangle target satisfied; measured FPS unknown |
| Game identity mapping | PASS 15 unique cabinet/screen bindings and exact game-specific material names; 45 unique PNG files across 15 sets |
| Focus policy | PASS 10/10 pure Node tests; no actual installed NexusEngine integration |
| Blender Kit / Nex Kit | BLOCKED for executable integration; source/guide reviewed; direct native Blender used instead |
| Engine checkout | BLOCKED: `git ls-remote https://github.com/LuminaryLabs-Dev/NexusEngine.git HEAD` returned Could not resolve host; authenticated source inspection through connector worked; no complete runtime recovery |
| Desktop / WebXR / native gameplay, audio, saves | NOT TESTED for R04 |
| Public deployment | NOT PERFORMED; existing R03 preserved |

## Observed visual findings and corrections

Cabinet P01: reference-faithful CAD shape, plain body, mirrored side artwork. P02: corrected UV orientation, added physical details, stronger material response; dense tiny geometry exceeded budget (70,054 evaluated source triangles). P03: resized side labels, substituted textured perforations, simplified hardware and retained named screen/control roles. Native reimport measured 22,494 triangles. Showroom P01: central island cabinet backs faced entrance and alcove obscured signage. P02: reoriented island fronts, repositioned signage, repositioned stools and added light pools; dense variant timed out and is retained as rejected. Optimized retry rendered. P03: increased output resolution/sampling, reduced cabinet detail costs and exported. LOD1 is the optimized integration candidate, not an FPS measurement.

## Residual issues / decisions

- Rendered source and portable GLB material equivalence, baked roughness/lighting, transparent glazing (display edge and entrance frame are proxies), photorealistic closeup detail, per-asset independent three-pass acceptance, 45 independent artwork-pass approvals, and complete animation/door motion are **not qualified**. Artwork is newly authored abstract title graphics, not original game cover art or live gameplay.
- Cabinet and environment assets are editable grouped Blender masters with independent GLBs; individual standalone .blend files were not created. Individual structural reimport does not establish artistic acceptance. High-detail source and rejected candidate preserved.
- LOD1 removes certain distant decorative submeshes; LOD2 removes additional details. Structural checks pass; independent matched LOD pixel/shape deviation review, dynamic LOD switching, collision clearance and actual performance remain pending. No manufactured geometry claims.
- `focus-kit.mjs` is an actual source candidate referencing the inspected NexusEngine `defineDomainServiceKit` contract, not a verified installed kit. No duplicate engine or fake native provider was introduced. Runtime dependencies, Authoring conversion, render provider, spatial physics, catalog installer/frame/audio bridge, WebXR device and native execution remain open. `Project/Composition/source-lock.json` pins the intended sources.
- No final gameplay video: the images show real Blender assets and attract graphics, not gameplay or headset output. Do not publish them as gameplay evidence. Existing R03 remains authoritative for currently deployed playback.

## Next integration gate

Recover the complete pinned NexusEngine and NexusEngine-Kits sources and actual Blender Kit/Nex runtime. Open/import the optimized showroom through the real Authoring service; confirm materials, screen UVs, binding IDs, poses and engine composition. Test one cabinet through existing NexusArcade catalog and playback, including input release and stale session failure. Only then expand all 15 games and build both web routes; qualify headset and native packaging separately.
