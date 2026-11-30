# NexusArcade-VR
Standalone 3D arcade cabinet consumer. Desktop: click cabinet or PLAY CABINET to engage, scroll to zoom, drag to orbit; WASD, Enter/Return (A), Right Shift (B), L (library), Escape (release). WebXR: left thumbstick explores while free, gaze + right A or point + trigger engages, left thumbstick and right A/B play while engaged, left X releases, left Y opens library; head tracking remains independent. The application uses a direct WebGL prototype renderer, not yet a native NexusEngine build.

The Pages build reads the pinned public NexusArcade-Games registry and stages original manifest-verified game bytes. Browser games run in same-origin frames and their canvas output is copied to the cabinet. Per-game mappings are candidates until tested; titles needing pointer or DOM controls have an original-game UI mode. Game-owned browser storage is retained and the last selected title is remembered; this is not universal save-state support.

Run `node scripts/build.mjs` (Node 22; network required), then serve `dist/` via HTTP. Pages deployment: Settings > Pages > Source: GitHub Actions. Only one workflow, deploy.yml. No native OpenXR package or headset validation is implied. Engine integration is pending.

Framework: https://docs.google.com/document/d/1lZLgr2A99EBzMwoLl4iEY7NiFVFG6LjU8snI2eP3ZWI/edit
Build guide: https://docs.google.com/document/d/1eqSuahh8MvZt4N1Flrv4d659R2s_uSPZzjJuTY7DNDU/edit
Registry: https://github.com/LuminaryLabs-Dev/NexusArcade-Games/tree/bf8b7efc5edd536c978cfabe7fb4150b334a5621/registry

## Verification
`node --test scripts/verify.mjs` checks paths, hashes and mappings. `node scripts/smoke.mjs` requires Playwright and a staged dist; it exercises live Bumble Beez input and selection persistence. Actual game saves depend on game-owned browser storage and are not universally supported. Native XR remains pending.

## R03 UX
Physical 16:9 cabinet panel, 1920×1080 dynamic game texture, bounded desktop dolly/orbit, high-DPI framebuffer and a shared input-focus state. Original source resolution is preserved; scaling cannot invent game detail. Games may continue simulating while cabinet focus is released; arbitrary pause/save support is not claimed. WebXR hardware remains unqualified. Both Pages deployments must use the same build bytes; Website's route is a direct static app, not an iframe.

## R05 showroom
The CAD-derived 15-cabinet showroom is the default entry point. `cabinet.html` preserves the R03 single-cabinet fallback. Builds use the pinned NexusEngine Core and Three renderer. Hardware WebXR and all-title gameplay/save qualification are separate gates. The full R04 editable source archive is retained in the shared project workspace: https://drive.google.com/file/d/11FGXsl_6zM5iiXrYunKkM-jw2Yh5il8u/view .

## R06 shared multiplayer preview
Automatic PeerJS numbered rooms, up to sixteen members including the coordinator browser, distributed avatar/cabinet object authority, explicit local solo fallback (`?offline=1`), and a managed HTTPS coordinator option. The app directly installs the pinned Core Network Domain and the explicitly selected Shared Multiplayer candidate extension from NexusEngine-Kits at 9e1c1cf30f2a0201792030b6f4fac6ea9a33cfc9. No hosted authoritative service, TURN, trusted accounts, seamless peer-host migration, full Fusion parity or native device qualification is claimed. The existing Pages workflow runs pinned-source, local real WebRTC 17-client and two-showroom gates before publishing. See Validation/Multiplayer/README.md.
