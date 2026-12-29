# A walk along Lake Mendota

Madverse uses an autumn campus with **Summer piers** on for new visits. For a view closer to the [October 22, 2023 UW aerial](https://news.wisc.edu/content/uploads/2024/04/Aerial-Memorial-Union-2023-10-22JM-4182.jpg), switch the piers off in Settings. The temporary docks, games and fall colors do not document the same day.

## Follow the shore east

1. [Start at the Lakeside Steps](https://odysa.github.io/madverse/?start=steps&mode=walk). Step north to reach three broad stone tiers. The model places their tops 0.69, 0.45 and 0.22 m above its fixed lake level, below a 0.91 m promenade. These are estimates from the [UW plan](https://news.wisc.edu/content/uploads/2020/05/UW-Lakefront.pdf) and [shoreline view](https://news.wisc.edu/content/uploads/2026/09/Convocation-Ice-Cream-2026-09-01TW-0248.jpg). Lake level varies in real life.
2. Look east to the swimming pier. Its head extends to the right as you walk out. The guard stations and ladders follow the [summer view](https://news.wisc.edu/content/uploads/2026/08/Memorial-Union-Lake-Life-2026-06-12TW-0076.jpg). The four corners at the end of the model fall within 0.6 m of [the mapped outline](https://www.openstreetmap.org/way/487773401). The approach overlaps the shore to keep the walking surface continuous.
3. Follow the curve toward [Alumni Park](https://www.alumnipark.com/map/). Pass Lakefront Green before the path to the Classroom. Look south for [Well Red](https://www.alumnipark.com/exhibits/bucky-sculpture/) with the Red Gym behind it. The sculpture, collision and route to the nearby flamingo now use the east end of the green. The sculpture is an approximation at [its mapped position](https://www.openstreetmap.org/node/5444472571). The flamingo hunt is fictional.
4. Continue to [Goodspeed Family Pier](https://odysa.github.io/madverse/?start=mendota&mode=walk). The narrow permanent approach ends at an offset platform. The summer slips extend east. Compare the [October aerial](https://news.wisc.edu/content/uploads/2024/04/Aerial-Memorial-Union-2023-10-22JM-4182.jpg) with the [full footprint](https://www.openstreetmap.org/way/487773400). Turn southwest for the Terrace and northwest for Picnic Point.

[Alumni Park posts pier access](https://www.alumnipark.com/visit/goodspeed-family-pier/) from May to late September, 7 a.m. to 11 p.m., and prohibits bikes on the pier and swimming or diving nearby. The game keeps the permanent platform accessible for exploration. Check local rules before a real trip.

## Check the bearings

The grid in [grid.py](../scripts/grid.py) starts at 43.077° N, 89.400° W. Its axes run east and south in approximate meters. Headings are clockwise from north.

| View | Mapped reference | Distance | Heading toward the reference |
| --- | --- | ---: | ---: |
| Bascom Hill | [Abraham Lincoln](https://www.openstreetmap.org/node/461492091) | 75 m | 278° |
| [Willow Creek kayak](https://odysa.github.io/madverse/?trip=willow) | [Creek at the shoreline](https://www.openstreetmap.org/way/37659269) | 140 m | 174° |
| [Picnic Point kayak](https://odysa.github.io/madverse/?trip=point) | [Picnic Point](https://www.openstreetmap.org/node/4055654336) | 104 m | 237° |

The casting spots are imaginary game positions. Use current local signs and conditions for real visits. Distances describe the game grid, with no claim of survey accuracy for individual objects.

The location label follows the shore and the active pier layout. The 17 travel pins and saved visit counts are unchanged. [Waterfront checks](../tests/waterfront.mjs) cover the steps, docks and location labels. [Trail checks](../tests/flamingo-trail.mjs) follow the route on foot and by bike with and without summer docks. The [sculpture check](../tests/terrace-sculpture.mjs) compares the mesh, collision and shadows.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). UW photographs are linked as references.
