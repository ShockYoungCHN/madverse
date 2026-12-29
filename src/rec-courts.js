// Observatory Drive Recreation Area and Witte. See tests/rec-courts.md.
// Coordinates in metres in the game's east/south frame. Each net shares
// the origin and rotation of the court paint.
export const west={x:-1229.61,z:4.09,a:.0095,width:86.09,depth:35.49,centres:[-34.74,-21.12,-7.46,7.46,21.12,34.74]};
export const sand={x:-1232.74,z:36.89,a:.0079,width:57.97,depth:22.84};
export const witte={x:303.16,z:649.44,a:.0158,width:27.54,depth:24.56};

export function at(site,u,v){
  const c=Math.cos(site.a),s=Math.sin(site.a);
  return [site.x+c*u-s*v,site.z+s*u+c*v]
}
function rectangle(site,w=site.width/2,d=site.depth/2){
  return [...at(site,-w,-d),...at(site,-w,d),...at(site,w,d),...at(site,w,-d)]
}

// The 2017 elevation peaks are centred over the lamps, not their feet.
// First three columns identify the original records. The last three
// locate the mast base and point the beam into the fenced court.
export const lights=[
  [-1271,-16,15.1,-1271.91,-15.53,-.82],
  [-1230,-15,15.2,-1229.99,-14.96,west.a],
  [-1187,-14,15.1,-1187.55,-14.46,.82],
  [-1272,24,14.8,-1272.29,23.44,-2.1],
  [-1233,24,15.2,-1233.28,23.86,Math.PI+west.a],
  [-1188,25,14.8,-1187.75,24.52,2.1]
];
// Keep all subsequent tree IDs and canopy seeds stable. These small
// evergreens and the line south of the east courts appear in 2024/26
// county imagery but were not picked up by the older survey.
const trees=[
  [-1160.61,-28.91,4.23,1],[-1156.87,-28.94,4.84,1],
  [-1152.69,-29.29,4.77,1],[-1139.91,-29.73,4.03,1],
  [-1153.63,49.98,5.13,0],[-1140.61,50.18,5.69,0]
];

export function markCourts(w){
  // Packed pitch polygons have no IDs. Check all six blue courts
  // together with the sand instead of changing every grass pitch.
  const spots=new Set([-1269.9,-1256,-1242.6,-1227.8,-1214.1,-1200.3]);
  let cole,pits;
  for(const area of w.areas){
    const [k,ring]=area,p=ring[0];
    if(p.length!==8)continue;
    if(k===0&&p[0]===-1261.8&&p[1]===48.1&&p[4]===-1203.7)cole=area;
    if(k===0&&p[0]===289.2&&p[1]===661.5&&p[4]===317.1)pits=area;
    if(k===7&&p[1]>15&&p[1]<17&&p[3]< -6)spots.delete(p[0])
  }
  if(pits){
    pits[0]=8;w.wittePits=pits
  }
  if(!cole||spots.size)return;
  cole[0]=8;
  // Keep the whole pad in the athletic category so a car cannot
  // be assigned a spot on the asphalt between the blue rectangles.
  const slab=[7,[rectangle(west)]];
  w.coleSurfaces=[slab,cole];
  // Extend the path on the southwest corner to the gate. Preserve
  // its centreline, which already meets the sidewalk on Walnut.
  w.areas.push(slab,[1,[[-1277.9,16.5,-1277.9,22.55,-1271.4,22.55,-1271.4,16.5]]]);
  for(const t of w.trees){
    if(t[0]<-1273||t[0]>-1186||t[1]<-16||t[1]>25)continue;
    const i=lights.findIndex(([x,z,h])=>t[0]===x&&t[1]===z&&t[2]===h);
    if(i>=0)t.splice(0,4,...trees[i])
  }
}

