// Original molded garden ornaments. Local forward is -Z. The sections are
// [distance forward, height, lateral radius, profile radius, tilt in degrees].
// They tilt with the neck so that it stays round through both bends.
import { Batch, cross, shade, unit, vec } from './mesh.js'
import { RAD, TAU } from './geo.js'

const shell=0xfa527c, iris=0xffedbd, black=0x211a21
const body=[
  [-.257,.555,.001,.001,0],[-.236,.551,.023,.009,0],
  [-.203,.537,.035,.018,0],[-.168,.519,.053,.035,0],
  [-.117,.501,.074,.056,0],[-.056,.489,.091,.074,0],
  [.009,.485,.094,.081,0],[.063,.484,.087,.078,0],
  [.105,.486,.074,.067,0],[.137,.491,.056,.055,5]
]
const upright=[
  [.156,.495,.044,.044,17],[.174,.504,.036,.035,32],
  [.194,.521,.029,.029,52],[.205,.542,.025,.025,75],
  [.207,.563,.023,.023,97],[.199,.584,.022,.022,122],
  [.181,.602,.021,.021,142],[.155,.622,.020,.020,137],
  [.134,.646,.019,.019,123],[.123,.673,.018,.018,98],
  [.124,.701,.018,.018,80],[.134,.726,.019,.019,58],
  [.151,.744,.021,.022,38],[.169,.755,.024,.025,22]
]
const grazing=[
  [.16,.414,.044,.046,-23],[.183,.402,.037,.039,-34],
  [.206,.382,.032,.032,-47],[.221,.357,.027,.027,-62],
  [.233,.327,.024,.024,-69],[.242,.298,.022,.022,-67],
  [.256,.272,.021,.021,-54],[.274,.254,.02,.02,-36],
  [.293,.242,.02,.02,-30],[.311,.23,.023,.023,-37]
]
const crown=[
  [-.035,-.002,.027,.027,13],[-.025,.001,.034,.035,9],
  [-.010,.002,.039,.041,0],[.005,.002,.041,.042,0],
  [.019,0,.039,.038,-6],[.031,-.004,.032,.031,-15],
  [.039,-.008,.023,.023,-19],[.043,-.011,.005,.009,-20]
]
const bill=[
  [.023,-.006,.021,.024,-5],[.036,-.008,.022,.024,-10],
  [.051,-.013,.022,.023,-24],[.062,-.021,.021,.022,-44],
  [.071,-.035,.019,.020,-69],[.073,-.051,.016,.017,-88],
  [.072,-.065,.013,.012,-102],[.068,-.077,.007,.006,-120],
  [.064,-.082,.001,.001,-128]
]
function point(f,y,w,h,a,offset,dy,angle) {
  const c=Math.cos(angle*RAD),s=Math.sin(angle*RAD)
  return [offset+c*f-s*y,dy+s*f+c*y,w,h,a+angle]
}
const bendBody=([f,y,w,h,a])=>point(f,y-.49,w,h,a,0,.46,-13)
const headAt=(feeding,row)=>point(...row,...(feeding?[.339,.202,-46]:[.205,.762,0]))

// The neck, breast and back are continuous through the shoulders and tail.
function surface(m,rows,closed,reverse,color,part=0) {
  const start=m.tile.length, cols=rows[0].length
  for(let i=0;i<rows.length;i++) {
    const line=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)]
    for(let j=0;j<cols;j++) {
      const before=line[closed?(j+cols-1)%cols:Math.max(0,j-1)]
      const after=line[closed?(j+1)%cols:Math.min(cols-1,j+1)]
      const d=vec(before,after),e=vec(a[j],b[j])
      m.v(line[j],unit(reverse?cross(d,e):cross(e,d)),color(i,j),0,0,part)
      if(!i || (!closed&&!j)) continue
      const l=start+i*cols+j, k=l+(j?-1:cols-1)
      if(reverse) m.idx.push(k-cols,l-cols,l,k-cols,l,k)
      else m.idx.push(k-cols,k,l,k-cols,l,l-cols)
    }
  }
}
function loft(m,sections,n,color,part=0,round=false) {
  const rows=[]
  for(let i=0;i<sections.length;i++) {
    if(round&&i>0) {
      const a=sections[Math.max(0,i-2)],b=sections[i-1],c=sections[i],d=sections[Math.min(i+1,sections.length-1)]
      rows.push(b.map((v,k)=>(9*(v+c[k])-a[k]-d[k])/16))
    }
    rows.push(sections[i])
  }
  const rings=rows.map(([f,y,w,h,tilt])=>{
    const a=tilt*RAD
    return Array.from({length:n},(_,i)=>{
      const v=i*TAU/n,r=h*Math.sin(v)
      return [w*Math.cos(v),y+r*Math.cos(a),-f+r*Math.sin(a)]
    })
  })
  surface(m,rings,true,false,(_,j)=>shade(color,.939+.061*Math.sin(j*TAU/n)),part)
}

