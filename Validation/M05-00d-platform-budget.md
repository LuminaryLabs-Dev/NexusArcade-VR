# M05-00d — Web compatibility / Quest native-resolution policy
Baseline c86332b24b7e93b6395e94997aff03e8856f4d9d. Owner requests web compatibility, native Quest resolution, and 200–300k triangles maximum on web.

## Policy
- Desktop M04 defaults to compatibility: 1920×1080 ceiling, DPR 1, no MSAA, stable reduced authored cabinets, source-baked foliage proxies and simplified distant city.
- Quest/Oculus Browser or explicit platform=quest selects full M04. Immersive framebuffer scale is 1.0 (recommended headset resolution; emergency safe profile excepted). Flat preview is budgeted; immersive stereo is not treated as a monoscopic frame.
- The live cabinet display remains 1920×1080. No game or navigation identity changes.
- Flat M04 preflight calculates visible per-draw geometry, instance multipliers, ranges, material groups and transparent double passes; reserves required geometry; selects optional city/foliage/decoration to 260k, never permits more than 300k of estimated required/selected submissions. Explicit renderer counter reset and a post-render hard guard detect unexpected multipass or renderer overhead. A budget failure stops rendering with a diagnostic; it does not make an invisible collision or cabinet. Legacy M03 route remains a diagnostic exception.
- Compatibility skips the extra cosmetic hardware overlay on cabinets and reduces distant district infill while preserving foreground architectural models. Budget selection may omit some decorative geometry when over budget.
- Node tests and a real Playwright Chromium/SwiftShader qualification gate the existing Pages deployment. The browser gate samples spawn, all 16 cabinet viewpoints and five walk viewpoints. This is not owner GPU or headset certification. Report actual sampled max from Actions logs; do not claim a fixed scene-wide count before they pass.
