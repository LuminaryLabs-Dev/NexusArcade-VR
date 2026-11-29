# NexusArcade-VR
Standalone 3D arcade cabinet consumer. Desktop: WASD, Enter/Return (A), Right Shift (B), Escape (library). WebXR: left thumbstick, right A/B, left X (library). The application uses a direct WebGL prototype renderer, not yet a native NexusEngine build.

The Pages build reads the pinned public NexusArcade-Games registry and stages original manifest-verified game bytes. Browser games run in same-origin frames and their canvas output is copied to the cabinet. Per-game mappings are candidates until tested; titles needing pointer or DOM controls have an original-game UI mode. Game-owned browser storage is retained and the last selected title is remembered; this is not universal save-state support.

Run `node scripts/build.mjs` (Node 22; network required), then serve `dist/` via HTTP. Pages deployment: Settings > Pages > Source: GitHub Actions. Only one workflow, deploy.yml. No native OpenXR package or headset validation is implied. Engine integration is pending.

Framework: https://docs.google.com/document/d/1lZLgr2A99EBzMwoLl4iEY7NiFVFG6LjU8snI2eP3ZWI/edit
Build guide: https://docs.google.com/document/d/1eqSuahh8MvZt4N1Flrv4d659R2s_uSPZzjJuTY7DNDU/edit
Registry: https://github.com/LuminaryLabs-Dev/NexusArcade-Games/tree/bf8b7efc5edd536c978cfabe7fb4150b334a5621/registry

## Verification
`node --test scripts/verify.mjs` checks paths, hashes and mappings. `node scripts/smoke.mjs` requires Playwright and a staged dist; it exercises live Bumble Beez input and selection persistence. Actual game saves depend on game-owned browser storage and are not universally supported. Native XR remains pending.