// Overlapping tapered relief on the two faces of the mold. The small rounded
// vanes wrap around the flank ellipse, catching the light along their crests.
function wings(m,feeding,detail) {
  const long=detail===0
  for(const side of [-1,1]) {
    function feather(root,tip,upper,lower,width,depth) {
      const rows=[],steps=long?7:4,columns=long?6:2
      for(let i=0;i<=steps;i++) {
        const t=i/steps,f=root+t*(tip-root),round=Math.sin(t*Math.PI)
        const k=body.findIndex(v=>v[0]>f)
        const a=body[k-1],b=body[k],u=(f-a[0])/(b[0]-a[0])
        const blend=j=>a[j]+u*(b[j]-a[j])
        const row=[]
        for(let j=0;j<=columns;j++) {
          const s=2*j/columns-1
          const e=upper+(lower-upper)*t-.084*round+width*s*(.13+.87*Math.sqrt(round))
          const lateral=Math.sqrt(1-e*e)
          const relief=depth*Math.sqrt(round)*(1-s*s)*(.84+.16*Math.cos(s*6))-.0005
          const y=blend(1)+(blend(3)+relief)*e
          const [F,Y]=feeding?bendBody([f,y,0,0,0]):[f,y]
          row.push([side*(blend(2)+relief)*lateral,Y,-F])
        }
        rows.push(row)
      }
      surface(m,rows,false,side>0,(i,j)=>shade(0xff6087,
        (j===0||j===columns ? .78 : .979)+(j===columns/2 ? .058 : 0)))
    }
    for(let i=0;i<(long?5:3);i++) {
      const u=long?i:i*2
      feather(.046-.006*u,-.111-.028*u,-.45+.252*u,-.39+.249*u,long ? .174 : .275,.0079)
    }
    if(long) {
      for(let i=0;i<5;i++) feather(.091-.004*i,-.014-.024*i,-.31+.239*i,-.55+.264*i,.18,.0093)
      for(let i=0;i<4;i++) feather(.111-.005*i,.045-.021*i,-.16+.208*i,-.36+.268*i,.181,.0097)
    }
  }
}

function face(m,feeding,lod) {
  const nodes=bill.map(q=>headAt(feeding,q))
  const select=idx=>idx.map(j=>nodes[j])
  const n=[14,8,5,4][lod]
  loft(m,lod<2?select([0,1,2,3]):select([0,3]),n,0xffa64e,1,lod===0)
  loft(m,lod<2?nodes.slice(3):select([3,5,8]),n,black,1,lod===0)
  if(lod>1)return
  for(const side of [-1,1]) {
    function spot(f,y,x,width,radius,color) {
      const [F,Y]=headAt(feeding,[f,y,0,0,0])
      m.oval(side*x,Y,-F,width,radius,radius,color,lod?5:12,lod?3:6,2)
    }
    if(!lod)spot(.011,.010,.037,.006,.0132,0xdb3c59)
    spot(.011,.010,.040,.0056,.0106,iris)
    spot(.011,.010,.043,.004,.0064,0x151321)
    if(lod)continue
    spot(.009,.012,.0466,.0008,.0012,0xfff9f1)
    // Fine line between the mandibles and a recessed oval nostril.
    const edge=nodes.map(([f,y,w,h,a])=>[side*w*.975,y-h*.18*Math.cos(a*RAD),-f-h*.18*Math.sin(a*RAD)])
    for(let k=1;k<edge.length-1;k++)m.tube(edge[k-1],edge[k],.0009,.00088,0x341e23,4,1)
    const [F,Y]=headAt(feeding,[.044,.0006,0,0,0])
    m.oval(side*.0207,Y,-F,.0016,.0017,.004,0x873528,8,4,1)
  }
}

// LODs preserve the forward reach, the hooked bill and two distinct neck
// profiles. The distant wire is widened a little for sub-pixel coverage.
export function flamingoModel(feeding=false,lod=0) {
  const m=new Batch(),n=[20,9,6,4][lod]
  const neck=feeding?grazing:upright
  const torso=feeding?body.map(bendBody):body
  const head=crown.map(q=>headAt(feeding,q))
  const select=(src,indices)=>indices.map(i=>src[i])
  const sections=lod<2 ? [...torso,...neck.slice(0,-1),...head] : [
    ...select(torso,lod===2?[0,2,4,6,8,9]:[0,3,6,9]),
    ...select(neck,feeding?(lod===2?[0,2,4,6,8]:[1,4,6]):
      (lod===2?[1,3,5,7,9,11,12]:[1,4,7,9,12])),
    ...select(head,lod===2?[0,2,4,6]:[0,3,6])
  ]
  loft(m,sections,n,shell,0,!lod)
  if(lod<2) wings(m,feeding,lod)
  face(m,feeding,lod)
  for(const s of [-1,1]) {
    const x=.017*s,z=.031*s,high=feeding ? .392+.009*s : .419
    const r=[.00245,.00325,.0045,.006][lod]
    m.tube([x*1.28,-.037,z*1.31],[x,high,z],r,r,0x999894,lod===0?8:lod===1?5:3,3)
    if(lod===0) {
      m.cyl(x,high-.014,z,.0062,.028,0xd34566,9,.0108,0,false)
      m.cyl(x,high-.028,z,.0066,.002,0xb9385c,9,.0066)
    }
  }
  const g=m.geometry()
  g.deleteAttribute('uv')
  return g
}
