# M05-00 — Runtime stability
Baseline: 0e80db6a57fa817891a1e69d39b4370c8c25594b.
Owner reports STATUS_ACCESS_VIOLATION on M04 canonical route; M03 solo runs. Cause not confirmed; owner hardware unavailable.

## Changes
- Balanced M04 default limits desktop output to 1600x900 and DPR 1, disables MSAA and procedural cube mipmaps, reduces raw star face data from 24 MiB to 6 MiB and releases transient CPU arrays.
- Analytic per-eye ray reconstruction replaces GLSL inverse/transpose; infinite clip-space sky and day/night cycle remain.
- Revised skyline defaults to far LOD; empty batches hidden. High quality opt-in restores near tiers.
- Independent sky/skyline/atmosphere switches and safe profile retain cabinet layout, horror elevator and M03 fallback.
- Context-loss handling halts rendering and provides recovery links. Local-only checkpoints and debug counters expose startup and performance evidence.
- Pages packaging gated by targeted Node tests. No workflow YAML or upstream changes.

## Acceptance (pending owner retest)
1. Open root with ?debug=1, walk for ten minutes and enter/exit cabinets.
2. If crash persists try ?safe=1&debug=1, then independently ?sky=0&debug=1, ?skyline=0&debug=1, ?atmosphere=0&debug=1, ?quality=low&debug=1. Compare M03 solo.
3. Record GPU/driver, browser version, prior local stage, time-to-failure, and whether failure follows cabinet entry.
4. Validate 16 cabinets, game launch/release, elevator and physical WebXR separately.
5. Do not certify native crash resolution until affected hardware passes. No new visual features are included.
