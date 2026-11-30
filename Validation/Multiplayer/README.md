# R06 multiplayer qualification
The R01 ledger remains the conservative 160-item baseline; new peer-gateway tests extend it, not claim full parity.
Local sandbox: 36 focused tests (32 original, four peer gateway). Real browser/WebRTC proof is a separate existing Pages build gate.
This release is a peer-host **preview**, not a managed durable room service. The coordinator browser's departure ends its room; losing signaling fences the room. No TURN deployment, distributed leases, native headset proof or full Photon parity. Preserve solo mode via ?offline=1.
