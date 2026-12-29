# Cole and Witte courts

Stand on the north walk of Observatory Drive opposite Steenbock. The four sand nets are nearest the road. Walk around the west end of the ball stop and turn right past the red benches. The concrete spur on the Walnut side enters the tennis courts through a break in the fence. At Witte, enter from the hall side of the lawn.

## Evidence

- [Rec Well locations](https://recwell.wisc.edu/locations/) lists the courts on Observatory Drive. The sand areas sit beside [Cole](https://www.housing.wisc.edu/undergraduate/residence-halls/cole/) and [Witte](https://www.housing.wisc.edu/undergraduate/residence-halls/witte/). See the OpenStreetMap outlines for [Cole](https://www.openstreetmap.org/way/295182958) and [Witte](https://www.openstreetmap.org/way/475163796).
- Dane County’s [2024](https://dcimapapps.danecounty.gov/arcgisimg/rest/services/ColorOrtho3Inch2024Web/ImageServer) and [2026](https://dcimapapps.danecounty.gov/arcgisimg/rest/services/ColorOrtho3Inch2026Web/ImageServer) spring orthophotos show the court sizes, gaps, paths, windscreen and lighting. [Observatory Drive in October 2025](https://api.panoramax.xyz/#focus=pic&pic=03d3378e-0bbd-4084-af19-a570bfd9cbf7) shows the nets, white tape and seats. The [Witte view](https://api.panoramax.xyz/#focus=pic&pic=2e5ba983-4541-474b-82c0-83881a163640) confirms the two sand nets and low ironwork.
- [USGS 3DEP](https://apps.nationalmap.gov/downloader/) project WI_5County_B24, tiles 16TCN303772 and 16TCN304771. The Cole poles reach 14.9–15.4 m above grade. The earlier [2017 survey](https://usgs-lidar-public.s3.amazonaws.com/WI_DaneCo_2017/ept.json) also picked up the lamps as canopy peaks. The game keeps every later tree ID unchanged. Grade under the Witte sand uses the newer ground returns, including the formerly uneven strip along West Johnson Street.
- The model estimates fence heights, pole feet, lamp counts, net tension and mesh sizes, colors, bench slats, tree heights, and the transition back to the sidewalk. Nets and lighting depict the outdoor season. Source photos and point clouds are for comparison only.

## Checks

Run `node tests/rec-courts.mjs`, `node tests/lakeshore-fields.mjs`, `node tests/lawn-ground.mjs`, `node tests/guide.mjs` and `node tests/atlas.mjs` (the last needs Vite). Check the same cameras on Performance and Balanced.

| Approach | x | z | Yaw | Look for |
| --- | ---: | ---: | ---: | --- |
| Observatory | −1259.60 | 52.15 | 50° | View through the ball stop, no trees in the lamps |
| Walnut walk | −1284.98 | 20.11 | 66° | Open gate and concrete threshold |
| Baseline | −1243.36 | 16.23 | 7° | Blue paint and six nets, no cars |
| Witte walk | 307.66 | 669.31 | 353° | Low continuous fence following grade |
| Sand | 291.02 | 645.75 | 126° | Two rigs, shadows and fine square mesh |
