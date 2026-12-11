# M05-00b — Geometry budget and resolution recovery
Baseline: 43d61959f62e0bf65a0fc175d974c64511249758. Owner reports over 3 million rendered triangles.

## Audit
Exact placement logic and botanical manifest: 480 plants; all LOD0 = 7,556,444 triangles; all LOD1 = 832,044; spawn estimate = 1,164,054; conservative sampled peak (6.5m threshold) = 1,718,602. Old instancing disabled frustum culling. The 25 original skyline model geometry totals 1,784 far / 5,408 near before district instances; M04 replacement towers alone are not sufficient to explain the reported count. Browser/VR draw totals depend on frustum, camera, passes, and stereo eyes.

## Changes
- Restore original desktop 2560x1440 ceiling, 1.5 DPR, MSAA and full WebXR scale on balanced/high. Low/safe retain conservative graphics. Keep 512px star cache by default to isolate crash factors.
- Derive four-view, eight-triangle cutout impostors from each actual authored LOD1 botanical mesh and vertex pigment. Preserve all placements, scale, yaw, garden/bench collision and original assets. Near uses authored LOD1, not LOD0.
- Global assigned foliage budget: 22k low, 55k balanced, 80k high. Nearest plants receive geometry first with hysteresis; all remaining instances have their source-derived impostor.
- Spatial foliage cells use recomputed instance bounds; empty batches hidden. Revised skyline instancing enables frustum culling. Static root merging groups by category and 12m cells where possible.
- Bound M04 legacy fallback (8 sprigs per bed, 6 per hedge); M03 unchanged.
- Debug collects renderer draw counts by category in showroomQA.state().render.categoryTriangles. Global renderer count is authoritative; extra passes may differ.
- Build gates: actual GLB atlas coverage, synthetic determinism, sampled budgets and existing stability/release/sky tests. Browser smoke retains 170k triangle/330 call threshold; additionally verifies foliage budget and diagnostics.

## Acceptance
3M is a symptom, not a confirmed native crash cause. Target total under 300k triangles on typical single-eye views, ideally below existing 170k smoke gate; no live total is claimed. Verify owner GPU, per-category counters, plant appearance/LOD transitions, game entry/exit and physical headset before accepting. No new aesthetic feature work.
