# Convex clipping contract

Field vertices, local origin, in positive-cross ordering:

- Rectangle (-100,-60),(100,-60),(100,60),(-100,60).
- Diamond (0,-95),(110,0),(0,95),(-110,0).
- Hexagon (-60,-80),(60,-80),(110,0),(60,80),(-60,80),(-110,0).
- Trapezoid (-65,-75),(65,-75),(110,65),(-110,65).

Direction u=(cos θ,sin θ), normal n=(-sin θ,cos θ). Candidate k covers ceil(min(P·n)/s) through floor(max(P·n)/s), with a numerical tolerance. For p=n·ks+t·u and edge e=b−a, inside requires cross(e,p−a)>=0. Therefore cross(e,n·ks−a)+t·cross(e,u)>=0. Positive coefficient gives lower bound, negative gives upper bound. Zero coefficient rejects only if the base violates the side. Intersect all intervals; retain only finite high−low>1e−8. Convert endpoints by +(160,140). Length is high−low because direction is a unit vector; total sum and shoelace area are exact within floating precision.

The independent oracle intersects line normal offsets individually against polygon edges, collects on-line endpoints and crossing points, and selects the min/max direction projection. It does not use half-plane clipping. Both methods agree across all 364 bounded settings. Boundary hits count as a whole segment only when positive length. Angle conventions are clockwise in SVG y-down coordinates. The 0° and 180° segment sets coincide but index/endpoint orientation may reverse.