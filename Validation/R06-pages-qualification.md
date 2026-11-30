# R06 Pages Qualification Record

**Status:** R06 browser showroom and multiplayer preview deployed. This record distinguishes the verified browser build from production-network and hardware-XR claims.

## Release target and deployment

- **Repository:** `LuminaryLabs-Dev/NexusArcade-VR`
- **Branch:** `main` (the only branch present at qualification)
- **R06 product baseline:** [`d8d7c71726433599cbe32a953e2b60f0e49af51f`](https://github.com/LuminaryLabs-Dev/NexusArcade-VR/commit/d8d7c71726433599cbe32a953e2b60f0e49af51f)
- **Canonical Pages URL:** https://luminarylabs-dev.github.io/NexusArcade-VR/
- **Workflow run:** [`46353551169`](https://github.com/LuminaryLabs-Dev/NexusArcade-VR/actions/runs/46353551169)
- **Jobs:** build `141632317344` — success; deploy `141634842156` — success.
- **Pages artifact:** [`github-pages` / `15348050395`](https://github.com/LuminaryLabs-Dev/NexusArcade-VR/actions/runs/46353551169/artifacts/15348050395), 4,387,097 bytes.
- **Artifact ZIP SHA-256:** `2879f6ff4f7132a8380cee17dad6692433b2f67b645865abc4476e5f6f49fbcf`.
- The deploy action reported success and evaluated the exact canonical Pages URL above.

This is the R06 product-build evidence at `d8d7c717`. A documentation-only follow-up on `main` rebuilds the same product sources and changes the generated build ID to the follow-up commit; the subsequent Pages workflow must pass independently.

## Pinned build identity

| Component | Pinned value |
|---|---|
| NexusEngine Core | `0.0.4` — `e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e` |
| NexusEngine-Kits Shared Multiplayer | `9e1c1cf30f2a0201792030b6f4fac6ea9a33cfc9` |
| NexusArcade-Games registry | `bf8b7efc5edd536c978cfabe7fb4150b334a5621` |
| Three.js | `0.186.1` |
| PeerJS | `1.5.5` |
| esbuild | `0.25.12` |
| Build ID | `d8d7c71726433599cbe32a953e2b60f0e49af51f` |

The browser bundle contains the pinned NexusEngine runtime and selected kit source (792 source modules in the build log). The runtime scene mounted 15 GLB cabinets and reported 194,554 triangles, 102 calls and frame 3 in the engine smoke.

## Artifact integrity and content

Local inspection of the downloaded Pages artifact passed:

| Check | Observed | Result |
|---|---:|---|
| Cabinet instances / layout entries / bindings | 15 / 15 / 15 | Pass |
| Unique catalog game IDs | 15 | Pass |
| Game entry files present | 15/15 | Pass |
| `showroom.js` | 2,042,239 bytes | Pass |
| Bundle SHA-256 | `fc399eb1589d8076267ff78a49b77fb28105ec0435afd66da3d6f85e6ceee0c6` | Matches build metadata |
| Compressed showroom GLB | 1,999,417 bytes | Pass |
| Compressed GLB SHA-256 | `ddd159ad5ed19f316c49ce63a6a1789fc21a9510a8ea27db59c3ebdc83eadfb9` | Matches source |
| Uncompressed showroom GLB | 6,704,796 bytes | Pass |
| GLB SHA-256 | `132fbd0e83f08ab0aae2738e06cbd0b348e165a88eed6eca73ca35e17087d8e0` | Matches build metadata |
| `multiplayer-config.json` build ID | `d8d7c71726433599cbe32a953e2b60f0e49af51f` | Matches build |

A local HTTP server returned HTTP 200 and HTML for all 15 catalog entry pages. `node --check showroom.js` passed. The `index.html` and `showroom.html` entry files are identical.

## Automated qualification

The GitHub Actions build log records:

- **Contract tests:** 19 passed, 0 failed.
- **Shared multiplayer tests:** 36 passed, 0 failed.
- **17-client PeerJS/WebRTC proof:** rooms `[16, 1]`; one room winner per room; 16 replicated clients; room isolation passed; coordinator-loss fencing passed.
- **Two-showroom browser proof:** remote avatar, exclusive cabinet occupancy, lease transfer and live game passed.
- **NexusEngine scene proof:** scene accepted, asset receipt validated, 15 GLB cabinets mounted.
- **Representative gameplay proof:** Bumble Beez directional movement, A/B animation, cabinet release, isolation, re-engagement and library/session lifecycle passed.
- **Catalog canvas proof:** all 15 game canvases reported ready.
- **Browser UX proof:** 1080p screen texture, framing, zoom and explicit cabinet engagement passed.
- **Pages build and deploy jobs:** both succeeded.

The 15-title canvas check is not a full playthrough of every game. Bumble Beez is the representative full input path; the other 14 titles are not thereby certified for all controls, saves, progression or end states.

## Multiplayer deployment boundary

The deployed artifact's `multiplayer-config.json` records:

- `enabled: true`
- `capacity: 16`
- `allocation: sequential`
- `coordinator: peer-host-preview`
- `signaling: peerjs-cloud-preview`
- `endpoint: null`

The browser smoke script starts a local PeerServer on `127.0.0.1`, injects its peer options into the test pages, and sets `iceServers: []`. The proof uses actual PeerJS/WebRTC transport, but it does **not** test public PeerJS Cloud reachability, internet-wide NAT traversal or the deployed default ICE configuration.

`Services/RoomCoordinator/start.mjs` is present as a managed coordinator entrypoint, and `NEXUS_ROOM_ENDPOINT` can select an HTTPS endpoint at build time. No managed coordinator endpoint is configured for the Pages deployment. The current room authority is a browser peer host; if that host is lost, the room is fenced rather than transparently migrated. There is no separately operated TURN service, trusted account system or durable hosted room service in this release. `?offline=1` bypasses shared-room startup and enters solo mode.

The 36-test suite also exercises a local HTTP coordinator and its persistence/restart path. Those local tests do not mean that the coordinator has been deployed.

## WebXR and game-content boundary

- The WebXR `immersive-vr` path is present and requests `local-floor`; no physical headset/controller session was run for this qualification.
- No native OpenXR package or Unity build is produced by this repository.
- The GLB binding manifest validates cabinet and screen identities; it is not a native NexusEngine Authoring serialization.
- The registry flags `NXA-000006` Knockout Circuit, `NXA-000008` The Long Haul and `NXA-000009` Stormbound: Shelter Run as `offlineReady: false`.
- Game-owned browser storage is retained where supported; universal save-state or cross-title progression is not verified.

## Repository and source audit

The GitHub tree contained 99 entries and only the `main` branch. No submodule entries, `.gitmodules`, `.gitattributes`, root `package.json` or root `LICENSE` file were found. The build uses direct Node scripts, pins the engine, kit and registry revisions, and verifies each staged game file against manifest byte counts and SHA-256 values. The editable CAD/STEP and Blender source assets remain in the repository; the R04 editable source archive is retained in the Luminary Labs shared drive.

The repository has no blanket root license. Engine and game payload rights remain governed by their respective upstream sources.

## Warnings and unverified checks

- esbuild reported a duplicate `publicEntries` key in the pinned NexusEngine world manifest at `src/core-domains/world/domain.manifest.js:26-27`. The build completed; this upstream file was not modified.
- GitHub Actions emitted Node 20 deprecation notices for the existing action versions, which were being forced to Node 24. The workflow was not changed.
- The local container could not initialize Chromium's EGL/ANGLE renderer, so no local WebGL screenshot was captured. The GitHub Actions Playwright browser run passed.
- A direct web fetch of the Pages URL in this session returned a cache miss; the GitHub Pages deploy action itself reported success and returned the exact canonical environment URL.

## Qualification conclusion

The R06 browser showroom, 15-title catalog staging, engine scene mount, representative cabinet/game controls, local PeerJS/WebRTC room proof and GitHub Pages deployment are verified for the recorded baseline. Production WAN multiplayer, a hosted coordinator, physical WebXR headset qualification, native OpenXR, and complete per-title gameplay/save qualification remain open gates.
