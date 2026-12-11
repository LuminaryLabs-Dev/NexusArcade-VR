# M05-00c — Runtime duration and cabinet-proximity stability
Baseline: 3ff7cd2ea36dbd89a6ab285e67d13e6bde8691ca. Owner reports consistent STATUS_BREAKPOINT, especially approaching cabinets; exact native crash cause not established.
Previous deployment 48708501128 succeeded (32 Node tests passed). Native hardware behavior remains unqualified.

## Concrete defect
The showroom called NexusEngine actionLocomotion.step with a unique operation ID on every exploring frame, including idle. Pinned Core src/core-domains/domain-kit.js applyCommand retains operationReceipts indefinitely, clones the growing state and emits state snapshots. The local rendering loop must not use durable idempotent commands for transient simulation samples. The new adapter uses the pinned public advanceActionLocomotion kernel and publishes the same bounded locomotion state/transition events through the engine API. Idle samples are skipped after the velocity settles; unchanged camera poses are skipped. This fixes a proven unbounded receipt-growth path but does not prove that the native crash was caused by it.

## Other changes
- Balanced M04 locks cabinet cosmetic geometry to reduced LOD even on approach/engagement; high or explicit cabinetLod=dynamic restores the original LOD behavior. Screens, shell and controls remain.
- Full-resolution compat route disables MSAA/new sky/skyline/dynamic lighting and near plant transitions; low/safe remain available. Independent switches isolate cabinet LOD, foliage LOD and MSAA without resolution reduction.
- M04 botanical GLBs are parsed sequentially; unused LOD0 geometry is not retained after bounds calculation. Browser atlas baking still exists and is a separate potential startup optimization. Original M03 rendering retained.
- Local checkpoints distinguish proximity, LOD transition, engagement and game launch. Debug shows operation receipt count.
- Node regression gate exercises 10,000 movement samples, 1,000 idle samples, fixed cabinet LOD and compatibility profile. Browser/device reproduction and sustained frame tests are still required.