// Give the sand a clear footprint even where another mapped area
// covers the entire residence hall lawn. Smooth the gridded ground
// across each court, then ease back into the surveyed grade at edges.
export function gradeCourts(w){
  const [ox,oz,X,Z]=w.bounds;
  const bed=(site,area,height,gx,gz)=>{
    if(area[0]===8)w.paved.extent(area,area[1][0]);
    const x=site.x,z=site.z,width=site.width*.5,depth=site.depth*.5;
    const l=Math.floor((x-width)/2)*2-4,r=Math.ceil((x+width)/2)*2+4;
    const n=Math.floor((z-depth)/2)*2-4,s=Math.ceil((z+depth)/2)*2+4;
    if(ox>l||oz>n||X<r||Z<s)return;
    for(let a=l;a<=r;a+=2)for(let b=n;b<=s;b+=2){
      const d=Math.max(Math.abs(a-x)-width,Math.abs(b-z)-depth);
      // Keep the south court edge on its own datum. The grid row
      // between the windscreen and sand belongs to both approaches.
      const blend=site===sand?(b-22)*.25:1;
      const t=Math.max(0,Math.min(1,blend,(4.3-d)*.36));
      const i=(a-ox)*.5+(b-oz)*.5*w.cols;
      const y=height+gx*(a-x)+gz*(b-z);
      w.elevation[i]=Math.round(w.elevation[i]*(1-t)+y*100*t)
    }
  };
  if(w.coleSurfaces){
    bed(west,w.coleSurfaces[0],3.75,.00367,.01028);
    bed(sand,w.coleSurfaces[1],3.952,.00555,-.00146)
  }
  if(w.wittePits){
    bed(witte,w.wittePits,1.826,-.00068,-.00156);
    // The 2017 grid still includes two mounds from the Witte
    // renovation. Rejoin the south sidewalk on the 2024 grade.
    if(ox<=278&&oz<=658&&X>=322&&Z>=670){
      for(let a=278;a<=322;a+=2)for(let b=660;b<=668;b+=2){
        const fall=Math.max(0,b-664);
        const y=1.836-.044*fall-.0026*Math.abs(a-300)-.012*Math.max(0,a-312);
        const t=Math.min(1,(b-658)*.3,(a-276)*.164,(324-a)*.222);
        const i=(a-ox)*.5+(b-oz)*.5*w.cols;
        w.elevation[i]=Math.round(w.elevation[i]*(1-t)+100*y*t)
      }
    }
  }
}

export function recTile(w,x,z){
  if(!w.coleSurfaces&&!w.wittePits)return false;
  const a=w.areasGrid.get(x,z);
  return !!(w.coleSurfaces?.some(area=>a.includes(area))||w.wittePits&&a.includes(w.wittePits))
}

// Aisles around the nets are guide connections, not extra strips of
// concrete. A route out of the fenced court must go through a gate.
export function courtPaths(w,add){
  const cross=(site,lanes,north,south)=>{
    const pt=(u,v)=>at(site,u,v);
    for(const v of [north,south])add(0,lanes.flatMap(u=>pt(u,v)));
    for(const u of lanes)add(0,[...pt(u,north),...pt(u,0),...pt(u,south)])
  };
  if(w.wittePits){
    cross(witte,[-13.43,0,13.43],-7.6,7.6);
    add(0,[...at(witte,13.43,-7.6),319.24,640.6,320.79,629.8,320.84,621.14,325.2,621]);
    add(0,[...at(witte,-13.43,-7.6),282.81,633.43,279.56,628.4,278.62,626.97]);
    add(0,[...at(witte,-13.43,7.6),275.3,657.9,265.3,663.88,265.38,667.27,272.49,669.09])
  }
  if(!w.coleSurfaces)return;
  cross(west,[-42.12,-27.93,-14.29,0,14.29,27.93,42.12],-15.65,15.89);
  add(0,[-1272.9,19.8,...at(west,-42.12,15.89)]);
  add(0,[...at(west,42.12,-15.65),-1184.4,-11.38,-1180.88,-9.36]);
  add(0,[...at(west,42.12,15.89),-1184.6,21,-1181.14,17.41]);
  cross(sand,[-30.1,-17.68,-2.81,13.3,26.33],-8.4,8.4);
  add(0,[-1272.9,19.8,-1274.03,25.84,...at(sand,-30.1,-8.4)]);
  add(0,[...at(sand,26.33,-8.4),-1181.23,26.33]);
  add(0,[...at(sand,26.33,8.4),-1198.8,46.12,-1196.1,53])
}
