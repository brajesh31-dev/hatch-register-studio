# Hatch Register Studio

![Original graphic line study](site/art/cover.svg)

A fictional technical drawing and engraved-print exhibition with four original field studies and a genuinely functional geometric hatch-line instrument. It is presented as an independent editorial website, not a drawing package, professional measurement tool, print production service, or engineering guide.

## Explore

- [Home and register](site/index.html)
- [Four original plates](site/archive.html)
- [Live hatch-line bench](site/bench.html)
- [Method](site/method.html)
- [Privacy and limits](site/privacy.html)
- [Mathematical model](docs/MODEL.md), [Design](docs/DESIGN.md), [Accessibility](docs/ACCESSIBILITY.md), [Testing](docs/TESTING.md)
- [Security](SECURITY.md), [Contribution](CONTRIBUTING.md), [Support](SUPPORT.md)

## Actual instrument

| Setting | Bound | Actual output |
| --- | --- | --- |
| Field | Rectangle, diamond, hexagon, trapezoid | Fixed independent convex polygons |
| Angle | 0–180°, increment 15° | Orientation of parallel lines |
| Spacing | 8–32, increment 4 | Orthogonal offset interval |
| Inspect | Existing clipped segments | Actual endpoints, length, offset and selected line |
| Apply / undo / reset | 32 applied state transactions | Draft isolation and exact state restoration |

All geometry is expressed in toy SVG units. A direction u and perpendicular normal n define line family p=n·(k·spacing)+t·u. Each convex edge bounds t by a linear inequality. Intersect every bound and retain only finite positive-length intervals. Boundary-coincident segments count, isolated tangent points are excluded. One SVG line per retained interval displays its actual computed endpoints. A receipt sum records total length, number of segments and field area. A selected line is highlighted; its index clamps as needed when applied settings change. SVG positive y points down.

```text
bounded draft → Apply → geometric state/history
                        ↓
        normal offsets over polygon projection
                        ↓
        intersect linear half-plane constraints
                        ↓
          positive finite clipped segments
                 ↓                ↓
   SVG endpoints + selected    numeric receipts
```

Default rectangle 0°/20: seven segments, total 1400 units, area 24000 square toy units. First segment runs (60,80) to (260,80) in SVG coordinates. At 90°/32 seven vertical segments total 840 units; selecting diamond gives total 666.73 and area 20900. No physical accuracy, material, manufacturing, cutter or toolpath claim.

## Run and check

Serve the local site with ES module MIME type. Use Node24 `npm test`; the browser fixture requires existing Chromium and pinned test-only Playwright. No runtime package, storage, sign-in, external media, transaction or audio. In-memory verification covered 364 setting combinations and 4,304 independent edge-intersection segment checks. Hosted and live deployment are pending until actually observed. No license, registry or release grant asserted.